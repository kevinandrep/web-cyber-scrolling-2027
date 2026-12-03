export const institutionMasks = {
  history: {
    name: "Brújula de bordes suaves",
    path: "M500 12 Q535 12 560 28 L850 100 Q895 110 914 155 L982 350 Q998 385 980 430 L895 650 Q880 689 831 700 L545 748 Q500 757 455 748 L165 700 Q120 688 105 650 L20 430 Q4 389 20 350 L86 155 Q103 112 150 100 L440 28 Q468 12 500 12Z",
  },
  purpose: {
    name: "Ventana abierta al futuro",
    path: "M38 700 V345 C38 -80 962 -80 962 345 V700 Q962 744 918 744 H82 Q38 744 38 700Z",
  },
  hymn: {
    name: "Onda musical",
    path: "M72 90 C230 2 320 142 485 62 S775 20 916 84 Q980 114 968 202 C940 332 1000 420 954 574 Q935 651 870 698 C700 780 600 647 450 717 S172 758 76 685 Q16 641 37 546 C63 416 5 300 33 179 Q40 120 72 90Z",
  },
  documents: {
    name: "Documento con esquina plegada",
    path: "M74 22 H786 L966 200 V686 Q966 740 912 740 H74 Q26 740 26 692 V70 Q26 22 74 22Z",
  },
} as const;

export function institutionMaskImage(name: keyof typeof institutionMasks) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" preserveAspectRatio="none"><path fill="white" d="${institutionMasks[name].path}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const institutionIconGradients = {
  history: ["#2d91c4", "#72b641", "#e79544"],
  purpose: ["#248e8e", "#448fc4", "#92bc49"],
  hymn: ["#8266cc", "#cb6f98", "#edaa58"],
  community: ["#288eae", "#63ae71", "#a3c64b"],
  documents: ["#427dc3", "#2c9f9c", "#d59a45"],
} as const;
