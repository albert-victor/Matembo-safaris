import { WEB3FORMS_ACCESS_KEY, WEB3FORMS_SUBMIT_URL } from "../data/web3forms-config.js";

const ENQUIRY_API = "/api/enquiry";

function buildEnquiryMessage(payload) {
  return [
    `Dates: ${payload.arrival} to ${payload.departure}`,
    `Safari type: ${payload.safariType}`,
    `Group size: ${payload.groupSize}`,
    `Phone: ${payload.phone || "Not provided"}`,
    "",
    payload.message || "(No additional message)",
  ].join("\n");
}

async function submitViaWeb3Forms(payload) {
  const response = await fetch(WEB3FORMS_SUBMIT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: `Safari enquiry – ${payload.safariType} (${payload.groupSize})`,
      from_name: payload.name,
      name: payload.name,
      email: payload.email,
      phone: payload.phone || "",
      message: buildEnquiryMessage(payload),
    }),
  });

  const data = await response.json().catch(() => ({}));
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