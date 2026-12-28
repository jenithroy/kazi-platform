import Link from "next/link";
import { CaretUp, FacebookLogo, InstagramLogo, LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import {
  SITE_FACEBOOK_URL,
  SITE_INSTAGRAM_URL,
  SITE_LINKEDIN_URL,
  SITE_PHONE,
  SITE_PHONE_DIGITS,
} from "@/lib/site";

const EXPLORE_LINKS = [
  { href: "/atelier", label: "Design" },
  { href: "/create", label: "Create by Design" },
  { href: "/collections", label: "Collections" },
  { href: "/heritage", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/digitizer", label: "Embroidery Digitizer" },
  { href: "/merch", label: "Merch" },
  { href: "/video-editing", label: "Video Editing" },
  { href: "/stories", label: "Stories" },
  { href: "/lookbook", label: "Lookbook" },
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
  "w-fit border-b border-transparent font-body text-[0.95rem] text-bone/80 transition-all duration-200 hover:border-bone/50 hover:text-bone";

function ColumnHeading({ children }) {
  return (
    <span className="mb-1 flex items-center gap-2 font-body text-[0.78rem] font-semibold uppercase tracking-[0.12em] text-bone/60">
      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-moss" />
      {children}
    </span>
  );
}

export function Footer() {
  return (
    <footer data-nav-theme="dark" className="bg-pine py-14 pb-8 md:py-20">
      <div className="mx-auto max-w-[1440px] px-6 md:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-bone/10 pb-10 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10 md:pb-14">
          <div className="flex flex-col gap-5">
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
          </div>

          <nav aria-label="Footer" className="flex flex-col gap-3.5">
            <ColumnHeading>Explore</ColumnHeading>
            {EXPLORE_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-col gap-3.5">
            <ColumnHeading>Contact</ColumnHeading>
            <a href="mailto:hello@kazimanufacturing.com" className={linkClass}>
              hello@kazimanufacturing.com
            </a>
            <a href={`tel:+${SITE_PHONE_DIGITS}`} className={linkClass}>
              {SITE_PHONE}
            </a>
            <div className="-ml-[9px] flex items-center pt-1">
              {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-bone/80 transition-colors duration-200 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bone"
                >
                  <Icon size={22} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3.5">
            <ColumnHeading>Location</ColumnHeading>
            <address className="font-body text-[0.95rem] not-italic leading-[1.5] text-bone/60">
              Kathmandu, Nepal
            </address>
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between md:pt-7">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
            <span className="font-body text-[0.82rem] text-bone/60">© 2026 Kazi Manufacturing. All rights reserved.</span>
            <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {LEGAL_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="font-body text-[0.82rem] text-bone/60 underline-offset-2 transition-colors hover:text-bone hover:underline"
                >
                  {link.label}
                </Link>
              ))}
              <CookieSettingsButton className="cursor-pointer font-body text-[0.82rem] text-bone/60 underline-offset-2 transition-colors hover:text-bone hover:underline" />
            </nav>
          </div>

          <a
            href="#top"
            className="group inline-flex items-center gap-1 font-body text-[0.82rem] text-bone/60 transition-colors hover:text-bone"
          >
            Back to top
            <CaretUp size={12} weight="bold" className="transition-transform duration-200 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
