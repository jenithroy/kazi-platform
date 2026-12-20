// House rules for a handwritten letter. Shared by the letters edge function and /admin, so the
// editor shows the same problems the server enforces.

export const MAX_WORDS = 110;
export const MIN_WORDS = 40;

export function wordCount(text) {
  return String(text ?? "").trim().split(/\s+/).filter(Boolean).length;
}

export function landingUrl(template, { slug, campaign }) {
  return template.replaceAll("{slug}", encodeURIComponent(slug)).replaceAll("{campaign}", encodeURIComponent(campaign));
}

/** Problems with a letter, or [] when it is fine to put in front of a person for review. */
export function letterProblems(text, { facts, senderName }) {
  const problems = [];
  const body = String(text ?? "");
  const words = wordCount(body);
  if (words > MAX_WORDS) problems.push(`${words} words (max ${MAX_WORDS})`);
  if (words < MIN_WORDS) problems.push(`${words} words (min ${MIN_WORDS})`);
  if (/[—–]/.test(body)) problems.push("contains a long dash");
  if (/!/.test(body)) problems.push("contains an exclamation mark");
  if (/\{\{|\}\}/.test(body)) problems.push("unfilled placeholder");
  if (/https?:\/\/|www\./i.test(body)) problems.push("contains a link (the QR code carries it)");
  const senderFirst = String(senderName ?? "").trim().split(/\s+/)[0];
  if (!senderFirst || !body.includes(senderFirst)) problems.push("not signed by the sender");
  const opener = body.split(/\n/).find((l) => l.trim() && !/^(dear|hi|hello)\b/i.test(l.trim())) ?? "";
  const factWords = (facts ?? []).flatMap((f) => String(f.quote).toLowerCase().match(/[a-z]{5,}/g) ?? []);
  if (!factWords.some((w) => opener.toLowerCase().includes(w))) problems.push("first paragraph doesn't use a researched detail");
  return problems;
}
