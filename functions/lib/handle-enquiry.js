const ENQUIRY_INBOX = "info@matembosafaris.com";
const WEB3FORMS_FROM_NAME = "Matembo Safari Website";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...extra },
  });
}

function sanitizeString(value, max = 500) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function validatePayload(payload) {
  const name = sanitizeString(payload?.name, 120);
  const email = sanitizeString(payload?.email, 160);
  const arrival = sanitizeString(payload?.arrival, 32);
  const departure = sanitizeString(payload?.departure, 32);
  const safariType = sanitizeString(payload?.safariType, 120);
  const groupSize = sanitizeString(payload?.groupSize, 80);

  if (!name) return { error: "Please enter your full name." };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address." };
  }
  if (!arrival || !departure) return { error: "Please choose arrival and departure dates." };
  if (arrival > departure) return { error: "Departure must be on or after arrival." };
  if (!safariType) return { error: "Please choose a safari type." };
  if (!groupSize) return { error: "Please choose your group size." };

  return {
    data: {
      name,
      email,
      phone: sanitizeString(payload?.phone, 60) || "Not provided",
      arrival,
      departure,
      safariType,
      groupSize,
      message: sanitizeString(payload?.message, 4000),
    },
  };
}

function buildEnquiryText(data) {
  return [
    "New safari enquiry from matembosafaris.com",
    "",
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    "",
    `Dates: ${data.arrival} to ${data.departure}`,
    `Safari type: ${data.safariType}`,
    `Group: ${data.groupSize}`,
    "",
    "Message:",
    data.message || "(No additional message)",
  ].join("\n");
}

async function sendViaWeb3Forms(data, env) {
  const accessKey = env.WEB3FORMS_ACCESS_KEY;
  if (!accessKey) return null;

  const formData = new FormData();
  formData.append("access_key", accessKey);
  formData.append("subject", `Safari enquiry – ${data.safariType} (${data.groupSize})`);
  formData.append("from_name", WEB3FORMS_FROM_NAME);
  formData.append("name", data.name);
  formData.append("email", data.email);
  formData.append("phone", data.phone || "");
  formData.append("message", buildEnquiryText(data));

  const response = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: formData,
  });

  const raw = await response.text();
  let result = {};
  try {
    result = JSON.parse(raw);
  } catch {
    if (response.status === 403 || raw.includes("Just a moment")) {
      throw new Error(
        "Web3Forms blocked server-side request (Cloudflare challenge). Use browser form submit or configure RESEND_API_KEY for /api/enquiry."
      );
    }
    throw new Error("Web3Forms returned an unexpected response.");
  }
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Web3Forms rejected the submission.");
  }

  return result;
}

async function sendViaResend(data, env) {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return null;

  const from =
    env.ENQUIRY_FROM_EMAIL || "Matembo Safari & Tours <enquiries@matembosafaris.com>";
  const text = buildEnquiryText(data);
  const html = text.replace(/\n/g, "<br>");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [ENQUIRY_INBOX],
      reply_to: data.email,
      subject: `Safari enquiry – ${data.safariType} (${data.groupSize})`,
      text,
      html: `<pre style="font-family:system-ui,sans-serif;white-space:pre-wrap">${html}</pre>`,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || "Resend could not send the email.");
  }

  return response.json();
}

export async function handleEnquiryRequest(request, env = {}) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed." }, 405, CORS_HEADERS);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid form data." }, 400, CORS_HEADERS);
  }

  const validated = validatePayload(payload);
  if (validated.error) {
    return jsonResponse({ ok: false, error: validated.error }, 400, CORS_HEADERS);
  }

  const { data } = validated;

  try {
    const sent =
      (await sendViaWeb3Forms(data, env)) ||
      (await sendViaResend(data, env));

    if (!sent) {
      return jsonResponse(
        {
          ok: false,
          error:
            "Enquiry email is not configured on the server. Add WEB3FORMS_ACCESS_KEY (or RESEND_API_KEY) in Cloudflare Pages.",
        },
        503,
        CORS_HEADERS
      );
    }

    return jsonResponse({ ok: true, to: ENQUIRY_INBOX }, 200, CORS_HEADERS);
  } catch (error) {
    console.error("Enquiry send failed:", error);
    return jsonResponse(
      { ok: false, error: "We could not send your enquiry. Please try again or email us directly." },
      502,
      CORS_HEADERS
    );
  }
}