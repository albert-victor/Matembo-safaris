import { siteMeta } from "../data/home-data.js";
import { submitSafariEnquiry } from "./enquiry-submit.js";
import { initContactDatePickers } from "./contact-date-pickers.js";

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function fieldControl(icon, inputHtml) {
  return `
    <span class="contact-form__control">
      <span class="contact-form__icon" aria-hidden="true"><i class="${icon}"></i></span>
      ${inputHtml}
    </span>
  `;
}

const SAFARI_TYPES = [
  "Northern Circuit safari",
  "Southern Circuit safari",
  "Ruaha National Park",
  "Serengeti & migration",
  "Ngorongoro Crater",
  "Kilimanjaro climb",
  "Zanzibar & coast",
  "Walking safari",
  "Day trip",
  "Custom route",
];

const GROUP_SIZES = ["Solo", "Couple", "3–4 guests", "5–8 guests", "9+ guests"];

export function renderContactPage() {
  const root = document.querySelector("#contact-page-root");
  if (!root) return;

  root.innerHTML = `
    <section class="contact-hero">
      <div class="container contact-hero__inner section-reveal">
        <span class="home-section__label">Plan Your Safari</span>
        <h1 class="contact-hero__title">Tell us your dates – we'll draw the route</h1>
        <p class="contact-hero__lead">Share when you travel, how many you are, and what you want to see. George and the Matembo team reply with a tailored outline, not a template.</p>
      </div>
    </section>

    <section class="contact-main home-section">
      <div class="container contact-main__grid">
        <form class="contact-form section-reveal" id="safari-enquiry-form" novalidate>
          <input type="checkbox" name="botcheck" class="contact-form__honeypot" tabindex="-1" autocomplete="off" aria-hidden="true" />
          <header class="contact-form__head">
            <span class="contact-form__eyebrow">Safari enquiry</span>
            <p class="contact-form__intro">Complete the form below and we will reply with route ideas matched to your dates.</p>
          </header>

          <fieldset class="contact-form__section">
            <legend class="contact-form__legend">
              <span class="contact-form__legend-icon" aria-hidden="true"><i class="fas fa-route"></i></span>
              Your trip
            </legend>

            <div class="contact-form__row contact-form__row--dates">
              <label class="contact-form__field">
                <span class="contact-form__label">Arrival date</span>
                ${fieldControl("fas fa-plane-arrival", '<input type="text" name="arrival" required class="contact-form__input contact-form__input--date" placeholder="Select arrival date" autocomplete="off" aria-label="Arrival date" />')}
              </label>
              <label class="contact-form__field">
                <span class="contact-form__label">Departure date</span>
                ${fieldControl("fas fa-plane-departure", '<input type="text" name="departure" required class="contact-form__input contact-form__input--date" placeholder="Select departure date" autocomplete="off" aria-label="Departure date" />')}
              </label>
            </div>

            <label class="contact-form__field">
              <span class="contact-form__label">Safari type</span>
              ${fieldControl(
                "fas fa-compass",
                `<select name="safariType" required class="contact-form__input contact-form__input--select">
                  <option value="" selected disabled hidden>Choose your route focus</option>
                  ${SAFARI_TYPES.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("")}
                </select>`
              )}
            </label>

            <label class="contact-form__field">
              <span class="contact-form__label">Group size</span>
              ${fieldControl(
                "fas fa-users",
                `<select name="groupSize" required class="contact-form__input contact-form__input--select">
                  <option value="" selected disabled hidden>How many travellers?</option>
                  ${GROUP_SIZES.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("")}
                </select>`
              )}
            </label>
          </fieldset>

          <fieldset class="contact-form__section">
            <legend class="contact-form__legend">
              <span class="contact-form__legend-icon" aria-hidden="true"><i class="fas fa-user"></i></span>
              Your details
            </legend>

            <div class="contact-form__row">
              <label class="contact-form__field">
                <span class="contact-form__label">Full name</span>
                ${fieldControl('fas fa-signature', '<input type="text" name="name" required autocomplete="name" class="contact-form__input" placeholder="First and last name" />')}
              </label>
              <label class="contact-form__field">
                <span class="contact-form__label">Email</span>
                ${fieldControl('fas fa-envelope', '<input type="email" name="email" required autocomplete="email" class="contact-form__input" placeholder="name@example.com" />')}
              </label>
            </div>

            <label class="contact-form__field">
              <span class="contact-form__label">Phone / WhatsApp</span>
              ${fieldControl('fab fa-whatsapp', '<input type="tel" name="phone" autocomplete="tel" class="contact-form__input" placeholder="+255 679 529 700 or your number" />')}
            </label>

            <label class="contact-form__field">
              <span class="contact-form__label">Message</span>
              ${fieldControl(
                "fas fa-pen-to-square",
                '<textarea name="message" rows="5" class="contact-form__input contact-form__textarea" placeholder="Which parks, lodges, or experiences do you have in mind? Budget range, special occasions, or must-see wildlife."></textarea>'
              )}
            </label>
          </fieldset>

          <div class="contact-form__feedback" id="contact-form-feedback" role="status" aria-live="polite" hidden></div>

          <button type="submit" class="btn btn--primary contact-form__submit" id="contact-form-submit">
            <i class="fas fa-paper-plane" aria-hidden="true"></i>
            <span class="contact-form__submit-label">Send enquiry</span>
          </button>
          <p class="contact-form__note">
            <i class="fas fa-clock" aria-hidden="true"></i>
            We reply within 24 hours. Prices are quoted directly, not listed on this site.
          </p>
        </form>

        <aside class="contact-aside section-reveal" data-reveal-delay="1">
          <div class="contact-aside__card">
            <h2 class="contact-aside__title">
              <i class="fas fa-headset" aria-hidden="true"></i>
              Reach Matembo directly
            </h2>
            <ul class="contact-aside__list">
              <li>
                <span class="contact-aside__icon"><i class="fas fa-location-dot" aria-hidden="true"></i></span>
                <span>${escapeHtml(siteMeta.location)}</span>
              </li>
              <li>
                <span class="contact-aside__icon"><i class="fas fa-phone" aria-hidden="true"></i></span>
                <a href="tel:+255679529700">${escapeHtml(siteMeta.phone)}</a>
              </li>
              <li>
                <span class="contact-aside__icon"><i class="fas fa-envelope" aria-hidden="true"></i></span>
                <a href="mailto:${escapeHtml(siteMeta.email)}">${escapeHtml(siteMeta.email)}</a>
              </li>
              <li>
                <span class="contact-aside__icon"><i class="fab fa-whatsapp" aria-hidden="true"></i></span>
                <a href="https://wa.me/255679529700" target="_blank" rel="noopener noreferrer">WhatsApp enquiry</a>
              </li>
            </ul>
          </div>

          <div class="contact-aside__card contact-aside__card--alt">
            <h3 class="contact-aside__subtitle">
              <i class="fas fa-list-check" aria-hidden="true"></i>
              What happens next
            </h3>
            <ol class="contact-aside__steps">
              <li><i class="fas fa-calendar-day" aria-hidden="true"></i> We read your dates and group size</li>
              <li><i class="fas fa-map" aria-hidden="true"></i> Route outline with park order and lodge options</li>
              <li><i class="fas fa-comments" aria-hidden="true"></i> WhatsApp or email to refine details</li>
              <li><i class="fas fa-check-circle" aria-hidden="true"></i> Confirmed itinerary before you fly</li>
            </ol>
          </div>
        </aside>
      </div>
    </section>
  `;
}

