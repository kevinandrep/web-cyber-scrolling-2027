export const robotMessages = {
  inicio: ["¡Hola! Soy tu compañero Cyber.", "¿Exploramos juntos?", "Tu aventura empieza aquí.", "¡Hay mucho por descubrir!", "Sígueme, te mostraré Cyber."],
  sedes: ["¡Cada etapa tiene su lugar!", "Tres sedes, una gran familia.", "¿Qué sede quieres conocer?"],
  inicial: ["¡Aprender empieza jugando!", "Pequeños pasos, grandes sueños.", "Aquí crece la curiosidad.", "¡Vamos a descubrir algo nuevo!"],
  primaria: ["¡Cada pregunta cuenta!", "Hoy aprendemos algo nuevo.", "Tus ideas pueden llegar lejos.", "¡Crezcamos aprendiendo juntos!"],
  secundaria: ["¡Dale forma a tu futuro!", "Tus metas nos inspiran.", "Piensa, crea y deja huella.", "¡Prepárate para nuevos retos!"],
  talleres: ["¿Ya descubriste tu talento?", "¡Anímate a probar algo nuevo!", "Aquí tu creatividad despega.", "¡Tengo ganas de participar!", "¿Cuál taller elegirías?"],
  servicios: ["¡Estamos para acompañarte!", "Tu bienestar también importa.", "Conoce todo lo que te ofrecemos.", "¡Cuenta con la familia Cyber!"],
  complejo: ["¡Hora de ponerse en movimiento!", "¿Fútbol, vóley o piscina?", "¡Un chapuzón suena genial!", "Aquí también jugamos en equipo.", "¡Yo caliento mis circuitos!"],
  institucion: ["Toda aventura tiene un inicio.", "Cyber tiene mucho que contar."],
  historia: ["Toda aventura tiene un inicio.", "Nuestra historia comenzó en 2013.", "Cyber tiene mucho que contar.", "¿Sabías de dónde viene Cyber?"],
  himno: ["¡Esta canción nos une!", "¿Cantamos juntos?", "¡Adelante, familia Cyber!", "Dale play a nuestro himno."],
  contacto: ["¿Listo para conocernos mejor?", "¡Conversemos sobre tu futuro!", "Estamos a un mensaje de distancia.", "¡Te esperamos en Cyber!"],
  general: ["Recargando mi curiosidad…", "¡Mis circuitos quieren explorar!", "Una pequeña pausa y seguimos.", "¡Qué bueno tenerte por aquí!", "¿A dónde vamos ahora?"],
  vuelo: ["¡Jetpack listo, allá vamos!", "¡Mis sueños también despegan!", "Explorando desde las alturas…", "¡Permiso, robot en vuelo!"],
} as const;

export type SpeechContext = Exclude<keyof typeof robotMessages, "general" | "vuelo">;
export function speechSection(context: SpeechContext) {
  if (["inicial", "primaria", "secundaria"].includes(context)) return "sedes";
  if (["historia", "himno"].includes(context)) return "institucion";
  return context;
}
