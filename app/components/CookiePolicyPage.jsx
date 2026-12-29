import { LegalPageLayout } from "@/components/LegalPageLayout";

// DRAFT — describes what the code does: Google Analytics (components/GoogleAnalytics.jsx) loads only
// after "Accept All"; everything else listed is strictly necessary. If ads or any other
// third-party script are added later, this page needs revisiting.
const LAST_UPDATED = "29 December 2026";

const INTRO =
  "Kazi Manufacturing uses Google Analytics cookies only if you agree to them, and doesn't run advertising cookies. This page lists exactly what this site stores in your browser and why, and what the cookie banner's choice does.";

const SECTIONS = [
  {
    heading: "Strictly necessary storage",
    body: [
      {
        type: "list",
        items: [
          "Sign-in session — set when you log in, so you stay signed in as you move around the site. Strictly necessary; removed when you log out or your session expires.",
          "Shopping bag — the items you've added, so your bag survives a page refresh or a return visit. Strictly necessary for the bag feature to work; stored only in your browser.",
          "Atelier design handoff — when you move from designing a garment in the Atelier to the quote form, your in-progress design is held briefly in your browser so it carries across. Cleared automatically once used.",
          "Cookie banner choice — whether you picked \"Accept All\" or \"Necessary Only\" on the cookie banner, so we don't ask again on your next visit. Strictly necessary for the banner itself to work.",
          "Welcome popup — once you've sent your email in it, we note that in your browser so it doesn't appear again.",
        ],
      },
      "None of this requires your consent under UK PECR, because it's all necessary for features you've actively chosen to use — none of it is used to track you across sites or build an advertising profile.",
    ],
  },
  {
    heading: "Analytics cookies (only if you accept)",
    body: [
      "If you choose \"Accept All\", we load Google Analytics to understand how the site is used, such as which pages are visited, roughly where visitors are, what device they use, how they found us and whether a quote request was sent (never what you wrote in it). It doesn't load at all unless you accept. We don't use it for advertising, and it doesn't run on account pages.",
      {
        type: "list",
        items: [
          "_ga — tells one visitor's browser apart from another's, using a random ID. Lasts up to 2 years.",
          "_ga_ followed by an ID — keeps track of the current visit. Lasts up to 2 years.",
        ],
      },
      "Google processes this data on our behalf, and may do so outside the UK. See our Privacy Policy for more.",
    ],
  },
  {
    heading: "Third-party requests",
    body: [
      "The Atelier design tool loads a webfont from Fontshare (api.fontshare.com) so it can be used for text on your garment, which means your browser makes a direct request to Fontshare's servers to fetch that font. Fontshare may see your IP address as part of serving that request, under their own privacy policy — we don't control this and don't receive any data from it.",
    ],
  },
  {
    heading: "The cookie banner",
    body: [
      "You'll see a banner on your first visit asking you to accept all cookies or continue with necessary-only. \"Necessary Only\" means Google Analytics never loads. You can change your mind at any time using \"Cookie settings\" at the bottom of the page; if you withdraw your consent, we stop measuring and delete the Google Analytics cookies from your browser.",
    ],
  },
  {
    heading: "Questions",
    body: ["Email hello@kazimanufacturing.com if you have questions about this page."],
  },
];

export function CookiePolicyPage() {
  return (
    <LegalPageLayout title="Cookie Policy" lastUpdated={LAST_UPDATED} intro={INTRO} sections={SECTIONS} />
  );
}
