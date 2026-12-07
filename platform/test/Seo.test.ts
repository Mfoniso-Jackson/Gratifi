import { describe, expect, it } from "vitest";
import { PRIVATE_PATHS, publicPaths } from "@/lib/seo";

describe("search engine listing", () => {
  it("lists public pages, and the Dream Wall only when sponsors are on", () => {
    expect(publicPaths({})).toEqual(expect.arrayContaining(["/", "/for-venues", "/privacy", "/terms"]));
    expect(publicPaths({})).not.toContain("/dreams");
    expect(publicPaths({ GRATIFI_SPONSORS_ENABLED: "true" })).toContain("/dreams");
  });

  it("never lists staff pages, admin, or payments", () => {
    for (const path of publicPaths({ GRATIFI_SPONSORS_ENABLED: "true" })) {
      expect(PRIVATE_PATHS.some((hidden) => path === hidden || path.startsWith(`${hidden}/`))).toBe(false);
    }
    expect(PRIVATE_PATHS).toEqual(expect.arrayContaining(["/admin", "/staff", "/tip", "/v", "/api"]));
  });
});
