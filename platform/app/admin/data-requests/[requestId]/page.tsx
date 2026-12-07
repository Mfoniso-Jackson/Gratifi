import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "@/components/Shell";
import { StatusPill } from "@/components/StatusPill";
import { requireGlobalAdmin } from "@/lib/auth/access";
import { isDemoMode } from "@/lib/demo/mode";
import { createServiceClient } from "@/lib/supabase/server";
import { findUserIdByEmail } from "@/lib/supabase/authUsers";
import { eraseStaff, eraseTipNotes, matchCustomerTips } from "@/lib/services/DataRequestService";
import { lookUpCardDigits, paidWithCard, verifiedCustomerTipIds } from "@/lib/services/CardCheck";
import { intentRetriever } from "@/lib/payments/retrieveIntent";

export const dynamic = "force-dynamic";

async function loadRequest(requestId: string) {
  const db = createServiceClient();
  const request = (await db.from("data_requests").select("*").eq("id", requestId).maybeSingle()).data as any;
  return { db, request };
}

/** Staff linked to the requester's sign-in (live mode only; demo mode has no accounts). */
async function linkedWorkers(db: any, email: string) {
  if (isDemoMode()) return [];
  const userId = await findUserIdByEmail(db, email).catch(() => null);
  if (!userId) return [];
  return ((await db.from("workers").select("id").eq("user_id", userId)).data ?? []).map((w: any) => w.id as string);
}

function appendNote(existing: string | null, line: string) {
  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  return [existing, `${stamp} ${line}`].filter(Boolean).join("\n");
}

async function eraseSelected(formData: FormData) {
  "use server";
  await requireGlobalAdmin();
  if (formData.get("confirmed") !== "on") throw new Error("Confirm you've checked who the person is first.");
  const { db, request } = await loadRequest(String(formData.get("requestId")));
  if (!request) throw new Error("Request not found.");
  // Access and correction requests never erase anything.
  if (request.request_type !== "delete") throw new Error("Only deletion requests can erase data.");
  const isCustomer = request.requester_type === "customer";
  // Customers can only have notes erased for tips paid with the card they named; staff records are for everyone else.
  const workerIds = isCustomer ? [] : formData.getAll("workerIds").map(String);
  const tipIds = isCustomer
    ? await verifiedCustomerTipIds(db, formData.getAll("tipIds").map(String), request.card_last4 ?? null, intentRetriever())
    : [];

  let staffErased = 0;
  if (workerIds.length) {
    const userId = isDemoMode() ? null : await findUserIdByEmail(db, request.email).catch(() => null);
    staffErased = await eraseStaff(db, workerIds, userId ? async () => { await (db as any).auth.admin.deleteUser(userId); } : null);
  }
  const notesErased = await eraseTipNotes(db, tipIds);
  await db
    .from("data_requests")
    .update({ status: "in_progress", admin_note: appendNote(request.admin_note, `Erased ${staffErased} staff record(s) and ${notesErased} tip note(s).`) })
    .eq("id", request.id);
  revalidatePath(`/admin/data-requests/${request.id}`);
}

async function setStatus(formData: FormData) {
  "use server";
  await requireGlobalAdmin();
  const { db, request } = await loadRequest(String(formData.get("requestId")));
  if (!request) throw new Error("Request not found.");
  const status = String(formData.get("status"));
  if (!["in_progress", "completed", "rejected"].includes(status)) throw new Error("Unknown status.");
  const note = String(formData.get("note") ?? "").trim();
  await db
    .from("data_requests")
    .update({
      status,
      completed_at: status === "completed" || status === "rejected" ? new Date().toISOString() : null,
      admin_note: note ? appendNote(request.admin_note, note) : request.admin_note
    })
    .eq("id", request.id);
  revalidatePath(`/admin/data-requests/${request.id}`);
  revalidatePath("/admin/data-requests");
}

const pounds = (p: number | null) => (p == null ? "—" : `£${(p / 100).toFixed(2)}`);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const TIP_LIMIT = 50;

