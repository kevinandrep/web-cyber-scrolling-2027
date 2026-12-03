"use client";
import { useEffect, useRef, useState } from "react";
import { Consultar } from "./Contacto";
import s from "../app/site.module.css";

const enlaces = [
  ["Institución", "institucion"],
  ["Sedes", "sedes"],
  ["Talleres", "talleres"],
  ["Servicios", "servicios"],
  ["Complejo deportivo", "complejo"],
  ["Noticias", "noticias"],
];

export default function Cabecera() {
  const [abierto, abrir] = useState(false);
  const header = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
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
      <a className={s.brand} href="#principal">
        Cyber
        <span>
          Corporación
          <br />
          Educativa
        </span>
      </a>
      <nav
        id="menu"
        aria-label="Principal"
        data-open={abierto}
        onClick={() => abrir(false)}
      >
        {enlaces.map(([nombre, id]) => (
          <a key={id} href={"#" + id}>
            {nombre}
          </a>
        ))}
        <Consultar motivo="Admisiones">Admisiones</Consultar>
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
