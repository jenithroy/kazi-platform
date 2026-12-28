"use client";

import { useEffect, useRef, useState } from "react";
import { trackQuoteSent } from "@/lib/analytics";
import { readQuoteDesigns, clearQuoteDesigns, describeQuoteDesigns } from "@/lib/quote-handoff";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { LIMITS, clampQty, clip, mailtoUrl, newOrderKey, retryOutbox, submitWithMirror, whatsappUrl } from "@/lib/dashboard-orders";
import { Reveal } from "@/components/Reveal";

const GARMENT_CATEGORIES = ["Knitwear", "Outerwear", "Denim", "Accessories", "Footwear", "Other"];

const ORDER_VOLUMES = ["Under 500 units", "500–2,000 units", "2,000–10,000 units", "10,000+ units", "Other"];

// quotes.quantity is an integer — approximate ranges resolve to their lower bound, same
// convention QuotePage.jsx uses for its own quantity ranges.
const ORDER_VOLUME_FLOOR = {
  "Under 500 units": 250,
  "500–2,000 units": 500,
  "2,000–10,000 units": 2000,
  "10,000+ units": 10000,
};

const inputClass =
  "rounded-sm border border-pine/15 bg-bone px-3.5 py-3 font-body text-sm text-pine transition-colors focus:border-pine focus:outline-none";
const labelClass = "font-body text-xs font-semibold tracking-[0.04em] text-pine-soft uppercase";
const errorClass = "font-body text-xs text-red-700";

const INITIAL_FORM = {
  name: "",
  company: "",
  email: "",
  phone: "",
  garmentCategory: "",
  garmentCategoryOther: "",
  orderVolume: "",
  orderVolumeOther: "",
  message: "",
};

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Enter your name";
  if (!form.company.trim()) errors.company = "Enter your company name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = "Enter a valid email";
  if (!form.garmentCategory) errors.garmentCategory = "Choose a category";
  if (form.garmentCategory === "Other" && !form.garmentCategoryOther.trim()) {
    errors.garmentCategoryOther = "Tell us your garment category";
  }
  if (!form.orderVolume) errors.orderVolume = "Choose an approximate volume";
  if (form.orderVolume === "Other" && !form.orderVolumeOther.trim()) {
    errors.orderVolumeOther = "Tell us your approximate order volume";
  }
  if (!form.message.trim()) errors.message = "Tell us a little about the project";
  return errors;
}

// Field key -> input id, in on-screen order, so a failed submit can move focus to the first
// field that needs fixing and each error can be tied to its input via aria-describedby.
const FIELD_IDS = {
  name: "qr-name",
  company: "qr-company",
  email: "qr-email",
  garmentCategory: "qr-garment-category",
  garmentCategoryOther: "qr-garment-category-other",
  orderVolume: "qr-order-volume",
  orderVolumeOther: "qr-order-volume-other",
  message: "qr-message",
};

function resolveQuantity(form) {
  if (form.orderVolume === "Other") return parseInt(form.orderVolumeOther.replace(/[^\d]/g, ""), 10) || 0;
  return ORDER_VOLUME_FLOOR[form.orderVolume] ?? 0;
}

