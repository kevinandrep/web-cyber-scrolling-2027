import type gsap from "gsap";

// Use the owning section's timeline so pinning, scrub and reverse share one clock.
export function addSectionMarkerMotion(
  timeline: gsap.core.Timeline,
  marker: Element,
  exitAt: number,
) {
  timeline.fromTo(marker,
    { autoAlpha: 0, x: () => window.innerWidth },
    { autoAlpha: 1, x: 0, duration: 0.45, ease: "power2.out" },
    0,
  );
  timeline.to(marker, {
    autoAlpha: 0,
    x: () => -(marker.getBoundingClientRect().width + window.innerWidth * 0.06 + 24),
    duration: 0.45,
    ease: "power2.in",
  }, exitAt);
}
