import type { talleres } from "./content";

export type Workshop = (typeof talleres)[number];

export const workshopDetails: Record<Workshop["foto"], { introduction: string; activities: readonly string[] }> = {
  ballet: {
    introduction: "Una forma de descubrir la danza mientras se desarrollan la postura, la coordinación y la expresión corporal, avanzando con confianza y constancia.",
    activities: ["Posiciones y movimientos básicos de ballet.", "Equilibrio, flexibilidad y coordinación al ritmo de la música.", "Secuencias de danza y expresión corporal."],
  },
  marinera: {
    introduction: "Un encuentro con nuestra tradición a través de la música y el movimiento. La marinera invita a trabajar la elegancia, la coordinación y la identidad cultural.",
    activities: ["Pasos básicos, desplazamientos y uso del pañuelo.", "Ritmo, postura y coordinación en pareja.", "Expresión y secuencias propias de la marinera."],
  },
  ajedrez: {
    introduction: "Cada partida es una oportunidad para pensar, anticiparse y aprender a decidir. Un espacio para cultivar la concentración y afrontar nuevos retos.",
    activities: ["Movimiento de las piezas y reglas del juego.", "Estrategias básicas, cálculo y resolución de posiciones.", "Partidas de práctica y análisis de decisiones."],
  },
  basket: {
    introduction: "El básquet combina movimiento, atención y trabajo en equipo. Los participantes desarrollan sus fundamentos mientras aprenden a colaborar dentro de la cancha.",
    activities: ["Dominio del balón, pases y desplazamientos.", "Técnica de lanzamiento y coordinación motriz.", "Juegos y situaciones de equipo con respeto por las reglas."],
  },
  karate: {
    introduction: "Un espacio para fortalecer el autocontrol, la disciplina y la confianza personal mediante el aprendizaje progresivo de los fundamentos del karate.",
    activities: ["Posturas, desplazamientos y técnicas básicas.", "Equilibrio, coordinación y control corporal.", "Rutinas de práctica, respeto y concentración."],
  },
  pintura: {
    introduction: "La imaginación toma forma en cada trazo. Este taller invita a explorar materiales y descubrir maneras propias de representar ideas, historias y emociones.",
    activities: ["Dibujo, líneas, formas y composición.", "Exploración del color y técnicas de pintura.", "Creación de trabajos que expresen ideas personales."],
  },
  volley: {
    introduction: "La siguiente jugada se construye juntos. El vóley permite trabajar la coordinación, la comunicación y la confianza a través de sus fundamentos deportivos.",
    activities: ["Recepción, voleo y saque.", "Desplazamientos y coordinación con el balón.", "Dinámicas de juego y colaboración en equipo."],
  },
  "danza-moderna": {
    introduction: "Un espacio para conectar con la música y expresarse con libertad. La danza moderna combina creatividad, coordinación y energía en cada secuencia.",
    activities: ["Ritmo, coordinación y conciencia corporal.", "Pasos y secuencias de danza moderna.", "Exploración creativa del movimiento y coreografías."],
  },
  violin: {
    introduction: "Un acercamiento a la música para aprender a escuchar, reconocer ritmos y construir melodías, cultivando la sensibilidad y la práctica constante.",
    activities: ["Postura y familiarización con el violín y el arco.", "Ritmo, escucha y primeras notas.", "Ejercicios y melodías de iniciación musical."],
  },
  natacion: {
    introduction: "Una experiencia para ganar confianza en el agua y desarrollar la coordinación mediante ejercicios progresivos de adaptación y técnica acuática.",
    activities: ["Adaptación al agua y ejercicios de respiración.", "Flotación, desplazamientos y coordinación.", "Iniciación a las técnicas de natación y hábitos de seguridad."],
  },
};
