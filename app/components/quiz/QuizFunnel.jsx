"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, WhatsappLogo } from "@phosphor-icons/react";
import { trackQuizComplete } from "@/lib/analytics";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { submitLead } from "@/lib/dashboard-orders";
import { SITE_EMAIL, SITE_PHONE_DIGITS } from "@/lib/site";
import { QUIZ_ID } from "@/supabase/functions/_shared/quiz/definition";
import { BODY, BUTTON_PRIMARY, BUTTON_SECONDARY, CONTAINER, H3, SMALL } from "@/components/merch/styles";

// The merch quiz at /quiz. Each step's copy comes from quiz_start, which also decides which
// version of a step under test this visitor sees; every view and answer is recorded so the
// quiz-optimizer can tell which version keeps more people going (docs/quiz.md).

const inputClass =
  "w-full rounded-sm border border-pine/15 bg-bone px-3.5 py-3 font-body text-base text-pine transition-colors focus:border-pine focus:outline-none sm:text-sm";
const labelClass = "font-body text-xs font-semibold tracking-[0.04em] text-pine-soft uppercase";
const optionalClass = "font-normal tracking-normal text-pine-soft normal-case";
const CONTEXT_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
const WHATSAPP_URL = `https://wa.me/${SITE_PHONE_DIGITS}?text=${encodeURIComponent("Hi Kazi, I just did the merch quiz and would like to talk about a run.")}`;

function visitContext() {
  const params = new URLSearchParams(window.location.search);
  const context = {};
  for (const key of CONTEXT_KEYS) if (params.get(key)) context[key] = params.get(key);
  if (document.referrer && !document.referrer.startsWith(window.location.origin)) context.referrer = document.referrer;
  return context;
}

