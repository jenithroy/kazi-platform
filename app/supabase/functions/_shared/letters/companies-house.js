// The public Companies House register: a company's registered office, and its director when it
// has exactly one active one. Officers' correspondence addresses are never used: they can be
// home addresses.
const BASE = "https://find-and-update.company-information.service.gov.uk/company";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

async function page(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
  return res.ok ? res.text() : null;
}

const clean = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();

/** "Unit 4 Hurricane 52, Estuary Business Park, Liverpool, United Kingdom, L24 8RF" -> address parts. */
export function parseOffice(line) {
  const parts = line.split(",").map((p) => p.trim()).filter((p) => p && !/^(united kingdom|england|scotland|wales|northern ireland|uk)$/i.test(p));
  if (parts.length < 3) return null;
  const postalCode = parts.pop();
  const city = parts.pop();
  return { address1: parts.slice(0, 2).join(", "), address2: parts.slice(2).join(", "), city, postalCode };
}

export function parseDirectors(html) {
  const directors = [];
  for (const block of html.split(/<div class="appointment-\d+">/).slice(1)) {
    const name = block.match(/id="officer-name-\d+">\s*<a[^>]*>([^<]+)<\/a>/)?.[1];
    const status = block.match(/officer-status-tag-\d+[^>]*>([^<]+)</)?.[1]?.trim();
    const role = clean(block.match(/id="officer-role-\d+"[^>]*>([\s\S]*?)<\/dd>/)?.[1] ?? "");
    if (!name || status !== "Active" || !/director/i.test(role)) continue;
    const [surname, given = ""] = name.split(",").map((s) => s.trim());
    const titleCase = (s) => s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
    directors.push({ firstName: titleCase(given.split(/\s+/)[0] || ""), lastName: titleCase(surname), role: "Director" });
  }
  return directors;
}

export async function lookupCompany(number) {
  if (!/^[A-Z0-9]{8}$/i.test(String(number ?? ""))) return null;
  const [overview, officers] = await Promise.all([page(`${BASE}/${number}`), page(`${BASE}/${number}/officers`)]);
  if (!overview) return null;
  const office = overview.match(/id="reg-address-value"[^>]*>([\s\S]*?)<\/dd>/)?.[1] ?? overview.match(/id="roa-address"[^>]*>([\s\S]*?)<\/span>/)?.[1];
  const status = clean(overview.match(/id="company-status"[^>]*>([\s\S]*?)<\/dd>/)?.[1] ?? "");
  const directors = officers ? parseDirectors(officers) : [];
  return {
    active: /^active$/i.test(status),
    office: office ? parseOffice(clean(office)) : null,
    soleDirector: directors.length === 1 ? directors[0] : null,
    url: `${BASE}/${number}`,
  };
}
