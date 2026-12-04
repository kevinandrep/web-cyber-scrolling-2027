"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { mobileQuery } from "../lib/responsive-policy";

const CyberCompanion = dynamic(() => import("./CyberCompanion"), { ssr: false });

function subscribe(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export default function DesktopCompanion() {
  const desktop = useSyncExternalStore(subscribe, () => !window.matchMedia(mobileQuery).matches, () => false);
  return desktop ? <CyberCompanion /> : null;
}
