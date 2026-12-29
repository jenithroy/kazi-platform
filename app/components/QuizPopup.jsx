"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trackPopup, trackQuoteSent } from "@/lib/analytics";
import { newOrderKey, submitWithMirror } from "@/lib/dashboard-orders";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { SITE_EMAIL } from "@/lib/site";

// The welcome quiz: one question, then an email, then a next step picked by the answer. It behaves like the popup on
// blanksbypinkk.com (PromoPopup in that repo): it opens 4 seconds after a page load, only the cross closes it (not
// the backdrop, not Escape), it comes back on later visits until an email has been sent, and it stays away once the
// visitor is on the way to ordering. The longer merch quiz is a page of its own (/quiz, docs/quiz.md).
const DELAY_MS = 4000;
// Set once an email has been sent; closing the popup without one does not count.
const DONE = "kazi-quiz-done";
// A click on any of these, or typing in a form, means the visitor is on the way to ordering.
const SHOPPING =
  'a[href^="/products"], a[href^="/quote"], a[href^="/atelier"], a[href^="/create"], a[href$="#quote"], [data-shopping]';
// Pages that are a form, a tool or legal text: no popup there.
const QUIET = ["/quiz", "/quote", "/atelier", "/digitizer", "/create", "/account", "/unsubscribe", "/privacy-policy", "/terms", "/cookies", "/accessibility"];

// The email step, the same whatever was answered. Whoever replies owes what `offer` says (it is copied into the lead),
// so only promise what Kazi does.
const ASK = {
  pitch: "Start with 100, not 1,000",
  offer: "Leave your email. Within 24 hours we'll show you how to get from a first sample to your first 100.",
  send: "Show me how",
};

// The kinds of visitor the site is for, and the step each is shown after leaving an email.
const ANSWERS = [
  {
    label: "I'm starting a clothing brand",
    title: "Pick your first blank",
    line: "Thirty styles, all from 100 pieces.",
    cta: "Browse the blanks",
    href: "/collections",
  },
  {
    label: "I have a brand and need a maker",
    title: "Have your tech pack?",
    line: "Add it to the quote form now and skip a step.",
    cta: "Request a quote",
    href: "/quote",
  },
  {
    label: "I want merch for my audience",
    title: "See how a drop works",
    line: "From your brief to a sample to the finished run.",
    cta: "See Kazi Merch",
    href: "/merch",
  },
  {
    label: "Just looking around",
    title: "Try it in 3D",
    line: "Put your logo on a garment. Free, with no sign-up.",
    cta: "Open the Atelier",
    href: "/atelier",
  },
];

// Set once the visitor starts ordering, so the popup does not interrupt them for the rest of this visit.
let shopping = false;

export function QuizPopup() {
  const path = usePathname()?.replace(/\/+$/, "") || "/";
  const quiet = QUIET.some((page) => path === page || path.startsWith(`${page}/`));
  return quiet ? null : <Popup />;
}

