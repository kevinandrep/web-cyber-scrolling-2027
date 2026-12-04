export const navigationChangeEvent = "cyber:section-navigation";

export type ScrollDestination = {
  start: number;
  end: number;
  target: number;
  activeId?: string;
};

const destinations = new Map<string, () => ScrollDestination>();

export function timelineScrollPosition(start: number, end: number, time: number, duration: number) {
  const progress = duration > 0 ? Math.max(0, Math.min(1, time / duration)) : 0;
  return start + Math.max(0, end - start) * progress;
}

export function registerSectionNavigation(id: string, resolve: () => ScrollDestination) {
  destinations.set(id, resolve);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(navigationChangeEvent));
  return () => {
    if (destinations.get(id) !== resolve) return;
    destinations.delete(id);
    if (typeof window !== "undefined") window.dispatchEvent(new Event(navigationChangeEvent));
  };
}

export function getSectionDestination(id: string) {
  const destination = destinations.get(id)?.();
  if (!destination || ![destination.start, destination.end, destination.target].every(Number.isFinite)) return null;
  return destination;
}

export function activePinnedSection(scroll: number, allowedIds: readonly string[]) {
  const matches = Array.from(destinations.keys()).flatMap((id) => {
    const destination = getSectionDestination(id);
    const activeId = destination?.activeId ?? id;
    return destination && allowedIds.includes(activeId) && scroll >= destination.start && scroll < destination.end
      ? [{ id: activeId, start: destination.start }] : [];
  });
  return matches.sort((a, b) => b.start - a.start)[0]?.id ?? null;
}

export function activeVisibleSection(bounds: { id: string; top: number; bottom: number }[], probe: number) {
  return bounds.filter(({ top, bottom }) => top <= probe && bottom > probe)
    .sort((a, b) => b.top - a.top)[0]?.id ?? null;
}
