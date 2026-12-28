"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useCookieConsent } from "@/lib/cookie-consent";
import {
  GOOGLE_TAG_ID,
  clearAnalyticsCookies,
  isTrackedPath,
  setAnalyticsDisabled,
} from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";

// Only the live domain is measured, so local dev and Cloudflare preview deploys don't skew the data.
const LIVE_HOST = new URL(SITE_URL).hostname;

// Loads Google Analytics once the visitor has chosen "Accept All", and not before. Client-side
// navigations are counted by GA4's own "page changes based on browser history events" setting (on
// by default), so page views must not also be sent from here or they'd count twice.
export function GoogleAnalytics() {
  const pathname = usePathname();
  const { consent } = useCookieConsent();
  const accepted = consent === "accepted";
  const tracked = isTrackedPath(pathname);

  useEffect(() => {
    // Covers a script that's already on the page: consent withdrawn, or moved to an untracked page.
    setAnalyticsDisabled(!accepted || !tracked);
    if (consent === "rejected") clearAnalyticsCookies();
  }, [accepted, consent, tracked]);

  // `accepted` is only ever true after mount, so `window` is safe to read past this point.
  if (!accepted || !tracked) return null;
  if (window.location.hostname.replace(/^www\./, "") !== LIVE_HOST) return null;

  // "Accept All" covers analytics only (see the Cookie Policy), so ad uses are denied to the tag.
  return (
    <>
      <Script id="google-analytics-init">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false });
gtag('js', new Date());`}
      </Script>
      <Script id="google-analytics" src={`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`} />
    </>
  );
}
