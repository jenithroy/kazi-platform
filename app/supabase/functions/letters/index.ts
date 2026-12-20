// Supabase Edge Function: handwritten letters (see docs/letters.md).
//
// Staff call it from /admin/outreach/letters, one letter per request so each stays well inside
// the function time limit and the page can show progress:
//   { action: "research", id } | { action: "write", id } | { action: "edit", id, body }
// Admins send: { action: "send" } hands every approved letter to Scribeless, per letter_settings.mode.

import { corsHeaders, errorMessage, HttpError, json, requireStaff, serviceClient } from "../_shared/outreach/http.ts";
import { editOne, researchOne, sendApproved, writeOne } from "../_shared/letters/service.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const staff = await requireStaff(req);
    const body = await req.json().catch(() => ({}));
    const db = serviceClient();

    if (body?.action === "send") {
      if (!staff.isAdmin) throw new HttpError(403, "Only admins can send letters.");
      return json(await sendApproved(db));
    }
    if (typeof body?.id !== "string" || !UUID.test(body.id)) throw new HttpError(400, "Send the letter's id.");
    switch (body.action) {
      case "research":
        return json(await researchOne(db, body.id));
      case "write":
        return json(await writeOne(db, body.id));
      case "edit":
        if (typeof body.body !== "string") throw new HttpError(400, "Send the letter's new text as body.");
        return json(await editOne(db, body.id, body.body));
      default:
        throw new HttpError(400, "Unknown action. Use research, write, edit or send.");
    }
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error(error);
    return json({ error: errorMessage(error) }, 500);
  }
});
