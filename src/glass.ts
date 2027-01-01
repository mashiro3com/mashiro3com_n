// Liquid Glass の縁: 後ろの景色が、レンズのように曲がって見える。Chromium だけ (ほかでは glass.css のぼかしのまま)。
// 角の丸みに合わせた「ずらす量の絵」を作り、SVG のフィルターで backdrop-filter に渡す。
import { each, web } from "./each";
const off = web ? matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)") : undefined!;
const can = web && "chrome" in window && CSS.supports("backdrop-filter", "url(#a)");
const NS = "http://www.w3.org/2000/svg";
let n = 0;

function lens(el: HTMLElement) {
  const id = `lens-${++n}`;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0";
  svg.innerHTML = `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feImage x="0" y="0" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="44" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  document.body.append(svg);
  const map = svg.querySelector("feImage")!;
  let was = "";
  const draw = () => {
    if (!el.isConnected) { svg.remove(); was = ""; return; }
    if (!svg.isConnected) document.body.append(svg);
    const w = el.offsetWidth, h = el.offsetHeight, cs = getComputedStyle(el);
    const plain = off.matches || cs.getPropertyValue("--glass-fx").trim() === "none";
    if (plain) { el.style.removeProperty("--lens"); was = ""; return; }
    if (!w || !h || was === `${w}x${h}`) return;
    was = `${w}x${h}`;
    const r = Math.min(parseFloat(cs.borderRadius) || 0, w / 2, h / 2), edge = Math.min(20, h / 2.5);
    const c = document.createElement("canvas"), W = (c.width = Math.ceil(w / 2)), H = (c.height = Math.ceil(h / 2));
    const g = c.getContext("2d")!, px = g.createImageData(W, H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      // 角の丸い四角の縁までの近さ (k) と、外へ向かう向き (nx, ny)
      const X = x * 2 + 1 - w / 2, Y = y * 2 + 1 - h / 2, qx = Math.abs(X) - (w / 2 - r), qy = Math.abs(Y) - (h / 2 - r);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), d = r - len - Math.min(Math.max(qx, qy), 0);
      const k = Math.max(0, 1 - Math.max(0, d) / edge) ** 2;
      const nx = len ? ox / len : qx > qy ? 1 : 0, ny = len ? oy / len : qx > qy ? 0 : 1;
      px.data[i] = 128 - Math.sign(X) * nx * k * 127;
      px.data[i + 1] = 128 - Math.sign(Y) * ny * k * 127;
      px.data[i + 2] = 128; px.data[i + 3] = 255;
    }
    g.putImageData(px, 0, 0);
    map.setAttribute("width", String(w)); map.setAttribute("height", String(h));
    map.setAttribute("href", c.toDataURL());
    el.style.setProperty("--lens", `blur(5px) url(#${id}) blur(3px) saturate(180%)`);
  };
  new ResizeObserver(draw).observe(el);
  off.addEventListener("change", draw);
  // 見た目を切り替えたとき
  const skin = el.closest("[data-style]");
  if (skin) new MutationObserver(() => { was = ""; draw(); }).observe(skin, { attributes: true, attributeFilter: ["data-style"] });
}
/** 大事な所だけ。増やすと重くなる */
export function initGlass(root: ParentNode = document) { if (can) each(root, ".nav--float .container, .tabbar, .toolbar, .mega__panel, .pop:not(.menu--chibi), .menu__paper, .dd__list", lens); }
