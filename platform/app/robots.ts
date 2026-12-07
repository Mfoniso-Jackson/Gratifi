import type { MetadataRoute } from "next";
import { appConfig } from "@/lib/config";
import { PRIVATE_PATHS } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: new URL("/sitemap.xml", appConfig.appUrl).toString()
  };
}
