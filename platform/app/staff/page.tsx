import Link from "next/link";
import { Avatar, PublicShell, Stat } from "@/components/Shell";
import { requireStaff } from "@/lib/auth/staff";
import { createServiceClient } from "@/lib/supabase/server";
import { isCounted, staffSummary } from "@/lib/services/StaffService";
import { dreamsEnabled, sponsorsEnabled } from "@/lib/features";
import { dreamView, latestDreamRow } from "@/lib/dreams/DreamService";
import { DreamCard } from "@/components/DreamCard";
import { DreamForm } from "./DreamForm";
import { createShareLink, revokeShareLink, toggleKeptNote, withdrawMyDream } from "./actions";
import { activeShareToken } from "@/lib/services/ShareService";
import { appConfig } from "@/lib/config";
import { keptKey, keptSet } from "@/lib/services/KeptNoteService";
import { recordTipView } from "@/lib/services/StaffService";
import { mergeThanks } from "@/lib/services/NoteService";

export const dynamic = "force-dynamic";

const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default async function StaffPage() {
  const workers = await requireStaff();

  if (workers.length === 0) {
    return (
      <PublicShell minimal>
        <section className="mx-auto max-w-xl px-5 py-10">
          <h1 className="text-3xl font-bold tracking-tight">Nearly there</h1>
          <p className="mt-3 text-ink/70">
            You&apos;re signed in, but your account isn&apos;t linked to a venue yet. Ask your manager to invite you from the
            Staff page of their GratiFi dashboard, using this email address.
          </p>
        </section>
      </PublicShell>
    );
  }

  const db = createServiceClient();
  const ids = workers.map((w) => w.id);
  // One row per staff member per day, for the pilot's "staff reading their tips" measure.
  await recordTipView(db, workers);
  const events = (((await db.from("recognition_events").select("*").in("worker_id", ids)).data ?? []) as any[]).sort((a, b) =>
    a.created_at < b.created_at ? 1 : -1
  );
  const notes = ((await db.from("thank_you_notes").select("*").in("worker_id", ids)).data ?? []) as any[];
  const thanks = mergeThanks(events, notes);
  const kept = keptSet(((await db.from("kept_notes").select("worker_id, recognition_event_id, note_id").in("worker_id", ids)).data ?? []) as any[]);
  const isKept = (item: any) => kept.has(keptKey(item.kind, item.id));
  const keptThanks = thanks.filter((item: any) => item.message && isKept(item));
  const summary = staffSummary(events);
  // A record at a venue the person has left stays theirs to read and share; the dream lives on a current one.
  const me = workers.find((w) => w.status !== "inactive") ?? workers.at(0);
  const venueNames = workers
    .filter((w) => w.venues?.name)
    .map((w) => (w.status === "inactive" ? `${w.venues.name} (before)` : w.venues.name))
    .join(" and ");
  const shareToken = await activeShareToken(db, ids);
  const shareUrl = shareToken ? `${appConfig.appUrl}/thanks/${shareToken}` : null;
  const myDream = dreamsEnabled() ? await latestDreamRow(db, me.id) : null;
  const myDreamView = myDream && (myDream.status === "active" || myDream.status === "funded") ? await dreamView(db, myDream) : null;

  return (
    <PublicShell minimal>
      <section className="mx-auto max-w-3xl px-5 pb-12 pt-2">
        <div className="flex items-center gap-4">
          <Avatar name={me.display_name} photoUrl={me.photo_url} size="h-14 w-14 text-xl" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Hi {me.display_name}</h1>
            <p className="text-ink/60">{venueNames}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <Stat label="This month" value={pounds(summary.thisMonthPence)} />
          <Stat label="All time" value={pounds(summary.allTimePence)} />
          <Stat label="Thank-yous" value={String(summary.thankYous + notes.length)} />
        </div>

        {dreamsEnabled() && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold">Your dream</h2>
            <p className="mt-1 text-sm text-ink/60">
              {sponsorsEnabled()
                ? "Something you're saving for. Customers can put their tip toward it, and a sponsor may match it."
                : "What are you working toward? A business of your own, a course, a trip, a home. Customers see it when they thank you, and can cheer you on. Your manager approves it first."}
            </p>
            <div className="mt-3 grid gap-3">
              {myDream && myDream.status === "pending" && (
                <div className="rounded-2xl border border-ink/10 bg-white p-5">
                  <p className="font-semibold">{myDream.title}</p>
                  <p className="mt-1 text-sm text-ink/60">Waiting for your manager to approve it.</p>
                  <form action={withdrawMyDream} className="mt-3">
                    <input type="hidden" name="dreamId" value={myDream.id} />
                    <button className="text-sm text-ink/60 underline">Withdraw</button>
                  </form>
                </div>
              )}
              {myDreamView && (
                <>
                  <DreamCard dream={myDreamView} workerName={me.display_name} forCustomer={false} />
                  <form action={withdrawMyDream}>
                    <input type="hidden" name="dreamId" value={myDreamView.id} />
                    <button className="text-sm text-ink/60 underline">Withdraw my dream</button>
                  </form>
                </>
              )}
              {myDream?.status === "declined" && (
                <p className="rounded-xl bg-paper px-4 py-3 text-sm ring-1 ring-ink/10">
                  Your manager didn&apos;t approve &ldquo;{myDream.title}&rdquo;{myDream.review_note ? `: ${myDream.review_note}` : "."} You can suggest another.
                </p>
              )}
              {(!myDream || myDream.status === "declined" || myDream.status === "funded") && <DreamForm workerId={me.id} moneyLinked={sponsorsEnabled()} />}
            </div>
          </section>
        )}

        {keptThanks.length > 0 && (
          <section className="mt-10" aria-labelledby="kept-heading">
            <h2 id="kept-heading" className="text-xl font-semibold">Notes you&apos;ve kept</h2>
            <p className="mt-1 text-sm text-ink/60">Only you can see which notes you keep. They stay yours.</p>
            <div className="mt-3 grid gap-3">
              {keptThanks.map((item: any) => (
                <figure key={`kept-${item.id}`} className="rounded-xl bg-mint/60 p-4">
                  <blockquote className="leading-7">&ldquo;{item.message}&rdquo;</blockquote>
                  <figcaption className="mt-1 text-sm text-ink/60">{day(item.created_at)}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10" aria-labelledby="share-heading">
          <h2 id="share-heading" className="text-xl font-semibold">Share your thank-yous</h2>
          <p className="mt-1 text-sm text-ink/60">
            Make a private link that shows the notes you&apos;ve kept, for example to show a future employer. It shows your first name,
            the notes and where you worked. Never tip amounts or who sent them. Your notes stay yours if you move jobs, and you can
            switch the link off at any time.
          </p>
          {shareUrl ? (
            <div className="mt-3 grid gap-3 rounded-xl border border-ink/10 bg-white p-4">
              <label className="grid gap-1 text-sm">
                <span className="font-medium">Your link</span>
                <input readOnly value={shareUrl} className="w-full rounded-md border border-ink/15 bg-paper px-3 py-2 font-mono text-sm" />
              </label>
              <div className="flex flex-wrap gap-3 text-sm">
                <Link href={shareUrl.replace(appConfig.appUrl, "")} className="font-medium underline underline-offset-4">See what others see</Link>
                <form action={revokeShareLink}>
                  <button className="text-ink/70 underline underline-offset-4">Switch off this link</button>
                </form>
              </div>
            </div>
          ) : (
            <form action={createShareLink} className="mt-3">
              <button disabled={keptThanks.length === 0} className="min-h-[44px] rounded-full bg-ink px-5 text-sm font-medium text-white disabled:opacity-60">
                Make a share link
              </button>
              {keptThanks.length === 0 && <p className="mt-2 text-sm text-ink/60">Keep a note first, with &ldquo;Keep this one&rdquo; below.</p>}
            </form>
          )}
        </section>

        <h2 className="mt-10 text-xl font-semibold">What customers said</h2>
        <div className="mt-3 grid gap-3">
          {thanks.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink/20 p-6 text-center text-ink/60">
              No thank-yous yet. They&apos;ll appear here as soon as a customer scans your QR card.
            </p>
          )}
          {thanks.map((event: any) => (
            <div key={event.id} className="rounded-xl border border-ink/10 bg-white p-4">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold tabular-nums">{event.kind === "note" ? "Note" : pounds(event.amount_pence)}</span>
                <span className="text-ink/60">
                  {day(event.created_at)}
                  {event.kind === "tip" && !isCounted(event) && <span className="ml-2 rounded-full bg-paper px-2 py-0.5 ring-1 ring-ink/10">{String(event.stripe_status).replaceAll("_", " ")}</span>}
                </span>
              </div>
              <p className="mt-1 leading-7 text-ink/80">{event.message ? `“${event.message}”` : <span className="text-ink/60">No note</span>}</p>
              {event.message && (
                <form action={toggleKeptNote} className="mt-2">
                  <input type="hidden" name="kind" value={event.kind} />
                  <input type="hidden" name="id" value={event.id} />
                  <button
                    aria-pressed={isKept(event)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink/70 ring-1 ring-ink/15 hover:text-ink aria-pressed:bg-ink aria-pressed:text-white aria-pressed:ring-ink"
                  >
                    <span aria-hidden="true">{isKept(event) ? "★" : "☆"}</span>
                    {isKept(event) ? "Kept" : "Keep this one"}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-ink/60">
          Tips are paid by your venue, usually with your wages. Questions about payments go to your manager.{" "}
          <Link href="/" className="underline">GratiFi</Link>
        </p>
      </section>
    </PublicShell>
  );
}
