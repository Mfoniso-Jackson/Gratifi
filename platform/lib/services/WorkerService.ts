/** The staff fields anyone may see. The sign-in user id stays private. */
export const PUBLIC_WORKER_COLUMNS = "id, venue_id, display_name, role, photo_url";

export class WorkerService {
  constructor(private readonly db: any) {}

  listByVenue(venueId: string) {
    return this.db
      .from("workers")
      .select(PUBLIC_WORKER_COLUMNS)
      .eq("venue_id", venueId)
      .eq("status", "active")
      .order("display_name");
  }

  get(workerId: string) {
    return this.db.from("workers").select("*, venues(*)").eq("id", workerId).eq("status", "active").single();
  }

  upsert(input: {
    id?: string;
    venue_id: string;
    display_name: string;
    role: string;
    photo_url?: string | null;
    status?: string;
  }) {
    return this.db.from("workers").upsert({ status: "active", ...input }).select("*").single();
  }
}
