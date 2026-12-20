// One JSON-returning chat call through OpenRouter (function secret OPENROUTER_API_KEY).

type Ask = { model: string; system: string; user: string; temperature?: number };

export async function askJson({ model, system, user, temperature = 0.3 }: Ask) {
  const key = Deno.env.get("OPENROUTER_API_KEY");
  if (!key) throw new Error("The OPENROUTER_API_KEY function secret isn't set.");
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = await res.json();
  const text: string = body?.choices?.[0]?.message?.content ?? "";
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
}
