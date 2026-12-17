"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { heroMedia } from "./hero-media";
import { mobileQuery } from "../lib/responsive-policy";
import s from "./recorrido.module.css";

export default function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const manualPause = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = video.current;
    const hero = element?.closest<HTMLElement>("[data-hero]");
    if (!element || !hero) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    element.muted = true;
    function synchronize() {
      if (!element) return;
      const allowed =
        manualPause.current === false ||
        (manualPause.current === null && !motion.matches);
      const phase = hero!.getAttribute("data-scene-phase");
      if (
        visible &&
        hero!.style.visibility !== "hidden" &&
        (!phase || phase === "reading") &&
        !document.hidden &&
        allowed
      ) {
        if (!element.paused) return;
        void element.play().catch(() => {
          /* The poster stays visible if autoplay is blocked. */
        });
      } else if (!element.paused) {
        element.pause();
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        synchronize();
      },
      { threshold: 0.05 },
    );
    observer.observe(hero);
    const visibility = new MutationObserver(synchronize);
    visibility.observe(hero, {
      attributes: true,
      attributeFilter: ["style", "data-scene-phase"],
    });
    motion.addEventListener("change", synchronize);
    document.addEventListener("visibilitychange", synchronize);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      motion.removeEventListener("change", synchronize);
      document.removeEventListener("visibilitychange", synchronize);
      element.pause();
    };
  }, []);

  function toggle() {
    const element = video.current;
    if (!element) return;
    manualPause.current = !element.paused;
    if (manualPause.current) element.pause();
    else void element.play().catch(() => {});
  }

  return (
    <>
      <div className={s.videoFrame} data-cover aria-hidden="true">
        <Image
          src={heroMedia.poster}
          alt=""
          fill
          preload
          sizes="100vw"
          className={s.cover}
        />
        <video
          ref={video}
          className={s.heroVideo}
          muted
          loop
          playsInline
          preload="metadata"
          poster={heroMedia.poster}
          tabIndex={-1}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          <source
            src={heroMedia.mobileVideo}
            type="video/mp4"
            media={mobileQuery}
          />
          <source src={heroMedia.video} type="video/webm" />
        </video>
      </div>
      <button type="button" className={s.videoControl} onClick={toggle}>
        {playing ? "Pausar fondo" : "Reproducir fondo"}
      </button>
    </>
  );
}
