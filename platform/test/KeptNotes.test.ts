import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDemoClient } from "@/lib/demo/client";
import { keptSet, staffWhoKept, toggleKept } from "@/lib/services/KeptNoteService";
import { exportStaffData } from "@/lib/services/DataRequestService";

const MAYA = "de30b002-0000-4000-8000-000000000001";
const TOM = "de30b002-0000-4000-8000-000000000002";

describe("keep this one", () => {
  const original = { ...process.env };
  beforeEach(() => {
    delete (globalThis as { __gratifiDemoData?: unknown }).__gratifiDemoData;
    process.env.GRATIFI_DEMO_MODE = "true";
    delete process.env.UPSTASH_REDIS_REST_URL;
  });
  afterEach(() => {
    process.env = { ...original };
  });

  async function tomsNote(db: any) {
    return ((await db.from("recognition_events").select("*").eq("worker_id", TOM)).data as any[]).find((e) => e.message);
  }

  it("stars a note and unstars it again", async () => {
    const db = createDemoClient();
    const tip = await tomsNote(db);
    expect(await toggleKept(db, [TOM], "tip", tip.id)).toBe(true);
    let rows = (await db.from("kept_notes").select("*").eq("worker_id", TOM)).data as any[];
    expect(keptSet(rows).has(`tip:${tip.id}`)).toBe(true);
    expect(await toggleKept(db, [TOM], "tip", tip.id)).toBe(false);
    rows = (await db.from("kept_notes").select("*").eq("worker_id", TOM)).data as any[];
    expect(rows).toHaveLength(0);
  });

  it("works for notes sent without a tip", async () => {
    const db = createDemoClient();
    const note = ((await db.from("thank_you_notes").select("*").eq("worker_id", TOM)).data as any[])[0];
    expect(await toggleKept(db, [TOM], "note", note.id)).toBe(true);
  });

  it("refuses someone else's note, or a tip with no note", async () => {
    const db = createDemoClient();
    const tip = await tomsNote(db);
    await expect(toggleKept(db, [MAYA], "tip", tip.id)).rejects.toThrow("Note not found.");
    const silent = ((await db.from("recognition_events").select("*").eq("worker_id", MAYA)).data as any[]).find((e) => !e.message);
    if (silent) await expect(toggleKept(db, [MAYA], "tip", silent.id)).rejects.toThrow("There's no note to keep.");
  });

  it("counts staff who kept something, never which notes", () => {
    const rows = [{ worker_id: "a" }, { worker_id: "a" }, { worker_id: "b" }, { worker_id: "z" }];
    expect(staffWhoKept(rows, ["a", "b", "c"])).toBe(2);
  });

  it("includes kept notes in a staff member's data download", async () => {
    const data = await exportStaffData(createDemoClient(), [MAYA]);
    expect(data.kept_notes.length).toBeGreaterThan(0);
  });
});
