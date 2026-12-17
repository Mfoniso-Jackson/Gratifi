import Link from "next/link";
import { requireGlobalAdmin } from "@/lib/auth/access";
import { AdminShell, Stat } from "@/components/Shell";
import { createServiceClient } from "@/lib/supabase/server";
import { formatMoney, percent, PilotService } from "@/lib/services/PilotService";
import { pilotScorecard } from "@/lib/services/PilotScorecard";
import { staffWhoKept } from "@/lib/services/KeptNoteService";

export const dynamic = "force-dynamic";

export default async function PilotDashboardPage() {
  await requireGlobalAdmin();
  const db = createServiceClient();
  const metrics = await new PilotService(db).listPilotVenues();
  const [workers, scans, tips, views, notes, keptRows] = await Promise.all([
    db.from("workers").select("id, venue_id, status"),
    db.from("qr_scans").select("venue_id, created_at"),
    db.from("recognition_events").select("venue_id, created_at, message, stripe_status"),
    db.from("staff_tip_views").select("worker_id, viewed_on"),
    db.from("thank_you_notes").select("venue_id, created_at"),
    // Only who kept something is read, never which notes: the count below is all the pilot shows.
    db.from("kept_notes").select("worker_id")
  ]);
  const scorecard = pilotScorecard({
    venues: metrics.map((m) => m.venue),
    workers: workers.data ?? [],
    scans: scans.data ?? [],
    tips: tips.data ?? [],
    views: views.data ?? [],
    notes: notes.data ?? []
  });
  const pilotVenueIds = new Set(metrics.filter((m) => ["live", "completed"].includes(String(m.venue.pilot_status))).map((m) => m.venue.id));
  const pilotStaffIds = ((workers.data ?? []) as any[]).filter((w) => pilotVenueIds.has(w.venue_id) && w.status !== "inactive").map((w) => w.id);
  const keptCount = staffWhoKept((keptRows.data ?? []) as any[], pilotStaffIds);
  const totals = metrics.reduce(
    (acc, item) => ({
      venues: acc.venues + (item.venue.pilot_status !== "completed" ? 1 : 0),
      workers: acc.workers + item.workerCount,
      qrCodes: acc.qrCodes + item.qrCodesGenerated,
      recognitions: acc.recognitions + item.recognitionCount,
      tipPence: acc.tipPence + item.totalTipPence,
      confirmed: acc.confirmed + item.anchorConfirmationRate * item.recognitionCount,
      stripeSuccess: acc.stripeSuccess + item.stripeSuccessRate * item.recognitionCount
    }),
    { venues: 0, workers: 0, qrCodes: 0, recognitions: 0, tipPence: 0, confirmed: 0, stripeSuccess: 0 }
  );

  const confirmationRate = totals.recognitions > 0 ? totals.confirmed / totals.recognitions : 0;
  const stripeRate = totals.recognitions > 0 ? totals.stripeSuccess / totals.recognitions : 0;

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-ink/60">Pilot operations</p>
          <h1 className="text-3xl font-bold">Pilot Dashboard</h1>
        </div>
        <a className="rounded-md border border-ink/15 bg-white px-4 py-2" href="/api/admin/pilot/export">Export pilot CSV</a>
      </div>

      <section aria-labelledby="scorecard" className="mt-6 rounded-md border border-ink/10 bg-white p-5">
        <h2 id="scorecard" className="text-xl font-semibold">Pilot scorecard</h2>
        <p className="mt-1 text-sm text-ink/60">
          The four targets for the 3 March 2027 decision, from live and completed pilot venues since each one&apos;s start date.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {scorecard.map((line) => (
            <div key={line.key} className="rounded-md border border-ink/10 p-4">
              <p className="text-sm text-ink/60">{line.label}</p>
              <p className="mt-1 text-2xl font-bold">{line.value === null ? "—" : percent(line.value)}</p>
              <p className={`text-sm font-medium ${line.met === null ? "text-ink/60" : line.met ? "text-[#1f5c34]" : "text-[#b33a26]"}`}>
                Target {line.key === "ownersWouldPay" ? "2 of 3" : `over ${percent(line.target)}`} · {line.met === null ? "not enough data" : line.met ? "on track" : "below target"}
              </p>
              <p className="mt-1 text-xs text-ink/60">{line.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink/70">
          Early sign for a gratitude journal: <span className="font-semibold text-ink">{keptCount} of {pilotStaffIds.length}</span> pilot
          staff have kept at least one note. Which notes they keep stays private.
        </p>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active pilot venues" value={String(totals.venues)} />
        <Stat label="Workers onboarded" value={String(totals.workers)} />
        <Stat label="QR codes generated" value={String(totals.qrCodes)} />
        <Stat label="Total tip volume" value={`£${formatMoney(totals.tipPence)}`} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Recognition events" value={String(totals.recognitions)} />
        <Stat label="On-chain record rate" value={percent(confirmationRate)} />
        <Stat label="Stripe success rate" value={percent(stripeRate)} />
      </div>

      <div className="mt-6 overflow-x-auto rounded-md border border-ink/10 bg-white">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-[#eef4f1]">
            <tr>
              {["Venue", "Type", "Status", "Workers", "QRs", "Events", "Tip volume", "On-chain", "Stripe", "Follow-up"].map((h) => (
                <th key={h} className="p-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map((item) => (
              <tr key={item.venue.id} className="border-t border-ink/10">
                <td className="p-3">
                  <Link className="font-semibold hover:text-coral-deep" href={`/admin/pilot/${item.venue.id}`}>{item.venue.name}</Link>
                  <p className="text-xs text-ink/60">{item.venue.contact_name ?? "No contact"}</p>
                </td>
                <td className="p-3">{item.venue.venue_type ?? "other"}</td>
                <td className="p-3">{item.venue.pilot_status ?? "prospect"}</td>
                <td className="p-3">{item.workerCount}</td>
                <td className="p-3">{item.qrCodesGenerated}</td>
                <td className="p-3">{item.recognitionCount}</td>
                <td className="p-3">£{formatMoney(item.totalTipPence)}</td>
                <td className="p-3">{percent(item.anchorConfirmationRate)}</td>
                <td className="p-3">{percent(item.stripeSuccessRate)}</td>
                <td className="p-3">{item.venue.follow_up_date ?? "Not set"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
