import { randomBytes } from "node:crypto";
import { isCounted } from "@/lib/services/StaffService";
import { HashService } from "@/lib/services/HashService";

/**
 * Share links (migration 023): a staff member makes a private link that shows the notes they've kept,
 * to anyone they choose. The link belongs to the person, not the venue: it keeps working after they
 * leave, and only they can switch it off. It never shows tip amounts or anything about the customer.
 */

export const newShareToken = () => randomBytes(18).toString("base64url");

/** A token is 24 URL-safe characters. Anything else is rejected before touching the database. */
export const isShareToken = (token: string) => /^[A-Za-z0-9_-]{24}$/.test(token);

interface ShareRow {
  token: string;
  worker_id: string;
  revoked_at: string | null;
}

/** The live share token for these worker records, if there is one. */
export async function activeShareToken(db: any, workerIds: string[]): Promise<string | null> {
  if (workerIds.length === 0) return null;
  const rows = ((await db.from("thank_you_shares").select("token, worker_id, revoked_at").in("worker_id", workerIds)).data ?? []) as ShareRow[];
  return rows.find((r) => !r.revoked_at)?.token ?? null;
}

/** Switches off any live link, then makes a new one covering all of the person's worker records. */
export async function createShare(db: any, workerIds: string[], now = new Date()) {
  if (workerIds.length === 0) throw new Error("No staff record to share.");
  await revokeShares(db, workerIds, now);
  const token = newShareToken();
  const saved = await db.from("thank_you_shares").insert(workerIds.map((worker_id) => ({ token, worker_id, created_at: now.toISOString(), revoked_at: null })));
  if (saved.error) throw saved.error;
  return token;
}

export async function revokeShares(db: any, workerIds: string[], now = new Date()) {
  const rows = ((await db.from("thank_you_shares").select("id, revoked_at").in("worker_id", workerIds)).data ?? []) as Array<{ id: string; revoked_at: string | null }>;
  for (const row of rows.filter((r) => !r.revoked_at)) {
    await db.from("thank_you_shares").update({ revoked_at: now.toISOString() }).eq("id", row.id);
  }
}

export interface SharedNote {
  message: string;
  venue: string;
  sentAt: string;
  withTip: boolean;
  /** True when the tip is in a confirmed permanent record and the words still match its fingerprint. */
  recorded: boolean;
}

export interface SharedPage {
  name: string;
  notes: SharedNote[];
}

/**
 * What a share link shows: the person's first name and the notes they've kept, newest first. Notes a
 * manager hid, and tips that were refunded or disputed, are left out. Null if the link is unknown or
 * switched off.
 */
export async function sharedPage(db: any, token: string): Promise<SharedPage | null> {
  if (!isShareToken(token)) return null;
  const rows = ((await db.from("thank_you_shares").select("token, worker_id, revoked_at").eq("token", token)).data ?? []) as ShareRow[];
  const workerIds = rows.filter((r) => !r.revoked_at).map((r) => r.worker_id);
  if (workerIds.length === 0) return null;

  const workers = ((await db.from("workers").select("id, display_name, venues(name)").in("id", workerIds)).data ?? []) as any[];
  if (workers.length === 0) return null;
  const venueOf = new Map(workers.map((w) => [w.id, w.venues?.name ?? "A GratiFi venue"]));

  const kept = ((await db.from("kept_notes").select("recognition_event_id, note_id").in("worker_id", workerIds)).data ?? []) as any[];
  const tipIds = kept.map((k) => k.recognition_event_id).filter(Boolean);
  const noteIds = kept.map((k) => k.note_id).filter(Boolean);

  const tips = tipIds.length ? (((await db.from("recognition_events").select("*").in("id", tipIds)).data ?? []) as any[]) : [];
  const salts = new Map(
    (tipIds.length ? (((await db.from("recognition_salts").select("recognition_id, salt").in("recognition_id", tipIds)).data ?? []) as any[]) : []).map((s) => [
      s.recognition_id,
      s.salt
    ])
  );
  // "Unchanged since" only when the words on screen still hash to the fingerprint in the permanent record.
  const hashes = new HashService();
  const matchesRecord = (t: any) =>
    t.anchor_status === "confirmed" && salts.has(t.id) && hashes.messageHash(t.message, salts.get(t.id)) === t.message_hash;
  const notes = noteIds.length ? (((await db.from("thank_you_notes").select("*").in("id", noteIds)).data ?? []) as any[]) : [];

  const items: SharedNote[] = [
    ...tips
      .filter((t) => t.message && !t.note_hidden_at && isCounted(t))
      .map((t) => ({ message: t.message, venue: venueOf.get(t.worker_id), sentAt: t.created_at, withTip: true, recorded: matchesRecord(t) })),
    ...notes
      .filter((n) => n.message)
      .map((n) => ({ message: n.message, venue: venueOf.get(n.worker_id), sentAt: n.created_at, withTip: false, recorded: false }))
  ].sort((a, b) => (a.sentAt < b.sentAt ? 1 : -1)) as SharedNote[];

  return { name: workers[0].display_name, notes: items };
}
