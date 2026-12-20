"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ExternalLink, PenLine, QrCode, RotateCcw, Search, Send, X } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminShell";
import {
  addLetters,
  editLetter,
  loadLetters,
  markLettersSent,
  researchLetter,
  reviewLetters,
  saveLetterSettings,
  sendLetters,
  writeLetter,
} from "@/lib/letters-api";
import { pounds } from "@/lib/pipeline";
import { MAX_WORDS, MIN_WORDS, letterProblems, wordCount } from "@/supabase/functions/_shared/letters/rules";
import { Button, Card, EmptyState, Field, Notice, PageHeader, Spinner, inputClass } from "@/components/admin/ui";
import { Dialog, LETTER_STATUS, StatusBadge, prospectName } from "@/components/admin/outreach/parts";

const BATCH = 5;

// Ordered stages of a letter, light to dark on one hue as it gets closer to the post. Stopped
// letters sit apart in grey. Text inside a block is near-black on the light steps, white on the dark.
const STAGES = [
  { id: "to_research", label: "To research", statuses: ["new", "failed"], fill: "#d9d2f9", ink: "#1b1b1b" },
  { id: "to_write", label: "To write", statuses: ["researched"], fill: "#b7a9f2", ink: "#1b1b1b" },
  { id: "review", label: "To review", statuses: ["written", "needs_edit"], fill: "#9580ea", ink: "#1b1b1b" },
  { id: "approved", label: "Approved", statuses: ["approved"], fill: "#6a4ce2", ink: "#ffffff" },
  { id: "scribeless", label: "In Scribeless", statuses: ["queued", "awaiting_payment"], fill: "#5236c4", ink: "#ffffff" },
  { id: "sent", label: "Posted", statuses: ["sent"], fill: "#3b2496", ink: "#ffffff" },
  { id: "stopped", label: "Stopped", statuses: ["no_facts", "no_address", "inactive", "rejected"], fill: "#c9cdc4", ink: "#1b1b1b" },
];
const STAGE_OF = Object.fromEntries(STAGES.flatMap((s) => s.statuses.map((status) => [status, s.id])));

