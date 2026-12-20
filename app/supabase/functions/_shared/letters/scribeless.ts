// Scribeless (UK handwritten mail), docs.scribeless.co. Adding recipients leaves them pending:
// nothing is printed or charged. Checkout returns a hosted payment link (or pays from prepaid
// credit), and only then are letters fulfilled. The campaign's template prints {{letter}} and a
// QR code of {{url}}.

const BASE = Deno.env.get("SCRIBELESS_API_BASE") ?? "https://platform.scribeless.co/api";

async function call(path: string, body: unknown) {
  const key = Deno.env.get("SCRIBELESS_API_KEY");
  if (!key) throw new Error("The SCRIBELESS_API_KEY function secret isn't set.");
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let data: unknown = text;
  try {
    data = JSON.parse(text);
  } catch {
    // plain-text error body
  }
  if (!res.ok) throw new Error(`Scribeless ${path} ${res.status}: ${(typeof data === "string" ? data : JSON.stringify(data)).slice(0, 300)}`);
  return data;
}

export type LetterRecipient = {
  slug: string;
  company: string | null;
  email: string | null;
  website: string | null;
  recipient: { firstName?: string; lastName?: string } | null;
  address: { address1: string; address2?: string; city: string; postalCode: string };
  body: string;
  landingUrl: string;
};

export function toRecipient(letter: LetterRecipient) {
  const site = letter.website ? (/^https?:/.test(letter.website) ? letter.website : `https://${letter.website}`) : null;
  return {
    firstName: letter.recipient?.firstName || "The",
    lastName: letter.recipient?.lastName || "Founder",
    company: letter.company ?? undefined,
    email: letter.email ?? undefined,
    domain: site ? new URL(site).hostname.replace(/^www\./, "") : undefined,
    address: {
      address1: letter.address.address1,
      address2: letter.address.address2 || undefined,
      city: letter.address.city,
      postalCode: letter.address.postalCode,
      country: "GB",
    },
    variables: { externalId: letter.slug, letter: letter.body, url: letter.landingUrl },
  };
}

export async function addRecipients(campaignId: string, letters: LetterRecipient[]) {
  return call("/recipients", { campaignId, data: letters.map(toRecipient) });
}

export async function checkout(campaignId: string): Promise<{ checkoutUrl?: string; invoiceUrl?: string }> {
  return (await call("/recipients/checkout", { campaignId })) as { checkoutUrl?: string; invoiceUrl?: string };
}
