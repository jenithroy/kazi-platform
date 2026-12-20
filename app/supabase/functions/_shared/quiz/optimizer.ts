// The quiz optimizer's daily run: settle the running experiment, then pick the step that loses
// the most visitors and put a rewrite of it into testing. See docs/quiz.md.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { contentFingerprint, QUIZ_ID, stepDefinition, validateContent } from "./definition.js";
import { decide, probabilityBetter, rate, relativeLift } from "./stats.js";

type Arm = { sessions: number; views: number; advances: number; completed: number };
type StatRow = { step: number; variant_id: string } & Arm;
type Variant = { id: string; step: number; content: Content; status: string; origin: string; rationale: string; created_at: string };
type Content = { question: string; hint: string; layout: string; options: { value: string; label: string }[] };
type Settings = {
  quiz: string;
  auto_approve: boolean;
  paused: boolean;
  min_per_arm: number;
  confidence: number;
  max_days: number;
  min_dropoff: number;
  min_step_views: number;
  model: string;
};

const EMPTY: Arm = { sessions: 0, views: 0, advances: 0, completed: 0 };
const WINDOW_DAYS = 7;

async function must<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

async function settings(db: SupabaseClient): Promise<Settings> {
  const row = await must(db.from("quiz_settings").select("*").eq("quiz", QUIZ_ID).maybeSingle());
  if (!row) throw new Error("The quiz has no settings row. Run migration 010.");
  return row as Settings;
}

async function stats(db: SupabaseClient, since: Date): Promise<StatRow[]> {
  const rows = await must(db.rpc("quiz_step_stats", { p_quiz: QUIZ_ID, p_since: since.toISOString() }));
  return (rows as StatRow[]).map((r) => ({
    step: Number(r.step),
    variant_id: r.variant_id,
    sessions: Number(r.sessions),
    views: Number(r.views),
    advances: Number(r.advances),
    completed: Number(r.completed),
  }));
}

function arm(rows: StatRow[], variantId: string): Arm {
  const row = rows.find((r) => r.variant_id === variantId);
  return row ? { sessions: row.sessions, views: row.views, advances: row.advances, completed: row.completed } : { ...EMPTY };
}

async function variants(db: SupabaseClient, step?: number): Promise<Variant[]> {
  let query = db.from("quiz_variants").select("*").eq("quiz", QUIZ_ID).order("created_at");
  if (step) query = query.eq("step", step);
  return (await must(query)) as Variant[];
}

async function settleExperiment(db: SupabaseClient, s: Settings, now: Date) {
  const exp = await must(db.from("quiz_experiments").select("*").eq("quiz", QUIZ_ID).eq("status", "running").maybeSingle());
  if (!exp) return { running: false as const };

  const rows = await stats(db, new Date(exp.started_at));
  const control = arm(rows, exp.control_id);
  const challenger = arm(rows, exp.challenger_id);
  const decision = decide({
    control,
    challenger,
    minPerArm: s.min_per_arm,
    confidence: Number(s.confidence),
    startedAt: exp.started_at,
    maxDays: s.max_days,
    now,
  });
  const summary = {
    step: exp.step,
    control,
    challenger,
    probability: probabilityBetter(control, challenger),
    lift: relativeLift(control, challenger),
    funnel_lift: relativeLift(
      { views: control.sessions, advances: control.completed },
      { views: challenger.sessions, advances: challenger.completed },
    ),
  };
  if (!decision) return { running: true as const, experiment: exp.id, ...summary };

  const outcome = decision === "challenger" ? "won" : decision === "control" ? "lost" : "stopped";
  await must(db.rpc("quiz_end_experiment", { p_experiment: exp.id, p_outcome: outcome, p_result: summary }));
  return { running: false as const, ended: { experiment: exp.id, outcome, ...summary } };
}

/** The live step with the worst drop-off over the last week, if any step is bad enough to test. */
export async function worstStep(db: SupabaseClient, s: Settings, now: Date) {
  const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000);
  const [rows, all] = await Promise.all([stats(db, since), variants(db)]);
  const live = all.filter((v) => v.status === "live");
  const steps = live
    .map((v) => {
      const a = arm(rows, v.id);
      return { step: v.step, variant: v, views: a.views, advances: a.advances, dropoff: 1 - rate(a) };
    })
    .filter((x) => x.views >= s.min_step_views);
  steps.sort((a, b) => b.dropoff - a.dropoff);
  const worst = steps[0];
  return { steps, worst: worst && worst.dropoff >= Number(s.min_dropoff) ? worst : null };
}

const SYSTEM_PROMPT = `You rewrite one question of a lead-qualifying quiz for Kazi Manufacturing, a garment factory in Kathmandu, Nepal, that makes custom tees, hoodies, sweats and jackets for UK brands, creators, gyms, cafes and venues, from 100 pieces per style.

Visitors are leaving the quiz at this question. Write ONE new version that is more likely to be answered. Change the format, not just the wording: try a different framing, a different answer layout ("list" for full-width rows, "grid" for a 2x2 of short tiles), shorter or more concrete answer labels, a different order, or a short hint that lowers the effort of answering.

What finishing the quiz gets the visitor: people planning 100+ pieces within four months are offered a call (by email or WhatsApp); everyone else gets links to the spec sheets, size charts and quote form. Never promise anything else: no guides, prices, discounts, samples or turnaround times.

Rules:
- Keep every answer "value" exactly as given, one label each. Do not add or remove answers.
- Plain British English. No exclamation marks, no em dashes, no emoji, no hype, no claims about Kazi beyond the facts above.
- question at most 110 characters, hint at most 120 (may be empty), each label at most 70.
- Do not repeat any earlier version listed.

Reply with JSON only: {"question": "...", "hint": "...", "layout": "list" | "grid", "options": [{"value": "...", "label": "..."}], "rationale": "one sentence on what you changed and why"}`;

