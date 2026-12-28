"use client";

import { useCookieConsent } from "@/lib/cookie-consent";

/** Reopens the cookie banner, so a choice can be changed as easily as it was made. */
export function CookieSettingsButton({ className }) {
  const { reopen } = useCookieConsent();
  return (
    <button type="button" onClick={reopen} className={className}>
      Cookie settings
    </button>
  );
}