export default async function DataRequestPage({
  params,
  searchParams
}: {
  params: Promise<{ requestId: string }>;
  searchParams: Promise<{ tipSearch?: string }>;
}) {
  await requireGlobalAdmin();
  const { requestId } = await params;
  const tipSearch = String((await searchParams).tipSearch ?? "").trim().toLowerCase();
  const { db, request } = await loadRequest(requestId);
  if (!request) notFound();

  const isCustomer = request.requester_type === "customer";
  const autoWorkers = isCustomer ? [] : await linkedWorkers(db, request.email);
  const workers = isCustomer ? [] : (((await db.from("workers").select("id, display_name, role, status, venues(name)").order("display_name")).data ?? []) as any[]);
  const isDelete = request.request_type === "delete";
  // Narrow by staff name or note text so every matching tip can be reached, not just the first page.
  const matchingTips = isCustomer
    ? matchCustomerTips(((await db.from("recognition_events").select("*, venues(name), workers(display_name)").order("created_at", { ascending: false })).data ?? []) as any[], request).filter(
        (t) => !tipSearch || `${t.workers?.display_name ?? ""} ${t.message ?? ""}`.toLowerCase().includes(tipSearch)
      )
    : [];
  const tips = matchingTips.slice(0, TIP_LIMIT);
  // Proof the customer paid: compare the card digits they gave with the card on each tip.
  const cardLast4: string | null = request.card_last4 ?? null;
  const digits = isCustomer && cardLast4 ? await lookUpCardDigits(tips.map((t) => t.stripe_payment_intent_id).filter(Boolean), intentRetriever()) : new Map<string, string[]>();

  return (
    <AdminShell>
      <Link href="/admin/data-requests" className="text-sm text-ink/60 hover:text-ink">‹ All requests</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-mono text-2xl font-bold">{request.reference}</h1>
        <StatusPill tone={request.status === "completed" ? "good" : request.status === "rejected" ? "neutral" : "warn"}>{request.status.replace("_", " ")} · reply by {day(request.due_on)}</StatusPill>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 rounded-xl border border-ink/10 bg-white p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-ink/50">Request</dt><dd className="font-medium">{request.request_type === "access" ? "Send a copy of their data" : request.request_type === "delete" ? "Delete their data" : "Correct their data"}</dd></div>
        <div><dt className="text-ink/50">From</dt><dd className="font-medium">{request.requester_type.replace("_", " ")} · {request.email}{request.name ? ` (${request.name})` : ""}</dd></div>
        {isCustomer && <div><dt className="text-ink/50">Their tip</dt><dd>{request.venue_name ?? "—"} · {request.tip_date ?? "any date"} · {pounds(request.amount_pence)}</dd></div>}
        {isCustomer && <div><dt className="text-ink/50">Card they paid with</dt><dd>{cardLast4 ? `ends ${cardLast4}` : "Not given. Ask for the last 4 digits before sending or deleting anything."}</dd></div>}
        {request.details && <div className="sm:col-span-2"><dt className="text-ink/50">Details</dt><dd className="whitespace-pre-wrap">{request.details}</dd></div>}
        {request.admin_note && <div className="sm:col-span-2"><dt className="text-ink/50">Log</dt><dd className="whitespace-pre-wrap font-mono text-xs">{request.admin_note}</dd></div>}
      </dl>

      {isCustomer && (
        <form className="mt-6 flex flex-wrap items-end gap-2 text-sm">
          <label className="grid gap-1">Search matching tips by staff name or note
            <input name="tipSearch" defaultValue={tipSearch} className="rounded-md border border-ink/15 px-3 py-2" />
          </label>
          <button className="rounded-md border border-ink/15 bg-white px-4 py-2">Search</button>
        </form>
      )}

      <form action={eraseSelected} className="mt-4 grid gap-4 rounded-xl border border-ink/10 bg-white p-5">
        <input type="hidden" name="requestId" value={request.id} />
        <h2 className="font-semibold">{isCustomer ? "Matching tips" : "Their staff records"}</h2>
        {isCustomer ? (
          tips.length === 0 ? (
            <p className="text-sm text-ink/60">No tips match. Ask the person for the venue, date and amount.</p>
          ) : (
            <div className="grid gap-2 text-sm">
              {matchingTips.length > tips.length && (
                <p className="text-ink/60">Showing the newest {tips.length} of {matchingTips.length} matching tips. Search above to find others.</p>
              )}
              {tips.map((t) => {
                const paid = paidWithCard(t, cardLast4, digits);
                return (
                  <label key={t.id} className={`flex items-start gap-3 rounded-lg p-3 ${paid ? "bg-[#f6f7f2]" : "bg-[#f6f7f2]/50 text-ink/50"}`}>
                    <input type="checkbox" name="tipIds" value={t.id} disabled={!paid} className="mt-1" />
                    <span>
                      {day(t.created_at)} · {t.venues?.name} · {pounds(t.amount_pence)} to {t.workers?.display_name}
                      <span className="block text-ink/60">{paid ? (t.message ? `“${t.message}”` : "No note") : "Note hidden"}</span>
                      <span className={`block text-xs ${paid ? "text-[#1f5c34]" : "text-[#b33a26]"}`}>
                        {paid ? `Paid with their card (ends ${cardLast4})` : "Not paid with the card they named, so it can't be sent or deleted"}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )
        ) : (
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            {workers.map((w) => (
              <label key={w.id} className="flex items-center gap-3 rounded-lg bg-[#f6f7f2] p-3">
                <input type="checkbox" name="workerIds" value={w.id} defaultChecked={autoWorkers.includes(w.id)} />
                <span>{w.display_name} · {w.role || "no role"} · {w.venues?.name}{autoWorkers.includes(w.id) ? " · linked to this email" : ""}</span>
              </label>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4">
          <button formAction={`/api/admin/data-requests/${request.id}/export`} formMethod="get" className="rounded-md border border-ink/15 px-4 py-2 text-sm">
            Download their data (JSON)
          </button>
          {isDelete && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input id="confirmed" type="checkbox" name="confirmed" />
                I&apos;ve confirmed this is the person
              </label>
              <button className="rounded-md bg-[#b33a26] px-4 py-2 text-sm text-white">Erase selected</button>
            </>
          )}
        </div>
        <p className="text-xs text-ink/50">
          {isDelete
            ? `Erasing removes names, photos, notes and dreams${isDemoMode() ? "" : " and deletes the staff member's sign-in"}. Tip amounts and payment references stay for tax records.`
            : "This request didn't ask for deletion, so erasing is switched off. Make corrections from the Staff or Tips pages."}
        </p>
      </form>

      <form action={setStatus} className="mt-6 grid gap-3 rounded-xl border border-ink/10 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <input type="hidden" name="requestId" value={request.id} />
        <label className="grid gap-1 text-sm">Note for the log (for example how you replied)
          <input id="status-note" name="note" className="rounded-md border border-ink/15 px-3 py-2" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button name="status" value="in_progress" className="rounded-md border border-ink/15 px-3 py-2 text-sm">In progress</button>
          <button name="status" value="completed" className="rounded-md bg-ink px-3 py-2 text-sm text-white">Mark completed</button>
          <button name="status" value="rejected" className="rounded-md border border-ink/15 px-3 py-2 text-sm">Reject</button>
        </div>
      </form>
    </AdminShell>
  );
}
