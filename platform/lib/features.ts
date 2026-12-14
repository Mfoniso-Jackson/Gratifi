import { isDemoMode } from "@/lib/demo/mode";

/**
 * Sponsors and the Dream Fund (tips counted toward a dream, progress bars, sponsor matching) are built
 * but switched off until legal and tax advice confirms dream-linked tips and brand-funded dreams are
 * allowed. Turn on with GRATIFI_SPONSORS_ENABLED=true. Demo mode shows them so they can be pitched to
 * brands, unless GRATIFI_SPONSORS_ENABLED=false (to preview what pilot venues see).
 */
export function sponsorsEnabled(env: Record<string, string | undefined> = process.env) {
  if (env.GRATIFI_SPONSORS_ENABLED === "false") return false;
  return isDemoMode(env) || env.GRATIFI_SPONSORS_ENABLED === "true";
}

/**
 * Dreams as a vision: a staff member shares what they're working toward, and customers see it when
 * they say thanks. No money is linked to it, so it needs no legal sign-off. On unless
 * GRATIFI_DREAMS_ENABLED=false. Money features on top of it still need sponsorsEnabled().
 */
export function dreamsEnabled(env: Record<string, string | undefined> = process.env) {
  return env.GRATIFI_DREAMS_ENABLED !== "false" || sponsorsEnabled(env);
}
