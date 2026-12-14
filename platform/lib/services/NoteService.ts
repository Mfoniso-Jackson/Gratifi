import { z } from "zod";

/**
 * Notes without a tip (migration 020). A customer can thank someone in words alone. No money moves, so
 * nothing goes to Stripe, payroll or the permanent record, and nothing about the sender is stored.
 */
export const NoteSchema = z.object({
  venueId: z.string().uuid(),
  workerId: z.string().uuid(),
  message: z.string().trim().min(2, "Write a few words to send a note.").max(280)
});

export type NoteInput = z.infer<typeof NoteSchema>;

/** A tip form posted with no amount (or "0") is a note on its own. */
export function isNoteOnly(amount: FormDataEntryValue | null) {
  return amount === null || amount === "" || amount === "0";
}

export async function sendNote(db: any, input: NoteInput) {
  const valid = NoteSchema.parse(input);
  // The note must go to an active staff member of this venue.
  const worker = (await db.from("workers").select("id, venue_id, status").eq("id", valid.workerId).maybeSingle()).data;
  if (!worker || worker.venue_id !== valid.venueId || worker.status !== "active") throw new Error("Staff member not found.");
  const saved = await db
    .from("thank_you_notes")
    .insert({ venue_id: valid.venueId, worker_id: valid.workerId, message: valid.message })
    .select("*")
    .single();
  if (saved.error) throw saved.error;
  return saved.data;
}

/** Tips and notes together, newest first, for the staff page. */
export function mergeThanks<T extends { created_at: string }, N extends { created_at: string }>(tips: T[], notes: N[]) {
  return [
    ...tips.map((tip) => ({ kind: "tip" as const, ...tip })),
    ...notes.map((note) => ({ kind: "note" as const, ...note }))
  ].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}
