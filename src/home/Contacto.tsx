"use client";
import { createContext, useContext, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import {
  consultaTexto,
  motivos,
  sedes,
  type Motivo,
  type Sede,
} from "./content";
import s from "../app/site.module.css";

type Consulta = { motivo: Motivo; sede?: Sede };
const Contexto = createContext({
  seleccion: { motivo: "Consulta general" } as Consulta,
  elegir: (_valor: Consulta) => {
    void _valor;
  },
});

export function ConsultaProvider({ children }: { children: ReactNode }) {
  const [seleccion, elegir] = useState<Consulta>({
    motivo: "Consulta general",
  });
  return (
    <Contexto.Provider value={{ seleccion, elegir }}>
      {children}
    </Contexto.Provider>
  );
}

export function Consultar({
  children,
  motivo,
  sede,
  className,
  current,
}: Consulta & { children: ReactNode; className?: string; current?: boolean }) {
  const { elegir } = useContext(Contexto);
  return (
    <a
      href="#contacto"
      className={className}
      aria-current={current ? "location" : undefined}
      onClick={() => elegir({ motivo, sede })}
    >
      {children}
    </a>
  );
}

export function Contacto() {
  const { seleccion, elegir } = useContext(Contexto);
  const [estado, setEstado] = useState("");
  function descargar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const url = URL.createObjectURL(
      new Blob([consultaTexto(datos)], { type: "text/plain;charset=utf-8" }),
    );
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "consulta-cyber.txt";
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setEstado("Consulta preparada para descargar.");
  }
  return (
    <section id="contacto" className={s.contact}>
      <div>
        <h2>Hablemos.</h2>
        <p>
          Prepara tu consulta para Cyber. El envío al correo institucional está
          pendiente de activación.
        </p>
      </div>
      <form onSubmit={descargar}>
        <label>
          Nombre
          <input required name="nombre" autoComplete="name" maxLength={100} />
        </label>
        <label>
          Correo de respuesta
          <input
            required
            type="email"
            name="correo"
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <label>
          Motivo
          <select
            name="motivo"
            value={seleccion.motivo}
            onChange={(e) =>
              elegir({ ...seleccion, motivo: e.target.value as Motivo })
            }
          >
            {motivos.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Sede
          <select
            name="sede"
            value={seleccion.sede ?? "Aún no he elegido"}
            onChange={(e) =>
              elegir({
                ...seleccion,
                sede: sedes.find((x) => x === e.target.value),
              })
            }
          >
            <option>Aún no he elegido</option>
            {sedes.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className={s.wide}>
          Mensaje
          <textarea required name="mensaje" rows={4} maxLength={3000} />
        </label>
        <button className={s.cta}>Descargar consulta</button>
        <output aria-live="polite">{estado}</output>
      </form>
    </section>
  );
}
