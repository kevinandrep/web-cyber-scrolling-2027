export const serviceVisuals = [
  { icon: "screen", image: "/servicios/aulas-audiovisuales.webp", accent: "#b4d9ed", label: "Aprender con nuevas herramientas" },
  { icon: "camera", image: "/servicios/monitoreo-camaras.webp", accent: "#c9db9d", label: "Un entorno que te cuida" },
  { icon: "study", image: "/servicios/circulo-estudios.webp", accent: "#ffbf8f", label: "Avanzar con confianza" },
  { icon: "platform", image: "/servicios/plataforma-virtual.webp", accent: "#b9c6f1", label: "Tu aprendizaje, conectado" },
  { icon: "care", image: "/servicios/psicologia.webp", accent: "#edb9cd", label: "Crecer con bienestar" },
  { icon: "books", image: "/servicios/compendios.webp", accent: "#e7cf9c", label: "Ideas que se quedan contigo" },
] as const;
export type ServiceIconName = (typeof serviceVisuals)[number]["icon"];
