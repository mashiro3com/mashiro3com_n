export const web = typeof document !== "undefined";
const done = new WeakMap<Element, Set<string>>();
/** root の中 (root も含む) の、まだ見ていない要素だけに 1 回ずつ。何度呼んでも、二重に動かない */
export function each<T extends Element = HTMLElement>(root: ParentNode, sel: string, fn: (el: T) => void) {
  const hit = (el: Element) => {
    let s = done.get(el);
    if (!s) done.set(el, (s = new Set()));
    if (!s.has(sel)) { s.add(sel); fn(el as T); }
  };
  if (root instanceof Element && root.matches(sel)) hit(root);
  root.querySelectorAll(sel).forEach(hit);
}
/** window など、外側の物に付ける。el がページから消えたら、自分で外れる */
export function live(el: Element, to: EventTarget, type: string, fn: (e: Event) => void, capture = false) {
  const h = (e: Event) => { if (el.isConnected) fn(e); else to.removeEventListener(type, h, capture); };
  to.addEventListener(type, h, { passive: true, capture });
}