async function writeRewrite(s: Settings, step: number, live: Variant, history: { content: Content; note: string }[], dropoff: number | null) {
  const apiKey = Deno.env.get("OPENROUTER_API_KEY") ?? "";
  if (!apiKey) throw new Error("The OPENROUTER_API_KEY function secret isn't set.");
  const def = stepDefinition(step)!;
  const seen = new Set([live.content, ...history.map((h) => h.content)].map(contentFingerprint));

  const user = JSON.stringify({
    step,
    of: 5,
    answer_kind: def.kind === "email" ? "the visitor types their name, company and email; options must stay empty" : "multiple choice",
    current_version: live.content,
    share_leaving_here: dropoff === null ? "unknown" : Math.round(dropoff * 100) + "%",
    earlier_versions: history,
  });

  let feedback = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: s.model,
        temperature: 0.9,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: user + feedback },
        ],
      }),
    });
    if (!res.ok) throw new Error(`The rewrite model returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = await res.json();
    const text: string = body?.choices?.[0]?.message?.content ?? "";
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    } catch {
      feedback = "\n\nYour last reply was not valid JSON. Reply with the JSON object only.";
      continue;
    }
    const checked = validateContent(step, parsed);
    if (!checked.ok) {
      feedback = `\n\nYour last reply broke these rules: ${checked.errors.join(" ")} Try again.`;
      continue;
    }
    if (seen.has(contentFingerprint(checked.content))) {
      feedback = "\n\nThat version has been tried before. Write a different one.";
      continue;
    }
    return { content: checked.content, rationale: String(parsed.rationale ?? "").slice(0, 1000) };
  }
  throw new Error(`The rewrite model gave no usable version of step ${step} after 3 tries.`);
}

async function historyFor(db: SupabaseClient, step: number, all: Variant[]) {
  const exps = await must(db.from("quiz_experiments").select("challenger_id,control_id,status,result").eq("quiz", QUIZ_ID).eq("step", step));
  return all
    .filter((v) => v.status !== "live")
    .map((v) => {
      const asChallenger = (exps as { challenger_id: string; status: string; result: { lift: number | null } | null }[]).find(
        (e) => e.challenger_id === v.id,
      );
      const note =
        v.status === "rejected"
          ? "turned down by staff"
          : asChallenger?.status === "won"
            ? "won its test, later replaced"
            : asChallenger?.status === "lost"
              ? `lost its test (${asChallenger.result?.lift == null ? "" : Math.round(asChallenger.result.lift * 100) + "% vs control"})`
              : v.status === "retired"
                ? "replaced or stopped"
                : `waiting (${v.status})`;
      return { content: v.content, note };
    });
}

/** Writes an AI rewrite of a step and stores it (pending review, or ready when auto-approve is on). */
export async function suggestRewrite(db: SupabaseClient, step: number, dropoff: number | null = null) {
  const s = await settings(db);
  const all = await variants(db, step);
  const live = all.find((v) => v.status === "live");
  if (!live) throw new Error(`Step ${step} has no live version.`);
  const { content, rationale } = await writeRewrite(s, step, live, await historyFor(db, step, all), dropoff);
  const row = await must(
    db
      .from("quiz_variants")
      .insert({
        quiz: QUIZ_ID,
        step,
        content,
        status: s.auto_approve ? "ready" : "pending",
        origin: "ai",
        rationale,
        parent_id: live.id,
        decided_at: s.auto_approve ? new Date().toISOString() : null,
      })
      .select("id,status")
      .single(),
  );
  return row as { id: string; status: string };
}

export async function runOptimizer(db: SupabaseClient, now = new Date()) {
  const s = await settings(db);
  const settled = await settleExperiment(db, s, now);
  if (settled.running) return { action: "running", ...settled };
  const ended = "ended" in settled ? settled.ended : null;
  if (s.paused) return { action: "paused", ended };

  const { steps, worst } = await worstStep(db, s, now);
  const all = await variants(db);
  const ready = all.filter((v) => v.status === "ready");

  // An approved version of the leaking step goes first; any other approved version (usually one
  // a person wrote) is tested next, so staff ideas never sit in the queue forever.
  const next = (worst && ready.find((v) => v.step === worst.step)) ?? ready[0];
  if (next) {
    const experiment = await must(db.rpc("quiz_begin_experiment", { p_challenger: next.id }));
    return { action: "started", ended, experiment, step: next.step, steps: summarise(steps) };
  }

  if (!worst) return { action: "nothing_to_test", ended, steps: summarise(steps) };
  if (all.some((v) => v.step === worst.step && v.status === "pending")) {
    return { action: "waiting_for_review", ended, step: worst.step, steps: summarise(steps) };
  }

  const created = await suggestRewrite(db, worst.step, worst.dropoff);
  if (created.status === "ready") {
    const experiment = await must(db.rpc("quiz_begin_experiment", { p_challenger: created.id }));
    return { action: "started", ended, experiment, step: worst.step, steps: summarise(steps) };
  }
  return { action: "suggested", ended, variant: created.id, step: worst.step, steps: summarise(steps) };
}

function summarise(steps: { step: number; views: number; advances: number; dropoff: number }[]) {
  return steps.map(({ step, views, advances, dropoff }) => ({ step, views, advances, dropoff: Math.round(dropoff * 1000) / 1000 }));
}
