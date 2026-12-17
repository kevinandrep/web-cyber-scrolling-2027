import type { Metadata } from "next";
import { createSiteConfig, siteIdentity } from "./site-config";

export function buildSiteMetadata(environment: Record<string, string | undefined>): Metadata {
  const { url, indexable } = createSiteConfig(environment);
  const image = url ? new URL(siteIdentity.socialImage, url).href : undefined;
  return {
    metadataBase: url,
    title: siteIdentity.title,
    description: siteIdentity.description,
    applicationName: siteIdentity.name,
    alternates: url ? { canonical: url.href } : undefined,
    robots: { index: indexable, follow: true },
    openGraph: {
      type: "website", locale: "es_PE", siteName: siteIdentity.name,
      title: siteIdentity.title, description: siteIdentity.description,
      ...(url ? { url: url.href } : {}),
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: "Corporación Educativa Cyber en Huancayo: inicial, primaria y secundaria" }] } : {}),
    },
    twitter: {
      card: "summary_large_image", title: siteIdentity.title, description: siteIdentity.description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
