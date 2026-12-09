"use client";

import { SectionTransitionContext } from "../components/section-transition-context";
import SectionMarker from "../components/SectionMarker";
import { addSectionMarkerMotion } from "../components/section-marker-motion";
import { registerSectionNavigation, timelineScrollPosition } from "../lib/section-navigation";
import Image from "next/image";
import {
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { talleres } from "./content";
import WorkshopModal from "./WorkshopModal";
import { workshopDistance, workshopIndex } from "./workshop-carousel";
import s from "./talleres.module.css";
import { cinematicQuery, desktopMotionQuery, mobileQuery } from "../lib/responsive-policy";

export default function Talleres({ embedded = false }: { embedded?: boolean }) {
  const transition = useContext(SectionTransitionContext);
  const root = useRef<HTMLElement>(null);
  const move = useRef<(direction: number) => void>(() => {});
  const [active, setActive] = useState(0);
  const [selectedWorkshop, setSelectedWorkshop] = useState<(typeof talleres)[number] | null>(null);

  useLayoutEffect(() => {
    const section = root.current;
    if (!section) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add(
      {
        motion: desktopMotionQuery,
        desktop: "(min-width: 800px)",
        cinematic: cinematicQuery,
        mobile: mobileQuery,
      },
      (context) => {
        if (!context.conditions?.motion || context.conditions.mobile) return;
        const inStage = embedded && Boolean(context.conditions.desktop);
        if (inStage) section.classList.add(s.layered);
        const viewport = section.querySelector<HTMLElement>("[data-gallery]")!;
        const cards = Array.from(
          section.querySelectorAll<HTMLElement>("[data-card]"),
        );
        section.classList.add(s.enhanced);
        const scene = section.querySelector<HTMLElement>(
          "[data-workshop-scene]",
        )!;
        // Animate the content, keeping the pinned section's geometry stable.
        const entrance = inStage
          ? null
          : gsap.fromTo(
              scene,
              { scale: 0.88, y: 80, opacity: 0.25, filter: "blur(16px)" },
              {
                scale: 1,
                y: 0,
                opacity: 1,
                filter: "blur(0px)",
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top 95%",
                  end: "top top",
                  scrub: 1.5,
                  invalidateOnRefresh: true,
                },
              },
            );
        const playhead = { scroll: 0, manual: 0 };
        let target = 0;
        let selected = -1;
        function render() {
          const offset = playhead.scroll + playhead.manual;
          const cardWidth = cards[0].offsetWidth;
          const current = workshopIndex(offset, cards.length);
          cards.forEach((card, index) => {
            const distance = workshopDistance(index, offset, cards.length);
            const depth = Math.abs(distance);
            const opacity = Math.max(0, Math.min(1, (3.6 - depth) / 1.3));
            gsap.set(card, {
              x: distance * cardWidth * 0.82,
              y: depth * 18,
              rotation: distance * 3,
              scale: Math.max(0.65, 1 - depth * 0.12),
              opacity,
              visibility: opacity > 0 ? "visible" : "hidden",
              zIndex: 100 - Math.round(depth * 10),
            });
            card.inert = index !== current;
            card.setAttribute("aria-hidden", String(index !== current));
          });
          if (selected !== current) {
            selected = current;
            setActive(current);
          }
        }
        const manual = gsap.to(playhead, {
          manual: 0,
          paused: true,
          duration: 0.65,
          ease: "power3.out",
          onUpdate: render,
        });
        function go(direction: number) {
          target =
            Math.round(playhead.scroll + target) + direction - playhead.scroll;
          manual.vars.manual = target;
          manual.invalidate().restart();
        }
        move.current = go;
        const scroll = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: inStage
            ? undefined
            : {
                trigger: section,
                start: "top top",
                end: () => "+=" + window.innerHeight * 0.4 * cards.length,
                pin: true,
                scrub: 1.5,
                invalidateOnRefresh: true,
                onRefresh: render,
              },
        });
        if (inStage) {
          scroll.pause();
          if (transition) transition.current = scroll;
        }
        const headings = section.querySelectorAll("[data-workshop-intro]");
        scroll.fromTo(
          headings,
          { autoAlpha: 0, x: 60, y: 24 },
          { autoAlpha: 1, x: 0, y: 0, duration: 0.55, stagger: 0.12 },
          0.05,
        );
        scroll.to(
          playhead,
          { scroll: cards.length, duration: 10, onUpdate: render },
          0.75,
        );
        const exitAt = scroll.duration() + 0.2;
        scroll.to(
          headings,
          {
            autoAlpha: 0,
            x: -80,
            y: -20,
            duration: 0.55,
            stagger: 0.12,
          },
          exitAt,
        );
        const marker = section.querySelector("[data-section-marker]");
        if (marker) addSectionMarkerMotion(scroll, marker, exitAt + 0.2);
        const unregisterNavigation = inStage ? () => {} : registerSectionNavigation("talleres", () => ({
          start: scroll.scrollTrigger!.start,
          end: scroll.scrollTrigger!.end,
          target: timelineScrollPosition(scroll.scrollTrigger!.start, scroll.scrollTrigger!.end, 0.8, scroll.duration()),
        }));
        let drag: { id: number; x: number; start: number } | null = null;
        let dragged = false;
        function down(event: PointerEvent) {
          if (
            event.button !== 0 ||
            (event.target as Element).closest("a, button")
          )
            return;
          manual.pause();
          drag = {
            id: event.pointerId,
            x: event.clientX,
            start: playhead.manual,
          };
          dragged = false;
        }
        function pointerMove(event: PointerEvent) {
          if (!drag || event.pointerId !== drag.id) return;
          const delta = drag.x - event.clientX;
          if (Math.abs(delta) > 8) {
            dragged = true;
            viewport.setPointerCapture(event.pointerId);
          }
          if (!dragged) return;
          target = drag.start + delta / (cards[0].offsetWidth * 0.82);
          playhead.manual = target;
          render();
        }
        function up(event: PointerEvent) {
          if (!drag || drag.id !== event.pointerId) return;
          drag = null;
          if (viewport.hasPointerCapture(event.pointerId))
            viewport.releasePointerCapture(event.pointerId);
          go(0);
        }
        function key(event: KeyboardEvent) {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            go(event.key === "ArrowRight" ? 1 : -1);
          }
        }
        viewport.addEventListener("pointerdown", down);
        viewport.addEventListener("pointermove", pointerMove);
        viewport.addEventListener("pointerup", up);
        viewport.addEventListener("pointercancel", up);
        viewport.addEventListener("keydown", key);
        window.addEventListener("resize", render);
        render();
        return () => {
          unregisterNavigation();
          entrance?.kill();
          if (transition?.current === scroll) transition.current = null;
          section.classList.remove(s.layered);
          scroll.kill();
          manual.kill();
          section.classList.remove(s.enhanced);
          move.current = () => {};
          viewport.removeEventListener("pointerdown", down);
          viewport.removeEventListener("pointermove", pointerMove);
          viewport.removeEventListener("pointerup", up);
          viewport.removeEventListener("pointercancel", up);
          viewport.removeEventListener("keydown", key);
          window.removeEventListener("resize", render);
          cards.forEach((card) => {
            card.inert = false;
            card.removeAttribute("aria-hidden");
            gsap.set(card, {
              clearProps: "transform,opacity,visibility,zIndex",
            });
          });
        };
      },
    );
    return () => media.revert();
  }, [embedded, transition]);

  return (
    <section
      id="talleres"
      data-workshops
      ref={root}
      className={s.section}
      aria-labelledby="titulo-talleres"
    >
      <SectionMarker
        title="Talleres"
        subtitle="Descubre lo que te mueve"
        className={s.markerAnchor}
      />
      <div className={s.scene} data-workshop-scene>
        <div className={s.heading}>
          <div data-workshop-intro>
            <p className={s.eyebrow}>Mueve tu curiosidad</p>
            <h2 id="titulo-talleres">
              Hay un talento
              <br />
              por descubrir.
            </h2>
          </div>
          <div className={s.intro} data-workshop-intro>
            <p>Talleres Cyber</p>
            <p>
              Arte, deporte y nuevas formas de expresarte. Encuentra lo que te
              inspira y consulta su disponibilidad en tu sede.
            </p>
            <a href="#servicios">Continuar a servicios</a>
          </div>
        </div>
        <div
          className={s.gallery}
          data-gallery
          tabIndex={0}
          role="region"
          aria-label="Carrusel de talleres. Usa las teclas izquierda y derecha para explorar."
        >
          {talleres.map((taller) => (
            <article
              className={s.card}
              key={taller.nombre}
              data-card
              style={{ "--accent": taller.color } as CSSProperties}
            >
              <div className={s.photo}>
                <Image
                  src={"/talleres/" + taller.foto + ".webp"}
                  alt={"Taller de " + taller.nombre + " en Cyber"}
                  fill
                  sizes="(max-width: 600px) 78vw, 380px"
                  draggable={false}
                />
                <span className={s.tag}>{taller.categoria}</span>
              </div>
              <div className={s.copy}>
                <h3>{taller.nombre}</h3>
                <p>{taller.descripcion}</p>
                <button type="button" className={s.action} aria-haspopup="dialog" aria-controls="taller-vacacional" onClick={() => setSelectedWorkshop(taller)}>
                  Me interesa este taller
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className={s.controls}>
          <button
            type="button"
            onClick={() => move.current(-1)}
            aria-label="Ver taller anterior"
          >
            Anterior
          </button>
          <p>
            <span>{talleres[active].nombre}</span>
            <span className={s.hint}>Desliza para explorar</span>
          </p>
          <button
            type="button"
            onClick={() => move.current(1)}
            aria-label="Ver taller siguiente"
          >
            Siguiente
          </button>
        </div>
      </div>
      {selectedWorkshop && <WorkshopModal workshop={selectedWorkshop} onClosed={() => setSelectedWorkshop(null)} />}
    </section>
  );
}
