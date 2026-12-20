import { supabase } from "@/lib/supabase";

// Browser-side reads and writes for /admin/outreach/letters and /admin/outreach/pipeline, made
// as the signed-in user. Row level security and the staff checks in migration 011 keep it to staff.

function fail(error, fallback) {
  if (!error) return;
  if (error.code === "42501") throw new Error("Your account doesn't have permission to do that.");
  throw new Error(error.message || fallback);
}

export async function loadLetters() {
  const [letters, settings, eligible] = await Promise.all([
    supabase
      .from("outreach_letters")
      .select("*, prospect:outreach_prospects(id, company, email, website, first_name, last_name, fields, tags)")
      .order("updated_at", { ascending: false }),
    supabase.from("letter_settings").select("*").eq("id", true).single(),
    supabase.from("outreach_prospects").select("id", { count: "exact", head: true }).not("website", "is", null).neq("website", ""),
  ]);
  for (const r of [letters, settings, eligible]) fail(r.error, "Couldn't load the letters.");
  return { letters: letters.data, settings: settings.data, prospectsWithWebsite: eligible.count ?? 0 };
}

export async function addLetters(prospectIds = null) {
  const { data, error } = await supabase.rpc("letters_add", { p_prospects: prospectIds });
  fail(error, "Couldn't add letters.");
  return data;
}

export async function reviewLetters(ids, approve) {
  const { data, error } = await supabase.rpc("letters_review", { p_letters: ids, p_approve: approve });
  fail(error, "Couldn't update those letters.");
  return data;
}

export async function markLettersSent(ids) {
  const { data, error } = await supabase.rpc("letters_mark_sent", { p_letters: ids });
  fail(error, "Couldn't mark those letters as sent.");
  return data;
}

export async function saveLetterSettings(patch) {
  const { error } = await supabase.from("letter_settings").update(patch).eq("id", true);
  fail(error, "Couldn't save the settings.");
}

async function invoke(body) {
  const { data, error } = await supabase.functions.invoke("letters", { body });
  if (error) {
    let message = error.message;
    try {
      const details = await error.context?.json?.();
      if (details?.error) message = details.error;
    } catch {
      // not a JSON error body; keep the generic message
    }
    if (/Failed to send a request|Failed to fetch/i.test(message)) {
      message = "Couldn't reach the letters function. Has it been deployed? (docs/letters.md)";
    }
    throw new Error(message);
  }
  return data;
}

export const researchLetter = (id) => invoke({ action: "research", id });
export const writeLetter = (id) => invoke({ action: "write", id });
export const editLetter = (id, body) => invoke({ action: "edit", id, body });
export const sendLetters = () => invoke({ action: "send" });

export async function loadPipeline() {
  const [rows, settings] = await Promise.all([
    supabase.rpc("outreach_pipeline"),
    supabase.from("letter_settings").select("cost_per_letter_pence").eq("id", true).single(),
  ]);
  fail(rows.error, "Couldn't load the pipeline.");
  fail(settings.error, "Couldn't load the pipeline.");
  return { rows: rows.data, costPerLetterPence: settings.data.cost_per_letter_pence };
}
