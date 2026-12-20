"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAdmin } from "@/components/admin/AdminShell";
import { loadPipeline } from "@/lib/letters-api";
import { CHANNELS, STAGES, channelStages, overallStage, pounds, summarise } from "@/lib/pipeline";
import { Badge, Card, EmptyState, Notice, PageHeader, Spinner, inputClass, relativeTime } from "@/components/admin/ui";
import { LETTER_STATUS, Pagination, prospectName } from "@/components/admin/outreach/parts";

const PAGE_SIZE = 50;

const OVERALL = {
  not_reached: { label: "Not reached", tone: "neutral" },
  reached: { label: "Reached", tone: "blue" },
  engaged: { label: "Engaged", tone: "green" },
  finished: { label: "Finished quiz", tone: "green" },
  quote: { label: "Quote request", tone: "green" },
};

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "engaged", label: "Engaged", test: (stage) => ["engaged", "finished", "quote"].includes(stage) },
  { id: "waiting", label: "Reached, no response", test: (stage) => stage === "reached" },
  { id: "not_reached", label: "Not reached", test: (stage) => stage === "not_reached" },
];

function Tile({ label, value, note }) {
  return (
    <div className="rounded-sm border border-pine/15 bg-bone px-5 py-4">
      <span className="block font-body text-xs text-pine-soft">{label}</span>
      <span className="mt-1 block font-body text-3xl font-semibold text-pine">{value}</span>
      {note && <span className="mt-1 block font-body text-xs text-pine-soft">{note}</span>}
    </div>
  );
}

