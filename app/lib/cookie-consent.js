"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CookieConsentContext = createContext(null);

// v2: the banner now names Google Analytics. An "accepted" from the old banner, which said there was
// no analytics yet, isn't informed consent to it, so those visitors are asked once more. An old
// "rejected" still stands.
const STORAGE_KEY = "kazi-cookie-consent-v2";
const LEGACY_KEY = "kazi-cookie-consent";

export function CookieConsentProvider({ children }) {
  // null = no choice recorded yet (banner shows once hydrated); "accepted" | "rejected"
  // once the visitor has picked one. Starts null on both the server-prerendered pass and
  // the client's initial hydration pass so they match, then reads the real value once
  // mounted — same pattern as cart-context's hydration flag.
  const [consent, setConsent] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    try {
      const legacy = localStorage.getItem(LEGACY_KEY) === "rejected" ? "rejected" : null;
      const stored = localStorage.getItem(STORAGE_KEY) ?? legacy;
      // Post-mount read for the same reason as cart-context: no localStorage at prerender time.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored === "accepted" || stored === "rejected") setConsent(stored);
    } catch {
      // storage unavailable (private browsing) — banner just shows every visit
    }
    setHydrated(true);
  }, []);

  function record(choice) {
    setConsent(choice);
    setReopened(false);
    // Set before first paint by app/layout.js while the bar was still to be answered.
    document.documentElement.classList.remove("needs-consent");
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // storage unavailable — choice won't survive a reload, banner will show again
    }
  }

  const value = useMemo(
    () => ({
      consent,
      bannerVisible: hydrated && (consent === null || reopened),
      accept: () => record("accepted"),
      reject: () => record("rejected"),
      reopen: () => setReopened(true),
    }),
    [consent, hydrated, reopened],
  );

  return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) throw new Error("useCookieConsent must be used within a CookieConsentProvider");
  return ctx;
}
