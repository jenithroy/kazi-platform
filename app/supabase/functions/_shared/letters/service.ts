// The letters pipeline against the database: research one letter, write one, save a staff edit,
// send the approved ones. Called by the letters edge function with the service role.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { check, HttpError } from "../outreach/http.ts";
import { lookupCompany } from "./companies-house.js";
import { askJson } from "./llm.ts";
import { research, validatePostcode } from "./research.js";
import { landingUrl, letterProblems } from "./rules.js";
import { addRecipients, checkout, type LetterRecipient } from "./scribeless.ts";
import { writeLetter } from "./write.js";

type Fact = { fact: string; quote: string; url: string };

const LETTER_COLUMNS = "*, prospect:outreach_prospects(id, company, email, website, first_name, last_name, fields)";

async function settings(db: SupabaseClient) {
  const { data } = check(await db.from("letter_settings").select("*").eq("id", true).single());
  return data;
}

async function letterById(db: SupabaseClient, id: string) {
  const { data } = check(await db.from("outreach_letters").select(LETTER_COLUMNS).eq("id", id).maybeSingle());
  if (!data) throw new HttpError(404, "That letter no longer exists.");
  return data;
}

/** Moves a letter on only if nobody else moved it first. */
async function advance(db: SupabaseClient, id: string, from: string[], patch: Record<string, unknown>) {
  const { data } = check(await db.from("outreach_letters").update(patch).eq("id", id).in("status", from).select("id, status"));
  if (!data?.length) throw new HttpError(409, "Someone else changed this letter. Reload and try again.");
  return data[0];
}

export async function researchOne(db: SupabaseClient, id: string) {
  const [cfg, letter] = await Promise.all([settings(db), letterById(db, id)]);
  if (!["new", "failed", "no_facts", "no_address"].includes(letter.status)) {
    throw new HttpError(409, "This letter has already been researched.");
  }
  const prospect = letter.prospect;
  if (!prospect?.website) {
    return advance(db, id, [letter.status], { status: "failed", status_detail: "The prospect has no website." });
  }

  try {
    const companyNumber = String(prospect.fields?.company_number ?? "").trim().toUpperCase();
    const [found, register] = await Promise.all([
      research({ company: prospect.company, website: prospect.website }, { model: cfg.model, ask: askJson }),
      lookupCompany(companyNumber),
    ]);

    let address: Record<string, unknown> | null = found.address ? { ...found.address, source: "website" } : null;
    if (!address && register?.office) {
      const postalCode = await validatePostcode(register.office.postalCode);
      if (postalCode) address = { ...register.office, postalCode, country: "GB", source: "companies_house", url: register.url };
    }
    const fromSite = found.founder ? { ...found.founder, source: "website" } : null;
    const fromRegister = register?.soleDirector ? { ...register.soleDirector, source: "companies_house", url: register.url } : null;
    const fromProspect = prospect.first_name
      ? { firstName: prospect.first_name, lastName: prospect.last_name ?? "", role: "", source: "prospect" }
      : null;
    const recipient = fromSite ?? fromRegister ?? fromProspect;

    const status = register && !register.active ? "inactive" : !found.ok ? "no_facts" : !address ? "no_address" : "researched";
    const detail =
      status === "inactive" ? "Companies House lists the company as not active."
      : status === "no_facts" ? (found.reason === "website could not be read" ? "The website couldn't be read." : "Nothing on the website could be checked word for word.")
      : status === "no_address" ? "No postal address on the website, and none usable on Companies House."
      : null;

    return advance(db, id, [letter.status], {
      status,
      status_detail: detail,
      facts: found.facts ?? [],
      recipient,
      address,
      pages: found.pages ?? [],
      researched_at: new Date().toISOString(),
    });
  } catch (error) {
    await advance(db, id, [letter.status], { status: "failed", status_detail: error instanceof Error ? error.message.slice(0, 300) : "Research failed." });
    throw error;
  }
}