function showFormFeedback(feedbackEl, type, html) {
  if (!feedbackEl) return;
  feedbackEl.hidden = false;
  feedbackEl.className = `contact-form__feedback contact-form__feedback--${type}`;
  feedbackEl.innerHTML = html;
}

function clearContactDatePickers(form) {
  form.querySelector('[name="arrival"]')?._flatpickr?.clear();
  form.querySelector('[name="departure"]')?._flatpickr?.clear();
}

function bindSuccessOverlay(overlay, form) {
  if (overlay.dataset.bound) return;
  overlay.dataset.bound = "1";

  const dialog = overlay.querySelector(".contact-success-dialog");
  const doneBtn = overlay.querySelector("[data-contact-success-close]");

  const close = () => {
    overlay.hidden = true;
    document.documentElement.classList.remove("contact-success-open");
    form.classList.remove("contact-form--sent");
    form.reset();
    clearContactDatePickers(form);
  };

  doneBtn?.addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) close();
  });
  dialog?.addEventListener("click", (event) => event.stopPropagation());
}

function ensureSuccessOverlay() {
  let overlay = document.getElementById("contact-success-overlay");
  if (overlay) return overlay;

  overlay = document.createElement("div");
  overlay.id = "contact-success-overlay";
  overlay.className = "contact-success-overlay";
  overlay.hidden = true;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "contact-success-title");
  overlay.innerHTML = `
    <div class="contact-success-dialog" tabindex="-1">
      <span class="contact-success-dialog__icon" aria-hidden="true"><i class="fas fa-check"></i></span>
      <p id="contact-success-title" class="contact-success-dialog__title">Enquiry received</p>
      <p class="contact-success-dialog__text">We'll be in touch very soon with your tailored safari outline.</p>
      <button type="button" class="btn btn--primary contact-success-dialog__done" data-contact-success-close>Done</button>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

function showFormSuccess(form) {
  form.classList.add("contact-form--sent");

  const overlay = ensureSuccessOverlay();
  overlay.hidden = false;
  document.documentElement.classList.add("contact-success-open");

  const dialog = overlay.querySelector(".contact-success-dialog");
  dialog?.focus({ preventScroll: true });
}

function setSubmitting(submitBtn, isSubmitting) {
  if (!submitBtn) return;
  submitBtn.disabled = isSubmitting;
  submitBtn.classList.toggle("is-loading", isSubmitting);
  const label = submitBtn.querySelector(".contact-form__submit-label");
  if (label) label.textContent = isSubmitting ? "Sending…" : "Send enquiry";
}

function validateEnquiryForm(form, feedbackEl) {
  const invalid = form.querySelector(":invalid");
  if (invalid) {
    invalid.focus({ preventScroll: false });
    showFormFeedback(
      feedbackEl,
      "error",
      `<p class="contact-form__error-text"><i class="fas fa-circle-exclamation" aria-hidden="true"></i> Please fill in all required fields — including both travel dates, safari type, group size, name, and email.</p>`
    );
    return false;
  }

  const arrival = form.querySelector('[name="arrival"]')?.value?.trim();
  const departure = form.querySelector('[name="departure"]')?.value?.trim();
  if (arrival && departure && arrival > departure) {
    showFormFeedback(
      feedbackEl,
      "error",
      `<p class="contact-form__error-text"><i class="fas fa-circle-exclamation" aria-hidden="true"></i> Departure date must be on or after your arrival date.</p>`
    );
    return false;
  }

  return true;
}

export function initContactForm() {
  const form = document.querySelector("#safari-enquiry-form");
  if (!form) return;

  const feedbackEl = document.querySelector("#contact-form-feedback");
  const submitBtn = document.querySelector("#contact-form-submit");

  initContactDatePickers(form);
  bindSuccessOverlay(ensureSuccessOverlay(), form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateEnquiryForm(form, feedbackEl)) return;

    feedbackEl?.setAttribute("hidden", "");
    feedbackEl?.classList.remove("contact-form__feedback--error");

    const data = new FormData(form);
    const payload = {
      arrival: String(data.get("arrival") || ""),
      departure: String(data.get("departure") || ""),
      name: String(data.get("name") || ""),
      email: String(data.get("email") || ""),
      phone: String(data.get("phone") || ""),
      safariType: String(data.get("safariType") || ""),
      groupSize: String(data.get("groupSize") || ""),
      message: String(data.get("message") || ""),
    };

    setSubmitting(submitBtn, true);

    try {
      await submitSafariEnquiry(payload);
      showFormSuccess(form);
    } catch (error) {
      showFormFeedback(
        feedbackEl,
        "error",
        `<p class="contact-form__error-text"><i class="fas fa-circle-exclamation" aria-hidden="true"></i> ${escapeHtml(error.message || "Could not send enquiry.")}</p>`
      );
    } finally {
      setSubmitting(submitBtn, false);
    }
  });
}
