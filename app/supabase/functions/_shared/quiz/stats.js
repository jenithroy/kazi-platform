// Experiment maths for the quiz optimizer and /admin/quiz. Each arm is a step conversion
// (visitors who answered / visitors who saw the question) with a Beta(1 + answered, 1 + left)
// posterior; the chance the challenger is better uses the normal approximation of the difference,
// which is close to exact at the sample sizes we wait for (100+ per arm).

function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return sign * y;
}

function normalCdf(z) {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function posterior({ views, advances }) {
  const a = 1 + advances;
  const b = 1 + Math.max(0, views - advances);
  const mean = a / (a + b);
  const variance = (a * b) / ((a + b) ** 2 * (a + b + 1));
  return { mean, variance };
}

export function rate({ views, advances }) {
  return views > 0 ? advances / views : 0;
}

/** P(challenger's true conversion > control's). */
export function probabilityBetter(control, challenger) {
  const c = posterior(control);
  const x = posterior(challenger);
  const sd = Math.sqrt(c.variance + x.variance);
  if (sd === 0) return 0.5;
  return normalCdf((x.mean - c.mean) / sd);
}

/** Relative lift of the challenger over the control, e.g. 0.12 for +12%. Null when the control has no conversions. */
export function relativeLift(control, challenger) {
  const base = rate(control);
  return base > 0 ? rate(challenger) / base - 1 : null;
}

/**
 * The decision for a running experiment.
 * @returns {"challenger" | "control" | "timeout" | null} null means keep running.
 */
export function decide({ control, challenger, minPerArm, confidence, startedAt, maxDays, now = new Date() }) {
  const enough = control.views >= minPerArm && challenger.views >= minPerArm;
  if (enough) {
    const p = probabilityBetter(control, challenger);
    if (p >= confidence) return "challenger";
    if (p <= 1 - confidence) return "control";
  }
  const days = (now.getTime() - new Date(startedAt).getTime()) / 86_400_000;
  return days >= maxDays ? "timeout" : null;
}
