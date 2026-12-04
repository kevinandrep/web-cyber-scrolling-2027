"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CyberEngine, type CompanionCommand } from "./engine";
import { bindRobotKeyboard } from "./keyboard";
import s from "./cyber-companion.module.css";

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const media = matchMedia(reducedQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export default function CyberCompanion() {
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => matchMedia(reducedQuery).matches, () => true);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const [follow, setFollow] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [activity, setActivity] = useState("Preparando animaciones…");
  const active = enabled ?? !reducedMotion;
  const canvas = useRef<HTMLCanvasElement>(null);
  const speech = useRef<HTMLDivElement>(null);
  const hitbox = useRef<HTMLButtonElement>(null);
  const engine = useRef<CyberEngine | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);

  useEffect(() => {
    if (!active || !canvas.current || !hitbox.current) return;
    let instance: CyberEngine;
    try {
      instance = new CyberEngine({
        canvas: canvas.current,
        hitbox: hitbox.current,
        speech: speech.current ?? undefined,
        onReady: () => { setReady(true); setError(false); },
        onError: () => setError(true),
        onActivity: setActivity,
      });
    } catch {
      queueMicrotask(() => setError(true));
      return;
    }
    engine.current = instance;
    return () => { instance.destroy(); engine.current = null; };
  }, [active]);

  useEffect(() => { engine.current?.setPaused(paused); }, [paused, active]);
  useEffect(() => { engine.current?.setFollow(follow); }, [follow, active]);
  useEffect(() => {
    if (!active || !ready || error || paused || !engine.current) return;
    return bindRobotKeyboard(engine.current);
  }, [active, ready, error, paused]);

  function command(action: CompanionCommand) {
    setPaused(false);
    engine.current?.command(action);
  }

  function hide() {
    setEnabled(false);
    setOpen(false);
    setReady(false);
  }

  return (
    <div className={s.root} data-cyber-companion data-controls-open={open && active}>
      {active && (
        <>
          <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
          <div ref={speech} className={s.speech} hidden aria-hidden="true" />
          <button
            ref={hitbox}
            type="button"
            className={s.character}
            data-robot-character
            hidden={!ready || error}
            aria-label="Robot Cyber. A/D o flechas laterales para moverte. Mantén W o flecha arriba para subir con el jetpack y suelta para caer. G saluda, B se sienta y P señala. Espacio para saltar desde el suelo."
            aria-describedby="robot-keyboard-help"
            title="Haz clic para saludar o arrástrame"
            onClick={() => { if (!ignoreClick.current) command("wave"); ignoreClick.current = false; }}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const current = drag.current;
              if (!current || current.id !== event.pointerId) return;
              if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 6) current.moved = true;
              if (current.moved) engine.current?.drag(event.clientX, event.clientY);
            }}
            onPointerUp={(event) => {
              if (drag.current?.id !== event.pointerId) return;
              ignoreClick.current = drag.current.moved;
              if (drag.current.moved) engine.current?.drop();
              drag.current = null;
              if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            }}
            onPointerCancel={() => { drag.current = null; engine.current?.drop(); }}
          />
        </>
      )}
      <div className={s.controls}>
        {open && active && (
          <section className={s.panel} aria-label="Controles de Robot Cyber">
            <div className={s.panelHeading}>
              <strong>Tu compañero Cyber</strong>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar controles de la mascota">Cerrar</button>
            </div>
            <p>{error ? "No se pudieron cargar los sprites. Vuelve a activar el robot." : ready ? paused ? "En pausa" : activity : "Cargando los movimientos del robot…"}</p>
            <div className={s.actions}>
              <button type="button" disabled={!ready || error} onClick={() => command("explore")}>Explorar</button>
              <button
                type="button"
                disabled={!ready || error}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setPaused(false);
                  engine.current?.key("jetpack", true);
                }}
                onPointerUp={() => engine.current?.key("jetpack", false)}
                onPointerCancel={() => engine.current?.key("jetpack", false)}
                onBlur={() => engine.current?.key("jetpack", false)}
                onKeyDown={(event) => {
                  if (event.key !== " " && event.key !== "Enter") return;
                  event.preventDefault();
                  setPaused(false);
                  engine.current?.key("jetpack", true);
                }}
                onKeyUp={(event) => {
                  if (event.key === " " || event.key === "Enter") engine.current?.key("jetpack", false);
                }}
              >Mantén para volar (W / ↑)</button>
              <button type="button" disabled={!ready || error} onClick={() => command("jump")}>Saltar</button>
              <button type="button" disabled={!ready || error} onClick={() => command("wave")}>Saludar (G)</button>
              <button type="button" disabled={!ready || error} onClick={() => command("point")}>Señalar</button>
              <button type="button" disabled={!ready || error} onClick={() => command("sit")}>Sentarse / levantarse (B)</button>
            </div>
            <label><input type="checkbox" checked={follow} onChange={(event) => setFollow(event.target.checked)} /> Seguir el cursor</label>
            <p id="robot-keyboard-help" className={s.help}>Mantén W o ↑ para subir automáticamente con el jetpack; suelta para apagarlo y caer. A/D o ←/→ te desplazan y orientan mientras vuelas. Espacio salta desde el suelo. G saluda, B se sienta y P señala. El teclado queda libre mientras escribes en un formulario.</p>
            <div className={s.footer}>
              <button type="button" onClick={() => setPaused((value) => !value)} disabled={!ready || error}>{paused ? "Reanudar" : "Pausar"}</button>
              <button type="button" onClick={hide}>Ocultar robot</button>
            </div>
          </section>
        )}
        <button
          type="button"
          className={s.toggle}
          aria-expanded={active && open}
          onClick={() => {
            if (!active) { setReady(false); setError(false); setPaused(false); setEnabled(true); setOpen(true); }
            else setOpen((value) => !value);
          }}
        >
          <span aria-hidden="true">◉</span> {active ? "Robot Cyber" : "Activar Robot Cyber"}
        </button>
      </div>
      {!open && <span id="robot-keyboard-help" className={s.srOnly}>Con el robot activo y sin pausa: mantén W o flecha arriba para subir con el jetpack y suelta para caer. A/D o flechas laterales te desplazan y orientan. G saluda, B se sienta y P señala. Espacio salta desde el suelo. No necesitas enfocar al personaje. Abre Robot Cyber para pausar u ocultar.</span>}
    </div>
  );
}
