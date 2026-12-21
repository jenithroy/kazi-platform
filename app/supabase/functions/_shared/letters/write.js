// Write the letter from verified facts only, then check it against the house rules. The QR code
// and short link are printed by the Scribeless template from the {{url}} variable, so the letter
// itself only has to point at them.
import { MAX_WORDS, letterProblems } from "./rules.js";

const SYSTEM = `You write a short letter that a pen-plotter will handwrite and post to a UK food, drink, beauty or lifestyle brand. The sender runs a garment factory in Kathmandu, Nepal. The only thing being offered is custom hoodies, from 100 pieces per style, with custom embroidery (for example a logo or wording stitched on) and the customer's own neck labels.

Write like a real person writing one letter, warm and plain. Structure:
1. Greeting by first name if given, otherwise "Hello".
2. Open on ONE of the researched details, in your own words, showing you actually looked.
3. One or two sentences on why you're writing: branded hoodies as merch for their fans, staff, pop-ups or a merch drop, with their own embroidery, made properly in small runs. They are not a clothing brand, so frame it as merch for their brand. Never offer t-shirts, sweatpants, jackets, printing or anything other than hoodies.
4. One clear ask: scan the QR code below to see if a hoodie run would suit them (it takes a minute).
5. Sign off with the sender's first name and company.

Rules:
- 60 to ${MAX_WORDS} words in total. British English.
- Only use the facts given. No prices, lead times, discounts, client names or claims beyond the factory facts above.
- No links, no exclamation marks, no em dashes, no emoji, no "I hope this finds you well".
- Use line breaks between paragraphs.

Reply with JSON only: {"letter": "..."}`;

export async function writeLetter({ company, founder, facts, sender, model, ask }) {
  const brief = {
    business: company,
    first_name: founder?.firstName ?? null,
    researched_details: facts.map((f) => f.fact),
    sender: `${sender.name}, ${sender.company}`,
  };
  let feedback = "";
  let result = { letter: "", problems: ["the model returned nothing"] };
  for (let attempt = 0; attempt < 3; attempt++) {
    const out = await ask({ model, system: SYSTEM, user: JSON.stringify(brief) + feedback, temperature: 0.7 });
    const letter = String(out?.letter ?? "").replace(/\r/g, "").trim();
    result = { letter, problems: letterProblems(letter, { facts, senderName: sender.name }) };
    if (!result.problems.length) break;
    feedback = `\n\nYour last letter had these problems: ${result.problems.join("; ")}. Rewrite it.`;
  }
  return result;
}
