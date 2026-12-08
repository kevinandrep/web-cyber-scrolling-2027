import gsap from "gsap";
import type { PageScene } from "../components/page-scene-context";
import { registerSectionNavigation, timelineScrollPosition } from "../lib/section-navigation";
import { activeDepthScene, depthTransitionDuration, planDepthSequence } from "./depth-sequence";
import { createSceneActivity } from "./scene-activity";

type SceneTarget = { id: string; time: number; from?: number; to?: number; activeId?: string };
export type DepthScene = PageScene & { id: string; targets: SceneTarget[] };

export function buildDepthSequence(root: HTMLElement, scenes: DepthScene[], onRefresh: () => void) {
  const plan = planDepthSequence(scenes.map(({ timeline }) => timeline.duration()));
  const activity = createSceneActivity(scenes.map(({ element }, index) => {
    const enter = index === 0 ? 0 : plan[index - 1].transition;
    const exit = index === scenes.length - 1 ? Infinity : plan[index].transition;
    return { element, enter, ready: index === 0 ? 0 : enter + depthTransitionDuration, exit, leave: exit + depthTransitionDuration };
  }));
  activity.update(0);
  let length = 1;
  let active = -1;
  const master = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate: function () {
      activity.update(this.time());
      const current = activeDepthScene(this.time(), plan);
      if (current === active) return;
      active = current;
      scenes.forEach(({ element }, index) => {
        element.inert = index !== current;
        element.setAttribute("aria-hidden", String(index !== current));
      });
    },
    scrollTrigger: {
      trigger: root, pin: true, start: "top top", end: () => "+=" + innerHeight * length,
      scrub: 1.5, anticipatePin: 1, invalidateOnRefresh: true, onRefresh,
    },
  });
  scenes.forEach(({ element, timeline }, index) => {
    gsap.set(element, {
      autoAlpha: index === 0 ? 1 : 0,
      scale: index === 0 ? 1 : 0.85,
      filter: index === 0 ? "blur(0px)" : "blur(22px)",
      transformOrigin: "50% 50%", zIndex: index + 1,
    });
    master.add(timeline, plan[index].start);
    timeline.paused(false);
    if (index > 0) {
      const at = plan[index - 1].transition;
      master.to(scenes[index - 1].element, {
        scale: 1.14, filter: "blur(22px)", autoAlpha: 0, duration: depthTransitionDuration,
      }, at);
      master.to(element, {
        scale: 1, filter: "blur(0px)", autoAlpha: 1, duration: depthTransitionDuration,
      }, at);
    }
  });
  master.to({}, { duration: 0.5 }, plan.at(-1)!.transition);
  length = master.duration() * 0.42;
  const cleanups = scenes.flatMap((scene, index) => scene.targets.map((target) =>
    registerSectionNavigation(target.id, () => {
      const trigger = master.scrollTrigger!;
      const position = (time: number) => timelineScrollPosition(trigger.start, trigger.end, time, master.duration());
      return {
        start: position(target.from === undefined ? plan[index].visibleStart : plan[index].start + target.from),
        end: position(target.to === undefined ? plan[index].visibleEnd : plan[index].start + target.to),
        target: index === 0 && target.time === 0 ? 0 : position(plan[index].start + target.time),
        activeId: target.activeId ?? scene.id,
      };
    }),
  ));
  return () => {
    activity.destroy();
    cleanups.forEach((cleanup) => cleanup());
    scenes.forEach(({ element }) => { element.inert = false; element.removeAttribute("aria-hidden"); });
  };
}
