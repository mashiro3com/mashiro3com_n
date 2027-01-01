// 全部の動きを付ける。1 回呼べば、あとから足した要素 (React・Vue の画面の切り替えなど) にも付く。
import { web } from "./each";
import { initEffects } from "./effects";
import { initGlass } from "./glass";
import { initMore } from "./more";
import { initMotion } from "./motion";
import { initUi } from "./ui";

/** 返した関数を呼ぶと、あとから足した要素を見るのをやめる。
 *  wait = サーバーで作った HTML を、フレームワークが引き継ぐ (hydration) のを待ってから付ける。先に変えると、食い違いのエラーになる */
export function mount(root: Document | HTMLElement = document, wait = false): () => void {
  if (!web) return () => {};
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("js-motion");
  const init = (r: ParentNode) => { initMotion(r); initUi(r); initMore(r); initEffects(r); initGlass(r); };
  let on = true;
  const soon = (f: () => void) => { const g = () => { if (on) f(); }; if (!wait) g(); else if ("requestIdleCallback" in window) requestIdleCallback(g, { timeout: 1500 }); else setTimeout(g, 200); };
  soon(() => init(root));
  const mo = new MutationObserver((list) => soon(() => list.forEach((m) => m.addedNodes.forEach((n) => { if (n instanceof HTMLElement && n.isConnected) init(n); }))));
  mo.observe(root, { childList: true, subtree: true });
  return () => { on = false; mo.disconnect(); };
}
