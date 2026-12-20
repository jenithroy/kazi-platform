// The merch quiz's fixed skeleton (steps and answer values, mirroring quiz_steps in migration
// 010) and the rules any rewritten version of a question has to follow. Shared by the /quiz
// page, /admin/quiz and the quiz-optimizer edge function. The copy of each question lives in
// quiz_variants so it can be A/B tested; the answer values never change, because quiz_finish
// works out the result and the lead details from them.

export const QUIZ_ID = "merch";

export const LAYOUTS = ["list", "grid"];

export const STEPS = [
  {
    step: 1,
    key: "problem",
    kind: "choice",
    values: ["margins", "quality", "minimums", "starting"],
  },
  {
    step: 2,
    key: "current",
    kind: "choice",
    values: ["pod", "local_printer", "factory", "none"],
  },
  {
    step: 3,
    key: "quantity",
    kind: "choice",
    values: ["under_100", "100_250", "250_1000", "1000_plus"],
  },
  {
    step: 4,
    key: "timeline",
    kind: "choice",
    values: ["within_2m", "2_4m", "later", "exploring"],
  },
  {
    step: 5,
    key: "contact",
    kind: "email",
    values: [],
  },
];

export const STEP_COUNT = STEPS.length;

export function stepDefinition(step) {
  return STEPS.find((s) => s.step === Number(step)) ?? null;
}

const LIMITS = { question: 110, hint: 120, label: 70 };

function cleanText(value) {
  return String(value ?? "")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks a version of a step's copy against the step's skeleton and returns it tidied, or the
 * list of problems. Used on AI rewrites and staff edits alike, so neither can break branching.
 * @returns {{ ok: true, content: object } | { ok: false, errors: string[] }}
 */
export function validateContent(step, raw) {
  const def = stepDefinition(step);
  if (!def) return { ok: false, errors: [`Unknown step ${step}.`] };
  const errors = [];
  const question = cleanText(raw?.question);
  const hint = cleanText(raw?.hint);
  const layout = LAYOUTS.includes(raw?.layout) ? raw.layout : null;

  if (!question) errors.push("The question is empty.");
  if (question.length > LIMITS.question) errors.push(`The question is over ${LIMITS.question} characters.`);
  if (hint.length > LIMITS.hint) errors.push(`The hint is over ${LIMITS.hint} characters.`);
  if (!layout) errors.push(`The layout must be one of: ${LAYOUTS.join(", ")}.`);

  let options = [];
  if (def.kind === "choice") {
    const given = Array.isArray(raw?.options) ? raw.options : [];
    options = given.map((o) => ({ value: String(o?.value ?? ""), label: cleanText(o?.label) }));
    const values = options.map((o) => o.value);
    const missing = def.values.filter((v) => !values.includes(v));
    const extra = values.filter((v) => !def.values.includes(v));
    if (missing.length) errors.push(`Missing answers: ${missing.join(", ")}.`);
    if (extra.length) errors.push(`Unknown answers: ${extra.join(", ")}.`);
    if (new Set(values).size !== values.length) errors.push("An answer appears twice.");
    for (const o of options) {
      if (!o.label) errors.push(`The answer "${o.value}" has no label.`);
      if (o.label.length > LIMITS.label) errors.push(`The answer "${o.value}" is over ${LIMITS.label} characters.`);
    }
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, content: { question, hint, layout, options } };
}

/** A stable fingerprint of a version's copy, so the optimizer never re-tests the same wording. */
export function contentFingerprint(content) {
  const options = (content.options ?? []).map((o) => `${o.value}=${o.label.toLowerCase()}`).join("|");
  return `${content.layout}::${content.question.toLowerCase()}::${(content.hint ?? "").toLowerCase()}::${options}`;
}
