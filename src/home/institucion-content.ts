export const institutionAssets = {
  audio: "/institucion/himno-cyber.mp3",
  photo: "/institucion/foto-grupal.webp",
} as const;

export const institutionIllustrations = {
  history: {
    src: "/institucion/resena-historica-ia.webp",
    alt: "Ilustración de una docente y estudiantes explorando un timón y una brújula",
    caption: "El conocimiento como rumbo compartido.",
  },
  purpose: {
    src: "/institucion/mision-vision-ia.webp",
    alt: "Ilustración de estudiantes y una docente colaborando en un proyecto de robótica",
    caption: "Aprender, crear y crecer juntos.",
  },
  hymn: {
    src: "/institucion/himno-oficial-ia.webp",
    alt: "Ilustración de un coro escolar ensayando con su profesor de música",
    caption: "Una misma voz, una misma familia.",
  },
  documents: {
    src: "/institucion/documentos-institucionales-ia.webp",
    alt: "Ilustración de carpetas azules y un cuaderno en un escritorio escolar",
    caption: "Planificar para acompañar cada etapa.",
  },
} as const;

export const institutionHistory = {
  meaning: [
    "El significado del nombre Cyber proviene de la palabra en inglés: cybernetic, que en castellano significa ‘Cibernética’; esta deriva del griego kubernites, que se refiere al timonel, el cual gobierna la embarcación.",
    "En la operación de los grandes barcos de la antigua Grecia, en el mar, los grandes barcos batallaban contra la lluvia, el viento y las mareas. El hombre, operando sobre el timón, podía mantener su mirada sobre un lejano faro y manipular el timón, ajustándolo constantemente en tiempo real, hasta alcanzar la luz. En los tiempos rudos de Homero la palabra griega para designar al timonel era kybernetes, que Wiener tradujo al inglés como cybernetics, en español cibernética.",
  ],
  beginning: "Las labores de la Corporación Cyber empezaron en el año 2013. Su fecha de aniversario es el 27 de octubre.",
} as const;

export const institutionHymn = [
  {
    title: "Primera estrofa",
    lines: [
      "Siempre firme y adelante en el camino del saber,",
      "A formar niños y jóvenes y al Perú engrandecer.",
      "Recordando nuestra historia, de los incas y su tesón,",
      "Se levanta un gran colegio a luchar por la educación.",
    ],
  },
  {
    title: "Coro",
    lines: [
      "//Adelante familia CYBER,",
      "Con Jesucristo el gran maestro,",
      "Ya somos campeones,",
      "Y lucharemos aún más por el progreso //",
    ],
  },
  {
    title: "Segunda estrofa",
    lines: [
      "Con amor y gallardía nuestra lucha ha de ser,",
      "Rechazar la ignorancia y abrazar todo el saber,",
      "Nuestro país será más lindo, lleno de paz, amor y luz,",
      "Si unidos nos dedicamos a aprender siempre de Jesús.",
    ],
  },
] as const;

export const hymnAuthor = "Ps. Cornelio Castro";
