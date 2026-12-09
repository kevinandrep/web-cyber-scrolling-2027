"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { mobileQuery } from "../lib/responsive-policy";
import s from "../app/site.module.css";
import {
  activePinnedSection,
  activeVisibleSection,
  getSectionDestination,
  navigationChangeEvent,
} from "../lib/section-navigation";

const enlaces = [
  ["Inicio", "inicio"],
  ["Sedes", "sedes"],
  ["Talleres", "talleres"],
  ["Servicios", "servicios"],
  ["Complejo deportivo", "complejo"],
  ["Institución", "institucion"],
  ["Contacto", "contacto"],
];

export default function Cabecera() {
  const [abierto, abrir] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const header = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const ids = enlaces.map(([, id]) => id);
    const mobile = window.matchMedia(mobileQuery);
    let frame = 0;
    function update() {
      frame = 0;
      const pinned = activePinnedSection(window.scrollY, ids);
      // Mobile scenes already publish their active section. Measuring their
      // animated bounds here would force style/layout work during every scroll.
      if (pinned && mobile.matches) {
        setActive(pinned);
        return;
      }
      const bounds = ids.flatMap((id) => {
        const element = document.getElementById(id);
        if (!element || getComputedStyle(element).visibility === "hidden")
          return [];
        const rect = element.getBoundingClientRect();
        return [{ id, top: rect.top, bottom: rect.bottom }];
      });
      const probe =
        (header.current?.getBoundingClientRect().height ?? 100) + 65;
      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + innerHeight >=
          document.documentElement.scrollHeight - 2;
      setActive(
        pinned ??
          (atBottom
            ? bounds
                .filter(({ top, bottom }) => top < innerHeight && bottom > 0)
                .at(-1)?.id
            : null) ??
          activeVisibleSection(bounds, probe),
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function go(id: string, updateHistory: boolean) {
      const element = document.getElementById(id);
      if (!element) return;
      const offset =
        (header.current?.getBoundingClientRect().height ?? 100) + 16;
      const target =
        getSectionDestination(id)?.target ??
        window.scrollY + element.getBoundingClientRect().top - offset;
      window.scrollTo({
        top: Math.max(0, target),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      if (updateHistory && location.hash !== "#" + id)
        history.pushState(null, "", "#" + encodeURIComponent(id));
      abrir(false);
    }
    function navigate(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (event.target as Element).closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (
        !anchor ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      const url = new URL(anchor.href, location.href);
      if (
        url.origin !== location.origin ||
        url.pathname !== location.pathname ||
        url.search !== location.search ||
        !url.hash
      )
        return;
      let id: string;
      try {
        id = decodeURIComponent(url.hash.slice(1));
      } catch {
        return;
      }
      if (!document.getElementById(id)) return;
      event.preventDefault();
      go(id, true);
    }
    function followHash() {
      if (location.hash) {
        try {
          go(decodeURIComponent(location.hash.slice(1)), false);
        } catch {
          /* Keep malformed hashes untouched. */
        }
      }
    }
    document.addEventListener("click", navigate);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener(navigationChangeEvent, schedule);
    window.addEventListener("popstate", followHash);
    const initial = requestAnimationFrame(() => {
      followHash();
      schedule();
    });
    schedule();
    return () => {
      cancelAnimationFrame(initial);
      cancelAnimationFrame(frame);
      document.removeEventListener("click", navigate);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener(navigationChangeEvent, schedule);
      window.removeEventListener("popstate", followHash);
    };
  }, []);
  useEffect(() => {
    const element = header.current;
    function actualizarScroll() {
      if (element) element.dataset.scrolled = String(window.scrollY > 24);
    }
    actualizarScroll();
    window.addEventListener("scroll", actualizarScroll, { passive: true });
    return () => window.removeEventListener("scroll", actualizarScroll);
  }, []);
  useEffect(() => {
    if (!abierto) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        abrir(false);
        boton.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [abierto]);
  function cambiarTema() {
    const html = document.documentElement;
    const oscuro = html.dataset.tema
      ? html.dataset.tema === "oscuro"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    html.dataset.tema = oscuro ? "claro" : "oscuro";
    try {
      localStorage.setItem("tema-cyber", html.dataset.tema);
    } catch {
      /* Persistencia opcional. */
    }
  }
  return (
    <header ref={header} className={s.header}>
      <a
        className={s.brand}
        href="#principal"
        aria-label="Corporación Educativa Cyber — Inicio"
      >
        <Image
          className={s.brandLogo}
          src="/hero/corporacioncyber-logo.png"
          alt=""
          width={56}
          height={56}
          priority
        />
        <span>
          Corporación
          <br />
          Educativa
          <br />
          Cyber
        </span>
      </a>
      <nav
        id="menu"
        aria-label="Principal"
        data-open={abierto}
        onClick={() => abrir(false)}
      >
        {enlaces.map(([nombre, id]) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={active === id ? "location" : undefined}
          >
            {nombre}
          </a>
        ))}
      </nav>
      <div>
        <button onClick={cambiarTema}>
          <span className={s.light}>Activar tema oscuro</span>
          <span className={s.dark}>Activar tema claro</span>
        </button>
        <button
          className={s.menuButton}
          ref={boton}
          aria-controls="menu"
          aria-expanded={abierto}
          onClick={() => abrir(!abierto)}
        >
          Menú
        </button>
      </div>
    </header>
  );
}
