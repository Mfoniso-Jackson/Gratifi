import { sponsorsEnabled } from "@/lib/features";

/**
 * Pages search engines may list. Staff tip pages (/tip, /v) are left out on purpose: they show
 * staff names and photos, which people find through the venue's QR codes, not through search.
 */
export function publicPaths(env: Record<string, string | undefined> = process.env) {
  return ["/", "/for-venues", "/privacy", "/privacy/requests", "/terms", ...(sponsorsEnabled(env) ? ["/dreams"] : [])];
}

/** Areas that must never be listed: sign-in, staff, admin, payments and the API. */
export const PRIVATE_PATHS = ["/admin", "/staff", "/api", "/tip", "/v", "/success", "/demo", "/thanks"];
