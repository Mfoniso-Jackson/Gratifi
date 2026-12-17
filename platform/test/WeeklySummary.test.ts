import { describe, expect, it } from "vitest";
import { summaryWeek, weeklySummary } from "@/lib/services/WeeklySummary";
import { addStarter } from "@/lib/notes/starters";

const now = new Date("2027-02-15T12:00:00Z");
const { from, to } = summaryWeek(0, now);
const at = (day: string) => `2027-02-${day}T10:00:00Z`;

const base = {
  venues: [{ id: "v", name: "Juniper" }],
  workers: [
    { id: "t", venue_id: "v", display_name: "Tom" },
    { id: "a", venue_id: "v", display_name: "Aisha" },
    { id: "l", venue_id: "v", display_name: "Leo" },
    { id: "x", venue_id: "v", display_name: "Xena", status: "inactive" }
  ],
  from,
  to
};

describe("weekly owner summary", () => {
  const [venue] = weeklySummary({
    ...base,
    tips: [
      { id: "1", venue_id: "v", worker_id: "t", created_at: at("14"), message: "Great coffee", stripe_status: "paid" },
      { id: "2", venue_id: "v", worker_id: "t", created_at: at("13"), message: null, stripe_status: "paid" },
      { id: "3", venue_id: "v", worker_id: "a", created_at: at("12"), message: "Refunded words", stripe_status: "refunded" },
      { id: "4", venue_id: "v", worker_id: "a", created_at: at("01"), message: "Too old", stripe_status: "paid" }
    ],
    notes: [
      { id: "n1", venue_id: "v", worker_id: "a", created_at: at("10"), message: "So kind to my mum, thank you" },
      { id: "n2", venue_id: "v", worker_id: "t", created_at: at("11"), message: "Made my day" }
    ]
  });

  it("counts this week's thank-yous, leaving out refunds and older ones", () => {
    expect(venue.thankYous).toBe(4);
    expect(venue.withWords).toBe(3);
  });

  it("lists people by name, never by how many thanks they got, and leaves out those with no notes", () => {
    expect(venue.people.map((p) => p.name)).toEqual(["Aisha", "Tom"]);
  });

  it("shows the fullest notes first, up to three each", () => {
    expect(venue.people[1].quotes).toEqual(["Great coffee", "Made my day"]);
    const many = weeklySummary({
      ...base,
      tips: [],
      notes: ["a", "bb", "ccc", "dddd"].map((m, i) => ({ id: `m${i}`, venue_id: "v", worker_id: "l", created_at: at("14"), message: m }))
    })[0].people[0];
    expect(many.quotes).toEqual(["dddd", "ccc", "bb"]);
    expect(many.more).toBe(1);
  });

  it("can show the week before", () => {
    const previous = summaryWeek(1, now);
    expect(previous.to.toISOString()).toBe(from.toISOString());
  });
});

describe("note starters", () => {
  it("starts a note, adds to one, and never repeats itself", () => {
    expect(addStarter("", "You made my day.")).toBe("You made my day.");
    expect(addStarter("Thanks Tom!", "You made my day.")).toBe("Thanks Tom! You made my day.");
    expect(addStarter("You made my day.", "You made my day.")).toBe("You made my day.");
  });

  it("stays within the note's length limit", () => {
    const long = "x".repeat(275);
    expect(addStarter(long, "You made my day.")).toBe(long);
  });
});
