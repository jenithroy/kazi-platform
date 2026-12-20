// Supabase Edge Function: the merch quiz optimizer (see docs/quiz.md).
//
// pg_cron calls it once a day with the QUIZ_CRON_SECRET header to settle the running test and
// open the next one. Staff call it from /admin/quiz with their session and
// { "action": "suggest", "step": n } to have a rewrite of one step written now.

import { secretsMatch } from "../_shared/outreach/crypto.ts";
import { corsHeaders, errorMessage, HttpError, json, requireStaff, serviceClient } from "../_shared/outreach/http.ts";
import { STEPS } from "../_shared/quiz/definition.js";
import { runOptimizer, suggestRewrite } from "../_shared/quiz/optimizer.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const cronSecret = req.headers.get("x-quiz-cron-secret");
    if (cronSecret !== null) {
      const expected = Deno.env.get("QUIZ_CRON_SECRET") ?? "";
      if (!expected) return json({ error: "The QUIZ_CRON_SECRET function secret isn't set." }, 503);
      if (!secretsMatch(cronSecret, expected)) return json({ error: "Forbidden" }, 403);
      return json(await runOptimizer(serviceClient()));
    }

    await requireStaff(req);
    const body = await req.json().catch(() => ({}));
    const step = Number(body?.step);
    if (body?.action !== "suggest" || !STEPS.some((s) => s.step === step)) {
      throw new HttpError(400, "Send { action: 'suggest', step } with a step from 1 to 5.");
    }
    return json(await suggestRewrite(serviceClient(), step));
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error(error);
    return json({ error: errorMessage(error) }, 500);
  }
});
