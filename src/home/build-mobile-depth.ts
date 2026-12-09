import gsap from "gsap";
import { registerSectionNavigation, timelineScrollPosition } from "../lib/section-navigation";
import { mobileDepthTransition, planMobileDepth } from "./mobile-depth-plan";
import { createSceneActivity } from "./scene-activity";

type MobileScene = { element: HTMLElement; group: string; id?: string; content?: HTMLElement };

export function buildMobileDepth(root: HTMLElement, className: string, cubeServices = false) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  const scenes: MobileScene[] = [
    { element: find("[data-hero]"), group: "inicio", id: "inicio" },
    ...all("[data-campus]").map((element) => ({ element, group: "sedes" })),
    { element: find("[data-workshops]"), group: "talleres", id: "talleres" },
    { element: find("[data-mobile-service-intro]"), group: "servicios" },
    ...all("[data-wheel] > article").map((element) => ({ element, group: "servicios" })),
    { element: find("#complejo"), group: "complejo", id: "complejo" },
    { element: find("[data-mobile-institution-intro]"), group: "institucion" },
    ...all("[data-institution-item]").map((element) => ({ element, content: element.querySelector<HTMLElement>("[data-institution-scroll]") ?? undefined, group: "institucion", id: element.querySelector("#documentos") ? "documentos" : undefined })),
  ];
  scenes.forEach(({ element }) => element.setAttribute("data-mobile-scene", ""));
  root.classList.add(className);
  const fadeProperty = "--institution-marker-bottom";
  const originalFadeEdge = root.style.getPropertyValue(fadeProperty);
  const institutionMarker = find("#institucion [data-section-marker]");
  function measureFadeEdge() {
    if (!institutionMarker) return;
    const anchor = institutionMarker.parentElement!;
    root.style.setProperty(fadeProperty, `${anchor.offsetTop + institutionMarker.offsetHeight}px`);
  }
  measureFadeEdge();
  const viewport = () => root.clientHeight;
  const plan = planMobileDepth(scenes.map(({ element, content }) => (content ?? element).scrollHeight), viewport());
  const activity = createSceneActivity(scenes.map(({ element }, index) => {
    const exit = index === scenes.length - 1 ? Infinity : plan[index].exitAt;
    return { element, enter: plan[index].start, ready: plan[index].readAt, exit, leave: exit + mobileDepthTransition };
  }));
  activity.update(0);
  let active = -1;
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate() {
      activity.update(timeline.time());
      const next = Math.max(0, plan.findLastIndex((step) => timeline.time() >= step.readAt - mobileDepthTransition * 0.5));
      if (next === active) return;
      active = next;
      scenes.forEach(({ element }, index) => {
        element.inert = index !== active;
        element.setAttribute("aria-hidden", String(index !== active));
      });
    },
    scrollTrigger: {
      trigger: root,
      start: () => "top " + (document.querySelector("header")?.getBoundingClientRect().height ?? 72),
      end: () => "+=" + timeline.duration() * viewport() * 0.48,
      pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
      onRefreshInit: measureFadeEdge,
    },
  });
  scenes.forEach(({ element, content }, index) => {
    const step = plan[index];
    const previous = scenes[index - 1]?.element;
    const cube = cubeServices && element.hasAttribute("data-service-card") && previous?.hasAttribute("data-service-card");
    gsap.set(element, {
      autoAlpha: index === 0 ? 1 : 0, scale: index === 0 || cube ? 1 : 0.78,
      filter: index === 0 || cube ? "blur(0px)" : "blur(4px)",
      ...(cube ? { rotationY: 90 } : {}),
      zIndex: index + 1, transformOrigin: "50% 38%",
    });
    if (cube) {
      const radius = () => element.clientWidth / 2;
      timeline.set(previous, {
        transformOrigin: () => `50% ${viewport() / 2 + Math.max(0, previous.scrollHeight - viewport())}px -${radius()}px`,
      }, step.start);
      timeline.set(element, { autoAlpha: 1, transformOrigin: () => `50% ${viewport() / 2}px -${radius()}px` }, step.start);
      timeline.to(previous, { rotationY: -90, duration: mobileDepthTransition }, step.start);
      timeline.to(element, { rotationY: 0, duration: mobileDepthTransition }, step.start);
      timeline.set(previous, { autoAlpha: 0 }, step.readAt);
    } else if (index > 0) {
      timeline.to(scenes[index - 1].element, {
        scale: 1.16, filter: "blur(4px)", autoAlpha: 0, duration: mobileDepthTransition,
      }, step.start);
      timeline.to(element, { scale: 1, filter: "blur(0px)", autoAlpha: 1, duration: mobileDepthTransition }, step.start);
    }
    // Move the article inside a stationary, viewport-sized fade mask.
    // Its intrinsic height remains stable when ScrollTrigger refreshes mid-scroll.
    const scrollContent = content ?? element;
    const scrollOffset = () => -Math.max(0, scrollContent.scrollHeight - viewport());
    timeline.fromTo(scrollContent, { y: 0 }, {
      y: scrollOffset,
      duration: step.reading,
      immediateRender: false,
    }, step.readAt);
    const words = element.querySelectorAll("h3 [data-letter], h3 [data-institution-word], h4 [data-institution-word]");
    if (words.length) timeline.fromTo(words, { opacity: 0.15, x: 12 }, {
      opacity: 1, x: 0, stagger: { amount: 0.25 }, duration: 0.55,
    }, step.start + 0.2);
  });
  const cleanups: (() => void)[] = [];
  const groups = ["inicio", "sedes", "talleres", "servicios", "complejo", "institucion"];
  groups.forEach((group) => {
    const first = scenes.findIndex((scene) => scene.group === group);
    const last = scenes.findLastIndex((scene) => scene.group === group);
    const marker = find(group === "sedes" ? "[data-campus-stage] > [data-section-marker-anchor] [data-section-marker]" : `#${group} [data-section-marker]`);
    if (marker) {
      gsap.set(marker, { autoAlpha: 0, x: window.innerWidth });
      timeline.fromTo(marker, { autoAlpha: 0, x: () => window.innerWidth }, {
        autoAlpha: 1, x: 0, duration: 0.65, immediateRender: false,
      }, plan[first].start + 0.2);
      timeline.to(marker, { autoAlpha: 0, x: () => window.innerWidth, duration: 0.65 }, plan[last].exitAt - 0.35);
    }
    const position = (time: number) => {
      const trigger = timeline.scrollTrigger!;
      return timelineScrollPosition(trigger.start, trigger.end, time, timeline.duration());
    };
    cleanups.push(registerSectionNavigation(group, () => ({
      start: position(plan[first].start), end: position(plan[last].exitAt + mobileDepthTransition * 0.5),
      target: group === "inicio" ? 0 : position(plan[first].readAt),
    })));
    scenes.forEach((scene, index) => {
      if (scene.group !== group || !scene.id || scene.id === group) return;
      cleanups.push(registerSectionNavigation(scene.id, () => ({
        start: position(plan[index].readAt), end: position(plan[index].exitAt),
        target: position(plan[index].readAt), activeId: group,
      })));
    });
  });
  // Give the last marker time to depart while leaving the last article readable.
  timeline.to({}, { duration: 0.5 });
  return () => {
    activity.destroy();
    cleanups.forEach((cleanup) => cleanup());
    scenes.forEach(({ element }) => {
      element.inert = false;
      element.removeAttribute("aria-hidden");
      element.removeAttribute("data-mobile-scene");
    });
    root.classList.remove(className);
    if (originalFadeEdge) root.style.setProperty(fadeProperty, originalFadeEdge);
    else root.style.removeProperty(fadeProperty);
  };
}
