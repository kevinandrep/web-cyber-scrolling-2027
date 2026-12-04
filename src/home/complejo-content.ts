export const complexVisit = {
  id: "visita-complejo-cyber",
  title: "Complejo Deportivo Cyber",
  subtitle: "Canchas y piscina en un mismo local",
  poolDays: "Lunes a domingo",
  poolHours: "9:00 a. m. a 7:00 p. m.",
  availability: "El acceso a la piscina está sujeto a disponibilidad horaria y a la programación de clases de la academia de natación. Antes de tu visita, contáctanos para confirmar los horarios disponibles.",
  phone: "912345678",
  phoneLabel: "912 345 678",
  address: "Av. Palián N° 1317, Huancayo 12001",
  coordinates: { latitude: -12.0280375, longitude: -75.1877396 },
  sketch: {
    image: "/complejo/croquis-cyber.webp",
    original: "/complejo/croquis-cyber.png",
    alt: "Croquis referencial del Complejo Deportivo Cyber en la avenida Palián 1317, con UPLA, Universidad Continental, Colegio La Asunción y Parque de la Identidad Huanca como referencias.",
  },
} as const;

export const complexScenes = [
  {
    image: "/complejo/complejo-deportivo.webp",
    alt: "Canchas con grass natural del Complejo Deportivo Cyber",
    label: "Canchas naturales",
    title: "El juego se vive al aire libre.",
    description: "Fútbol y vóley en canchas con grass natural. Un espacio para compartir en equipo, moverte y disfrutar del deporte.",
    detail: "Fútbol + vóley / Grass natural",
    venueId: complexVisit.id,
  },
  {
    image: "/complejo/piscina.webp",
    alt: "Piscina del Complejo Deportivo Cyber en Palián",
    label: "Piscina",
    title: "Sumérgete en una nueva experiencia.",
    description: "La piscina de Palián te invita a cambiar de ritmo, disfrutar del agua y descubrir otra forma de mantenerte en movimiento.",
    detail: "Piscina / Palián",
    venueId: complexVisit.id,
  },
] as const;
