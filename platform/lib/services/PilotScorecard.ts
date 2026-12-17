import { REVERSED_STRIPE_STATUSES } from "@/lib/services/StripeWebhookHandler";

/**
 * The stage 1 pilot targets (docs/strategy/README.md), worked out from live data:
 * scans that become tips, tips with a note, staff reading their tips each week, and owners who'd pay.
 */
export const PILOT_TARGETS = {
  scanToTip: 0.3,
  withNote: 0.5,
  staffReadingWeekly: 0.6,
  ownersWouldPay: 2 / 3
} as const;

export interface ScorecardInput {
  venues: Array<{ id: string; pilot_status?: string | null; pilot_start_date?: string | null; owner_would_pay?: string | null }>;
  workers: Array<{ id: string; venue_id: string; status?: string | null }>;
  scans: Array<{ venue_id: string; created_at: string }>;
  tips: Array<{ venue_id: string; created_at: string; message?: string | null; stripe_status?: string | null }>;
  views: Array<{ worker_id: string; viewed_on: string }>;
  /** Notes sent without a tip (migration 020). Reported alongside the tip targets, not counted in them. */
  notes?: Array<{ venue_id: string; created_at: string }>;
  now?: Date;
}

export interface ScorecardLine {
  key: keyof typeof PILOT_TARGETS;
  label: string;
  value: number | null;
  target: number;
  detail: string;
  met: boolean | null;
}

const DAY = 24 * 60 * 60 * 1000;
const PILOT_STATUSES = new Set(["live", "completed"]);

/** Whole weeks since the earliest pilot start date, so the weekly reading figure isn't skewed by a part week. */
function pilotWeeks(start: string | null, now: Date) {
  if (!start) return [];
  const weeks: Array<[number, number]> = [];
  for (let from = Date.parse(`${start}T00:00:00Z`); from + 7 * DAY <= now.getTime(); from += 7 * DAY) weeks.push([from, from + 7 * DAY]);
  return weeks;
}

export function pilotScorecard(input: ScorecardInput): ScorecardLine[] {
  const now = input.now ?? new Date();
  const pilot = input.venues.filter((v) => PILOT_STATUSES.has(String(v.pilot_status)));
  const ids = new Set(pilot.map((v) => v.id));
  const starts = new Map(pilot.map((v) => [v.id, v.pilot_start_date ?? null]));
  // Only count activity from each venue's pilot start date, so set-up tests don't inflate the numbers.
  const inPilot = (row: { venue_id: string; created_at: string }) => {
    if (!ids.has(row.venue_id)) return false;
    const start = starts.get(row.venue_id);
    return !start || row.created_at.slice(0, 10) >= start;
  };
  const scans = input.scans.filter(inPilot);
  const tips = input.tips.filter(inPilot).filter((t) => !REVERSED_STRIPE_STATUSES.includes(String(t.stripe_status)));
  const withNote = tips.filter((t) => String(t.message ?? "").trim().length > 0);
  const notesOnly = (input.notes ?? []).filter(inPilot);
  const plusNotes = notesOnly.length ? `, plus ${notesOnly.length} note${notesOnly.length === 1 ? "" : "s"} without a tip` : "";

  const staff = input.workers.filter((w) => ids.has(w.venue_id) && w.status !== "inactive");
  const staffIds = new Set(staff.map((w) => w.id));
  const earliest = pilot.map((v) => v.pilot_start_date).filter(Boolean).sort()[0] ?? null;
  const weeks = pilotWeeks(earliest, now);
  const weeklyShares = weeks.map(([from, to]) => {
    const readers = new Set(
      input.views.filter((v) => staffIds.has(v.worker_id) && Date.parse(`${v.viewed_on}T00:00:00Z`) >= from && Date.parse(`${v.viewed_on}T00:00:00Z`) < to).map((v) => v.worker_id)
    );
    return staff.length ? readers.size / staff.length : 0;
  });

  const answered = pilot.filter((v) => v.owner_would_pay);
  const yes = pilot.filter((v) => v.owner_would_pay === "yes").length;

  const line = (key: keyof typeof PILOT_TARGETS, label: string, value: number | null, detail: string): ScorecardLine => ({
    key,
    label,
    value,
    target: PILOT_TARGETS[key],
    detail,
    met: value === null ? null : value >= PILOT_TARGETS[key] - 1e-9
  });

  return [
    line("scanToTip", "Scans that become tips", scans.length ? Math.min(1, tips.length / scans.length) : null, `${tips.length} tips from ${scans.length} scans and taps${plusNotes}`),
    line("withNote", "Tips with a note", tips.length ? withNote.length / tips.length : null, `${withNote.length} of ${tips.length} tips`),
    line(
      "staffReadingWeekly",
      "Staff reading their tips each week",
      weeklyShares.length ? weeklyShares.reduce((a, b) => a + b, 0) / weeklyShares.length : null,
      weeklyShares.length ? `Average over ${weeklyShares.length} full week${weeklyShares.length === 1 ? "" : "s"}, ${staff.length} staff` : "Needs a full pilot week"
    ),
    line(
      "ownersWouldPay",
      "Owners committed to paying",
      answered.length ? yes / pilot.length : null,
      answered.length ? `${yes} of ${pilot.length} owners committed to a plan` : "Record each owner's answer on their pilot profile"
    )
  ];
}
