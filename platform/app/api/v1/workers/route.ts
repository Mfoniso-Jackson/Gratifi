import { createServiceClient } from "@/lib/supabase/server";
import { WorkerService, PUBLIC_WORKER_COLUMNS } from "@/lib/services/WorkerService";
import { protocolError, protocolResponse } from "@/lib/services/ProtocolApiService";
import { adminApiAccess, canAccessVenue } from "@/lib/auth/access";

/** Active staff at a venue, public fields only. */
export async function GET(request: Request) {
  const venueId = new URL(request.url).searchParams.get("venueId");
  if (!venueId) return protocolError("venueId is required");
  const result = await new WorkerService(createServiceClient()).listByVenue(venueId);
  if (result.error) return protocolError(result.error.message, 500);
  return Response.json(protocolResponse(result.data));
}

/** Create or update a staff member. Admins, or owners of that venue, and only these fields. */
export async function POST(request: Request) {
  const access = await adminApiAccess();
  if (access instanceof Response) return access;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.venue_id !== "string" || typeof body.display_name !== "string" || typeof body.role !== "string") {
    return protocolError("venue_id, display_name and role are required");
  }
  if (!canAccessVenue(access, body.venue_id)) return Response.json({ error: "Not allowed." }, { status: 403 });
  const db = createServiceClient();
  if (typeof body.id === "string") {
    // Updating: the existing staff member must belong to a venue this account can manage.
    const existing = (await db.from("workers").select("venue_id").eq("id", body.id).maybeSingle()).data as { venue_id: string } | null;
    if (existing && !canAccessVenue(access, existing.venue_id)) return Response.json({ error: "Not allowed." }, { status: 403 });
  }
  const input = {
    ...(typeof body.id === "string" ? { id: body.id } : {}),
    venue_id: body.venue_id,
    display_name: body.display_name,
    role: body.role,
    photo_url: typeof body.photo_url === "string" ? body.photo_url : null,
    ...(body.status === "active" || body.status === "inactive" ? { status: body.status } : {})
  };
  const result = await new WorkerService(db).upsert(input);
  if (result.error) return protocolError(result.error.message, 400);
  const row = result.data as Record<string, unknown>;
  const publicRow = Object.fromEntries(PUBLIC_WORKER_COLUMNS.split(", ").map((key) => [key, row[key]]));
  return Response.json(protocolResponse(publicRow), { status: 201 });
}