function Popup() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("quiz"); // then "email", then "next"
  const [answer, setAnswer] = useState(null);
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const dialog = useRef(null);
  const orderKey = useRef(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(DONE)) return;
    } catch {
      // Without storage the popup shows on every load.
    }
    if (shopping) return;

    let timer;
    const stop = () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("focusin", onFocus, true);
    };
    const leave = () => {
      shopping = true;
      stop();
    };
    const onClick = (event) => {
      if (event.target.closest?.(SHOPPING)) leave();
    };
    const onFocus = (event) => {
      if (event.target.closest?.("form")) leave();
    };
    timer = setTimeout(() => {
      stop();
      setOpen(true);
      trackPopup("popup_shown");
    }, DELAY_MS);
    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocus, true);
    return stop;
  }, []);

  useEffect(() => {
    if (open) dialog.current?.focus();
  }, [open]);

  // The same two places the quote forms write to: the dashboard and the site's own `quotes` table.
  async function save() {
    const id = (orderKey.current ||= newOrderKey());
    const page = window.location.pathname;
    const message = `Popup quiz. Visitor picked: "${answer.label}". We told them: "${ASK.offer}" Page: ${page}`;
    const order = {
      v: 1,
      key: id,
      kind: "quote",
      contact: { name: "Quiz visitor", email: email.trim() },
      // The popup asks for no quantity; the dashboard needs a number of at least 1.
      items: [{ garment: "other", label: "Popup quiz lead (no quantity asked)", qty: 1 }],
      message,
      source: { page },
    };

    async function toSiteDatabase() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase.from("quotes").insert({
        id,
        customer_id: user?.id ?? null,
        contact_name: "Quiz visitor",
        contact_email: email.trim(),
        product_type: "Popup quiz",
        quantity: 0,
        details: message,
      });
      // 23505 (the id is taken): an earlier attempt stored it.
      if (error && error.code !== "23505") throw error;
      return true;
    }

    try {
      const sent = await submitWithMirror(order, isSupabaseConfigured ? toSiteDatabase : null);
      if (!sent.stored) console.error("Popup quiz email not stored", sent.mirror?.error || sent.dashboard);
      return sent.stored;
    } catch (error) {
      console.error("Popup quiz email not stored", error);
      return false;
    }
  }

  async function send(event) {
    event.preventDefault();
    // Only that an address was entered; neither it nor the answer goes to the statistics.
    trackPopup("popup_email_entered");
    setBusy(true);
    // A filled hidden field is a bot: show the next step and store nothing.
    const stored = hp ? false : await save();
    if (stored) trackQuoteSent("popup");
    setSaved(stored);
    setStep("next");
    try {
      localStorage.setItem(DONE, "1");
    } catch {
      // Without storage it shows again next time.
    }
    setBusy(false);
  }

  if (!open) return null;

  return (
    // A sheet from the bottom on phones, a centred box on wider screens. The backdrop has no click handler on purpose.
    <div className="fixed inset-0 z-[66] flex items-end justify-center bg-black/40 md:items-center md:p-5">
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-popup-title"
        data-lenis-prevent
        className="relative flex max-h-[90svh] w-full flex-col gap-6 overflow-y-auto rounded-t-lg bg-bone px-6 pb-6 pt-10 font-body text-pine outline-none md:w-[400px] md:rounded-lg md:px-8 md:pb-8"
      >
        <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="absolute right-4 top-3 text-xl leading-none text-pine-soft hover:text-pine">
          ×
        </button>

        {step === "quiz" && (
          <>
            <div className="flex flex-col gap-2 text-center">
              <h2 id="quiz-popup-title" className="m-0 text-balance font-display text-2xl font-normal leading-tight">
                Your label, made in Nepal
              </h2>
              <p className="m-0 text-sm text-pine-soft">One quick question. Which sounds like you?</p>
            </div>
            <div className="flex flex-col gap-2">
              {ANSWERS.map((option) => (
                <button
                  key={option.href}
                  type="button"
                  onClick={() => {
                    setAnswer(option);
                    setStep("email");
                  }}
                  className="h-12 rounded-md border border-pine/15 text-sm transition-colors hover:border-pine hover:bg-pine hover:text-bone"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}

        {step === "email" && (
          <>
            <div className="flex flex-col gap-2 text-center">
              <h2 id="quiz-popup-title" className="m-0 font-display text-2xl font-normal leading-tight">
                {ASK.pitch}
              </h2>
              <p className="m-0 text-balance text-sm text-pine-soft">{ASK.offer}</p>
            </div>
            <form onSubmit={send} className="flex flex-col gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                aria-label="Email address"
                autoComplete="email"
                className="h-12 rounded-md border border-pine/15 bg-white px-3 text-base placeholder:text-pine-soft/70 focus:border-pine sm:text-sm"
              />
              <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
              <button type="submit" disabled={busy} className="btn-solid h-12 rounded-md text-sm font-semibold text-bone disabled:opacity-40">
                {busy ? "Sending…" : ASK.send}
              </button>
              <p className="m-0 text-center text-xs text-pine-soft">
                <Link href="/privacy-policy" className="underline underline-offset-2">
                  Privacy Policy
                </Link>
              </p>
            </form>
          </>
        )}

        {step === "next" && (
          <>
            <div className="flex flex-col gap-2 text-center">
              <h2 id="quiz-popup-title" className="m-0 text-balance font-display text-3xl font-normal leading-tight">
                {answer.title}
              </h2>
              <p className="m-0 text-sm text-pine-soft">{answer.line}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href={answer.href} onClick={() => setOpen(false)} className="btn-solid flex h-12 items-center justify-center rounded-md text-sm font-semibold text-bone">
                {answer.cta}
              </Link>
              <p className="m-0 text-center text-xs text-pine-soft" role="status">
                {saved
                  ? `We’ll reply to ${email.trim()} within 24 hours.`
                  : `We could not save your email. Write to ${SITE_EMAIL} instead.`}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
