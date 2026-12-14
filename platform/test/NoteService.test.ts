import { describe, expect, it } from "vitest";
import { isNoteOnly, mergeThanks, NoteSchema, sendNote } from "@/lib/services/NoteService";
import { pilotScorecard } from "@/lib/services/PilotScorecard";

const VENUE = "11111111-1111-4111-8111-111111111111";
const WORKER = "22222222-2222-4222-8222-222222222222";

function fakeDb(worker: any) {
  const inserted: any[] = [];
  return {
    inserted,
    from(table: string) {
      return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: table === "workers" ? worker : null }) }) }),
        insert: (row: any) => {
          inserted.push({ table, row });
          return { select: () => ({ single: async () => ({ data: { id: "n1", ...row }, error: null }) }) };
        }
      };
    }
  };
}

describe("notes without a tip", () => {
  it("treats a missing or zero amount as a note on its own", () => {
    expect(isNoteOnly(null)).toBe(true);
    expect(isNoteOnly("")).toBe(true);
    expect(isNoteOnly("0")).toBe(true);
    expect(isNoteOnly("500")).toBe(false);
  });

  it("needs a few words, and no more than 280 characters", () => {
    expect(NoteSchema.safeParse({ venueId: VENUE, workerId: WORKER, message: " " }).success).toBe(false);
    expect(NoteSchema.safeParse({ venueId: VENUE, workerId: WORKER, message: "x".repeat(281) }).success).toBe(false);
    expect(NoteSchema.parse({ venueId: VENUE, workerId: WORKER, message: "  Thank you!  " }).message).toBe("Thank you!");
  });

  it("saves a note for an active staff member of that venue", async () => {
    const db = fakeDb({ id: WORKER, venue_id: VENUE, status: "active" });
    const note = await sendNote(db, { venueId: VENUE, workerId: WORKER, message: "Lovely service" });
    expect(note.message).toBe("Lovely service");
    expect(db.inserted).toEqual([{ table: "thank_you_notes", row: { venue_id: VENUE, worker_id: WORKER, message: "Lovely service" } }]);
  });

  it("refuses a staff member from another venue or who has left", async () => {
    const other = "33333333-3333-4333-8333-333333333333";
    await expect(sendNote(fakeDb({ id: WORKER, venue_id: other, status: "active" }), { venueId: VENUE, workerId: WORKER, message: "Hi there" })).rejects.toThrow();
    await expect(sendNote(fakeDb({ id: WORKER, venue_id: VENUE, status: "inactive" }), { venueId: VENUE, workerId: WORKER, message: "Hi there" })).rejects.toThrow();
    await expect(sendNote(fakeDb(null), { venueId: VENUE, workerId: WORKER, message: "Hi there" })).rejects.toThrow();
  });

  it("lists tips and notes together, newest first", () => {
    const merged = mergeThanks(
      [{ id: "t1", created_at: "2027-02-01T10:00:00Z" }],
      [{ id: "n1", created_at: "2027-02-02T10:00:00Z" }]
    );
    expect(merged.map((m) => [m.kind, m.id])).toEqual([["note", "n1"], ["tip", "t1"]]);
  });

  it("reports pilot notes beside the tip target without changing it", () => {
    const [scanToTip] = pilotScorecard({
      venues: [{ id: "a", pilot_status: "live", pilot_start_date: "2027-02-01" }],
      workers: [],
      scans: [{ venue_id: "a", created_at: "2027-02-05T12:00:00Z" }, { venue_id: "a", created_at: "2027-02-05T12:00:00Z" }],
      tips: [{ venue_id: "a", created_at: "2027-02-05T12:00:00Z", stripe_status: "paid" }],
      views: [],
      notes: [{ venue_id: "a", created_at: "2027-02-05T12:00:00Z" }, { venue_id: "a", created_at: "2027-01-20T12:00:00Z" }],
      now: new Date("2027-02-22T12:00:00Z")
    });
    expect(scanToTip.value).toBe(0.5);
    expect(scanToTip.detail).toBe("1 tips from 2 scans and taps, plus 1 note without a tip");
  });
});
