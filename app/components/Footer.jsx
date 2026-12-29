import Link from "next/link";
import { FacebookLogo, InstagramLogo, LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import {
  SITE_FACEBOOK_URL,
  SITE_INSTAGRAM_URL,
  SITE_LINKEDIN_URL,
  SITE_PHONE,
  SITE_PHONE_DIGITS,
} from "@/lib/site";

const LINK_GROUPS = [
  {
    heading: "Tools",
    links: [
      { href: "/atelier", label: "Design" },
      { href: "/create", label: "Create by Design" },
      { href: "/digitizer", label: "Embroidery Digitizer" },
    ],
  },
  {
    heading: "Products",
    links: [
      { href: "/collections", label: "Collections" },
      { href: "/lookbook", label: "Lookbook" },
      { href: "/merch", label: "Merch" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    heading: "Company",
    links: [
      { href: "/heritage", label: "Services" },
      { href: "/video-editing", label: "Video Editing" },
      { href: "/stories", label: "Stories" },
    ],
  },
];

const LEGAL_LINKS = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/accessibility", label: "Accessibility" },
];

const SOCIAL_LINKS = [
  { href: SITE_INSTAGRAM_URL, label: "Instagram", Icon: InstagramLogo },
  { href: SITE_FACEBOOK_URL, label: "Facebook", Icon: FacebookLogo },
  { href: SITE_LINKEDIN_URL, label: "LinkedIn", Icon: LinkedinLogo },
];

const linkClass =
  "w-fit whitespace-nowrap border-b border-transparent font-body text-[0.9375rem] text-bone/80 transition-colors duration-200 hover:border-bone/50 hover:text-bone";

const smallLinkClass = "font-body text-[0.82rem] text-bone/60 underline-offset-2 transition-colors hover:text-bone hover:underline";

function ColumnHeading({ children }) {
  return <p className="m-0 mb-1 font-body text-xs font-semibold uppercase tracking-[0.14em] text-bone/50">{children}</p>;
}

// The logo, three short columns of links and how to get in touch, over a line of legal links.
export function Footer() {
  return (
    <footer data-nav-theme="dark" className="bg-pine pb-6 pt-12">
      <div className="mx-auto max-w-[1200px] px-6 md:px-8">
        <div className="flex flex-col gap-8 border-b border-bone/10 pb-9 lg:flex-row lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              aria-label="Kazi Manufacturing home"
              className="h-14 w-20 bg-bone"
              style={{
                maskImage: "url(/images/logo/kazi-logo-trimmed.png)",
                WebkitMaskImage: "url(/images/logo/kazi-logo-trimmed.png)",
                maskPosition: "left",
                WebkitMaskPosition: "left",
                maskSize: "contain",
                WebkitMaskSize: "contain",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
              }}
            />
            <address className="font-body text-sm not-italic text-bone/60">Kathmandu, Nepal</address>
            <div className="-ml-2 flex items-center">
              {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-bone/80 transition-colors duration-200 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bone"
                >
                  <Icon size={20} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-7 sm:grid-cols-[repeat(3,auto)] sm:justify-start lg:gap-x-16">
            {LINK_GROUPS.map((group) => (
              <div key={group.heading} className="flex flex-col gap-2.5">
                <ColumnHeading>{group.heading}</ColumnHeading>
                {group.links.map((link) => (
                  <Link key={link.href} href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>

          <div className="flex flex-col gap-2.5">
            <ColumnHeading>Contact</ColumnHeading>
            <a href="mailto:hello@kazimanufacturing.com" className={linkClass}>
              hello@kazimanufacturing.com
            </a>
            <a href={`tel:+${SITE_PHONE_DIGITS}`} className={linkClass}>
              {SITE_PHONE}
            </a>
          </div>
        </div>

        {/* Left-aligned, and kept off the right edge on phones, so the floating WhatsApp button covers none of it at
            the end of the page. */}
        <div className="flex flex-col gap-2 pr-16 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:pr-0">
          <span className="font-body text-[0.82rem] text-bone/60">© 2026 Kazi Manufacturing. All rights reserved.</span>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={smallLinkClass}>
                {link.label}
              </Link>
            ))}
            <CookieSettingsButton className={`cursor-pointer ${smallLinkClass}`} />
          </nav>
        </div>
      </div>
    </footer>
  );
}
