import { createServiceClient } from "@/lib/supabase/server";
import { VenueService, PUBLIC_VENUE_COLUMNS } from "@/lib/services/VenueService";
import { protocolError, protocolResponse } from "@/lib/services/ProtocolApiService";
import { adminApiAccess } from "@/lib/auth/access";

/** Active venues, public fields only. */
export async function GET() {
  const result = await new VenueService(createServiceClient()).listActive();
  if (result.error) return protocolError(result.error.message, 500);
  return Response.json(protocolResponse(result.data));
}

/** Create or update a venue. GratiFi admins only, and only these fields: never Stripe or billing fields. */
export async function POST(request: Request) {
  const access = await adminApiAccess({ globalOnly: true });
  if (access instanceof Response) return access;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.slug !== "string" || typeof body.name !== "string") return protocolError("slug and name are required");
  const input = {
    ...(typeof body.id === "string" ? { id: body.id } : {}),
    slug: body.slug,
    name: body.name,
    address: typeof body.address === "string" ? body.address : null,
    ...(body.status === "active" || body.status === "inactive" ? { status: body.status } : {})
  };
  const result = await new VenueService(createServiceClient()).upsert(input);
  if (result.error) return protocolError(result.error.message, 400);
  const row = result.data as Record<string, unknown>;
  const publicRow = Object.fromEntries(PUBLIC_VENUE_COLUMNS.split(", ").map((key) => [key, row[key]]));
  return Response.json(protocolResponse(publicRow), { status: 201 });
}
