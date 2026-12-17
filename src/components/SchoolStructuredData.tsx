import { locales } from "../home/content";
import { footerContact, footerSocials } from "../home/footer-content";
import { createSiteConfig, siteIdentity } from "../lib/site-config";
import { buildSchoolSchema, serializeJsonLd } from "../lib/school-schema";

export default function SchoolStructuredData() {
  const { url } = createSiteConfig(process.env);
  if (!url) return null;
  const data = buildSchoolSchema(url, {
    name: siteIdentity.name, telephone: footerContact.telephone, email: footerContact.email,
    socials: footerSocials.map(({ href }) => href), locations: locales,
  });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
