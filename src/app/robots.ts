import type { MetadataRoute } from "next";
import { createSiteConfig } from "../lib/site-config";

export default function robots(): MetadataRoute.Robots {
  const { url, indexable } = createSiteConfig(process.env);
  // Keep previews crawlable so search engines can read their noindex directive.
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(url && indexable ? { sitemap: new URL("/sitemap.xml", url).href } : {}),
  };
}