export function QuoteRequestSection() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [failedOrder, setFailedOrder] = useState(null); // the request, written for the e-mail / WhatsApp links when nothing could store it
  // One key for this request however many times it is sent (it is the quote's id and the dashboard's `key`): pressing the button again after a
  // failure sends the same request, not a second one.
  const orderKey = useRef(null);

  // Requests an earlier visit could not deliver to the dashboard are sent again, once, quietly.
  useEffect(() => {
    retryOutbox();
  }, []);

  // A visitor who designed something in the Atelier and clicked "Get a Quote" there lands
  // here — carry their saved design(s) into the message field instead of making them
  // describe from scratch what they just built.
  useEffect(() => {
    const designs = readQuoteDesigns();
    if (!designs) return;
    const intro = designs.length === 1 ? "Design from the Atelier:" : "Designs from the Atelier:";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm((f) => ({ ...f, message: `${intro}\n${describeQuoteDesigns(designs)}\n\n` }));
  }, []);

  function field(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function a11yProps(key) {
    return errors[key]
      ? { "aria-invalid": "true", "aria-describedby": `${FIELD_IDS[key]}-error` }
      : {};
  }

  function fieldError(name) {
    if (!errors[name]) return null;
    return (
      <span id={`${FIELD_IDS[name]}-error`} className={errorClass}>
        {errors[name]}
      </span>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstInvalid = Object.keys(FIELD_IDS).find((key) => nextErrors[key]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setFailedOrder(null);

    // The id is made here (not by the database) so it can also be the dashboard's `key`. The insert below asks for nothing back, so row-level
    // security, which lets a logged-out visitor write a quote but not read it, does not get in the way.
    const quoteId = (orderKey.current ||= newOrderKey());
    const category = form.garmentCategory === "Other" ? form.garmentCategoryOther : form.garmentCategory;
    const volume = form.orderVolume === "Other" ? form.orderVolumeOther : form.orderVolume;
    const order = {
      v: 1,
      key: quoteId,
      kind: "quote",
      contact: {
        name: clip(form.name, LIMITS.name),
        email: form.email.trim(),
        ...(form.phone.trim() ? { phone: clip(form.phone, 40) } : {}),
        company: clip(form.company, LIMITS.company),
      },
      items: [{ garment: "other", label: category, qty: clampQty(resolveQuantity(form)) }],
      // the range is turned into one number for the table, so the words go along
      message: clip(`Approx. order volume: ${volume}\n\n${form.message}`, LIMITS.message),
      source: { page: window.location.pathname },
    };

    // The site's own database, exactly as before.
    async function toSiteDatabase() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { error } = await supabase.from("quotes").insert({
        id: quoteId,
        customer_id: user?.id ?? null,
        contact_name: form.name,
        contact_email: form.email,
        contact_phone: form.phone || null,
        company_name: form.company,
        product_type: category,
        quantity: resolveQuantity(form),
        details: form.message,
      });
      // 23505 (the id is taken): an earlier attempt of this very request stored it, which is what we want.
      if (error && error.code !== "23505") throw error;
      return true;
    }

    // Received when either place has it; if only the site's database does, the request stays in the outbox and is sent to the dashboard later.
    let stored = false;
    try {
      const sent = await submitWithMirror(order, isSupabaseConfigured ? toSiteDatabase : null);
      stored = sent.stored;
      // Raw Supabase/network messages aren't meant for visitors — keep them in the console.
      if (!stored) console.error("Quote request failed", sent.mirror?.error || sent.dashboard);
      else if (sent.mirror && !sent.mirror.ok) console.warn("The quote reached the dashboard but not the site's own database", sent.mirror.error);
    } catch (err) {
      console.error("Quote request failed", err);
    }

    if (stored) {
      orderKey.current = null;
      clearQuoteDesigns();
      trackQuoteSent("home");
      setSubmitted(true);
    } else {
      setFailedOrder(order);
      setSubmitError(
        "We couldn't send your request just now. Please try again, or email hello@kazimanufacturing.com.",
      );
    }
    setSubmitting(false);
  }

  return (
    <section id="quote" className="bg-paper py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 md:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16">
        <Reveal
          className="max-w-md lg:sticky"
          style={{ top: "calc(var(--stripe-height) + var(--nav-height) + 2rem)" }}
        >
          <h2 className="m-0 font-display text-3xl leading-[1.2] font-normal text-pine lg:text-[2.75rem]">
            Tell us what you&rsquo;re making.
          </h2>
        </Reveal>

        <Reveal delay={100} className="rounded-sm border border-pine/8 bg-paper-raised p-6 sm:p-10">
          {submitted ? (
            <div role="status" className="py-6">
              <h3 className="m-0 font-display text-2xl text-pine">Thank you — quote request sent.</h3>
              <p className="mt-3 font-body text-base leading-relaxed text-pine-soft">
                We&rsquo;ve got your details. Expect a reply at the email you gave us within 24 hours.
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className={labelClass} htmlFor="qr-name">Name</label>
                  <input id="qr-name" {...a11yProps("name")} className={inputClass} type="text" autoComplete="name" value={form.name} onChange={(e) => field("name", e.target.value)} />
                  {fieldError("name")}
                </div>
                <div className="flex flex-col gap-2">
                  <label className={labelClass} htmlFor="qr-company">Company Name</label>
                  <input id="qr-company" {...a11yProps("company")} className={inputClass} type="text" autoComplete="organization" value={form.company} onChange={(e) => field("company", e.target.value)} />
                  {fieldError("company")}
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className={labelClass} htmlFor="qr-email">Email</label>
                  <input id="qr-email" {...a11yProps("email")} className={inputClass} type="email" autoComplete="email" value={form.email} onChange={(e) => field("email", e.target.value)} />
                  {fieldError("email")}
                </div>
                <div className="flex flex-col gap-2">
                  <label className={labelClass} htmlFor="qr-phone">
                    Phone <span className="font-normal tracking-normal text-pine-soft normal-case">(optional)</span>
                  </label>
                  <input id="qr-phone" className={inputClass} type="tel" autoComplete="tel" value={form.phone} onChange={(e) => field("phone", e.target.value)} />
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className={labelClass} htmlFor="qr-garment-category">Garment Category</label>
                  <select
                    id="qr-garment-category"
                    {...a11yProps("garmentCategory")}
                    className={`${inputClass} appearance-none bg-[image:linear-gradient(45deg,transparent_50%,var(--color-pine-soft)_50%),linear-gradient(135deg,var(--color-pine-soft)_50%,transparent_50%)] bg-[position:calc(100%-20px)_center,calc(100%-14px)_center] bg-[size:6px_6px] bg-no-repeat`}
                    value={form.garmentCategory}
                    onChange={(e) => field("garmentCategory", e.target.value)}
                  >
                    <option value="" disabled>Select a category</option>
                    {GARMENT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  {fieldError("garmentCategory")}
                  {form.garmentCategory === "Other" && (
                    <>
                      <input
                        id="qr-garment-category-other"
                        {...a11yProps("garmentCategoryOther")}
                        className={inputClass}
                        type="text"
                        placeholder="Tell us the category"
                        aria-label="Garment category (other)"
                        value={form.garmentCategoryOther}
                        onChange={(e) => field("garmentCategoryOther", e.target.value)}
                      />
                      {fieldError("garmentCategoryOther")}
                    </>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className={labelClass} htmlFor="qr-order-volume">Approximate Order Volume</label>
                  <select
                    id="qr-order-volume"
                    {...a11yProps("orderVolume")}
                    className={`${inputClass} appearance-none bg-[image:linear-gradient(45deg,transparent_50%,var(--color-pine-soft)_50%),linear-gradient(135deg,var(--color-pine-soft)_50%,transparent_50%)] bg-[position:calc(100%-20px)_center,calc(100%-14px)_center] bg-[size:6px_6px] bg-no-repeat`}
                    value={form.orderVolume}
                    onChange={(e) => field("orderVolume", e.target.value)}
                  >
                    <option value="" disabled>Select a range</option>
                    {ORDER_VOLUMES.map((volume) => (
                      <option key={volume} value={volume}>{volume}</option>
                    ))}
                  </select>
                  {fieldError("orderVolume")}
                  {form.orderVolume === "Other" && (
                    <>
                      <input
                        id="qr-order-volume-other"
                        {...a11yProps("orderVolumeOther")}
                        className={inputClass}
                        type="text"
                        inputMode="numeric"
                        placeholder="Approximate number of units"
                        aria-label="Approximate order volume (other)"
                        value={form.orderVolumeOther}
                        onChange={(e) => field("orderVolumeOther", e.target.value)}
                      />
                      {fieldError("orderVolumeOther")}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className={labelClass} htmlFor="qr-message">Project Details</label>
                <textarea
                  id="qr-message"
                  {...a11yProps("message")}
                  rows={4}
                  className={`${inputClass} min-h-24 resize-y`}
                  value={form.message}
                  onChange={(e) => field("message", e.target.value)}
                />
                {fieldError("message")}
              </div>

              <div className="mt-2 flex flex-col items-start gap-3.5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 items-center rounded-sm btn-solid px-7 font-body text-sm font-semibold text-bone disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? "Sending…" : "Get a Quote"}
                </button>
                <span className="font-body text-sm text-pine-soft">No obligation. We reply within 24 hours.</span>
                {submitError && (
                  <p role="alert" className={errorClass}>
                    {submitError}
                    {failedOrder && (
                      <>
                        {" "}Or send it as a message:{" "}
                        <a href={whatsappUrl(failedOrder)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">WhatsApp</a>
                        {" · "}
                        <a href={mailtoUrl(failedOrder)} className="underline underline-offset-2">E-mail</a>
                      </>
                    )}
                  </p>
                )}
              </div>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
