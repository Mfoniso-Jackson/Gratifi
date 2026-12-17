import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDemoClient } from "@/lib/demo/client";
import { dreamsEnabled, sponsorsEnabled } from "@/lib/features";
import { applyDreamTip, getDream, readDreamProposal } from "@/lib/dreams/DreamService";

const MAYA = "de30b002-0000-4000-8000-000000000001";
const AISHA = "de30b002-0000-4000-8000-000000000003";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("switches", () => {
  it("keeps dreams on without sponsors, and sponsors off until legal review", () => {
    expect(dreamsEnabled({})).toBe(true);
    expect(sponsorsEnabled({})).toBe(false);
    expect(dreamsEnabled({ GRATIFI_DREAMS_ENABLED: "false" })).toBe(false);
    expect(sponsorsEnabled({ GRATIFI_SPONSORS_ENABLED: "true" })).toBe(true);
  });

  it("lets demo mode preview what pilot venues see", () => {
    expect(sponsorsEnabled({ GRATIFI_DEMO_MODE: "true" })).toBe(false);
    expect(sponsorsEnabled({ GRATIFI_DEMO_MODE: "true", GRATIFI_SPONSORS_ENABLED: "true" })).toBe(true);
    expect(sponsorsEnabled({ GRATIFI_DEMO_MODE: "true", GRATIFI_SPONSORS_ENABLED: "false" })).toBe(false);
  });
});

describe("dream proposals", () => {
  it("doesn't ask for a cost when no money is linked", () => {
    const { proposal, errors } = readDreamProposal(form({ title: "Open my own coffee cart" }), { askCost: false });
    expect(errors).toEqual({});
    expect(proposal.targetPence).toBeNull();
  });

  it("still needs a cost when money is linked", () => {
    expect(readDreamProposal(form({ title: "Barista course" }), { askCost: true }).errors.target).toBeDefined();
  });
});

describe("dreams as a vision", () => {
  const original = { ...process.env };
  beforeEach(() => {
    delete (globalThis as { __gratifiDemoData?: unknown }).__gratifiDemoData;
    process.env.GRATIFI_DEMO_MODE = "true";
    delete process.env.UPSTASH_REDIS_REST_URL;
  });
  afterEach(() => {
    process.env = { ...original };
  });

  it("shows no sponsor, cost or progress while sponsors are off", async () => {
    process.env.GRATIFI_SPONSORS_ENABLED = "false";
    const dream = await getDream(createDemoClient(), MAYA);
    expect(dream?.title).toBe("Level 2 barista course");
    expect(dream?.money_linked).toBe(false);
    expect(dream?.sponsor_name).toBeNull();
  });

  it("never counts a tip toward a dream while sponsors are off", async () => {
    process.env.GRATIFI_SPONSORS_ENABLED = "false";
    expect(await applyDreamTip(createDemoClient(), { workerId: MAYA, amountPence: 500 })).toBeNull();
  });

  it("treats a dream with no cost as a vision even when sponsors are on", async () => {
    const dream = await getDream(createDemoClient(), AISHA);
    expect(dream?.title).toBe("Open my own Caribbean bakery");
    expect(dream?.money_linked).toBe(false);
    expect(await applyDreamTip(createDemoClient(), { workerId: AISHA, amountPence: 500 })).toBeNull();
  });

  it("hides dreams completely when switched off", async () => {
    process.env.GRATIFI_SPONSORS_ENABLED = "false";
    process.env.GRATIFI_DREAMS_ENABLED = "false";
    expect(await getDream(createDemoClient(), MAYA)).toBeNull();
  });
});
