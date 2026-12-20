// Turns outreach_pipeline() rows (migration 011) into the numbers /admin/outreach/pipeline draws.
//
// Each channel gets its own funnel. Email: reached when a sequence email went out, engaged on a
// reply or a quiz session tied to their address. Letter: reached once the letter is posted,
// engaged when its QR code opens the quiz (utm_source=letter). A quiz that came from a letter
// counts for the letter only, so one quote is never claimed by both.

export const CHANNELS = [
  { id: "email", label: "Email", color: "#3f8f5c" },
  { id: "letter", label: "Letter", color: "#6a4ce2" },
];

export const STAGES = [
  { id: "reached", label: "Reached" },
  { id: "engaged", label: "Engaged" },
  { id: "finished", label: "Finished the quiz" },
  { id: "quote", label: "Quote request" },
];

const fromLetter = (row) => row.quiz_source === "letter";

export function channelStages(row) {
  const emailed = row.emails_sent > 0;
  const posted = row.letter_status === "sent";
  const emailQuiz = emailed && row.quiz_session_id && !fromLetter(row);
  const letterQuiz = posted && fromLetter(row);
  return {
    email: {
      reached: emailed,
      engaged: emailed && (Boolean(row.replied_at) || Boolean(emailQuiz)),
      finished: Boolean(emailQuiz && row.quiz_completed_at),
      quote: Boolean(emailQuiz && row.quote_id),
    },
    letter: {
      reached: posted,
      engaged: Boolean(letterQuiz),
      finished: Boolean(letterQuiz && row.quiz_completed_at),
      quote: Boolean(letterQuiz && row.quote_id),
    },
  };
}

/** Furthest point a prospect has reached on any channel. */
export function overallStage(row) {
  const s = channelStages(row);
  const any = (stage) => s.email[stage] || s.letter[stage] || (stage === "quote" && Boolean(row.quote_id));
  if (any("quote")) return "quote";
  if (any("finished") || row.quiz_completed_at) return "finished";
  if (any("engaged") || row.quiz_session_id) return "engaged";
  if (any("reached")) return "reached";
  return "not_reached";
}

export function summarise(rows, costPerLetterPence) {
  const funnels = Object.fromEntries(CHANNELS.map((c) => [c.id, Object.fromEntries(STAGES.map((s) => [s.id, 0]))]));
  const overall = { prospects: rows.length, reached: 0, engaged: 0, quotes: 0 };
  for (const row of rows) {
    const s = channelStages(row);
    for (const channel of CHANNELS) for (const stage of STAGES) if (s[channel.id][stage.id]) funnels[channel.id][stage.id] += 1;
    const stage = overallStage(row);
    if (stage !== "not_reached") overall.reached += 1;
    if (["engaged", "finished", "quote"].includes(stage)) overall.engaged += 1;
    if (stage === "quote") overall.quotes += 1;
  }
  const lettersSent = funnels.letter.reached;
  const spendPence = lettersSent * costPerLetterPence;
  return {
    overall,
    funnels,
    letters: {
      sent: lettersSent,
      spendPence,
      costPerScanPence: funnels.letter.engaged ? Math.round(spendPence / funnels.letter.engaged) : null,
      costPerQuotePence: funnels.letter.quote ? Math.round(spendPence / funnels.letter.quote) : null,
    },
  };
}

export const pounds = (pence) =>
  pence == null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);
