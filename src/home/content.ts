export const sedes = ["Calmell del Solar", "San Fernando", "Santivañez"] as const;
export const locales = [
  { nombre: sedes[0], nivel: "Inicial", descripcion: "Los primeros descubrimientos comienzan con la curiosidad. Una etapa para explorar a través del juego, expresar emociones y aprender a compartir, acompañando el desarrollo de la autonomía de los más pequeños.", imagen: "/locales/local-calmell.webp" },
  { nombre: sedes[1], nivel: "Primaria", descripcion: "Aprender, descubrir y crecer. Una etapa para fortalecer la lectura, el razonamiento y la creatividad, desarrollar nuevos intereses y construir confianza en cada paso del aprendizaje.", imagen: "/locales/local-sanfernando.webp" },
  { nombre: sedes[2], nivel: "Secundaria", descripcion: "Una etapa para ampliar horizontes y dar forma al futuro. El aprendizaje invita a cuestionar, conectar ideas y afrontar nuevos retos, fortaleciendo el pensamiento crítico, la responsabilidad y las decisiones propias.", imagen: "/locales/local-santivañez.webp" },
] as const;
export const talleres = [
  {
    "nombre": "Ballet",
    "foto": "ballet",
    "categoria": "Movimiento",
    "descripcion": "Coordinación, postura y expresión a través de la danza. Cada paso descubre una nueva forma de comunicar.",
    "color": "#f3b7ca"
  },
  {
    "nombre": "Marinera",
    "foto": "marinera",
    "categoria": "Tradición",
    "descripcion": "Ritmo, elegancia y orgullo por nuestras raíces. Una invitación a vivir la cultura peruana en movimiento.",
    "color": "#ffbd83"
  },
  {
    "nombre": "Ajedrez",
    "foto": "ajedrez",
    "categoria": "Estrategia",
    "descripcion": "Cada jugada es una oportunidad para pensar. Practica la concentración, la paciencia y la toma de decisiones.",
    "color": "#c6d995"
  },
  {
    "nombre": "Basket",
    "foto": "basket",
    "categoria": "Deporte",
    "descripcion": "Pases, retos y trabajo en equipo. Desarrolla agilidad y confianza mientras disfrutas cada partido.",
    "color": "#ffae73"
  },
  {
    "nombre": "Karate",
    "foto": "karate",
    "categoria": "Disciplina",
    "descripcion": "Equilibrio, respeto y autocontrol. Un espacio para fortalecer el cuerpo y la seguridad personal.",
    "color": "#adcde5"
  },
  {
    "nombre": "Dibujo y pintura",
    "foto": "pintura",
    "categoria": "Creatividad",
    "descripcion": "Ideas que encuentran su color. Explora formas, trazos y nuevas maneras de expresar tu imaginación.",
    "color": "#d0b9ed"
  },
  {
    "nombre": "Voley",
    "foto": "volley",
    "categoria": "Equipo",
    "descripcion": "La siguiente jugada se construye juntos. Coordinación, comunicación y energía en cada encuentro.",
    "color": "#a9d9d0"
  },
  {
    "nombre": "Danza Moderna",
    "foto": "danza-moderna",
    "categoria": "Expresión",
    "descripcion": "Tu energía encuentra su propio ritmo. Explora movimientos y secuencias que conectan creatividad y expresión.",
    "color": "#f4b7ae"
  },
  {
    "nombre": "Violín",
    "foto": "violin",
    "categoria": "Música",
    "descripcion": "Escuchar, sentir y crear melodías. Un acercamiento a la música que cultiva la sensibilidad y la constancia.",
    "color": "#e4c58c"
  },
  {
    "nombre": "Natación",
    "foto": "natacion",
    "categoria": "Bienestar",
    "descripcion": "Confianza y movimiento en el agua. Una experiencia para trabajar la coordinación y disfrutar nuevos retos.",
    "color": "#9ed6ea"
  }
] as const;
export const servicios = [
  [
    "Aulas Audiovisuales",
    "Espacios equipados con la última tecnología para un aprendizaje interactivo.",
  ],
  [
    "Monitoreo con Cámaras",
    "Seguridad y tranquilidad para los padres, con vigilancia constante.",
  ],
  [
    "Círculo de estudios",
    "Apoyo académico extra para potenciar las habilidades de los estudiantes.",
  ],
  [
    "Plataforma Virtual Cyber",
    "Acceso a recursos educativos y comunicación en línea 24/7.",
  ],
  [
    "Psicología y Consejería",
    "Orientación profesional para el bienestar emocional y académico.",
  ],
  [
    "Compendios mensuales",
    "Material de estudio complementario para reforzar el aprendizaje.",
  ],
] as const;
export const motivos = [
  "Consulta general",
  "Admisiones",
  "Talleres",
  "Piscina",
] as const;
export type Motivo = (typeof motivos)[number];
export type Sede = (typeof sedes)[number];
export function consultaTexto(datos: FormData) {
  return ["nombre", "correo", "motivo", "sede", "mensaje"]
    .map((campo) => campo + ": " + (datos.get(campo) ?? ""))
    .join("\n");
}
