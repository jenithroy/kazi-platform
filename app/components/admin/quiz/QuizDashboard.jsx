"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Pencil, Sparkles, Square, X } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminShell";
import { Badge, Button, Card, EmptyState, Field, Notice, PageHeader, Spinner, buttonClass, inputClass, relativeTime } from "@/components/admin/ui";
import { experimentStats, loadQuiz, proposeVariant, reviewVariant, saveSettings, stopExperiment, suggestRewrite } from "@/lib/quiz-api";
import { LAYOUTS, STEPS, validateContent } from "@/supabase/functions/_shared/quiz/definition";
import { probabilityBetter, rate, relativeLift } from "@/supabase/functions/_shared/quiz/stats";

const RANGES = [7, 30, 90];
const OUTCOME = {
  won: { tone: "green", label: "Rewrite won" },
  lost: { tone: "neutral", label: "Original kept" },
  stopped: { tone: "amber", label: "Stopped" },
};

const pct = (x) => (x == null || Number.isNaN(x) ? "–" : `${Math.round(x * 100)}%`);
const signedPct = (x) => (x == null ? "–" : `${x >= 0 ? "+" : ""}${Math.round(x * 100)}%`);

function Tile({ label, value, note }) {
  return (
    <div className="rounded-sm border border-pine/15 bg-bone px-5 py-4">
      <span className="block font-body text-xs text-pine-soft">{label}</span>
      <span className="mt-1 block font-body text-3xl font-semibold tabular-nums text-pine">{value}</span>
      {note && <span className="mt-1 block font-body text-xs text-pine-soft">{note}</span>}
    </div>
  );
}

