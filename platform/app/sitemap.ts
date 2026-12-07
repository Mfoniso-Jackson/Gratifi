import type { MetadataRoute } from "next";
import { appConfig } from "@/lib/config";
import { publicPaths } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths().map((path) => ({
    url: new URL(path, appConfig.appUrl).toString(),
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : path === "/for-venues" ? 0.8 : 0.3
  }));
}
