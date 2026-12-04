"use client";

import { getSectionDestination, registerSectionNavigation, timelineScrollPosition } from "../lib/section-navigation";
import { PageSceneContext } from "../components/page-scene-context";
import Image from "next/image";
import { useContext, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionMarker from "../components/SectionMarker";
import { addSectionMarkerMotion } from "../components/section-marker-motion";
import ComplexVisitModal from "./ComplexVisitModal";
import { complexScenes } from "./complejo-content";
import { complexParticles, complexTravelDirection } from "./complejo-particles";
import s from "./complejo.module.css";
import { mobileQuery } from "../lib/responsive-policy";

export default function Complejo() {
  const sequence = useContext(PageSceneContext);
  const root = useRef<HTMLElement>(null);
  const navigate = useRef<((index: number) => void) | null>(null);
  const [active, setActive] = useState(0);
  const [visitOpen, setVisitOpen] = useState(false);
  const filterId = "water-" + useId().replace(/[^a-zA-Z0-9]/g, "");

  useLayoutEffect(() => {
    const section = root.current;
    if (!section) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add({
      motion: "(prefers-reduced-motion: no-preference)",
      mobile: mobileQuery,
      desktop: "(min-width: 800px) and (min-height: 601px)",
      cinematic: "(min-width: 1000px) and (min-height: 700px)",
    }, (context) => {
      if (!context.conditions?.motion || context.conditions.mobile) return;
      const inSequence = Boolean(sequence && context.conditions.cinematic);
      const photos = section.querySelectorAll("[data-complex-photo]");
      const copies = section.querySelectorAll("[data-complex-copy]");
      const displacement = section.querySelector("[data-water-displacement]");
      const rings = section.querySelectorAll("[data-water-ring]");
      const marker = section.querySelector("[data-section-marker]");
      const bubbles = section.querySelectorAll("[data-water-bubble]");
      const leaves = section.querySelectorAll("[data-grass-leaf]");
      let previousTime = 0;
      const progress = { value: 0 };
      section.classList.add(s.animated);
      gsap.set(section, { "--complex-water-filter": `url(#${filterId})` });
      gsap.set([...bubbles, ...leaves], { autoAlpha: 0 });
      gsap.set([photos[0], copies[0]], { autoAlpha: 1 });
      gsap.set([photos[1], copies[1]], { autoAlpha: 0 });
      gsap.set(rings, { opacity: 0, scale: 0.2, transformOrigin: "50% 50%" });
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: function () {
          const time = this.time();
          const direction = complexTravelDirection(previousTime, time);
          if (direction && section.dataset.transitionDirection !== direction) {
            section.dataset.transitionDirection = direction;
          }
          section.dataset.transitioning = String(time >= 1.5 && time <= 4.2);
          previousTime = time;
        },
        scrollTrigger: inSequence ? undefined : {
          trigger: section,
          start: context.conditions.desktop ? "top top" : "top 30%",
          end: context.conditions.desktop ? "+=200%" : "bottom top",
          pin: Boolean(context.conditions.desktop),
          scrub: 1.5,
          invalidateOnRefresh: true,
        },
      });
      if (inSequence) timeline.pause();
      timeline.addLabel("courts", 0.75);
      timeline.fromTo(copies[0], { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6 }, 0.1);
      timeline.to(photos[0], { scale: 1.07, duration: 2.8 }, 0);
      timeline.to(displacement, { attr: { scale: 68 }, duration: 0.65 }, 1.8);
      timeline.to(photos[0], { autoAlpha: 0, duration: 1.3 }, 2);
      timeline.fromTo(photos[1], { scale: 1.09, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.5 }, 2);
      timeline.to(copies[0], { autoAlpha: 0, x: -36, duration: 0.45 }, 1.85);
      timeline.fromTo(copies[1], { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 2.8);
      timeline.to(displacement, { attr: { scale: 0 }, duration: 1 }, 2.55);
      timeline.to(progress, { value: 1, duration: 1.2, onUpdate: () => setActive(progress.value >= 0.5 ? 1 : 0) }, 2);
      rings.forEach((ring, index) => {
        timeline.fromTo(ring,
          { scale: 0.2, opacity: 0 },
          { scale: 0.48, opacity: 0.85, duration: 0.3 },
          1.5 + index * 0.16,
        );
        timeline.to(ring, { scale: 2.6, opacity: 0, duration: 1.8 }, 1.8 + index * 0.16);
      });
      complexParticles.forEach((particle, index) => {
        const at = 1.6 + particle.delay;
        timeline.fromTo(bubbles[index],
          { y: 160, x: -particle.sway, scale: 0.25, autoAlpha: 0 },
          { y: 45, x: 0, scale: 0.85, autoAlpha: 0.85, duration: 0.4 }, at,
        );
        timeline.to(bubbles[index], {
          y: -320, x: particle.sway, scale: 1.25, autoAlpha: 0, duration: 1.8,
        }, at + 0.4);
        // Reversed playback carries the leaves from the right towards the grass.
        timeline.fromTo(leaves[index],
          { x: () => -window.innerWidth * 0.4, y: 90, rotation: -130, scale: 0.3, autoAlpha: 0 },
          { x: -particle.sway, y: particle.sway, rotation: 15, scale: 1, autoAlpha: 0.95, duration: 0.8 }, at,
        );
        timeline.to(leaves[index], {
          x: () => window.innerWidth * 0.4, y: -150 - particle.sway,
          rotation: 150 + particle.sway, scale: 0.5, autoAlpha: 0, duration: 1.5,
        }, at + 0.8);
      });
      timeline.addLabel("pool", 4.5);
      timeline.to(copies[1], { autoAlpha: 0, y: -24, duration: 0.45 }, 5.5);
      if (marker) addSectionMarkerMotion(timeline, marker, 5.5);
      if (inSequence && sequence) sequence.current.set("complejo", { element: section, timeline });
      const unregisterNavigation = context.conditions.desktop && !inSequence ? registerSectionNavigation("complejo", () => ({
        start: timeline.scrollTrigger!.start,
        end: timeline.scrollTrigger!.end,
        target: timelineScrollPosition(timeline.scrollTrigger!.start, timeline.scrollTrigger!.end, timeline.labels.courts, timeline.duration()),
      })) : () => {};
      navigate.current = (index) => {
        const trigger = timeline.scrollTrigger;
        if (!trigger) {
          const destination = getSectionDestination(index === 0 ? "complejo-canchas" : "complejo-piscina");
          if (destination) window.scrollTo({ top: destination.target, behavior: "smooth" });
          return;
        }
        const time = timeline.labels[index === 0 ? "courts" : "pool"];
        window.scrollTo({ top: trigger.start + time / timeline.duration() * (trigger.end - trigger.start), behavior: "smooth" });
      };
      return () => {
        unregisterNavigation();
        if (sequence?.current.get("complejo")?.timeline === timeline) sequence.current.delete("complejo");
        navigate.current = null;
        section.classList.remove(s.animated);
        delete section.dataset.transitionDirection;
        delete section.dataset.transitioning;
      };
    });
    return () => media.revert();
  }, [filterId, sequence]);

  return (
    <section id="complejo" tabIndex={-1} ref={root} className={s.section} aria-label="Complejo Deportivo Cyber">
      <svg className={s.definitions} aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.025" numOctaves="2" seed="12" result="water" />
            <feDisplacementMap in="SourceGraphic" in2="water" scale="0" xChannelSelector="R" yChannelSelector="G" data-water-displacement />
          </filter>
        </defs>
      </svg>
      <div className={s.backgrounds}>
        {complexScenes.map((scene, index) => (
          <div key={scene.image} className={s.photo} data-complex-photo data-selected={active === index}>
            <Image src={scene.image} alt={scene.alt} fill sizes="100vw" />
          </div>
        ))}
      </div>
      <div className={s.shade} aria-hidden="true" />
      <svg className={s.water} viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
        {Array.from({ length: 7 }, (_, index) => (
          <circle key={index} data-water-ring cx="500" cy="500" r={130 + index * 12} fill="none" strokeWidth={index % 2 === 0 ? 3 : 1.5} />
        ))}
      </svg>
      <div className={`${s.particles} ${s.bubbles}`} aria-hidden="true">
        {complexParticles.map((particle, index) => (
          <span key={index} className={s.bubble} data-water-bubble style={{ left: `${particle.left}%`, top: `${particle.top}%`, width: particle.size, height: particle.size } as CSSProperties} />
        ))}
      </div>
      <div className={`${s.particles} ${s.leaves}`} aria-hidden="true">
        {complexParticles.map((particle, index) => (
          <svg key={index} className={s.leaf} data-grass-leaf viewBox="0 0 48 72" style={{ left: `${particle.left}%`, top: `${particle.top}%`, width: particle.size, height: particle.size * 1.5, color: ["#c3e96d", "#80bd43", "#d8f59b", "#529b36"][index % 4] } as CSSProperties}>
            <path d="M24 3C-3 23 2 50 24 65 46 50 51 23 24 3Z" fill="currentColor" />
            <path d="M24 67V14m0 20L12 24m12 23 12-12" fill="none" stroke="#275b2b" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ))}
      </div>
      <SectionMarker title="Complejo deportivo" subtitle="Cyber / Palián" className={s.marker} />
      <div className={s.copies}>
        {complexScenes.map((scene, index) => (
          <div key={scene.label} className={s.copy} data-complex-copy data-selected={active === index} aria-hidden={active !== index}>
            <p className={s.detail}>{scene.detail}</p>
            <h3>{scene.title}</h3>
            <p className={s.description}>{scene.description}</p>
            <button type="button" className={s.action} aria-haspopup="dialog" aria-controls={scene.venueId} onClick={() => setVisitOpen(true)}>Consultar horarios y cómo llegar</button>
          </div>
        ))}
      </div>
      <div className={s.controls} aria-label="Ambientes del complejo">
        {complexScenes.map((scene, index) => (
          <button key={scene.label} type="button" aria-pressed={active === index} onClick={() => navigate.current ? navigate.current(index) : setActive(index)}>
            {scene.label}
          </button>
        ))}
      </div>
      {visitOpen && <ComplexVisitModal onClosed={() => setVisitOpen(false)} />}
    </section>
  );
}