export function QuizFunnel() {
  const [phase, setPhase] = useState("intro");
  const [steps, setSteps] = useState([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [contact, setContact] = useState({ name: "", company: "", email: "" });
  const [emailError, setEmailError] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const session = useRef(null);
  // Views and answers must reach the database in order (quiz_track refuses a step whose
  // previous step wasn't answered), so each call waits for the one before it.
  const queue = useRef(Promise.resolve());
  const heading = useRef(null);

  function track(step, kind, value) {
    const call = queue.current.then(async () => {
      const { error } = await supabase.rpc("quiz_track", { p_session: session.current, p_step: step, p_kind: kind, p_value: value ?? null });
      if (error) console.error("Quiz tracking failed", error);
    });
    queue.current = call;
    return call;
  }

  function show(i) {
    setIndex(i);
    track(steps[i]?.step ?? i + 1, "view");
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function start() {
    if (!isSupabaseConfigured) {
      setPhase("unavailable");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("quiz_start", { p_quiz: QUIZ_ID, p_context: visitContext() });
    setBusy(false);
    if (error || !data?.steps?.length) {
      console.error("Quiz failed to start", error);
      setPhase("unavailable");
      return;
    }
    session.current = data.session_id;
    setSteps(data.steps);
    setPhase("steps");
    setIndex(0);
    track(data.steps[0].step, "view");
    requestAnimationFrame(() => heading.current?.focus());
  }

  function choose(value) {
    const current = steps[index];
    setAnswers((prev) => ({ ...prev, [current.step]: value }));
    track(current.step, "answer", value);
    show(index + 1);
  }

  async function finish(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) {
      setEmailError("Enter a valid email");
      return;
    }
    setEmailError("");
    setBusy(true);
    await queue.current;
    const { data, error } = await supabase.rpc("quiz_finish", {
      p_session: session.current,
      p_email: contact.email.trim(),
      p_name: contact.name.trim() || null,
      p_company: contact.company.trim() || null,
    });
    setBusy(false);
    if (error) {
      console.error("Quiz failed to finish", error);
      setPhase("unavailable");
      return;
    }
    trackQuizComplete(data.result);
    // also to the dashboard's Leads page, with the answers in words; the visitor's result does not wait for it
    const picked = steps
      .filter((s) => answers[s.step])
      .map((s) => `${s.content.question} ${s.content.options.find((o) => o.value === answers[s.step])?.label ?? answers[s.step]}`);
    submitLead({
      source: "quiz",
      contact: { name: contact.name.trim(), email: contact.email.trim(), company: contact.company.trim() },
      summary: "Merch quiz",
      message: `Merch quiz.\n${picked.join("\n")}`,
      page: window.location.pathname,
    });
    setResult(data.result);
    setPhase("result");
  }

  return (
    <section aria-labelledby="quiz-title" className="bg-paper pb-24 pt-10 md:pb-32 md:pt-16">
      <div className={`${CONTAINER} max-w-[44rem]`}>
        {phase === "intro" && (
          <div>
            <h1 id="quiz-title" className="m-0 text-balance font-display text-[clamp(2.5rem,5.5vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.02em] text-pine">
              See if Kazi fits your next merch run
            </h1>
            <p className={`${BODY} m-0 mt-6 text-pretty`}>
              Four questions and your email. Depending on your answers we&rsquo;ll set up a call or send our spec sheets.
            </p>
            <button type="button" onClick={start} disabled={busy} aria-busy={busy || undefined} className={`${BUTTON_PRIMARY} mt-8`}>
              Start the quiz
              <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>
        )}

        {phase === "steps" && steps[index] && (
          <QuizStep
            key={steps[index].variant_id}
            step={steps[index]}
            number={index + 1}
            total={steps.length}
            selected={answers[steps[index].step]}
            headingRef={heading}
            onChoose={choose}
            onBack={index > 0 ? () => setIndex(index - 1) : null}
          >
            {steps[index].content.options.length === 0 && (
              <form onSubmit={finish} noValidate className="mt-8 flex flex-col gap-6">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="quiz-name" className={labelClass}>
                      Name <span className={optionalClass}>(optional)</span>
                    </label>
                    <input id="quiz-name" type="text" autoComplete="name" className={inputClass} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="quiz-company" className={labelClass}>
                      Brand or company <span className={optionalClass}>(optional)</span>
                    </label>
                    <input id="quiz-company" type="text" autoComplete="organization" className={inputClass} value={contact.company} onChange={(e) => setContact({ ...contact, company: e.target.value })} />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="quiz-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="quiz-email"
                    type="email"
                    autoComplete="email"
                    className={inputClass}
                    value={contact.email}
                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? "quiz-email-error" : undefined}
                  />
                  {emailError && (
                    <p id="quiz-email-error" className="m-0 font-body text-xs text-red-700">
                      {emailError}
                    </p>
                  )}
                </div>
                <div>
                  <button type="submit" disabled={busy} aria-busy={busy || undefined} className={BUTTON_PRIMARY}>
                    See my result
                    <ArrowRight size={18} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </QuizStep>
        )}

        {phase === "result" && <QuizResult result={result} name={contact.name.trim().split(" ")[0]} email={contact.email.trim()} />}

        {phase === "unavailable" && (
          <div role="status">
            <h1 id="quiz-title" className={H3}>
              The quiz isn&rsquo;t working right now
            </h1>
            <p className={`${SMALL} m-0 mt-3`}>
              Email{" "}
              <a href={`mailto:${SITE_EMAIL}`} className="text-pine underline underline-offset-2">
                {SITE_EMAIL}
              </a>{" "}
              with what you&rsquo;re making and how many, and we&rsquo;ll reply within a working day.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function QuizStep({ step, number, total, selected, headingRef, onChoose, onBack, children }) {
  const { question, hint, layout, options } = step.content;
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="m-0 font-body text-sm text-pine-soft">
          Step {number} of {total}
        </p>
        {onBack && (
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 font-body text-sm text-pine-soft hover:text-pine">
            <ArrowLeft size={14} aria-hidden="true" />
            Back
          </button>
        )}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-pine/10" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={number - 1} aria-label="Quiz progress">
        <div className="h-full rounded-full bg-moss transition-[width] duration-300" style={{ width: `${((number - 1) / total) * 100}%` }} />
      </div>

      <h1 id="quiz-title" ref={headingRef} tabIndex={-1} className="m-0 mt-10 text-balance font-display text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.08] tracking-[-0.02em] text-pine focus:outline-none">
        {question}
      </h1>
      {hint && <p className={`${SMALL} m-0 mt-3`}>{hint}</p>}

      {options.length > 0 && (
        <ul className={`m-0 mt-8 grid list-none gap-3 p-0 ${layout === "grid" ? "grid-cols-2" : "grid-cols-1"}`}>
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                onClick={() => onChoose(option.value)}
                aria-pressed={selected === option.value}
                className={`flex w-full items-center rounded-[1rem] border px-5 text-left font-body text-[1.0625rem] leading-snug transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-moss/50 ${
                  layout === "grid" ? "min-h-[5.5rem] justify-center text-center" : "min-h-[3.75rem]"
                } ${selected === option.value ? "border-pine bg-pine text-bone" : "border-pine/15 bg-bone text-pine hover:border-pine/40"}`}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}

function QuizResult({ result, name, email }) {
  if (result === "call") {
    return (
      <div role="status">
        <h1 id="quiz-title" className="m-0 text-balance font-display text-[clamp(2.25rem,4.5vw,3.5rem)] font-normal leading-[1.05] tracking-[-0.02em] text-pine">
          {name ? `${name}, let's talk about your run` : "Let's talk about your run"}
        </h1>
        <p className={`${BODY} m-0 mt-6 text-pretty`}>
          Your quantity and timing fit how we work. We&rsquo;ll email {email} within a working day to set up a call, or you can message us now.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener" className={BUTTON_PRIMARY}>
            <WhatsappLogo size={18} weight="bold" aria-hidden="true" />
            Message us on WhatsApp
          </a>
          <Link href="/collections" className={BUTTON_SECONDARY}>
            Browse the styles
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div role="status">
      <h1 id="quiz-title" className="m-0 text-balance font-display text-[clamp(2.25rem,4.5vw,3.5rem)] font-normal leading-[1.05] tracking-[-0.02em] text-pine">
        {name ? `Thanks, ${name}` : "Thanks"}
      </h1>
      <p className={`${BODY} m-0 mt-6 text-pretty`}>
        Every style comes with a spec sheet and size chart, and runs start at 100 pieces per style. When you&rsquo;re ready to plan one, request a quote or email{" "}
        <a href={`mailto:${SITE_EMAIL}`} className="text-pine underline underline-offset-2">
          {SITE_EMAIL}
        </a>
        .
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/collections" className={BUTTON_PRIMARY}>
          Spec sheets and size charts
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </Link>
        <Link href="/quote" className={BUTTON_SECONDARY}>
          Request a quote
        </Link>
      </div>
    </div>
  );
}
