// Research one business for a letter: read its own website, have the model pull out a couple of
// specific facts, the founder's name and a postal address, then keep only what can be checked.
// Every fact must come with a quote that appears word for word on the page it cites, and every
// address must have a real UK postcode (postcodes.io). Anything that fails is dropped, never guessed.

const PATHS = ["", "/about", "/pages/about", "/pages/about-us", "/about-us", "/our-story", "/pages/our-story", "/contact", "/pages/contact"];
const MAX_PAGE_CHARS = 12000;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

export function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|address|section|footer)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;|&lsquo;|&#x27;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&[a-z]+;|&#\d+;/gi, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n\s*/g, "\n")
    .trim();
}

const normalise = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

/** True when the quote (at least 12 characters) appears in the page text, ignoring case and spacing. */
export function quoteAppears(quote, pageText) {
  const q = normalise(quote);
  return q.length >= 12 && normalise(pageText).includes(q);
}

export const UK_POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i;

async function fetchPage(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    if (!res.ok || !(res.headers.get("content-type") || "").includes("html")) return null;
    return { url: res.url, text: htmlToText(await res.text()).slice(0, MAX_PAGE_CHARS) };
  } catch {
    return null;
  }
}

export async function readSite(website) {
  const base = new URL(/^https?:\/\//.test(website) ? website : `https://${website}`);
  const fetched = await Promise.all(PATHS.map((p) => fetchPage(new URL(p || "/", base.origin).toString())));
  const pages = [];
  const seen = new Set();
  for (const page of fetched) {
    if (!page || seen.has(page.url) || page.text.length < 200) continue;
    seen.add(page.url);
    pages.push(page);
    if (pages.length >= 4) break;
  }
  return pages;
}

export async function validatePostcode(postcode, fetchImpl = fetch) {
  const m = String(postcode ?? "").match(UK_POSTCODE);
  if (!m) return null;
  const formatted = `${m[1]} ${m[2]}`.toUpperCase();
  try {
    const res = await fetchImpl(`https://api.postcodes.io/postcodes/${encodeURIComponent(formatted)}/validate`, { signal: AbortSignal.timeout(10000) });
    const body = await res.json();
    return body.result === true ? formatted : null;
  } catch {
    return null;
  }
}

const SYSTEM = `You research a UK business from pages of its own website, for a short handwritten letter from a garment factory.

Return JSON only:
{
  "facts": [{ "fact": "one specific, current, positive detail in plain words", "quote": "exact words copied from the page that prove it", "url": "the page it came from" }],
  "founder": { "first_name": "...", "last_name": "...", "role": "...", "quote": "exact words naming them", "url": "..." } | null,
  "address": { "address1": "...", "address2": "", "city": "...", "postcode": "...", "quote": "the address exactly as written on the page", "url": "..." } | null
}

Rules:
- Use only what the pages say. Never use outside knowledge. Never guess.
- Give 1 or 2 facts, most specific first: a product, a collection, a place, a value they state, how long they've been going. Skip generic marketing lines.
- Every quote must be copied character for character from the page text, 12 to 200 characters.
- founder: only a person the site names as founder, owner or director. Otherwise null.
- address: only a postal address printed on the site (shop, studio, office or HQ), not a returns warehouse or a PO box. Otherwise null.`;

export async function research(prospect, { model, ask, pagesImpl = readSite, postcodeCheck = validatePostcode }) {
  const pages = await pagesImpl(prospect.website);
  if (!pages.length) return { ok: false, reason: "website could not be read", pages: [] };

  const raw = await ask({
    model,
    system: SYSTEM,
    user: JSON.stringify({ business: prospect.company, pages: pages.map((p) => ({ url: p.url, text: p.text })) }),
  });

  const textFor = (url) => pages.find((p) => p.url === url)?.text ?? pages.map((p) => p.text).join("\n");
  const facts = (Array.isArray(raw?.facts) ? raw.facts : [])
    .filter((f) => f && typeof f.fact === "string" && f.fact.trim() && quoteAppears(f.quote, textFor(f.url)))
    .slice(0, 2)
    .map((f) => ({ fact: f.fact.trim(), quote: f.quote.trim(), url: f.url }));

  const f = raw?.founder;
  const founder =
    f && f.first_name && quoteAppears(f.quote, textFor(f.url)) && normalise(f.quote).includes(normalise(f.first_name))
      ? { firstName: f.first_name.trim(), lastName: (f.last_name || "").trim(), role: (f.role || "").trim(), quote: f.quote, url: f.url }
      : null;

  let address = null;
  const a = raw?.address;
  if (a && a.address1 && a.city && quoteAppears(a.quote, textFor(a.url))) {
    const postcode = await postcodeCheck(a.postcode);
    if (postcode && normalise(a.quote).replace(/\s/g, "").includes(postcode.toLowerCase().replace(/\s/g, ""))) {
      address = { address1: a.address1.trim(), address2: (a.address2 || "").trim(), city: a.city.trim(), postalCode: postcode, country: "GB", quote: a.quote, url: a.url };
    }
  }

  return { ok: facts.length > 0, reason: facts.length ? null : "no verifiable facts", facts, founder, address, pages: pages.map((p) => p.url) };
}
