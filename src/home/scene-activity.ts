type SceneWindow = { element: HTMLElement; enter: number; ready: number; exit: number; leave: number };

export function createSceneActivity(windows: SceneWindow[]) {
  const original = windows.map(({ element }) => element.getAttribute("data-scene-phase"));
  const current: string[] = [];
  return {
    update(time: number) {
      windows.forEach(({ element, enter, ready, exit, leave }, index) => {
        const phase = time < enter || time >= leave ? "dormant" : time < ready || time >= exit ? "transition" : "reading";
        if (current[index] === phase) return;
        current[index] = phase;
        element.setAttribute("data-scene-phase", phase);
      });
    },
    destroy() {
      windows.forEach(({ element }, index) => {
        if (original[index] === null) element.removeAttribute("data-scene-phase");
        else element.setAttribute("data-scene-phase", original[index]!);
      });
    },
  };
}
