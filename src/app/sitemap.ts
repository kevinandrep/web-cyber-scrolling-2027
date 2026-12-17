import type { MetadataRoute } from "next";
import { createSiteConfig } from "../lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const { url, indexable } = createSiteConfig(process.env);
  // Section anchors are parts of one page, not separate indexable URLs.
  return url && indexable ? [{ url: url.href }] : [];
}
