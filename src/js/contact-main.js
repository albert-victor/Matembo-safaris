import { renderSiteNav } from "./render-site-nav.js";
import { initSiteNav } from "./site-nav.js";
import "flatpickr/dist/flatpickr.min.css";
import "../styles/contact-flatpickr.css";
import { renderContactPage, initContactForm } from "./render-contact-page.js";
import { renderSiteFooter } from "./render-home.js";
import { renderWhatsAppFloat } from "./render-home-sections.js";
import { initScrollReveal } from "./scroll-reveal.js";

function init() {
  try {
    renderSiteNav();
    renderContactPage();
    document.querySelector("#contact-page-root")?.classList.add("contact-page--ready");
    renderSiteFooter();
    renderWhatsAppFloat();
    initContactForm();
    initSiteNav();
  } catch (error) {
    console.error("Contact page init failed:", error);
  } finally {
    initScrollReveal();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
