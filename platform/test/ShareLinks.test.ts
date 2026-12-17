import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDemoClient } from "@/lib/demo/client";
import { activeShareToken, createShare, isShareToken, revokeShares, sharedPage } from "@/lib/services/ShareService";
import { demoUuid } from "@/lib/demo/fixtures";

const MAYA = demoUuid("de30b002", 1);
const TOM = demoUuid("de30b002", 2);
const DEMO_TOKEN = "demo-maya-thank-yous-001";

describe("share links", () => {
  const original = { ...process.env };
  beforeEach(() => {
    process.env.GRATIFI_DEMO_MODE = "true";
    delete process.env.UPSTASH_REDIS_REST_URL;
  });
  afterEach(() => {
    process.env = { ...original };
  });

  it("accepts only well-formed tokens", () => {
    expect(isShareToken(DEMO_TOKEN)).toBe(true);
    expect(isShareToken("short")).toBe(false);
    expect(isShareToken("../../etc/passwd/aaaaaaaaaa")).toBe(false);
  });

  it("shows only the notes Maya kept, with no amounts or customer details", async () => {
    const db = createDemoClient({ env: {} });
    const page = await sharedPage(db, DEMO_TOKEN);
    expect(page?.name).toBe("Maya");
    expect(page?.notes.length).toBe(2);
    for (const note of page!.notes) {
      expect(Object.keys(note).sort()).toEqual(["message", "recorded", "sentAt", "venue", "withTip"]);
      expect(note.venue).toBe("Juniper & Oak Café");
    }
    expect(page!.notes.some((n) => n.withTip)).toBe(true);
    expect(page!.notes.some((n) => !n.withTip && !n.recorded)).toBe(true);
  });

  it("marks a kept tip note as unchanged only when its words match the record", async () => {
    const db = createDemoClient({ env: {} });
    const before = await sharedPage(db, DEMO_TOKEN);
    const tipNote = before!.notes.find((n) => n.withTip)!;
    const event = ((await db.from("recognition_events").select("*").eq("worker_id", MAYA)).data as any[]).find((e) => e.message === tipNote.message);
    if (event.anchor_status !== "confirmed") return;
    expect(tipNote.recorded).toBe(true);
    await db.from("recognition_events").update({ message: `${event.message} (edited)` }).eq("id", event.id);
    const after = await sharedPage(db, DEMO_TOKEN);
    expect(after!.notes.find((n) => n.withTip)!.recorded).toBe(false);
  });

  it("a new link replaces the old one, and switching it off hides the page", async () => {
    const db = createDemoClient({ env: {} });
    const token = await createShare(db, [MAYA]);
    expect(isShareToken(token)).toBe(true);
    expect(await sharedPage(db, DEMO_TOKEN)).toBeNull();
    expect(await activeShareToken(db, [MAYA])).toBe(token);
    await revokeShares(db, [MAYA]);
    expect(await sharedPage(db, token)).toBeNull();
    expect(await activeShareToken(db, [MAYA])).toBeNull();
  });

  it("someone else's link shows nothing of Maya's", async () => {
    const db = createDemoClient({ env: {} });
    const token = await createShare(db, [TOM]);
    const page = await sharedPage(db, token);
    expect(page?.name).toBe("Tom");
    expect(page?.notes.every((n) => n.venue === "Juniper & Oak Café")).toBe(true);
    expect(page?.notes.length).toBe(0);
  });

  it("still works after the person leaves the venue", async () => {
    const db = createDemoClient({ env: {} });
    const token = await createShare(db, [MAYA]);
    await db.from("workers").update({ status: "inactive" }).eq("id", MAYA);
    expect((await sharedPage(db, token))?.notes.length).toBe(2);
    await db.from("workers").update({ status: "active" }).eq("id", MAYA);
  });
});
