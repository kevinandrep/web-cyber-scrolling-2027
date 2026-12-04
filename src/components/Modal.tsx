"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { lockPageScroll } from "../lib/scroll-lock";
import s from "./modal.module.css";

export default function Modal({ id, title, subtitle, children, onClosed, eyebrow = "Visítanos" }: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClosed: () => void;
  eyebrow?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const onClosedRef = useRef(onClosed);
  useEffect(() => { onClosedRef.current = onClosed; }, [onClosed]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    closingRef.current = false;
    const unlock = lockPageScroll();
    element.showModal();
    closeButton.current?.focus({ preventScroll: true });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.fromTo(element, { opacity: 0, y: reduced ? 0 : 24, scale: reduced ? 1 : 0.96 }, { opacity: 1, y: 0, scale: 1, duration: reduced ? 0.1 : 0.36, ease: "power3.out" });
    return () => {
      gsap.killTweensOf(element);
      if (element.open) element.close();
      unlock();
    };
  }, []);

  function close() {
    const element = dialog.current;
    if (!element || closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(element, { opacity: 0, y: reduced ? 0 : 14, scale: reduced ? 1 : 0.98, duration: reduced ? 0.1 : 0.24, ease: "power2.in", overwrite: true, onComplete: () => {
      element.close();
      onClosedRef.current();
    } });
  }

  return createPortal(
    <dialog
      ref={dialog}
      id={id}
      className={s.dialog}
      aria-modal="true"
      aria-labelledby={id + "-title"}
      aria-describedby={subtitle ? id + "-subtitle" : undefined}
      data-closing={closing}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      }}
    >
      <header className={s.header}>
        <div>
          <p className={s.eyebrow}>{eyebrow}</p>
          <h2 id={id + "-title"}>{title}</h2>
          {subtitle && <p id={id + "-subtitle"} className={s.subtitle}>{subtitle}</p>}
        </div>
        <button ref={closeButton} type="button" className={s.close} onClick={close} aria-label="Cerrar ventana">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          Cerrar
        </button>
      </header>
      <div className={s.body}>{children}</div>
    </dialog>,
    document.body,
  );
}
