import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/Shell";
import { createServiceClient } from "@/lib/supabase/server";
import { sharedPage } from "@/lib/services/ShareService";

export const dynamic = "force-dynamic";

// A share link is private to whoever the staff member sends it to: never indexed or previewed.
export const metadata: Metadata = {
  title: "Thank-yous",
  robots: { index: false, follow: false }
};

const month = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function SharedThanksPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const page = await sharedPage(createServiceClient(), token);
  if (!page) notFound();

  return (
    <PublicShell minimal>
      <section className="mx-auto max-w-2xl px-5 pb-12 pt-4">
        <p className="text-sm font-semibold text-coral-deep">Shared by {page.name}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">What customers said about {page.name}</h1>
        <p className="mt-3 leading-7 text-ink/70">
          These are notes customers sent {page.name} after being served, which {page.name} chose to share.
        </p>

        <div className="mt-8 grid gap-3">
          {page.notes.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink/20 p-6 text-center text-ink/60">No notes are shared right now.</p>
          )}
          {page.notes.map((note, i) => (
            <figure key={i} className="rounded-xl border border-ink/10 bg-white p-5">
              <blockquote className="text-lg leading-8">&ldquo;{note.message}&rdquo;</blockquote>
              <figcaption className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink/60">
                <span>{note.venue}</span>
                <span>{month(note.sentAt)}</span>
                {note.withTip && <span>Came with a tip</span>}
                {note.recorded && <span className="text-[#1f5c34]">Recorded on {day(note.sentAt)}, unchanged since</span>}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-8 rounded-xl bg-paper p-4 text-sm leading-6 text-ink/70 ring-1 ring-ink/10">
          <p>
            Every note was sent by a customer through GratiFi, by scanning {page.name}&apos;s badge. We never show who sent a note or
            how much they tipped. &ldquo;Came with a tip&rdquo; means the customer also paid by card, which makes a note hard to fake.
            {page.notes.some((n) => n.recorded) &&
              " “Unchanged since” means the note matches a permanent public record made when it was sent."}
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