function StageBar({ counts, total, active, onSelect }) {
  const [hover, setHover] = useState(null);
  return (
    <div className="mb-6">
      <div className="relative flex h-7 gap-[2px]" role="group" aria-label="Letters by stage" onMouseLeave={() => setHover(null)}>
        {STAGES.filter((s) => counts[s.id] > 0).map((stage) => {
          const share = counts[stage.id] / total;
          const label = `${stage.label}: ${counts[stage.id]} of ${total}`;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelect(stage.id)}
              onMouseEnter={() => setHover({ id: stage.id, label })}
              onFocus={() => setHover({ id: stage.id, label })}
              onBlur={() => setHover(null)}
              aria-label={label}
              aria-pressed={active === stage.id}
              className={`relative flex min-w-[6px] items-center rounded-[4px] px-2 font-body text-xs font-semibold tabular-nums transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-pine/40 ${
                hover && hover.id !== stage.id ? "opacity-70" : ""
              }`}
              style={{ flexGrow: share, flexBasis: 0, background: stage.fill, color: stage.ink }}
            >
              {share >= 0.06 && counts[stage.id]}
              {hover?.id === stage.id && (
                <span role="tooltip" className="pointer-events-none absolute -top-8 left-0 z-10 whitespace-nowrap rounded-sm bg-pine px-2 py-1 font-normal text-bone shadow">
                  {label}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <ul className="m-0 mt-3 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
        {STAGES.map((stage) => (
          <li key={stage.id} className="inline-flex items-center gap-1.5 font-body text-xs text-pine-soft">
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: stage.fill }} />
            {stage.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function hostPath(url) {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname === "/" ? "" : u.pathname}`;
  } catch {
    return url;
  }
}

function addressLines(address) {
  if (!address) return [];
  return [address.address1, address.address2, address.city, address.postalCode].filter(Boolean);
}

function recipientName(letter) {
  const r = letter.recipient;
  return r?.firstName ? `${r.firstName} ${r.lastName ?? ""}`.trim() : "The Founder";
}

function LetterPaper({ letter, body, handwritingClass }) {
  return (
    <div className="rounded-sm border border-pine/10 bg-[#fffdf7] px-6 py-6 shadow-[0_1px_2px_rgba(27,58,43,0.08)] sm:px-8">
      <div className="mb-5 text-right font-body text-xs leading-relaxed text-pine-soft">
        <p className="m-0 font-semibold text-pine">{recipientName(letter)}</p>
        <p className="m-0">{letter.prospect?.company}</p>
        {addressLines(letter.address).map((line) => (
          <p key={line} className="m-0">{line}</p>
        ))}
      </div>
      {body ? (
        <p className={`m-0 whitespace-pre-line text-[1.55rem] leading-[1.25] text-[#1d2a4d] ${handwritingClass}`}>{body}</p>
      ) : (
        <p className="m-0 font-body text-sm text-pine-soft">Not written yet.</p>
      )}
      {letter.landing_url && (
        <div className="mt-6 flex items-center gap-3 border-t border-dashed border-pine/15 pt-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-sm border border-pine/20 bg-bone" aria-hidden="true">
            <QrCode size={30} className="text-pine" />
          </span>
          <span className="min-w-0 font-body text-xs text-pine-soft">
            QR code printed by Scribeless, opens
            <a href={letter.landing_url} target="_blank" rel="noopener" className="block truncate text-moss-deep underline">
              {letter.landing_url.replace(/^https:\/\//, "")}
            </a>
          </span>
        </div>
      )}
    </div>
  );
}

function Evidence({ letter }) {
  const address = letter.address;
  const recipient = letter.recipient;
  return (
    <div className="space-y-5">
      <div>
        <h3 className="m-0 mb-2 font-body text-xs font-semibold uppercase tracking-wide text-pine-soft">Facts it rests on</h3>
        {letter.facts.length === 0 ? (
          <p className="m-0 font-body text-sm text-pine-soft">None found that could be checked.</p>
        ) : (
          <ul className="m-0 list-none space-y-3 p-0">
            {letter.facts.map((fact) => (
              <li key={fact.quote} className="font-body text-sm text-pine">
                {fact.fact}
                <blockquote className="m-0 mt-1 border-l-2 border-moss/40 pl-3 text-xs italic text-pine-soft">“{fact.quote}”</blockquote>
                <a href={fact.url} target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1 text-xs text-moss-deep underline">
                  Found word for word on {hostPath(fact.url)} <ExternalLink size={11} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="m-0 mb-2 font-body text-xs font-semibold uppercase tracking-wide text-pine-soft">Addressed to</h3>
        <p className="m-0 font-body text-sm text-pine">
          {recipientName(letter)}
          {recipient?.role ? `, ${recipient.role}` : ""}
        </p>
        <p className="m-0 font-body text-xs text-pine-soft">
          {recipient?.source === "website" && "Named on their website."}
          {recipient?.source === "companies_house" && "Their only active director on Companies House."}
          {recipient?.source === "prospect" && "From the prospect record."}
          {!recipient && "No name found, so it goes to the founder."}
        </p>
        {address ? (
          <>
            <p className="m-0 mt-2 font-body text-sm text-pine">{addressLines(address).join(", ")}</p>
            <a href={address.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-body text-xs text-moss-deep underline">
              {address.source === "companies_house" ? "Registered office on Companies House" : `Printed on ${hostPath(address.url)}`}
              <ExternalLink size={11} aria-hidden="true" />
            </a>
            <span className="block font-body text-xs text-pine-soft">Postcode checked with postcodes.io.</span>
          </>
        ) : (
          <p className="m-0 mt-2 font-body text-sm text-pine-soft">No usable postal address.</p>
        )}
      </div>
    </div>
  );
}

function LetterDetail({ letter, settings, handwritingClass, onChanged, busy, setBusy }) {
  const { notify } = useAdmin();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(letter.body ?? "");

  const liveProblems = useMemo(
    () => (editing ? letterProblems(draft, { facts: letter.facts, senderName: settings.sender_name }) : letter.problems),
    [editing, draft, letter.facts, letter.problems, settings.sender_name],
  );

  async function act(label, fn, success) {
    setBusy(label);
    try {
      await fn();
      if (success) notify(success, "success");
      await onChanged();
    } catch (error) {
      notify(error.message, "error");
      await onChanged();
    } finally {
      setBusy(null);
    }
  }

  const s = letter.status;
  const canWrite = ["researched", "written", "needs_edit", "rejected"].includes(s);
  const canResearch = ["new", "failed", "no_facts", "no_address"].includes(s);
  const canEdit = ["written", "needs_edit", "rejected", "approved"].includes(s) && letter.body;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="m-0 font-display text-2xl text-pine">{letter.prospect?.company ?? letter.slug}</h2>
          <p className="m-0 mt-1 font-body text-xs text-pine-soft">
            <Link href={`/admin/outreach/prospect?id=${letter.prospect_id}`} className="underline">
              {prospectName(letter.prospect)}
            </Link>
            {letter.prospect?.website && (
              <>
                {" · "}
                <a href={/^https?:/.test(letter.prospect.website) ? letter.prospect.website : `https://${letter.prospect.website}`} target="_blank" rel="noopener" className="underline">
                  {hostPath(/^https?:/.test(letter.prospect.website) ? letter.prospect.website : `https://${letter.prospect.website}`)}
                </a>
              </>
            )}
          </p>
        </div>
        <StatusBadge map={LETTER_STATUS} status={s} />
      </div>

      {letter.status_detail && <Notice tone={s === "failed" ? "error" : "info"}>{letter.status_detail}</Notice>}

      {editing ? (
        <div className="space-y-2">
          <textarea
            aria-label="Letter text"
            className={`${inputClass} min-h-[18rem] font-body leading-relaxed`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <p className="m-0 font-body text-xs tabular-nums text-pine-soft">
            {wordCount(draft)} words ({MIN_WORDS} to {MAX_WORDS})
          </p>
        </div>
      ) : (
        <LetterPaper letter={letter} body={letter.body} handwritingClass={handwritingClass} />
      )}

      {liveProblems.length > 0 && (
        <Notice tone="warn" title={editing ? "Fix before saving to approve" : "Needs an edit before it can be approved"}>
          <ul className="m-0 list-disc pl-5">
            {liveProblems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Notice>
      )}

      <div className="flex flex-wrap gap-2">
        {editing ? (
          <>
            <Button variant="primary" busy={busy === "save"} onClick={() => act("save", () => editLetter(letter.id, draft), "Saved.").then(() => setEditing(false))}>
              <Check size={14} aria-hidden="true" /> Save
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </>
        ) : (
          <>
            {s === "written" && (
              <Button variant="primary" busy={busy === "approve"} disabled={Boolean(busy)} onClick={() => act("approve", () => reviewLetters([letter.id], true), "Approved.")}>
                <Check size={14} aria-hidden="true" /> Approve
              </Button>
            )}
            {s === "rejected" && letter.problems.length === 0 && (
              <Button busy={busy === "approve"} disabled={Boolean(busy)} onClick={() => act("approve", () => reviewLetters([letter.id], true), "Approved.")}>
                <Check size={14} aria-hidden="true" /> Approve after all
              </Button>
            )}
            {canEdit && (
              <Button disabled={Boolean(busy)} onClick={() => setEditing(true)}>
                <PenLine size={14} aria-hidden="true" /> Edit
              </Button>
            )}
            {canWrite && (
              <Button busy={busy === "write"} disabled={Boolean(busy)} onClick={() => act("write", () => writeLetter(letter.id), letter.body ? "Rewritten." : "Written.")}>
                <RotateCcw size={14} aria-hidden="true" /> {letter.body ? "Rewrite" : "Write"}
              </Button>
            )}
            {canResearch && (
              <Button busy={busy === "research"} disabled={Boolean(busy)} onClick={() => act("research", () => researchLetter(letter.id), "Researched.")}>
                <Search size={14} aria-hidden="true" /> {s === "new" ? "Research" : "Research again"}
              </Button>
            )}
            {["written", "needs_edit", "approved"].includes(s) && (
              <Button variant="danger" busy={busy === "reject"} disabled={Boolean(busy)} onClick={() => act("reject", () => reviewLetters([letter.id], false), "Rejected.")}>
                <X size={14} aria-hidden="true" /> Reject
              </Button>
            )}
          </>
        )}
      </div>

      <Card>
        <Evidence letter={letter} />
      </Card>
    </div>
  );
}

function SettingsCard({ settings, onSaved }) {
  const { isAdmin, notify } = useAdmin();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  const field = (key, label, hint, props = {}) => (
    <Field id={`ls-${key}`} label={label} hint={hint}>
      <input id={`ls-${key}`} className={inputClass} value={form[key] ?? ""} disabled={!isAdmin} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </Field>
  );

  async function save() {
    setSaving(true);
    try {
      await saveLetterSettings({
        mode: form.mode,
        sender_name: form.sender_name.trim(),
        sender_company: form.sender_company.trim(),
        campaign: form.campaign.trim(),
        landing_url: form.landing_url.trim(),
        scribeless_campaign_id: form.scribeless_campaign_id?.trim() || null,
        cost_per_letter_pence: Math.round(Number(form.cost_per_letter_pence)),
        model: form.model.trim(),
      });
      notify("Settings saved.", "success");
      await onSaved();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Settings" description={isAdmin ? "Letters are signed with the sender's name." : "Only admins can change these."}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="ls-mode" label="Sending" hint="Dry lists what would go. Draft adds them to Scribeless unpaid. Live also opens the payment link.">
          <select id="ls-mode" className={inputClass} value={form.mode} disabled={!isAdmin} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
            <option value="dry">Dry run</option>
            <option value="draft">Draft in Scribeless</option>
            <option value="live">Live</option>
          </select>
        </Field>
        {field("scribeless_campaign_id", "Scribeless campaign ID", "From the campaign whose template prints {{letter}} and a QR code of {{url}}.")}
        {field("sender_name", "Sender's name")}
        {field("sender_company", "Sender's company")}
        {field("campaign", "Campaign tag", "Lower case and dashes. Goes in the QR link as utm_campaign.")}
        {field("cost_per_letter_pence", "Cost per letter (pence)", "Used for spend and cost per scan.", { type: "number", min: 0 })}
        <div className="md:col-span-2">{field("landing_url", "QR link", "Must contain {slug}. {campaign} is filled in too.")}</div>
        {field("model", "Model", "OpenRouter model id for research and writing.")}
      </div>
      {isAdmin && (
        <div className="mt-4">
          <Button variant="primary" busy={saving} onClick={save}>Save settings</Button>
        </div>
      )}
    </Card>
  );
}

export function LettersBoard({ handwritingClass }) {
  const { isAdmin, notify } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selectedId = params.get("id");

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [stage, setStage] = useState(null);
  const [busy, setBusy] = useState(null);
  const [batch, setBatch] = useState(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const cancel = useRef(false);

  const load = useCallback(() => loadLetters().then(setData, (loadError) => setError(loadError.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = Object.fromEntries(STAGES.map((s) => [s.id, 0]));
    for (const l of data?.letters ?? []) c[STAGE_OF[l.status]] += 1;
    return c;
  }, [data]);

  const activeStage = stage ?? (counts.review ? "review" : STAGES.find((s) => counts[s.id])?.id ?? "review");
  const inStage = useMemo(
    () => (data?.letters ?? []).filter((l) => STAGE_OF[l.status] === activeStage).sort((a, b) => (a.prospect?.company ?? "").localeCompare(b.prospect?.company ?? "")),
    [data, activeStage],
  );
  const selected = data?.letters.find((l) => l.id === selectedId) ?? inStage[0] ?? null;

  const select = (id) => router.replace(`${pathname}?id=${id}`, { scroll: false });

  async function runBatch(kind) {
    const statuses = kind === "research" ? ["new"] : ["researched"];
    const queue = data.letters.filter((l) => statuses.includes(l.status)).slice(0, BATCH);
    if (!queue.length) return;
    cancel.current = false;
    let failed = 0;
    for (let i = 0; i < queue.length; i++) {
      if (cancel.current) break;
      setBatch({ kind, done: i, total: queue.length, current: queue[i].prospect?.company ?? queue[i].slug });
      try {
        await (kind === "research" ? researchLetter : writeLetter)(queue[i].id);
      } catch (runError) {
        failed += 1;
        if (i === 0 && /deployed|secret|sender/i.test(runError.message)) {
          notify(runError.message, "error");
          break;
        }
      }
      await load();
    }
    setBatch(null);
    if (failed) notify(`${failed} of ${queue.length} failed. They're marked so you can retry.`, "error");
  }

  async function add() {
    setBusy("add");
    try {
      const added = await addLetters(null);
      notify(added ? `Started ${added} ${added === 1 ? "letter" : "letters"}.` : "Every prospect with a website already has a letter.", "success");
      await load();
    } catch (addError) {
      notify(addError.message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function send() {
    setBusy("send");
    try {
      const result = await sendLetters();
      setSendResult(result);
      await load();
    } catch (sendError) {
      notify(sendError.message, "error");
      setSendOpen(false);
    } finally {
      setBusy(null);
    }
  }

  async function markPaid(ids) {
    setBusy("paid");
    try {
      const n = await markLettersSent(ids);
      notify(`Marked ${n} as posted.`, "success");
      await load();
    } catch (markError) {
      notify(markError.message, "error");
    } finally {
      setBusy(null);
    }
  }

  if (error) return <Notice tone="error" title="Couldn't load the letters">{error}</Notice>;
  if (!data) return <Spinner label="Loading letters" />;

  const { letters, settings } = data;
  const total = letters.length;
  const toResearch = letters.filter((l) => l.status === "new").length;
  const toWrite = letters.filter((l) => l.status === "researched").length;
  const approved = letters.filter((l) => l.status === "approved");
  const awaiting = letters.filter((l) => l.status === "awaiting_payment");
  const notStarted = Math.max(0, data.prospectsWithWebsite - total);
  const modeText = {
    dry: "Dry run: this only lists what would be sent. Nothing leaves the ERP.",
    draft: "Draft: adds them to the Scribeless campaign as unpaid recipients. Nothing is printed or charged.",
    live: "Live: adds them to Scribeless and opens checkout. Letters are printed and posted once the payment link is paid.",
  }[settings.mode];

  return (
    <>
      <PageHeader
        title="Letters"
        description="Handwritten letters, posted by Scribeless. Each one opens on a fact found word for word on the prospect's own website, and its QR code opens the quiz tagged to them."
        actions={
          <>
            {notStarted > 0 && (
              <Button busy={busy === "add"} disabled={Boolean(batch)} onClick={add}>
                Start letters for {notStarted} {notStarted === 1 ? "prospect" : "prospects"}
              </Button>
            )}
            <Button disabled={!toResearch || Boolean(batch) || Boolean(busy)} onClick={() => runBatch("research")}>
              <Search size={14} aria-hidden="true" /> Research {Math.min(BATCH, toResearch) || ""}
            </Button>
            <Button disabled={!toWrite || Boolean(batch) || Boolean(busy)} onClick={() => runBatch("write")}>
              <PenLine size={14} aria-hidden="true" /> Write {Math.min(BATCH, toWrite) || ""}
            </Button>
            {isAdmin && (
              <Button
                variant="primary"
                disabled={!approved.length || Boolean(batch)}
                onClick={() => {
                  setSendResult(null);
                  setSendOpen(true);
                }}
              >
                <Send size={14} aria-hidden="true" /> Send {approved.length} approved
              </Button>
            )}
          </>
        }
      />

      {!settings.sender_name && <Notice tone="warn" className="mb-4">Set the sender&apos;s name in Settings below before writing letters.</Notice>}

      {batch && (
        <Notice tone="info" className="mb-4">
          <div className="flex items-center justify-between gap-3">
            <span>
              {batch.kind === "research" ? "Researching" : "Writing"} {batch.done + 1} of {batch.total}: {batch.current}
            </span>
            <Button size="sm" variant="ghost" onClick={() => (cancel.current = true)}>Stop after this one</Button>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-100" aria-hidden="true">
            <div className="h-full rounded-full bg-sky-700 transition-all" style={{ width: `${(batch.done / batch.total) * 100}%` }} />
          </div>
        </Notice>
      )}

      {awaiting.length > 0 && (
        <Notice tone="warn" className="mb-4" title={`${awaiting.length} ${awaiting.length === 1 ? "letter is" : "letters are"} waiting for payment`}>
          <div className="flex flex-wrap items-center gap-3">
            {awaiting[0].checkout_url && (
              <a href={awaiting[0].checkout_url} target="_blank" rel="noopener" className="font-semibold underline">
                Open the Scribeless payment page
              </a>
            )}
            <Button size="sm" busy={busy === "paid"} onClick={() => markPaid(awaiting.map((l) => l.id))}>
              I&apos;ve paid, mark them posted
            </Button>
          </div>
        </Notice>
      )}

      {total === 0 ? (
        <EmptyState
          title="No letters yet"
          action={
            data.prospectsWithWebsite ? (
              <Button variant="primary" busy={busy === "add"} onClick={add}>
                Start letters for {data.prospectsWithWebsite} prospects
              </Button>
            ) : (
              <Link href="/admin/outreach/prospects/import" className="font-body text-sm font-semibold text-moss-deep underline">
                Import prospects
              </Link>
            )
          }
        >
          A letter is started for each prospect with a website, then researched, written and reviewed here before anything is posted.
        </EmptyState>
      ) : (
        <>
          <StageBar counts={counts} total={total} active={activeStage} onSelect={setStage} />

          <div className="mb-4 flex flex-wrap gap-1" role="tablist" aria-label="Letter stage">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={activeStage === s.id}
                onClick={() => setStage(s.id)}
                className={`rounded-full px-3 py-1 font-body text-xs font-semibold transition-colors ${
                  activeStage === s.id ? "bg-pine text-bone" : "bg-paper-raised text-pine-soft hover:text-pine"
                }`}
              >
                {s.label} <span className="tabular-nums opacity-70">{counts[s.id]}</span>
              </button>
            ))}
          </div>

          <div className="mb-8 grid gap-6 lg:grid-cols-[18rem_1fr]">
            <ul className="m-0 max-h-[70vh] list-none overflow-y-auto rounded-sm border border-pine/15 bg-bone p-0" aria-label="Letters">
              {inStage.length === 0 && <li className="px-4 py-6 text-center font-body text-sm text-pine-soft">Nothing here.</li>}
              {inStage.map((l) => {
                const active = selected?.id === l.id;
                return (
                  <li key={l.id} className="border-b border-pine/5 last:border-0">
                    <button
                      type="button"
                      onClick={() => select(l.id)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition-colors ${active ? "bg-paper-raised" : "hover:bg-paper"}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-body text-sm font-semibold text-pine">{l.prospect?.company ?? l.slug}</span>
                        <span className="block truncate font-body text-xs text-pine-soft">
                          {[l.recipient?.firstName ? recipientName(l) : null, l.address?.postalCode, l.prospect?.fields?.segment].filter(Boolean).join(" · ") || "Not researched"}
                        </span>
                      </span>
                      <StatusBadge map={LETTER_STATUS} status={l.status} />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div>
              {selected ? (
                <LetterDetail
                  key={`${selected.id}:${selected.updated_at}`}
                  letter={selected}
                  settings={settings}
                  handwritingClass={handwritingClass}
                  onChanged={load}
                  busy={busy}
                  setBusy={setBusy}
                />
              ) : (
                <p className="m-0 font-body text-sm text-pine-soft">Pick a letter.</p>
              )}
            </div>
          </div>
        </>
      )}

      <SettingsCard key={settings.updated_at} settings={settings} onSaved={load} />

      <Dialog
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        title={sendResult ? "Done" : `Send ${approved.length} approved ${approved.length === 1 ? "letter" : "letters"}`}
        description={sendResult ? null : modeText}
        actions={
          sendResult ? (
            <Button variant="primary" onClick={() => setSendOpen(false)}>Close</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setSendOpen(false)}>Cancel</Button>
              <Button variant="primary" busy={busy === "send"} onClick={send}>
                {settings.mode === "dry" ? "List them" : settings.mode === "draft" ? "Add to Scribeless" : `Send for ${pounds(approved.length * settings.cost_per_letter_pence)}`}
              </Button>
            </>
          )
        }
      >
        {sendResult ? (
          <div className="space-y-3 font-body text-sm text-pine">
            {sendResult.mode === "dry" && <p className="m-0">Dry run. These would go:</p>}
            {sendResult.mode === "draft" && <p className="m-0">Added {sendResult.queued} to Scribeless as unpaid recipients. Nothing is printed until checkout.</p>}
            {sendResult.mode === "live" &&
              (sendResult.checkoutUrl ? (
                <p className="m-0">
                  Queued {sendResult.queued}.{" "}
                  <a href={sendResult.checkoutUrl} target="_blank" rel="noopener" className="font-semibold underline">
                    Pay to send them
                  </a>
                  , then mark them posted.
                </p>
              ) : (
                <p className="m-0">Paid from Scribeless credit. They&apos;re marked posted.</p>
              ))}
            <ul className="m-0 list-disc pl-5 text-xs text-pine-soft">
              {sendResult.letters.map((l) => (
                <li key={l.url}>
                  {l.company} · {l.postcode}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="m-0 max-h-60 list-disc overflow-y-auto pl-5 font-body text-sm text-pine">
            {approved.map((l) => (
              <li key={l.id}>
                {l.prospect?.company} · {l.address?.postalCode}
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  );
}