function Funnel({ channel, counts, scale, emptyText }) {
  const [hover, setHover] = useState(null);
  const reached = counts.reached;
  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: channel.color }} />
          {channel.label}
        </span>
      }
      description={reached ? `${reached} reached` : null}
    >
      {reached === 0 ? (
        <p className="m-0 py-6 text-center font-body text-sm text-pine-soft">{emptyText}</p>
      ) : (
        <div className="relative" onMouseLeave={() => setHover(null)}>
          <ul className="m-0 list-none space-y-3 p-0" aria-label={`${channel.label} funnel`}>
            {STAGES.map((stage) => {
              const value = counts[stage.id];
              const share = reached ? Math.round((value / reached) * 100) : 0;
              const width = scale ? (value / scale) * 100 : 0;
              const tip = `${stage.label}: ${value} of ${reached} reached (${share}%)`;
              return (
                <li key={stage.id} className="grid grid-cols-[8.5rem_1fr] items-center gap-3">
                  <span className="font-body text-xs text-pine-soft">{stage.label}</span>
                  <button
                    type="button"
                    className="group relative flex h-7 items-center rounded-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-moss/40"
                    aria-label={tip}
                    onMouseEnter={() => setHover({ stage: stage.id, tip })}
                    onFocus={() => setHover({ stage: stage.id, tip })}
                    onBlur={() => setHover(null)}
                  >
                    <span className="absolute inset-y-[6px] left-0 right-0 rounded-sm bg-paper-raised/60" aria-hidden="true" />
                    {value > 0 && (
                      <span
                        aria-hidden="true"
                        className="relative h-4 rounded-r-[4px]"
                        style={{ width: `max(${width}%, 4px)`, background: channel.color, opacity: hover && hover.stage !== stage.id ? 0.55 : 1 }}
                      />
                    )}
                    <span className="relative ml-2 font-body text-xs font-semibold tabular-nums text-pine">{value}</span>
                    {hover?.stage === stage.id && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute -top-8 left-0 z-10 whitespace-nowrap rounded-sm bg-pine px-2 py-1 font-body text-xs text-bone shadow"
                      >
                        {tip}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}

function Dot({ on, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-body text-xs text-pine">
      <span aria-hidden="true" className={`inline-block h-2 w-2 rounded-full ${on ? "bg-pine" : "border border-pine/30"}`} />
      {label}
    </span>
  );
}

function lastActivity(row) {
  return [row.last_email_at, row.replied_at, row.letter_sent_at, row.quiz_started_at, row.quiz_completed_at, row.quote_at]
    .filter(Boolean)
    .sort()
    .at(-1);
}

export function Pipeline() {
  const { now } = useAdmin();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    loadPipeline().then(setData, (loadError) => setError(loadError.message));
  }, []);

  const summary = useMemo(() => (data ? summarise(data.rows, data.costPerLetterPence) : null), [data]);
  const rows = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const test = FILTERS.find((f) => f.id === filter).test;
    return data.rows
      .map((row) => ({ ...row, stage: overallStage(row), channels: channelStages(row) }))
      .filter((row) => test(row.stage))
      .filter((row) => !q || [row.company, row.email, row.first_name, row.last_name, row.segment].some((v) => v?.toLowerCase().includes(q)));
  }, [data, filter, query]);

  if (error) return <Notice tone="error" title="Couldn't load the pipeline">{error}</Notice>;
  if (!data) return <Spinner label="Loading the pipeline" />;

  const scale = Math.max(1, ...CHANNELS.map((c) => summary.funnels[c.id].reached));
  const counts = Object.fromEntries(FILTERS.map((f) => [f.id, data.rows.filter((r) => f.test(overallStage(r))).length]));

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Every prospect across email, letters and the quiz: who has been reached, who responded and who asked for a quote."
      />

      {data.rows.length === 0 ? (
        <EmptyState
          title="No prospects yet"
          action={
            <Link href="/admin/outreach/prospects/import" className="font-body text-sm font-semibold text-moss-deep underline">
              Import prospects
            </Link>
          }
        >
          The pipeline fills in as prospects are imported and contacted.
        </EmptyState>
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Tile label="Prospects" value={summary.overall.prospects} />
            <Tile label="Reached" value={summary.overall.reached} note="by email or a posted letter" />
            <Tile label="Engaged" value={summary.overall.engaged} note="replied or opened the quiz" />
            <Tile label="Quote requests" value={summary.overall.quotes} />
            <Tile
              label="Letter spend"
              value={pounds(summary.letters.spendPence)}
              note={
                summary.letters.costPerScanPence != null
                  ? `${pounds(summary.letters.costPerScanPence)} per scan`
                  : `${summary.letters.sent} posted at ${pounds(data.costPerLetterPence)} each`
              }
            />
          </div>

          <div className="mb-8 grid gap-4 lg:grid-cols-2">
            {CHANNELS.map((channel) => (
              <Funnel
                key={channel.id}
                channel={channel}
                counts={summary.funnels[channel.id]}
                scale={scale}
                emptyText={channel.id === "email" ? "No sequence emails sent yet." : "No letters posted yet."}
              />
            ))}
          </div>

          <Card title="Prospects" description="Furthest stage on any channel. The table is the full data behind the charts.">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter prospects">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={filter === f.id}
                    onClick={() => {
                      setFilter(f.id);
                      setPage(0);
                    }}
                    className={`rounded-full px-3 py-1 font-body text-xs font-semibold transition-colors ${
                      filter === f.id ? "bg-pine text-bone" : "bg-paper-raised text-pine-soft hover:text-pine"
                    }`}
                  >
                    {f.label} <span className="tabular-nums opacity-70">{counts[f.id]}</span>
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Search company, name or segment"
                aria-label="Search prospects"
                className={`${inputClass} sm:max-w-xs`}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse font-body text-sm">
                <thead>
                  <tr className="border-b border-pine/10 text-left text-xs text-pine-soft">
                    <th className="px-3 py-2 font-semibold">Company</th>
                    <th className="px-3 py-2 font-semibold">Stage</th>
                    <th className="px-3 py-2 font-semibold">Email</th>
                    <th className="px-3 py-2 font-semibold">Letter</th>
                    <th className="px-3 py-2 font-semibold">Quiz</th>
                    <th className="px-3 py-2 font-semibold">Last activity</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((row) => {
                    const letter = row.letter_status ? LETTER_STATUS[row.letter_status] : null;
                    const last = lastActivity(row);
                    return (
                      <tr key={row.prospect_id} className="border-b border-pine/5 align-top">
                        <td className="px-3 py-2.5">
                          <Link href={`/admin/outreach/prospect?id=${row.prospect_id}`} className="font-semibold text-pine hover:underline">
                            {row.company || row.email}
                          </Link>
                          <span className="block text-xs text-pine-soft">
                            {[prospectName(row), row.segment].filter(Boolean).join(" · ")}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={OVERALL[row.stage].tone}>{OVERALL[row.stage].label}</Badge>
                        </td>
                        <td className="px-3 py-2.5">
                          {row.emails_sent > 0 ? (
                            <span className="flex flex-col gap-1">
                              <Dot on label={`${row.emails_sent} sent`} />
                              {row.replied_at && <Dot on label="Replied" />}
                            </span>
                          ) : (
                            <span className="text-xs text-pine-soft">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {letter ? (
                            <Link href={`/admin/outreach/letters?id=${row.letter_id}`} className="hover:opacity-80">
                              <Badge tone={letter.tone}>{letter.label}</Badge>
                            </Link>
                          ) : (
                            <span className="text-xs text-pine-soft">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.quiz_session_id ? (
                            <span className="flex flex-col gap-1">
                              <Dot on label={row.quiz_source === "letter" ? "Scanned the letter" : "Opened the quiz"} />
                              {row.quiz_completed_at && <Dot on label={row.quiz_result === "call" ? "Finished: call" : "Finished"} />}
                              {row.quote_id && <Dot on label="Quote request" />}
                            </span>
                          ) : (
                            <span className="text-xs text-pine-soft">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-pine-soft">{last ? relativeTime(last, now) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Pagination page={page} total={rows.length} pageSize={PAGE_SIZE} onPage={setPage} label="prospects" />
              {rows.length === 0 && <p className="m-0 py-6 text-center font-body text-sm text-pine-soft">No prospects match.</p>}
            </div>
          </Card>
        </>
      )}
    </>
  );
}
