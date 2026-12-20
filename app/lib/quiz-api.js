import { supabase } from "@/lib/supabase";
import { QUIZ_ID } from "@/supabase/functions/_shared/quiz/definition";

// Browser-side reads and writes for /admin/quiz, made as the signed-in user. Row level security
// and the staff checks inside the quiz_* functions (migration 010) keep it to staff.

function fail(error, fallback) {
  if (!error) return;
  if (error.code === "42501") throw new Error("Your account doesn't have permission to do that.");
  throw new Error(error.message || fallback);
}

export async function loadQuiz(days) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const [settings, variants, experiments, stats, sessions] = await Promise.all([
    supabase.from("quiz_settings").select("*").eq("quiz", QUIZ_ID).single(),
    supabase.from("quiz_variants").select("*").eq("quiz", QUIZ_ID).order("created_at", { ascending: false }),
    supabase.from("quiz_experiments").select("*").eq("quiz", QUIZ_ID).order("started_at", { ascending: false }).limit(50),
    supabase.rpc("quiz_step_stats", { p_quiz: QUIZ_ID, p_since: since }),
    supabase.from("quiz_sessions").select("id,result,completed_at").eq("quiz", QUIZ_ID).gte("created_at", since),
  ]);
  for (const r of [settings, variants, experiments, stats, sessions]) fail(r.error, "Couldn't load the quiz.");
  return { settings: settings.data, variants: variants.data, experiments: experiments.data, stats: stats.data, sessions: sessions.data };
}

/** Per-arm numbers for a running experiment, counted from when it started. */
export async function experimentStats(experiment) {
  const { data, error } = await supabase.rpc("quiz_step_stats", { p_quiz: QUIZ_ID, p_since: experiment.started_at });
  fail(error, "Couldn't load the test's numbers.");
  return data.filter((r) => r.step === experiment.step);
}

export async function reviewVariant(id, approve) {
  const { error } = await supabase.rpc("quiz_review", { p_variant: id, p_approve: approve });
  fail(error, "Couldn't update that version.");
}

export async function stopExperiment(id) {
  const { error } = await supabase.rpc("quiz_stop_experiment", { p_experiment: id });
  fail(error, "Couldn't stop the test.");
}

export async function proposeVariant(step, content, rationale) {
  const { error } = await supabase.rpc("quiz_propose", { p_quiz: QUIZ_ID, p_step: step, p_content: content, p_rationale: rationale });
  fail(error, "Couldn't save that version.");
}

export async function saveSettings(patch) {
  const { error } = await supabase.from("quiz_settings").update(patch).eq("quiz", QUIZ_ID);
  fail(error, "Couldn't save the settings.");
}

export async function suggestRewrite(step) {
  const { data, error } = await supabase.functions.invoke("quiz-optimizer", { body: { action: "suggest", step } });
  if (error) {
    let message = error.message;
    try {
      const details = await error.context?.json?.();
      if (details?.error) message = details.error;
    } catch {
      // not a JSON error body; keep the generic message
    }
    if (/Failed to send a request|Failed to fetch/i.test(message)) {
      message = "Couldn't reach the quiz-optimizer function. Has it been deployed? (docs/quiz.md)";
    }
    throw new Error(message);
  }
  return data;
}
