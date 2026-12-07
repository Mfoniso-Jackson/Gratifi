import { describe, expect, it } from "vitest";
import { pilotScorecard } from "@/lib/services/PilotScorecard";

const now = new Date("2027-02-22T12:00:00Z");
const venues = [
  { id: "a", pilot_status: "live", pilot_start_date: "2027-02-01", owner_would_pay: "yes" },
  { id: "b", pilot_status: "live", pilot_start_date: "2027-02-01", owner_would_pay: "unsure" },
  { id: "c", pilot_status: "live", pilot_start_date: "2027-02-01", owner_would_pay: "yes" },
  { id: "z", pilot_status: "prospect", pilot_start_date: null, owner_would_pay: null }
];
const workers = [
  { id: "w1", venue_id: "a", status: "active" },
  { id: "w2", venue_id: "b", status: "active" },
  { id: "w3", venue_id: "z", status: "active" },
  { id: "w4", venue_id: "c", status: "inactive" }
];
const at = (day: string) => `2027-02-${day}T12:00:00Z`;

describe("pilot scorecard", () => {
  const lines = pilotScorecard({
    venues,
    workers,
    now,
    scans: [
      ...Array.from({ length: 10 }, () => ({ venue_id: "a", created_at: at("05") })),
      { venue_id: "a", created_at: "2027-01-20T12:00:00Z" }, // set-up test, before the start date
      { venue_id: "z", created_at: at("05") } // not a pilot venue
    ],
    tips: [
      { venue_id: "a", created_at: at("05"), message: "Thank you!", stripe_status: "paid" },
      { venue_id: "a", created_at: at("06"), message: "  ", stripe_status: "paid" },
      { venue_id: "a", created_at: at("07"), message: "Lovely", stripe_status: "paid" },
      { venue_id: "a", created_at: at("08"), message: "Refunded", stripe_status: "refunded" }
    ],
    // Week 1 (1-7 Feb): both staff read. Week 2: one. Week 3: none.
    views: [
      { worker_id: "w1", viewed_on: "2027-02-02" },
      { worker_id: "w2", viewed_on: "2027-02-03" },
      { worker_id: "w1", viewed_on: "2027-02-10" },
      { worker_id: "w3", viewed_on: "2027-02-10" }
    ]
  });
  const get = (key: string) => lines.find((l) => l.key === key)!;

  it("counts scans and tips from pilot venues since their start date, without refunds", () => {
    expect(get("scanToTip").value).toBeCloseTo(3 / 10);
    expect(get("scanToTip").met).toBe(true);
  });

  it("counts tips with a real note", () => {
    expect(get("withNote").value).toBeCloseTo(2 / 3);
    expect(get("withNote").met).toBe(true);
  });

  it("averages the share of active pilot staff reading each full week", () => {
    expect(get("staffReadingWeekly").value).toBeCloseTo((1 + 0.5 + 0) / 3);
    expect(get("staffReadingWeekly").met).toBe(false);
  });

  it("counts owners who said yes out of all pilot owners", () => {
    expect(get("ownersWouldPay").value).toBeCloseTo(2 / 3);
    expect(get("ownersWouldPay").met).toBe(true);
  });

  it("says when there isn't enough data yet", () => {
    const empty = pilotScorecard({ venues: [], workers: [], scans: [], tips: [], views: [], now });
    expect(empty.every((l) => l.value === null && l.met === null)).toBe(true);
  });
});
