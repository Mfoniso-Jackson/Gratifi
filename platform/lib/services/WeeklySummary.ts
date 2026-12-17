import { REVERSED_STRIPE_STATUSES } from "@/lib/services/StripeWebhookHandler";

/**
 * The weekly owner summary: what customers thanked each person for, ready to read out at a team
 * meeting. People are listed by name, never ranked, and nobody is singled out for having no notes.
 */
export interface SummaryInput {
  venues: Array<{ id: string; name: string }>;
  workers: Array<{ id: string; venue_id: string; display_name: string; status?: string | null }>;
  tips: Array<{ id: string; venue_id: string; worker_id: string; created_at: string; message?: string | null; stripe_status?: string | null }>;
  notes: Array<{ id: string; venue_id: string; worker_id: string; created_at: string; message: string }>;
  from: Date;
  to: Date;
}

export interface SummaryPerson {
  workerId: string;
  name: string;
  quotes: string[];
  more: number;
}

export interface VenueSummary {
  venueId: string;
  venueName: string;
  thankYous: number;
  withWords: number;
  people: SummaryPerson[];
}

const QUOTES_PER_PERSON = 3;

/** The 7 days ending at `to` (now by default), or the week before with offset 1. */
export function summaryWeek(offset = 0, now = new Date()) {
  const to = new Date(now.getTime() - offset * 7 * 24 * 60 * 60 * 1000);
  const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
  return { from, to };
}

export function weeklySummary(input: SummaryInput): VenueSummary[] {
  const inWeek = (iso: string) => {
    const t = Date.parse(iso);
    return t >= input.from.getTime() && t < input.to.getTime();
  };
  const tips = input.tips.filter((t) => inWeek(t.created_at) && !REVERSED_STRIPE_STATUSES.includes(String(t.stripe_status)));
  const notes = input.notes.filter((n) => inWeek(n.created_at));
  const words = [
    ...tips.filter((t) => String(t.message ?? "").trim()).map((t) => ({ worker_id: t.worker_id, venue_id: t.venue_id, message: String(t.message).trim() })),
    ...notes.map((n) => ({ worker_id: n.worker_id, venue_id: n.venue_id, message: n.message.trim() }))
  ];

  return input.venues.map((venue) => {
    const staff = input.workers
      .filter((w) => w.venue_id === venue.id && w.status !== "inactive")
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
    const people = staff
      .map((w) => {
        // The fullest notes first: they usually say most about what the person did.
        const theirs = words.filter((x) => x.worker_id === w.id).map((x) => x.message).sort((a, b) => b.length - a.length);
        return { workerId: w.id, name: w.display_name, quotes: theirs.slice(0, QUOTES_PER_PERSON), more: Math.max(0, theirs.length - QUOTES_PER_PERSON) };
      })
      .filter((p) => p.quotes.length > 0);
    return {
      venueId: venue.id,
      venueName: venue.name,
      thankYous: tips.filter((t) => t.venue_id === venue.id).length + notes.filter((n) => n.venue_id === venue.id).length,
      withWords: words.filter((x) => x.venue_id === venue.id).length,
      people
    };
  });
}
