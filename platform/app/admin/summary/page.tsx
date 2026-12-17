import Link from "next/link";
import { AdminShell } from "@/components/Shell";
import { createServiceClient } from "@/lib/supabase/server";
import { requireAdmin, scopeToVenues } from "@/lib/auth/access";
import { summaryWeek, weeklySummary } from "@/lib/services/WeeklySummary";

export const dynamic = "force-dynamic";

const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** What customers thanked each person for this week, ready to read out at a team meeting. */
export default async function WeeklySummaryPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const context = await requireAdmin();
  const params = await searchParams;
  const offset = params.week === "previous" ? 1 : 0;
  const { from, to } = summaryWeek(offset);
  const db = createServiceClient();
  const since = from.toISOString();

  const [venues, workers, tips, notes] = await Promise.all([
    scopeToVenues(db.from("venues").select("id, name"), context, "id").order("name"),
    scopeToVenues(db.from("workers").select("id, venue_id, display_name, status"), context),
    scopeToVenues(db.from("recognition_events").select("id, venue_id, worker_id, created_at, message, stripe_status"), context).gte("created_at", since),
    scopeToVenues(db.from("thank_you_notes").select("id, venue_id, worker_id, created_at, message"), context).gte("created_at", since)
  ]);
  const summary = weeklySummary({
    venues: (venues.data ?? []) as any[],
    workers: (workers.data ?? []) as any[],
    tips: (tips.data ?? []) as any[],
    notes: (notes.data ?? []) as any[],
    from,
    to
  });

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">This week&apos;s thank-yous</h1>
          <p className="mt-1 text-ink/70">
            {day(from)} to {day(to)}. What customers thanked your team for, ready to read out at your next team meeting.
          </p>
        </div>
        <nav className="flex gap-2 text-sm" aria-label="Choose a week">
          <Link href="/admin/summary" aria-current={offset === 0 ? "page" : undefined} className="rounded-full border border-ink/15 bg-white px-4 py-2 aria-[current=page]:bg-ink aria-[current=page]:text-white">
            Last 7 days
          </Link>
          <Link href="/admin/summary?week=previous" aria-current={offset === 1 ? "page" : undefined} className="rounded-full border border-ink/15 bg-white px-4 py-2 aria-[current=page]:bg-ink aria-[current=page]:text-white">
            The week before
          </Link>
        </nav>
      </div>

      {summary.length === 0 && <p className="mt-8 rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink/60">No venues yet.</p>}

      {summary.map((venue) => (
        <section key={venue.venueId} aria-labelledby={`venue-${venue.venueId}`} className="mt-8 rounded-xl border border-ink/10 bg-white p-5 sm:p-6">
          <h2 id={`venue-${venue.venueId}`} className="text-xl font-semibold">{venue.venueName}</h2>
          <p className="mt-1 text-sm text-ink/70">
            {venue.thankYous === 0
              ? "No thank-yous this week."
              : `${venue.thankYous} thank-you${venue.thankYous === 1 ? "" : "s"} this week, ${venue.withWords} with a note.`}
          </p>

          {venue.people.length === 0 && venue.thankYous > 0 && (
            <p className="mt-4 text-sm text-ink/60">No notes this week, only tips.</p>
          )}

          <div className="mt-5 grid gap-5">
            {venue.people.map((person) => (
              <div key={person.workerId} className="border-t border-ink/10 pt-4">
                <h3 className="font-semibold">{person.name}</h3>
                <ul className="mt-2 grid gap-2">
                  {person.quotes.map((quote, i) => (
                    <li key={i} className="rounded-lg bg-[#f6f7f2] px-4 py-3 leading-7">&ldquo;{quote}&rdquo;</li>
                  ))}
                </ul>
                {person.more > 0 && <p className="mt-2 text-sm text-ink/60">And {person.more} more on the Tips page.</p>}
              </div>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-6 text-sm text-ink/60">
        Staff are listed by name, not ranked. Thanks aren&apos;t a measure of anyone&apos;s work: a quiet week on a busy shift says
        nothing about how well someone did. Hidden and removed notes, and refunded tips, are left out.
      </p>
    </AdminShell>
  );
}
