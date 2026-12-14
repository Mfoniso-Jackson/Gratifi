import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { PaymentService } from "@/lib/services/PaymentService";
import { protocolError, protocolResponse } from "@/lib/services/ProtocolApiService";
import { clientKey, rateLimit } from "@/lib/services/rateLimit";
import { RecognitionEngine } from "@/lib/services/RecognitionEngine";
import { isDemoMode } from "@/lib/demo/mode";
import { applyDreamTip } from "@/lib/dreams/DreamService";
import { loadVenueAccess } from "@/lib/billing/access";
import { adminApiAccess, scopeToVenues } from "@/lib/auth/access";
import { coverFeePence } from "@/lib/payments/fees";
import { canTakeCardTips } from "@/lib/payouts/ConnectService";
import { isNoteOnly, NoteSchema, sendNote } from "@/lib/services/NoteService";

/** Latest tips, for signed-in admins and venue owners only (scoped to their venues). Tips include notes. */
export async function GET() {
  const access = await adminApiAccess();
  if (access instanceof Response) return access;
  const db = createServiceClient();
  const result = await scopeToVenues(db.from("recognition_events").select("*"), access).order("created_at", { ascending: false }).limit(100);
  if (result.error) return protocolError(result.error.message, 500);
  return Response.json(protocolResponse(result.data));
}

export async function POST(request: Request) {
  if (!(await rateLimit(`checkout:${clientKey(request.headers)}`))) return protocolError("Too many requests", 429);

  const form = await request.formData();
  // A hidden field people can't see; simple bots fill it in.
  if (String(form.get("website") ?? "") !== "") return protocolError("Not sent", 400);
  const noteOnly = isNoteOnly(form.get("amountPence"));
  const amountPence = Number(form.get("amountPence"));
  const workerId = String(form.get("workerId"));
  const venueId = String(form.get("venueId"));
  const message = String(form.get("message") ?? "");

  // Venues whose pilot ended without a plan don't take new tips (see venueAccess in lib/billing/plans.ts).
  const venue = await createServiceClient()
    .from("venues")
    .select("id, name, created_at, billing_exempt, stripe_account_id, stripe_charges_enabled")
    .eq("id", venueId)
    .maybeSingle();
  if (!venue.data) return protocolError("Venue not found", 404);
  if (!(await loadVenueAccess(createServiceClient(), venue.data)).takingTips) {
    return protocolError("This venue isn't taking thank-yous right now", 403);
  }

  if (noteOnly) {
    // A note on its own: no payment, so it's saved straight away. Limits stop a flood of free notes.
    if (!(await rateLimit(`note:${clientKey(request.headers)}`, 5, 10 * 60_000))) return protocolError("Too many notes. Try again later.", 429);
    if (!(await rateLimit(`note-staff:${workerId}`, 30, 60 * 60_000))) return protocolError("Too many notes. Try again later.", 429);
    const parsed = NoteSchema.safeParse({ workerId, venueId, message });
    if (!parsed.success) return protocolError(parsed.error.issues[0]?.message ?? "Write a few words to send a note.", 400);
    try {
      const note = await sendNote(createServiceClient(), parsed.data);
      return NextResponse.redirect(new URL(`/success?note=${note.id}`, request.url), 303);
    } catch {
      return protocolError("Staff member not found", 404);
    }
  }

  if (isDemoMode()) {
    // Demo mode skips Stripe Checkout and records the recognition as if payment had settled.
    const event = await new RecognitionEngine(createServiceClient()).createFromPaidIntent({
      workerId,
      venueId,
      amountPence,
      currency: "GBP",
      message,
      stripePaymentIntentId: `pi_demo_${crypto.randomUUID()}`,
      stripeStatus: "paid",
      feeCoveredPence: form.get("coverFee") === "on" ? coverFeePence(amountPence) : 0
    });
    const dreamTip =
      form.get("dreamLinked") === "on"
        ? await applyDreamTip(createServiceClient(), { workerId, amountPence, recognitionId: event.id })
        : null;
    const query = dreamTip
      ? `event=${event.id}&dream=1&match=${dreamTip.match}&before=${dreamTip.before}`
      : `event=${event.id}`;
    return NextResponse.redirect(new URL(`/success?${query}`, request.url), 303);
  }

  // Tips are paid to the venue's own Stripe account; until it's set up, card tips can't be taken.
  if (!canTakeCardTips(venue.data)) return protocolError("This venue hasn't finished setting up card tips", 409);

  const session = await new PaymentService().createCheckoutSession({
    workerId,
    venueId,
    amountPence,
    message,
    dreamLinked: form.get("dreamLinked") === "on",
    coverFee: form.get("coverFee") === "on",
    venueAccountId: venue.data.stripe_account_id
  });
  if (!session.url) return protocolError("Stripe did not return a checkout URL", 500);
  return NextResponse.redirect(session.url, 303);
}
