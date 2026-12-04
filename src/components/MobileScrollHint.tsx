"use client";

import { useEffect, useState } from "react";
import { bindMobileScrollHint, type ScrollHintState } from "./mobile-scroll-hint";
import s from "./mobile-scroll-hint.module.css";

export default function MobileScrollHint() {
  const [hint, setHint] = useState<ScrollHintState>({ visible: false, direction: "down" });
  useEffect(() => bindMobileScrollHint(setHint), []);
  return (
    <div className={s.hint} data-visible={hint.visible} data-direction={hint.direction} aria-hidden="true">
      <svg viewBox="0 0 32 48" fill="none" aria-hidden="true">
        <path className={s.up} d="m9 12 7-7 7 7M16 5v13" />
        <rect x="11" y="21" width="10" height="6" rx="3" />
        <path className={s.down} d="m9 36 7 7 7-7M16 30v13" />
      </svg>
      <span>Desliza<strong>{hint.direction === "up" ? "hacia arriba" : hint.direction === "down" ? "hacia abajo" : "arriba o abajo"}</strong></span>
    </div>
  );
}
