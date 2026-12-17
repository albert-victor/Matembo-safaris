import {
  WEB3FORMS_ACCESS_KEY,
  WEB3FORMS_FROM_NAME,
  WEB3FORMS_SUBMIT_URL,
} from "../data/web3forms-config.js";

const ENQUIRY_API = "/api/enquiry";

function buildEnquiryMessage(payload) {
  return [
    `Guest name: ${payload.name}`,
    `Guest email: ${payload.email}`,
    "",
    `Dates: ${payload.arrival} to ${payload.departure}`,
    `Safari type: ${payload.safariType}`,
    `Group size: ${payload.groupSize}`,
    `Phone: ${payload.phone || "Not provided"}`,
    "",
    payload.message || "(No additional message)",
  ].join("\n");
}

async function parseWeb3FormsResponse(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      "Could not reach the enquiry service. If you use an ad blocker, allow this site and try again."
    );
  }
}

async function submitViaWeb3Forms(payload) {
  const formData = new FormData();
  formData.append("access_key", WEB3FORMS_ACCESS_KEY);
  formData.append("subject", `Safari enquiry – ${payload.safariType} (${payload.groupSize})`);
  formData.append("from_name", WEB3FORMS_FROM_NAME);
  formData.append("name", payload.name);
  formData.append("email", payload.email);
  formData.append("phone", payload.phone || "");
  formData.append("message", buildEnquiryMessage(payload));

  const response = await fetch(WEB3FORMS_SUBMIT_URL, {
    method: "POST",
    headers: { Accept: "application/json" },
    body: formData,
  });

  const data = await parseWeb3FormsResponse(response);
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Could not send your enquiry. Please try again.");
  }

  return { ok: true, provider: "web3forms" };
}

async function submitViaPagesApi(payload) {
  const response = await fetch(ENQUIRY_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok || !data.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }

  return data;
}

export async function submitSafariEnquiry(payload) {
  try {
    return await submitViaWeb3Forms(payload);
  } catch (primaryError) {
    try {
      return await submitViaPagesApi(payload);
    } catch {
      throw primaryError;
    }
  }
}