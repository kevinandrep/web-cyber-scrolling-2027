"use client";

import { registerSectionNavigation, timelineScrollPosition } from "../lib/section-navigation";
import { PageSceneContext } from "../components/page-scene-context";
import Image from "next/image";
import { useContext, useLayoutEffect, useRef, type ReactNode, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionMarker from "../components/SectionMarker";
import InstitutionIcon, { type InstitutionIconName } from "../components/InstitutionIcon";
import { addSectionMarkerMotion } from "../components/section-marker-motion";
import { hymnAuthor, institutionAssets, institutionHistory, institutionHymn, institutionIllustrations } from "./institucion-content";
import s from "./institucion.module.css";
import { institutionMaskImage } from "./institucion-visuals";
import { CurledPage } from "./curled-page";
import { cinematicQuery, mobileQuery } from "../lib/responsive-policy";


function Palabras({ texto }: { texto: string }) {
  return (
    <span aria-label={texto}>
      {texto.split(/\s+/).map((word, index) => (
        <span key={index} aria-hidden="true">
          {index > 0 && " "}
          <span className={s.word} data-institution-word>{word}</span>
        </span>
      ))}
    </span>
  );
}

function Apartado({ icon, title, id, children, footer }: {
  icon: InstitutionIconName;
  title: string;
  id?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const illustration = icon === "community" ? null : institutionIllustrations[icon];
  return (
    <li className={s.item} data-institution-item data-icon-name={icon} data-robot-context={icon === "history" ? "historia" : icon === "hymn" ? "himno" : "institucion"}>
      <div className={s.mobileScroll} data-institution-scroll>
        <div className={s.rail} aria-hidden="true">
          <div className={s.icon}><InstitutionIcon name={icon} /></div>
        </div>
        <article className={s.content} id={id}>
          <div data-institution-scene className={s.scene}>
            <div data-institution-body className={s.body}>
              <h3><Palabras texto={title} /></h3>
              <div className={illustration ? s.split : undefined}>
                {illustration && (
                  <figure className={s.illustration}>
                    <div className={s.illustrationFrame} style={{ "--institution-mask": institutionMaskImage(icon as keyof typeof institutionIllustrations) } as CSSProperties}>
                      <Image
                        src={illustration.src}
                        alt={illustration.alt}
                        width={1536}
                        height={1024}
                        sizes="(min-width: 900px) 32vw, 90vw"
                        data-institution-visual
                      />
                    </div>
                  </figure>
                )}
                <div className={s.copyBody}><div data-page-copy>{children}</div></div>
              </div>
              {footer && <div className={s.pageFooter}>{footer}</div>}
            </div>
          </div>
        </article>
      </div>
    </li>
  );
}

export default function Institucion() {
  const sequence = useContext(PageSceneContext);
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const section = root.current;
    if (!section) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add({
      motion: "(prefers-reduced-motion: no-preference)",
      mobile: mobileQuery,
      desktop: cinematicQuery,
    }, (context) => {
      if (!context.conditions?.motion) return;
      const pages = Array.from(section.querySelectorAll<HTMLElement>("[data-institution-item]"));
      if (context.conditions.mobile) return;
      const marker = section.querySelector("[data-section-marker]");
      const curledPages: CurledPage[] = [];
      const curlClasses = { layer: s.curlLayer, paper: s.curlPaper, edge: s.curlEdge };
      function decoratePage(page: HTMLElement, timeline: gsap.core.Timeline, at: number, duration: number) {
        const paths = Array.from(page.querySelectorAll<SVGPathElement>("[data-icon-stroke]"));
        paths.forEach((path) => {
          const length = path.getTotalLength();
          gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
        });
        timeline.to(paths, { strokeDashoffset: 0, stagger: 0.1, duration: 0.5 }, at);
        timeline.fromTo(page.querySelectorAll("[data-institution-word]"),
          { opacity: 0.15, yPercent: 25 },
          { opacity: 1, yPercent: 0, stagger: { amount: 0.4 }, duration: 0.4 }, at,
        );
        const svg = page.querySelector("." + s.icon + " svg");
        timeline.fromTo(svg, { rotation: -12, scale: 0.85 },
          { rotation: page.dataset.iconName === "history" ? 65 : 10, scale: 1, duration }, at,
        );
        timeline.fromTo(page.querySelectorAll("[data-icon-gradient]"),
          { attr: { x1: -20, y1: 0, x2: 64, y2: 50 } },
          { attr: { x1: 10, y1: 20, x2: 95, y2: 64 }, duration }, at,
        );
        timeline.fromTo(page.querySelector("[data-institution-visual]"),
          { scale: 1.08 }, { scale: 1, duration }, at,
        );
      }
      if (context.conditions.desktop) {
        section.classList.add(s.book);
        const inSequence = Boolean(sequence);
        let scrollLength = 1;
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: inSequence ? undefined : {
            trigger: section, start: "top top", end: () => "+=" + innerHeight * scrollLength,
            pin: true, scrub: 1.5, anticipatePin: 1, invalidateOnRefresh: true,
          },
        });
        if (inSequence) timeline.pause();
        gsap.set(pages, { autoAlpha: 0, rotationY: 0, transformOrigin: "0% 50%" });
        let cursor = 0.55;
        pages.forEach((page, index) => {
          gsap.set(page, { zIndex: pages.length - index });
          const copy = page.querySelector<HTMLElement>("[data-page-copy]")!;
          const viewport = copy.parentElement!;
          const overflow = () => Math.max(0, copy.scrollHeight - viewport.clientHeight);
          const readingTime = 1.8 + overflow() / innerHeight * 3;
          timeline.fromTo(page,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: index === 0 ? 0.65 : 0.18 }, index === 0 ? cursor : cursor - 0.55,
          );
          timeline.addLabel("page-" + page.dataset.iconName, cursor + 0.8);
          decoratePage(page, timeline, cursor + 0.2, readingTime);
          // Long copy stays readable while the image and page remain stationary.
          timeline.fromTo(copy, { y: 0 }, { y: () => -overflow(), duration: readingTime }, cursor + 0.8);
          const turnAt = cursor + readingTime + 1.1;
          if (index < pages.length - 1) {
            const curl = new CurledPage(page, curlClasses);
            curledPages.push(curl);
            const turn = { progress: 0 };
            timeline.to(turn, { progress: 1, duration: 1.35, onUpdate: () => curl.render(turn.progress) }, turnAt);
          }
          cursor = turnAt + 0.55;
        });
        if (marker) addSectionMarkerMotion(timeline, marker, timeline.duration() + 0.4);
        scrollLength = timeline.duration() * 0.48;
        const position = (time: number) => timelineScrollPosition(timeline.scrollTrigger!.start, timeline.scrollTrigger!.end, time, timeline.duration());
        if (sequence) sequence.current.set("institucion", { element: section, timeline });
        const unregisterInstitution = inSequence ? () => {} : registerSectionNavigation("institucion", () => ({
          start: timeline.scrollTrigger!.start, end: timeline.scrollTrigger!.end,
          target: position(timeline.labels["page-history"]),
        }));
        const unregisterDocuments = inSequence ? () => {} : registerSectionNavigation("documentos", () => ({
          start: position(timeline.labels["page-documents"]), end: timeline.scrollTrigger!.end,
          target: position(timeline.labels["page-documents"]), activeId: "institucion",
        }));
        if (!inSequence) ScrollTrigger.refresh();
        return () => {
          curledPages.forEach((page) => page.destroy());
          section.classList.remove(s.book);
          if (sequence?.current.get("institucion")?.timeline === timeline) sequence.current.delete("institucion");
          unregisterInstitution();
          unregisterDocuments();
        };
      }
      for (const page of pages) {
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: page, start: "top 90%", end: "bottom 12%", scrub: 1.5 },
        });
        timeline.fromTo(page.querySelector("[data-institution-scene]"),
          { rotationY: 6, autoAlpha: 0.15, transformOrigin: "0% 50%" },
          { rotationY: 0, autoAlpha: 1, duration: 0.8 }, 0,
        );
        decoratePage(page, timeline, 0.1, 2.5);
        const curl = new CurledPage(page.querySelector<HTMLElement>("[data-institution-body]")!, curlClasses);
        curledPages.push(curl);
        const turn = { progress: 0 };
        timeline.to(turn, { progress: 1, duration: 0.9, onUpdate: () => curl.render(turn.progress) }, 3.2);
      }
      if (marker) {
        const timeline = gsap.timeline({ scrollTrigger: { trigger: section, start: "top 75%", end: "bottom 15%", scrub: 1.5 } });
        addSectionMarkerMotion(timeline, marker, 8);
      }
      return () => curledPages.forEach((page) => page.destroy());
    });
    return () => media.revert();
  }, [sequence]);

  return (
    <section id="institucion" ref={root} className={s.section} aria-label="Institución">
      <SectionMarker title="Institución" subtitle="Nuestra historia, nuestra identidad" />
      <header className={s.intro} data-mobile-institution-intro>
        <p><Palabras texto="Una comunidad con rumbo." /></p>
        <span>Conoce el origen de nuestro nombre, nuestra historia y la voz que nos une.</span>
      </header>
      <ol className={s.list}>
        <Apartado icon="history" title="Reseña histórica">
          <h4><Palabras texto="¿Qué significa Cyber?" /></h4>
          {institutionHistory.meaning.map((paragraph) => <p key={paragraph}><Palabras texto={paragraph} /></p>)}
          <div className={s.milestone}>
            <span>Desde 2013</span>
            <div>
              <h4><Palabras texto="¿Cuándo empezaron las labores de la Corporación Cyber?" /></h4>
              <p><Palabras texto={institutionHistory.beginning} /></p>
            </div>
          </div>
        </Apartado>
        <Apartado icon="purpose" title="Misión y visión">
          <div className={s.purpose}>
            <div>
              <h4><Palabras texto="Misión" /></h4>
              <p><Palabras texto="Brindar una educación integral y de calidad, fomentando el pensamiento crítico, la creatividad y los valores éticos en nuestros estudiantes." /></p>
            </div>
            <div>
              <h4><Palabras texto="Visión" /></h4>
              <p><Palabras texto="Ser reconocidos como la institución educativa líder a nivel nacional, innovadora en metodologías de enseñanza y tecnología educativa." /></p>
            </div>
          </div>
        </Apartado>
        <Apartado icon="hymn" title="Himno oficial" footer={
            <aside className={s.player} aria-label="Escuchar el himno oficial">
              <span className={s.playerSymbol} aria-hidden="true"><InstitutionIcon name="hymn" /></span>
              <div className={s.playerInfo}>
                <span id="titulo-audio-cyber" className={s.audioTitle}>Himno oficial de Cyber</span>
                <span>{hymnAuthor}</span>
              </div>
              <audio id="himno-cyber" controls preload="none" aria-labelledby="titulo-audio-cyber">
                <source src={institutionAssets.audio} type="audio/mpeg" />
                <a href={institutionAssets.audio}>Escuchar el himno oficial</a>
              </audio>
            </aside>
        }>
          <div className={s.hymn}>
            <div className={s.lyrics}>
              {institutionHymn.map((verse) => (
                <div key={verse.title} className={verse.title === "Coro" ? s.chorus : undefined}>
                  <h4><Palabras texto={verse.title} /></h4>
                  <p>{verse.lines.map((line) => <span key={line}><Palabras texto={line} /></span>)}</p>
                </div>
              ))}
              <p className={s.author}><Palabras texto={"Autor: " + hymnAuthor} /></p>
            </div>
          </div>
        </Apartado>
        <Apartado icon="documents" title="Documentos institucionales" id="documentos">
          <p><Palabras texto="Reglamento Interno (RI) y Plan Anual de Trabajo (PAT). Las versiones vigentes están pendientes de publicación." /></p>
        </Apartado>
      </ol>
    </section>
  );
}
