export const siteIdentity = {
  url: "https://corporacioncyber.edu.pe/",
  name: "Corporación Educativa Cyber",
  title: "Colegio Cyber en Huancayo | Inicial, Primaria y Secundaria",
  description: "Corporación Educativa Cyber en Huancayo: educación inicial, primaria y secundaria, talleres vacacionales y complejo deportivo. Contáctanos por WhatsApp.",
  socialImage: "/social/cyber-huancayo.png",
} as const;

export function createSiteConfig(environment: Record<string, string | undefined>) {
  const value = environment.SITE_URL?.trim() || siteIdentity.url;
  let url: URL | undefined;
  if (value) {
    url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
      throw new Error("SITE_URL debe ser el origen HTTPS del dominio oficial, sin rutas, credenciales ni parámetros.");
    }
  }
  return {
    url,
    indexable: Boolean(url) && environment.SEARCH_INDEXING === "true" && environment.NODE_ENV === "production" && environment.VERCEL_ENV !== "preview",
  };
}
