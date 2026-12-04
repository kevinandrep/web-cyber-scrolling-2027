const locks = new WeakMap<Document, { count: number; restore: () => void }>();

export function lockPageScroll(page: Document = document) {
  let lock = locks.get(page);
  if (!lock) {
    const root = page.documentElement.style;
    const body = page.body.style;
    const original = { rootOverflow: root.overflow, bodyOverflow: body.overflow, gutter: root.scrollbarGutter, overscroll: root.overscrollBehavior };
    root.scrollbarGutter = "stable";
    root.overflow = "hidden";
    root.overscrollBehavior = "none";
    body.overflow = "hidden";
    lock = { count: 0, restore: () => {
      root.overflow = original.rootOverflow;
      body.overflow = original.bodyOverflow;
      root.scrollbarGutter = original.gutter;
      root.overscrollBehavior = original.overscroll;
    } };
    locks.set(page, lock);
  }
  lock.count++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lock.count--;
    if (lock.count === 0) { lock.restore(); locks.delete(page); }
  };
}
