"use client";

import { useEffect } from "react";
import Image from "next/image";
import { bindFirstVisitLoading } from "./first-visit-loading";
import s from "./first-visit-loading.module.css";

export default function FirstVisitLoading() {
  useEffect(() => bindFirstVisitLoading(), []);
  return (
    <div className={s.overlay} role="status" aria-live="polite" aria-label="Preparando tu recorrido por Cyber">
      <div className={s.symbol} aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="27" /><path d="M59 32A27 27 0 0 0 32 5" /></svg>
        <Image className={s.logo} data-boot-logo src="/hero/corporacioncyber-logo.png" alt="" width={104} height={104} preload />
      </div>
      <strong>Cyber</strong>
      <p>Preparando tu recorrido…</p>
    </div>
  );
}
