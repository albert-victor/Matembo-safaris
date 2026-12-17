import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { handleEnquiryRequest } from "../functions/lib/handle-enquiry.js";

function loadDotEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

loadDotEnv();

const payload = {
  name: "Matembo Form Test",
  email: "test@example.com",
  phone: "+255 679 529 700",
  arrival: "2026-09-01",
  departure: "2026-09-10",
  safariType: "Southern Circuit safari",
  groupSize: "Couple",
  message: "Automated enquiry API test from scripts/test-enquiry-api.mjs",
};

const request = new Request("http://localhost/api/enquiry", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});

const env = {
  WEB3FORMS_ACCESS_KEY:
    process.env.WEB3FORMS_ACCESS_KEY || "00a5595a-4409-4559-aa18-f2c2cbe6ae0d",
  RESEND_API_KEY: process.env.RESEND_API_KEY || "",
  ENQUIRY_FROM_EMAIL: process.env.ENQUIRY_FROM_EMAIL || "",
};

let response;
let body = {};
try {
  response = await handleEnquiryRequest(request, env);
  body = await response.json();
} catch (err) {
  console.error(err);
  process.exit(1);
}

console.log(`Status: ${response.status}`);
console.log(JSON.stringify(body, null, 2));

if (!response.ok) {
  const serverBlocked =
    String(body.error || "").includes("Cloudflare challenge") ||
    String(body.error || "").includes("not configured");
  if (response.status === 502 || response.status === 503) {
    console.warn(
      "\nNote: /api/enquiry fallback may fail without RESEND_API_KEY. Web3Forms is often blocked from servers (403 challenge)."
    );
    console.warn(
      "Live site contact form posts to Web3Forms from the visitor's browser first — test that once after deploy.\n"
    );
    process.exit(serverBlocked ? 0 : 1);
  }
  process.exit(1);
}