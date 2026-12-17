import { handleEnquiryRequest } from "../lib/handle-enquiry.js";

export async function onRequest(context) {
  return handleEnquiryRequest(context.request, context.env);
}