function VersionPreview({ content }) {
  return (
    <div className="font-body text-sm text-pine">
      <p className="m-0 font-semibold">{content.question}</p>
      {content.hint && <p className="m-0 mt-1 text-xs text-pine-soft">{content.hint}</p>}
      {content.options.length > 0 && (
        <ul className={`m-0 mt-2 grid list-none gap-1.5 p-0 ${content.layout === "grid" ? "grid-cols-2" : ""}`}>
          {content.options.map((o) => (
            <li key={o.value} className="rounded-sm border border-pine/15 bg-paper px-2.5 py-1.5 text-xs">
              {o.label}
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 mt-2 text-[0.7rem] text-pine-soft">Layout: {content.layout}</p>
    </div>
  );
}

function VersionEditor({ step, live, onCancel, onSaved }) {
  const { notify } = useAdmin();
  const [draft, setDraft] = useState(() => structuredClone(live.content));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  async function save() {
    const checked = validateContent(step, draft);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setSaving(true);
    try {
      await proposeVariant(step, checked.content, note.trim());
      notify("Saved. It will be tested at the next daily run.");
      onSaved();
    } catch (error) {
      setErrors([error.message]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 space-y-4 rounded-sm border border-pine/15 bg-paper px-4 py-4">
      <Field id={`q-${step}`} label="Question">
        <input id={`q-${step}`} className={inputClass} value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} />
      </Field>
      <Field id={`h-${step}`} label="Hint (optional)">
        <input id={`h-${step}`} className={inputClass} value={draft.hint} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} />
      </Field>
      <Field id={`l-${step}`} label="Layout">
        <select id={`l-${step}`} className={inputClass} value={draft.layout} onChange={(e) => setDraft({ ...draft, layout: e.target.value })}>
          {LAYOUTS.map((layout) => (
            <option key={layout} value={layout}>
              {layout === "grid" ? "Grid (2 × 2 tiles)" : "List (full-width rows)"}
            </option>
          ))}
        </select>
      </Field>
      {draft.options.map((option, i) => (
        <Field key={option.value} id={`o-${step}-${option.value}`} label={`Answer: ${option.value}`}>
          <input
            id={`o-${step}-${option.value}`}
            className={inputClass}
            value={option.label}
            onChange={(e) => setDraft({ ...draft, options: draft.options.map((o, j) => (j === i ? { ...o, label: e.target.value } : o)) })}
          />
        </Field>
      ))}
      <Field id={`n-${step}`} label="Why this might work better (optional)">
        <input id={`n-${step}`} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {errors.length > 0 && (
        <Notice tone="error">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </Notice>
      )}
      <div className="flex gap-2">
        <Button variant="primary" onClick={save} busy={saving}>
          Queue for testing
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function RunningTest({ experiment, variants, onChanged }) {
  const { now, notify } = useAdmin();
  const [arms, setArms] = useState(null);
  const [stopping, setStopping] = useState(false);
  const control = variants.find((v) => v.id === experiment.control_id);
  const challenger = variants.find((v) => v.id === experiment.challenger_id);

  useEffect(() => {
    experimentStats(experiment).then(
      (rows) => {
        const pick = (id) => rows.find((r) => r.variant_id === id) ?? { sessions: 0, views: 0, advances: 0, completed: 0 };
        setArms({ control: pick(experiment.control_id), challenger: pick(experiment.challenger_id) });
      },
      (error) => notify(error.message, "error"),
    );
  }, [experiment, notify]);

  async function stop() {
    if (!window.confirm("Stop this test and keep the current version?")) return;
    setStopping(true);
    try {
      await stopExperiment(experiment.id);
      notify("Test stopped. The current version stays.");
      onChanged();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setStopping(false);
    }
  }

  return (
    <Card
      title={`Testing step ${experiment.step}`}
      description={`Started ${relativeTime(experiment.started_at, now)}. Half of new visitors see the rewrite. The daily run ships the winner once one is clearly ahead.`}
      actions={
        <Button variant="danger" size="sm" onClick={stop} busy={stopping}>
          {!stopping && <Square size={12} aria-hidden="true" />} Stop test
        </Button>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        {[
          ["Current version", control, arms?.control],
          ["Rewrite", challenger, arms?.challenger],
        ].map(([label, variant, arm]) => (
          <div key={label}>
            <p className="m-0 mb-2 font-body text-xs font-semibold uppercase tracking-wide text-pine-soft">{label}</p>
            {variant && <VersionPreview content={variant.content} />}
            {arm && (
              <p className="m-0 mt-3 font-body text-xs text-pine-soft tabular-nums">
                {arm.advances} of {arm.views} answered ({pct(rate(arm))})
              </p>
            )}
          </div>
        ))}
      </div>
      {arms && (
        <p className="m-0 mt-5 border-t border-pine/10 pt-4 font-body text-sm text-pine tabular-nums">
          Chance the rewrite is better: <strong>{pct(probabilityBetter(arms.control, arms.challenger))}</strong>
          <span className="text-pine-soft"> · Lift so far: {signedPct(relativeLift(arms.control, arms.challenger))}</span>
        </p>
      )}
      {challenger?.rationale && <p className="m-0 mt-2 font-body text-xs text-pine-soft">Why: {challenger.rationale}</p>}
    </Card>
  );
}

function SettingsCard({ settings, onSaved }) {
  const { isAdmin, notify } = useAdmin();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await saveSettings({
        auto_approve: form.auto_approve,
        paused: form.paused,
        min_per_arm: Number(form.min_per_arm),
        confidence: Number(form.confidence),
        max_days: Number(form.max_days),
        min_dropoff: Number(form.min_dropoff),
      });
      notify("Settings saved.");
      onSaved();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  }

  const number = (key, label, hint, step = "1") => (
    <Field id={`s-${key}`} label={label} hint={hint}>
      <input id={`s-${key}`} type="number" step={step} className={inputClass} value={form[key]} disabled={!isAdmin} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </Field>
  );

  return (
    <Card title="Settings" description={isAdmin ? undefined : "Only admins can change these."}>
      <div className="space-y-4">
        <label className="flex items-start gap-3 font-body text-sm text-pine">
          <input type="checkbox" className="mt-1" checked={form.auto_approve} disabled={!isAdmin} onChange={(e) => setForm({ ...form, auto_approve: e.target.checked })} />
          <span>
            Test AI rewrites without review
            <span className="block text-xs text-pine-soft">Off: each rewrite waits here for approval before visitors see it.</span>
          </span>
        </label>
        <label className="flex items-start gap-3 font-body text-sm text-pine">
          <input type="checkbox" className="mt-1" checked={form.paused} disabled={!isAdmin} onChange={(e) => setForm({ ...form, paused: e.target.checked })} />
          <span>
            Pause new tests
            <span className="block text-xs text-pine-soft">A running test still finishes.</span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {number("min_per_arm", "Visitors per version", "Neither version can win before each has this many.")}
          {number("confidence", "Confidence to ship", "0.95 means a 95% chance the winner really is better.", "0.01")}
          {number("max_days", "Longest test (days)", "After this the current version stays.")}
          {number("min_dropoff", "Drop-off worth testing", "0.10 means a step is left alone unless 10%+ leave there.", "0.01")}
        </div>
        {isAdmin && (
          <Button variant="primary" onClick={save} busy={saving}>
            Save settings
          </Button>
        )}
      </div>
    </Card>
  );
}

export function QuizDashboard() {
  const { now, notify } = useAdmin();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [suggesting, setSuggesting] = useState(null);

  const load = useCallback(
    () =>
      loadQuiz(days).then(
        (loaded) => {
          setData(loaded);
          setError(null);
        },
        (loadError) => setError(loadError.message),
      ),
    [days],
  );

  useEffect(() => {
    load();
  }, [load]);

  const view = useMemo(() => {
    if (!data) return null;
    const live = Object.fromEntries(data.variants.filter((v) => v.status === "live").map((v) => [v.step, v]));
    const steps = STEPS.map(({ step }) => {
      const rows = data.stats.filter((r) => r.step === step);
      const views = rows.reduce((n, r) => n + Number(r.views), 0);
      const advances = rows.reduce((n, r) => n + Number(r.advances), 0);
      return { step, live: live[step], views, advances, dropoff: views ? 1 - advances / views : null };
    });
    const worst = steps.filter((s) => s.views > 0).sort((a, b) => b.dropoff - a.dropoff)[0]?.step;
    return {
      steps,
      worst,
      started: data.sessions.length,
      finished: data.sessions.filter((s) => s.completed_at).length,
      hot: data.sessions.filter((s) => s.result === "call").length,
      running: data.experiments.find((e) => e.status === "running"),
      ended: data.experiments.filter((e) => e.status !== "running"),
      pending: data.variants.filter((v) => v.status === "pending"),
      ready: data.variants.filter((v) => v.status === "ready"),
    };
  }, [data]);

  async function review(variant, approve) {
    try {
      await reviewVariant(variant.id, approve);
      notify(approve ? "Approved. It will be tested at the next daily run." : "Turned down.");
      await load();
    } catch (reviewError) {
      notify(reviewError.message, "error");
    }
  }

  async function suggest(step) {
    setSuggesting(step);
    try {
      const created = await suggestRewrite(step);
      notify(created.status === "ready" ? "Rewrite written and queued for testing." : "Rewrite written. Review it below.");
      await load();
    } catch (suggestError) {
      notify(suggestError.message, "error");
    } finally {
      setSuggesting(null);
    }
  }

  const header = (
    <PageHeader
      title="Quiz"
      description="The merch quiz at /quiz. Once a day the optimizer settles the running test, then rewrites whichever question loses the most visitors and tests the rewrite against it. Finished quizzes arrive as quotes."
      actions={
        <a href="/quiz" target="_blank" rel="noopener" className={buttonClass("outline")}>
          Open the quiz <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      }
    />
  );

  if (error) {
    return (
      <>
        {header}
        <Notice tone="error" title="Couldn't load the quiz">
          <p>{error}</p>
          <p className="mt-2">If this mentions a missing table, run app/supabase/migrations/010_quiz.sql (see docs/quiz.md).</p>
        </Notice>
      </>
    );
  }
  if (!view) {
    return (
      <>
        {header}
        <Spinner />
      </>
    );
  }

  return (
    <>
      {header}

      <div className="mb-4 flex gap-1" role="group" aria-label="Period">
        {RANGES.map((range) => (
          <button
            key={range}
            type="button"
            onClick={() => setDays(range)}
            aria-pressed={days === range}
            className={buttonClass(days === range ? "primary" : "ghost", "sm")}
          >
            Last {range} days
          </button>
        ))}
      </div>

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <Tile label="Started" value={view.started} />
        <Tile label="Finished" value={view.finished} note={view.started ? `${pct(view.finished / view.started)} of starts` : undefined} />
        <Tile label="Offered a call" value={view.hot} note="100+ pieces within four months" />
      </div>

      <div className="space-y-6">
        {view.running && <RunningTest key={view.running.id} experiment={view.running} variants={data.variants} onChanged={load} />}

        {view.pending.length > 0 && (
          <Card title="Waiting for review" description="Rewrites from the optimizer. Approved ones are tested at the next daily run.">
            <ul className="m-0 list-none space-y-5 p-0">
              {view.pending.map((variant) => (
                <li key={variant.id} className="grid gap-4 border-b border-pine/10 pb-5 last:border-0 last:pb-0 md:grid-cols-[1fr_auto]">
                  <div>
                    <p className="m-0 mb-2 font-body text-xs text-pine-soft">
                      Step {variant.step} · written {relativeTime(variant.created_at, now)}
                    </p>
                    <VersionPreview content={variant.content} />
                    {variant.rationale && <p className="m-0 mt-2 font-body text-xs text-pine-soft">Why: {variant.rationale}</p>}
                  </div>
                  <div className="flex gap-2 md:flex-col">
                    <Button variant="primary" size="sm" onClick={() => review(variant, true)}>
                      <Check size={14} aria-hidden="true" /> Approve
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => review(variant, false)}>
                      <X size={14} aria-hidden="true" /> Turn down
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card title="Steps" description={`Live version of each question, last ${days} days. A visitor counts as answered once they move past the step.`}>
          <ol className="m-0 list-none space-y-6 p-0">
            {view.steps.map((s) => {
              const queued = view.ready.filter((v) => v.step === s.step).length;
              return (
                <li key={s.step} className="border-b border-pine/10 pb-6 last:border-0 last:pb-0">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="m-0 mb-2 flex flex-wrap items-center gap-2 font-body text-xs text-pine-soft">
                        Step {s.step}
                        {s.step === view.worst && s.dropoff > 0 && <Badge tone="amber">Most drop-off</Badge>}
                        {view.running?.step === s.step && <Badge tone="blue">In a test</Badge>}
                        {queued > 0 && <Badge>{queued} queued</Badge>}
                      </p>
                      {s.live && <VersionPreview content={s.live.content} />}
                    </div>
                    <div className="shrink-0 text-left font-body sm:text-right">
                      <p className="m-0 text-2xl font-semibold tabular-nums text-pine">{s.dropoff == null ? "–" : pct(s.dropoff)}</p>
                      <p className="m-0 text-xs text-pine-soft tabular-nums">
                        left · {s.advances} of {s.views} answered
                      </p>
                      <div className="mt-3 flex gap-2 sm:justify-end">
                        <Button variant="outline" size="sm" onClick={() => suggest(s.step)} busy={suggesting === s.step} disabled={suggesting !== null}>
                          {suggesting !== s.step && <Sparkles size={12} aria-hidden="true" />} Suggest a rewrite
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(editing === s.step ? null : s.step)}>
                          <Pencil size={12} aria-hidden="true" /> Write one
                        </Button>
                      </div>
                    </div>
                  </div>
                  {editing === s.step && s.live && (
                    <VersionEditor
                      step={s.step}
                      live={s.live}
                      onCancel={() => setEditing(null)}
                      onSaved={() => {
                        setEditing(null);
                        load();
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </Card>

        <Card title="Finished tests">
          {view.ended.length === 0 ? (
            <EmptyState title="No finished tests yet">The first test starts once a step has enough visitors to compare.</EmptyState>
          ) : (
            <table className="w-full border-collapse font-body text-sm">
              <thead>
                <tr className="text-left text-xs text-pine-soft">
                  <th className="pb-2 font-semibold">Step</th>
                  <th className="pb-2 font-semibold">Result</th>
                  <th className="pb-2 font-semibold">Step lift</th>
                  <th className="pb-2 font-semibold">Whole-quiz lift</th>
                  <th className="pb-2 font-semibold">Ended</th>
                </tr>
              </thead>
              <tbody>
                {view.ended.map((e) => (
                  <tr key={e.id} className="border-t border-pine/10">
                    <td className="py-2 tabular-nums">{e.step}</td>
                    <td className="py-2">
                      <Badge tone={OUTCOME[e.status].tone}>{OUTCOME[e.status].label}</Badge>
                    </td>
                    <td className="py-2 tabular-nums">{signedPct(e.result?.lift)}</td>
                    <td className="py-2 tabular-nums">{signedPct(e.result?.funnel_lift)}</td>
                    <td className="py-2 text-pine-soft">{relativeTime(e.ended_at, now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <SettingsCard key={data.settings.updated_at} settings={data.settings} onSaved={load} />
      </div>
    </>
  );
}
