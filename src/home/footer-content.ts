export const footerSocials = [
  { name: "Facebook", icon: "facebook", href: "https://www.facebook.com/Corporacion.Educativa.Cyber" },
  { name: "YouTube", icon: "youtube", href: "https://www.youtube.com/@corporacioneducativacyber" },
  { name: "TikTok", icon: "tiktok", href: "https://www.tiktok.com/@corporacion.cyber" },
  { name: "Instagram", icon: "instagram", href: "https://www.instagram.com/corporacion_cyber/" },
] as const;

export const footerNavigation = [
  ["Inicio", "inicio"], ["Nuestras sedes", "sedes"], ["Talleres", "talleres"],
  ["Servicios", "servicios"], ["Complejo deportivo", "complejo"], ["Institución", "institucion"],
  ["Documentos institucionales", "documentos"], ["Contacto y admisiones", "contacto"],
] as const;

export const footerContact = {
  address: "Jr. San Fernando 158, Huancayo, Perú",
  email: "administracion@corporacioncyber.edu.pe",
  phone: "986 875 500",
  telephone: "+51986875500",
  developer: "kevinandrep",
  github: "https://github.com/kevinandrep",
  copyright: "© 2025 Corporación Cyber. Todos los derechos reservados.",
} as const;
