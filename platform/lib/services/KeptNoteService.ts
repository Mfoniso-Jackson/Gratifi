/**
 * "Keep this one" (migration 022): staff star the notes that meant something to them. Private to the
 * staff member: managers never see it, and the pilot only counts how many staff kept at least one.
 */
export type ThanksKind = "tip" | "note";

export interface KeptRow {
  worker_id: string;
  recognition_event_id: string | null;
  note_id: string | null;
}

export const keptKey = (kind: ThanksKind, id: string) => `${kind}:${id}`;

/** The set of kept items, as "tip:<id>" and "note:<id>" keys. */
export function keptSet(rows: KeptRow[]) {
  return new Set(rows.map((r) => (r.recognition_event_id ? keptKey("tip", r.recognition_event_id) : keptKey("note", String(r.note_id)))));
}

/**
 * Stars or unstars a note for one of the signed-in staff member's own worker records. Returns the new
 * state, or throws if the note isn't theirs or has no words to keep.
 */
export async function toggleKept(db: any, workerIds: string[], kind: ThanksKind, id: string) {
  const table = kind === "tip" ? "recognition_events" : "thank_you_notes";
  const item = (await db.from(table).select("id, worker_id, message").eq("id", id).maybeSingle()).data;
  if (!item || !workerIds.includes(item.worker_id)) throw new Error("Note not found.");
  if (!String(item.message ?? "").trim()) throw new Error("There's no note to keep.");

  const column = kind === "tip" ? "recognition_event_id" : "note_id";
  const existing = (await db.from("kept_notes").select("id").eq("worker_id", item.worker_id).eq(column, id).maybeSingle()).data;
  if (existing) {
    await db.from("kept_notes").delete().eq("id", existing.id);
    return false;
  }
  const saved = await db.from("kept_notes").insert({
    worker_id: item.worker_id,
    recognition_event_id: kind === "tip" ? id : null,
    note_id: kind === "note" ? id : null
  });
  if (saved.error) throw saved.error;
  return true;
}

/** For the pilot: how many active staff at pilot venues kept at least one note. Never who. */
export function staffWhoKept(rows: Array<{ worker_id: string }>, staffIds: string[]) {
  const ids = new Set(staffIds);
  return new Set(rows.map((r) => r.worker_id).filter((id) => ids.has(id))).size;
}
