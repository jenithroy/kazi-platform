// The Google tag the site loads. Both IDs are public (visible in the page source of any site using
// them), so they live here rather than in env vars.
export const GOOGLE_TAG_ID = "GTM-TXCDPHSP";
// The Google Analytics 4 property that tag reports to. The tag already carries it, so it must not be
// configured again on the page (visits would count twice); it's here for the off switch below.
const GA_MEASUREMENT_ID = "G-MF66NY96HR";

// Signed-in, staff and one-off-link pages: never measured, so their URLs don't reach Google.
const UNTRACKED = ["/admin", "/account", "/unsubscribe"];

export function isTrackedPath(pathname) {
  return !UNTRACKED.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
}

/** Google's documented off switch: while true, a loaded Google tag sends nothing and sets no cookies. */
export function setAnalyticsDisabled(disabled) {
  window[`ga-disable-${GA_MEASUREMENT_ID}`] = disabled;
}

/**
 * Counts a finished merch quiz. `result` is the outcome quiz_finish returned, never anything the
 * visitor typed. Does nothing unless the visitor accepted analytics (only then is `gtag` on the page).
 */
export function trackQuizComplete(result) {
  try {
    window.gtag?.("event", "quiz_complete", { quiz_result: result });
  } catch {
    // analytics must never stop a visitor seeing their result
  }
}

/** Removes the _ga cookies when a visitor withdraws consent. */
export function clearAnalyticsCookies() {
  const host = window.location.hostname.replace(/^www\./, "");
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${host}`;
  }
}

/** A step of the welcome popup (components/QuizPopup.jsx). Never pass the answer or the address. */
export function trackPopup(event) {
  try {
    window.gtag?.("event", event);
  } catch {
    // analytics must never break the popup
  }
}

/**
 * Counts a quote request as GA4's recommended "generate_lead" event. Call it only once the request is
 * stored. `form` says which form it came from; never pass anything the visitor typed. Does nothing
 * unless the visitor accepted analytics (that's when the tag, and so `gtag`, is on the page).
 */
export function trackQuoteSent(form) {
  try {
    window.gtag?.("event", "generate_lead", { quote_form: form });
  } catch {
    // analytics must never turn a sent request into an error
  }
}
