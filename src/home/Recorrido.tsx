"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { registerSectionNavigation, timelineScrollPosition } from "../lib/section-navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PageSceneContext, type PageScene } from "../components/page-scene-context";
import { buildDepthSequence, type DepthScene } from "./build-depth-sequence";
import { SectionTransitionContext } from "../components/section-transition-context";
import { addSectionMarkerMotion } from "../components/section-marker-motion";
import s from "./recorrido.module.css";
import { servicePrismPose } from "./service-carousel";
import { campusDissolve } from "./campus-dissolve";
import { buildMobileDepth } from "./build-mobile-depth";
import { assetsReadyEvent, scenesReadyEvent } from "../components/first-visit-loading";
import { mobileMotionQuery, mobileQuery } from "../lib/responsive-policy";

export default function Recorrido({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const workshopTimeline = useRef<gsap.core.Timeline | null>(null);
  const sceneTimelines = useRef(new Map<string, PageScene>());
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add(
      {
        desktop: "(min-width: 800px) and (min-height: 601px) and (prefers-reduced-motion: no-preference)",
        cinematic: "(min-width: 1000px) and (min-height: 700px)",
      },
      (context) => {
        if (!context.conditions?.desktop) return;
        const cinematic = Boolean(context.conditions.cinematic);
        const localScenes: DepthScene[] = [];
        const navigationCleanups: (() => void)[] = [];
        if (cinematic) el.classList.add(s.cinematic);
        const select = gsap.utils.selector(el);
        const hero = select("[data-hero]")[0] as HTMLElement;
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: cinematic ? undefined : {
            trigger: hero,
            start: "top top",
            end: "+=150%",
            pin: true,
            scrub: 1.5,
            invalidateOnRefresh: true,
          },
        });
        timeline
          .to(
            select("[data-cover]"),
            { scale: 1.22, xPercent: -4, duration: 1 },
            0,
          )
          .to(
            select("[data-title]"),
            { yPercent: -85, opacity: 0, duration: 0.45 },
            0.12,
          )
          .fromTo(
            select("[data-curtain]"),
            { clipPath: "inset(100% 0% 0% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7 },
            0.35,
          )
          .fromTo(
            select("[data-final]"),
            { y: 100, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.45 },
            0.6,
          );
        if (cinematic) localScenes.push({
          id: "inicio", element: hero, timeline,
          targets: [{ id: "inicio", time: 0 }, { id: "principal", time: 0 }],
        });
        const stages = [
          [select("[data-campus-stage]")[0], select("[data-campus-track]")[0]],
        ] as [HTMLElement, HTMLElement][];
        if (!cinematic) {
          for (const id of ["inicio", "principal"]) {
            navigationCleanups.push(registerSectionNavigation(id, () => ({
              start: timeline.scrollTrigger!.start,
              end: timeline.scrollTrigger!.end,
              target: 0,
              activeId: "inicio",
            })));
          }
        }
        for (const [stage, track] of stages) {
          stage.classList.add(s.enhanced);
          const panels = Array.from(track.children);
          const workshops = stage.querySelector<HTMLElement>("[data-workshops]");
          const workshopAnimation = workshopTimeline.current;
          if (workshops && workshopAnimation) {
            gsap.set(workshops, { autoAlpha: 0, scale: 0.78, filter: "blur(24px)" });
          }
          const isCampus = stage.hasAttribute("data-campus-stage");
          if (isCampus) {
            gsap.set(panels.slice(1), {
              clipPath: campusDissolve(0),
            });
          }
          // Text and page movement share one scrubbed timeline, avoiding drift.
          const pages = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: cinematic ? undefined : {
              trigger: stage,
              pin: true,
              start: "top top",
              end: () => "+=" + (isCampus
                ? window.innerHeight * (0.7 * panels.length + (workshopAnimation ? 4 : 0))
                : stage.clientWidth * panels.length),
              scrub: 1.5,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });
          const marker = stage.querySelector("[data-section-marker]");
          panels.forEach((panel, index) => {
            const position = index * (isCampus ? 2.2 : 1.6) + (marker ? 0.45 : 0);
            if (index > 0) {
              if (isCampus) {
                const dissolve = { progress: 0 };
                const incoming = panel as HTMLElement;
                pages.to(dissolve, {
                    progress: 1,
                    duration: 1.35,
                    ease: "none",
                    onUpdate: () => {
                      incoming.style.clipPath = campusDissolve(dissolve.progress);
                    },
                  }, position - 1.35);
              } else {
                pages.to(track, {
                  x: () => -index * stage.clientWidth,
                  duration: 1,
                }, position - 1);
              }
            }
            pages.fromTo(panel.querySelectorAll("[data-letter]"),
              { opacity: 0, x: -18, yPercent: 25 },
              { opacity: 1, x: 0, yPercent: 0, stagger: { amount: 0.35 }, duration: 0.25 },
              position,
            );
            if (isCampus) pages.addLabel("campus-" + index, position + 0.6);
          });
          if (marker) {
            const departure = pages.duration() + 0.35;
            addSectionMarkerMotion(pages, marker, departure);
            if (workshops && workshopAnimation) {
              // Both scenes stay in one viewport: travel into the next scene, not down to it.
              pages.to(track, {
                scale: 1.18,
                filter: "blur(20px) brightness(0.65)",
                opacity: 0,
                transformOrigin: "50% 50% 0px",
                duration: 1.6,
                ease: "none",
              }, departure);
              pages.to(workshops, {
                autoAlpha: 1,
                scale: 1,
                filter: "blur(0px)",
                duration: 1.6,
                ease: "none",
              }, departure + 0.15);
              pages.add(workshopAnimation, departure + 1.25);
              workshopAnimation.paused(false);
              pages.addLabel("workshops", departure + 1.75);

            }
            pages.addLabel("stage-exit");
          }
          if (cinematic) {
            const boundary = pages.labels.workshops - 0.7;
            localScenes.push({
              id: "sedes", element: stage.closest<HTMLElement>("#sedes")!, timeline: pages,
              targets: [
                { id: "sedes", time: pages.labels["campus-0"], to: boundary },
                { id: "talleres", time: pages.labels.workshops + 0.3, from: boundary, activeId: "talleres" },
              ],
            });
          } else {
            const position = (time: number) => {
              const trigger = pages.scrollTrigger!;
              return timelineScrollPosition(trigger.start, trigger.end, time, pages.duration());
            };
            const workshopStart = () => position(pages.labels.workshops - 0.7);
            navigationCleanups.push(registerSectionNavigation("sedes", () => ({
              start: pages.scrollTrigger!.start,
              end: workshops && workshopAnimation ? workshopStart() : pages.scrollTrigger!.end,
              target: position(pages.labels["campus-0"] ?? 0.7),
            })));
            if (workshops && workshopAnimation) {
              navigationCleanups.push(registerSectionNavigation("talleres", () => ({
                start: workshopStart(), end: pages.scrollTrigger!.end,
                target: position(pages.labels.workshops + 0.3),
              })));
            }
          }
        }
        const serviceStage = select("[data-services-stage]")[0] as HTMLElement;
        const wheel = select("[data-wheel]")[0] as HTMLElement;
        const cards = Array.from(wheel.children) as HTMLElement[];
        serviceStage.classList.add(s.circular);
        gsap.set(wheel, { rotationY: 0, z: 0, transformOrigin: "50% 50% 0px" });
        gsap.set(cards, { x: 0, y: 0, z: 0, rotationY: 0, scale: 1, transformOrigin: "50% 50% 0px" });
        const servicePlayhead = { active: 0 };
        const renderServices = () => {
          const front = Math.round(servicePlayhead.active);
          cards.forEach((card, index) => {
            const pose = servicePrismPose(index, servicePlayhead.active, wheel.clientWidth, cards.length);
            gsap.set(card, {
              x: pose.x, z: pose.z, rotationY: pose.rotationY, scale: pose.scale,
              autoAlpha: pose.opacity,
              transformOrigin: "50% 50% 0px",
              zIndex: 0,
            });
            card.inert = index !== front;
            card.setAttribute("aria-hidden", String(index !== front));
          });
        };
        renderServices();
        const serviceTimeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: cinematic ? undefined : {
            trigger: serviceStage,
            pin: true,
            scrub: 1.5,
            start: "top top",
            end: () => "+=" + innerHeight * 0.7 * cards.length,
            invalidateOnRefresh: true,
            onRefresh: renderServices,
          },
        });
        const icons = serviceStage.querySelectorAll("[data-service-peek]");
        gsap.set(icons, { xPercent: -110, autoAlpha: 0, rotation: -18, scale: 0.85 });
        serviceTimeline.fromTo(serviceStage.querySelector("." + s.serviceIntro),
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.55 }, 0.1,
        );
        cards.forEach((card, index) => {
          const frontAt = 0.75 + index * 1.65;
          if (index > 0) {
            serviceTimeline.to(servicePlayhead, {
              active: index,
              duration: 0.8,
              onUpdate: renderServices,
            }, frontAt - 0.8);
          }
          const icon = icons[index];
          serviceTimeline.to(icon, {
            xPercent: 0, autoAlpha: 1, rotation: 10, scale: 1,
            duration: 0.35, ease: "power2.out",
          }, frontAt - 0.1);
          serviceTimeline.to(icon, {
            xPercent: -110, autoAlpha: 0, rotation: -18, scale: 0.85,
            duration: 0.3, ease: "power2.in",
          }, frontAt + 0.7);
        });
        const serviceMarker = serviceStage.querySelector("[data-section-marker]");
        const serviceExitAt = serviceTimeline.duration() + 0.15;
        if (serviceMarker) addSectionMarkerMotion(serviceTimeline, serviceMarker, serviceExitAt);
        serviceTimeline.to(serviceStage.querySelector("." + s.serviceIntro), {
          autoAlpha: 0, x: -60, duration: 0.45,
        }, serviceExitAt);
        if (cinematic) {
          localScenes.push({
            id: "servicios", element: serviceStage.closest<HTMLElement>("#servicios")!, timeline: serviceTimeline,
            targets: [{ id: "servicios", time: 0.9 }],
          });
          const complex = sceneTimelines.current.get("complejo")!;
          const institution = sceneTimelines.current.get("institucion")!;
          localScenes.push({
            ...complex, id: "complejo", targets: [
              { id: "complejo", time: complex.timeline.labels.courts },
              { id: "complejo-canchas", time: complex.timeline.labels.courts },
              { id: "complejo-piscina", time: complex.timeline.labels.pool },
            ],
          }, {
            ...institution, id: "institucion", targets: [
              { id: "institucion", time: institution.timeline.labels["page-history"] + 0.3 },
              { id: "documentos", time: institution.timeline.labels["page-documents"] + 0.3, from: institution.timeline.labels["page-documents"] },
            ],
          });
          navigationCleanups.push(buildDepthSequence(el, localScenes, renderServices));
        } else {
          navigationCleanups.push(registerSectionNavigation("servicios", () => ({
            start: serviceTimeline.scrollTrigger!.start,
            end: serviceTimeline.scrollTrigger!.end,
            target: timelineScrollPosition(serviceTimeline.scrollTrigger!.start, serviceTimeline.scrollTrigger!.end, 0.9, serviceTimeline.duration()),
          })));
        }
        return () => {
          navigationCleanups.forEach((cleanup) => cleanup());
          el.classList.remove(s.cinematic);
          stages.forEach(([stage, track]) => {
            stage.classList.remove(s.enhanced);
            for (const panel of Array.from(track.children)) {
              (panel as HTMLElement).style.removeProperty("clip-path");
            }
          });
          serviceStage.classList.remove(s.circular);
          cards.forEach((card) => {
            card.inert = false;
            card.removeAttribute("aria-hidden");
          });
        };
      },
    );
    media.add(
      {
        shortDesktop: "(min-width: 800px) and (max-height: 600px) and (prefers-reduced-motion: no-preference)",
        mobile: mobileQuery,
      },
      (context) => {
        if (!context.conditions?.shortDesktop || context.conditions.mobile) return;
        const stage = el.querySelector<HTMLElement>("[data-services-stage]")!;
        const marker = stage.querySelector("[data-section-marker]");
        if (marker) {
          const markerTimeline = gsap.timeline({
            scrollTrigger: { trigger: stage, start: "top 85%", end: "bottom 15%", scrub: 1.5 },
          });
          addSectionMarkerMotion(markerTimeline, marker, 4);
        }
        for (const card of stage.querySelectorAll("article")) {
          const icon = card.querySelector("[data-service-icon]");
          gsap.timeline({
            scrollTrigger: { trigger: card, start: "top 90%", end: "bottom 10%", scrub: 1.5 },
          })
            .fromTo(icon, { x: -80, autoAlpha: 0, rotation: -18 },
              { x: 0, autoAlpha: 1, rotation: 10, duration: 0.3 })
            .to(icon, { x: -80, autoAlpha: 0, rotation: -18, duration: 0.25 }, 0.75);
        }
      },
    );
    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const heading of el.querySelectorAll("[data-heading]")) {
        gsap.from(heading.querySelectorAll("[data-letter]"), {
          yPercent: 95,
          rotation: 9,
          opacity: 0.25,
          stagger: 0.06,
          ease: "none",
          scrollTrigger: {
            trigger: heading,
            start: "top 97%",
            end: "center 49%",
            scrub: 1.5,
          },
        });
      }
    });
    media.add({
      mobile: mobileMotionQuery,
      portrait: "(orientation: portrait)",
    }, (context) => {
      if (!context.conditions?.mobile) return;
      return buildMobileDepth(el, s.mobileDepth, true);
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    const refreshAssets = () => ScrollTrigger.refresh();
    window.addEventListener(assetsReadyEvent, refreshAssets);
    document.documentElement.dataset.cyberScenes = "ready";
    window.dispatchEvent(new Event(scenesReadyEvent));
    return () => {
      window.removeEventListener(assetsReadyEvent, refreshAssets);
      delete document.documentElement.dataset.cyberScenes;
      media.revert();
    };
  }, []);
  return (
    <PageSceneContext.Provider value={sceneTimelines}>
      <SectionTransitionContext.Provider value={workshopTimeline}>
        <div ref={root}>{children}</div>
      </SectionTransitionContext.Provider>
    </PageSceneContext.Provider>
  );
}
