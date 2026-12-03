"use client";

import { useId } from "react";
import { institutionIconGradients } from "../home/institucion-visuals";

export type InstitutionIconName = "history" | "purpose" | "hymn" | "community" | "documents";

export default function InstitutionIcon({ name }: { name: InstitutionIconName }) {
  const gradientId = "institution-gradient-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const colors = institutionIconGradients[name];
  const paths: Record<InstitutionIconName, string[]> = {
    history: [
      "M32 10a22 22 0 1 1 0 44 22 22 0 0 1 0-44Z",
      "M32 24a8 8 0 1 1 0 16 8 8 0 0 1 0-16Z",
      "M32 4v20m0 16v20M4 32h20m16 0h20M12 12l14 14m12 12 14 14M12 52l14-14m12-12 14-14",
    ],
    purpose: [
      "M32 12a21 21 0 1 0 21 21",
      "M32 22a11 11 0 1 0 11 11",
      "m32 33 23-23m-12 0h12v12M9 56l8-8m30 0 8 8",
    ],
    hymn: [
      "M24 45V15l29-7v30M24 24l29-7",
      "M24 45c0 5-4 9-9 9s-8-3-8-7 4-8 9-8 8 2 8 6Z",
      "M53 38c0 5-4 9-9 9s-8-3-8-7 4-8 9-8 8 2 8 6Z",
    ],
    community: [
      "M32 10a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z",
      "M14 18a7 7 0 1 0 0 14m36-14a7 7 0 1 1 0 14",
      "M17 56V45c0-8 6-12 15-12s15 4 15 12v11ZM10 38c-5 1-7 5-7 10v8h7m44-18c5 1 7 5 7 10v8h-7",
    ],
    documents: [
      "M18 5h23l12 12v37H18ZM41 5v13h12",
      "M12 13H7v47h35v-6M26 27h18M26 35h18M26 43h12",
    ],
  };
  return (
    <svg viewBox="-3 -3 70 70" fill="none" stroke={`url(#${gradientId})`} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse" data-icon-gradient>
          <stop offset="0%" stopColor={colors[0]} />
          <stop offset="50%" stopColor={colors[1]} />
          <stop offset="100%" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      {paths[name].map((path) => <path key={path} d={path} data-icon-stroke />)}
    </svg>
  );
}

