type SchoolDetails = {
  name: string;
  telephone: string;
  email: string;
  socials: readonly string[];
  locations: readonly { nombre: string; nivel: string; direccion: string; imagen: string }[];
};

export function buildSchoolSchema(url: URL, details: SchoolDetails) {
  const organizationId = new URL("#institucion", url).href;
  const campuses = details.locations.map((location, index) => ({
    "@type": "School",
    "@id": new URL("#local-" + (index + 1), url).href,
    name: `${details.name} — Educación ${location.nivel.toLowerCase()} — ${location.nombre}`,
    url: new URL("#sedes", url).href,
    parentOrganization: { "@id": organizationId },
    telephone: details.telephone,
    image: new URL(location.imagen, url).href,
    address: {
      "@type": "PostalAddress", streetAddress: location.direccion,
      addressLocality: "Huancayo", addressRegion: "Junín", addressCountry: "PE",
    },
  }));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization", "@id": organizationId,
        name: details.name, url: url.href,
        logo: new URL("/hero/corporacioncyber-logo.png", url).href,
        telephone: details.telephone, email: details.email,
        foundingDate: "2013", sameAs: details.socials,
        subOrganization: campuses.map((campus) => ({ "@id": campus["@id"] })),
      },
      {
        "@type": "WebSite", "@id": new URL("#website", url).href,
        url: url.href, name: details.name, inLanguage: "es-PE",
        publisher: { "@id": organizationId },
      },
      ...campuses,
    ],
  };
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