export async function writeOne(db: SupabaseClient, id: string) {
  const [cfg, letter] = await Promise.all([settings(db), letterById(db, id)]);
  if (!["researched", "written", "needs_edit", "rejected"].includes(letter.status)) {
    throw new HttpError(409, "Only a researched letter can be written.");
  }
  if (!cfg.sender_name.trim()) throw new HttpError(400, "Set the sender's name in letter settings first.");

  const sender = { name: cfg.sender_name, company: cfg.sender_company };
  const facts = letter.facts as Fact[];
  const { letter: body, problems } = await writeLetter({
    company: letter.prospect?.company ?? "",
    founder: letter.recipient,
    facts,
    sender,
    model: cfg.model,
    ask: askJson,
  });
  return advance(db, id, [letter.status], {
    body,
    problems,
    status: problems.length ? "needs_edit" : "written",
    landing_url: landingUrl(cfg.landing_url, { slug: letter.slug, campaign: cfg.campaign }),
    written_at: new Date().toISOString(),
    reviewed_by: null,
    reviewed_at: null,
  });
}

export async function editOne(db: SupabaseClient, id: string, body: string) {
  const [cfg, letter] = await Promise.all([settings(db), letterById(db, id)]);
  if (!["written", "needs_edit", "rejected", "approved"].includes(letter.status)) {
    throw new HttpError(409, "This letter can't be edited any more.");
  }
  const text = String(body ?? "").replace(/\r/g, "").trim();
  if (text.length > 2000) throw new HttpError(400, "That letter is too long.");
  const problems = letterProblems(text, { facts: letter.facts, senderName: cfg.sender_name });
  return advance(db, id, [letter.status], {
    body: text,
    problems,
    status: problems.length ? "needs_edit" : "written",
    reviewed_by: null,
    reviewed_at: null,
  });
}

export async function sendApproved(db: SupabaseClient) {
  const cfg = await settings(db);
  const { data: approved } = check(
    await db.from("outreach_letters").select(LETTER_COLUMNS).eq("status", "approved").order("reviewed_at"),
  );
  const letters: (LetterRecipient & { id: string })[] = (approved ?? []).map((l: any) => ({
    id: l.id,
    slug: l.slug,
    company: l.prospect?.company ?? null,
    email: l.prospect?.email ?? null,
    website: l.prospect?.website ?? null,
    recipient: l.recipient,
    address: l.address,
    body: l.body,
    landingUrl: l.landing_url,
  }));

  if (!letters.length) return { mode: cfg.mode, sent: 0, letters: [] };
  const summary = letters.map((l) => ({ company: l.company, postcode: l.address.postalCode, url: l.landingUrl }));
  if (cfg.mode === "dry") return { mode: "dry", sent: 0, letters: summary };
  if (!cfg.scribeless_campaign_id) throw new HttpError(400, "Set the Scribeless campaign ID in letter settings first.");

  const ids = letters.map((l) => l.id);
  const claimed = check(
    await db.from("outreach_letters").update({ status: "queued", queued_at: new Date().toISOString() }).in("id", ids).eq("status", "approved").select("id"),
  ).data?.map((r: { id: string }) => r.id) ?? [];
  const batch = letters.filter((l) => claimed.includes(l.id));

  let created: unknown;
  try {
    created = await addRecipients(cfg.scribeless_campaign_id, batch);
  } catch (error) {
    await db.from("outreach_letters").update({ status: "approved", queued_at: null }).in("id", claimed);
    throw error;
  }
  const recipientIds = Array.isArray(created) ? created.map((c: { id?: string }) => c?.id ?? null) : [];
  await Promise.all(
    batch.map((l, i) => db.from("outreach_letters").update({ scribeless_recipient_id: recipientIds[i] ?? null }).eq("id", l.id)),
  );

  if (cfg.mode !== "live") return { mode: "draft", sent: 0, queued: batch.length, letters: summary };

  const result = await checkout(cfg.scribeless_campaign_id);
  const patch = result.checkoutUrl
    ? { status: "awaiting_payment", checkout_url: result.checkoutUrl }
    : { status: "sent", sent_at: new Date().toISOString() };
  check(await db.from("outreach_letters").update(patch).in("id", claimed));
  return { mode: "live", queued: batch.length, checkoutUrl: result.checkoutUrl ?? null, invoiceUrl: result.invoiceUrl ?? null, letters: summary };
}
