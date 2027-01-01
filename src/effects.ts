// 見せる動き (文字・背景・枠・紹介用の部品)。見た目は styles/effects.css。mount.ts から呼ぶ。
import { each, live } from "./each";
import { setTheme } from "./motion";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** 見えたら 1 回だけ。data-replay="id" のボタンで、もう一度 */
function onSeen(el: HTMLElement, play: () => void, at = 0.3) {
  const o = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { o.disconnect(); play(); } }, { threshold: at });
  o.observe(el);
  el.addEventListener("replay", play);
}
/** クラスを付け直して、CSS の動きを最初から */
const again = (el: HTMLElement) => { el.classList.remove("is-play"); void el.offsetWidth; el.classList.add("is-play"); };
/** 読み上げには元の文を、画面には 1 文字ずつ。行の頭に来てはいけない 。、」 は、前の字とまとめる */
function split(el: HTMLElement, word = el.dataset.by === "word") {
  const text = el.textContent!.trim().replace(/\s+/g, " "), say = document.createElement("span"), show = document.createElement("span");
  say.className = "visually-hidden"; say.textContent = text; show.setAttribute("aria-hidden", "true");
  let n = 0;
  const ch = (s: string) => { const c = document.createElement("span"); c.className = "ch"; c.textContent = s; c.style.setProperty("--i", String(n++)); return c; };
  for (const w of text.match(/\s+|[\u0021-\u024f\uac00-\ud7af]+|[「『（]*[^\s][、。！？」』）・…ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]*/gu) ?? []) {
    if (/^\s/.test(w)) { show.append(" "); continue; }
    const g = document.createElement("span");
    g.className = "wd";
    g.append(...(word ? [ch(w)] : [...w].map(ch)));
    show.append(g);
  }
  el.replaceChildren(say, show);
  return [...show.querySelectorAll<HTMLElement>(".ch")];
}

function typing(el: HTMLElement) {
  const list = (el.dataset.typing || el.textContent!).split("|"), say = document.createElement("span"), show = document.createElement("span");
  say.className = "visually-hidden"; say.textContent = list.join("、"); show.setAttribute("aria-hidden", "true");
  el.classList.add("typing-text"); el.replaceChildren(say, show);
  show.textContent = list[0]!;
  if (calm()) return;
  show.textContent = "";
  let seen = false;
  new IntersectionObserver((l) => (seen = l.at(-1)!.isIntersecting)).observe(el);
  void (async () => {
    for (let i = 0; el.isConnected; i++) {
      const s = [...list[i % list.length]!];
      for (let k = 1; k <= s.length; k++) { while (!seen || document.hidden) { await wait(300); if (!el.isConnected) return; } show.textContent = s.slice(0, k).join(""); await wait(70 + Math.random() * 60); }
      if (list.length < 2) return;
      await wait(1800);
      for (let k = s.length; k >= 0; k--) { show.textContent = s.slice(0, k).join(""); await wait(32); }
      await wait(300);
    }
  })();
}

/** 回って変わる数: <span data-ticker="12840">。data-ticker を書き替えると、そこまで回る */
function ticker(el: HTMLElement) {
  const lang = document.documentElement.lang || "ja", dec = (el.dataset.ticker!.split(".")[1] ?? "").length;
  const text = (v: string) => `${el.dataset.before ?? ""}${Number(v).toLocaleString(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec, numberingSystem: "latn" })}${el.dataset.after ?? ""}`;
  const say = document.createElement("span"), show = document.createElement("span");
  say.className = "visually-hidden"; show.className = "ticker"; show.setAttribute("aria-hidden", "true"); el.replaceChildren(say, show);
  let form = "";
  const draw = (v: string, zero = false) => {
    const t = text(v), f = t.replace(/\d/g, "0");
    say.textContent = t;
    if (f !== form) { form = f; show.innerHTML = ""; [...t].forEach((c, i) => { const s = document.createElement("span"); if (/\d/.test(c)) { s.className = "ticker__d"; s.innerHTML = "<span>0\n1\n2\n3\n4\n5\n6\n7\n8\n9</span>"; (s.firstChild as HTMLElement).style.cssText = `--d:0;--i:${i}`; } else { s.textContent = c; s.style.whiteSpace = "pre"; } show.append(s); }); void show.offsetWidth; }
    const d = [...t].filter((c) => /\d/.test(c));
    show.querySelectorAll<HTMLElement>(".ticker__d > span").forEach((s, i) => s.style.setProperty("--d", zero ? "0" : d[i]!));
  };
  draw(el.dataset.ticker!, !calm());
  let on = calm();
  onSeen(el, () => { on = true; draw(el.dataset.ticker!, true); requestAnimationFrame(() => requestAnimationFrame(() => draw(el.dataset.ticker!))); });
  new MutationObserver(() => draw(el.dataset.ticker!, !on)).observe(el, { attributes: true, attributeFilter: ["data-ticker"] });
}

/** 入れ替わる言葉: <span data-words="はやく|かわいく|たのしく"> */
function words(el: HTMLElement) {
  const list = el.dataset.words!.split("|"), say = document.createElement("span");
  say.className = "visually-hidden"; say.textContent = list.join("、");
  const box = document.createElement("span");
  box.className = "words"; box.setAttribute("aria-hidden", "true");
  box.append(...list.map((w, i) => { const s = document.createElement("span"); s.textContent = w; if (!i) s.className = "is-on"; return s; }));
  el.replaceChildren(say, box);
  const all = [...box.children] as HTMLElement[];
  let at = 0, seen = false;
  const fit = () => { if (all[at]!.offsetWidth) box.style.width = `${all[at]!.offsetWidth}px`; };
  fit(); void document.fonts?.ready.then(fit); new ResizeObserver(fit).observe(all[0]!);
  if (calm()) return;
  new IntersectionObserver((l) => (seen = l.at(-1)!.isIntersecting)).observe(el);
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    if (!seen || document.hidden) return;
    const was = all[at]!;
    at = (at + 1) % all.length;
    all.forEach((x) => x !== was && x.classList.remove("is-off"));
    void box.offsetWidth;
    was.className = "is-off"; all[at]!.className = "is-on";
    fit();
  }, Number(el.dataset.every) || 2400);
}

/** 読む所から濃くなる文: <p class="reading" data-reading> */
function reading(el: HTMLElement) {
  const list = split(el, false), box = el.closest<HTMLElement>(".scrollbox");
  const set = () => {
    const r = el.getBoundingClientRect(), b = box?.getBoundingClientRect(), top = b?.top ?? 0, h = b?.height ?? innerHeight;
    const p = calm() ? 1 : (top + h * 0.82 - r.top) / (r.height + h * 0.3);
    list.forEach((c, i) => c.classList.toggle("is-read", i / list.length < p));
  };
  live(el, box ?? window, "scroll", set);
  set();
}

/** 手で引いたような線 */
function marker(el: HTMLElement) {
  const kind = (el.dataset.marker ||= "highlight"), NS = "http://www.w3.org/2000/svg";
  const draw = () => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w) return;
    const d = kind === "underline" ? [`M2 ${h * 0.95} Q${w * 0.3} ${h * 0.86} ${w * 0.55} ${h * 0.94} T${w - 2} ${h * 0.9}`]
      : kind === "circle" ? [`M${w * 0.62} ${h * 0.02} C${w * 0.15} ${-h * 0.12} ${-w * 0.09} ${h * 0.22} ${-w * 0.03} ${h * 0.6} C${w * 0.04} ${h * 1.14} ${w * 0.98} ${h * 1.18} ${w * 1.04} ${h * 0.55} C${w * 1.08} ${h * 0.05} ${w * 0.6} ${-h * 0.12} ${w * 0.36} ${h * 0.05}`]
      : kind === "strike" ? [`M0 ${h * 0.56} Q${w * 0.5} ${h * 0.47} ${w} ${h * 0.54}`] : [`M${h * 0.2} ${h * 0.56} L${w - h * 0.2} ${h * 0.52}`];
    let svg = el.querySelector(":scope > svg");
    if (!svg) { svg = document.createElementNS(NS, "svg"); svg.setAttribute("aria-hidden", "true"); el.append(svg); }
    svg.setAttribute("stroke-width", String(kind === "highlight" ? h * 0.62 : Math.max(2, h * 0.07)));
    svg.replaceChildren(...d.map((x, i) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", x); p.setAttribute("pathLength", "1"); p.style.setProperty("--i", String(i)); return p; }));
  };
  draw(); new ResizeObserver(draw).observe(el);
  onSeen(el, () => again(el), 0.9);
}

/** お祝いの紙ふぶき。el の所から出る。confetti() だけなら、画面のまん中から */
export function confetti(el?: Element, colors?: string[]) {
  if (calm()) return;
  const host = el?.closest("dialog[open]") ?? document.body, c = host.appendChild(document.createElement("canvas")), g = c.getContext("2d")!, k = Math.min(devicePixelRatio, 2), r = el?.getBoundingClientRect();
  c.className = "confetti"; c.setAttribute("aria-hidden", "true"); c.width = innerWidth * k; c.height = innerHeight * k; g.scale(k, k);
  const probe = getComputedStyle(el ?? document.body).getPropertyValue("--accent-fill").trim(), pal = colors ?? [probe && CSS.supports("color", probe) ? probe : "#f0569a", "#ffb020", "#4cc9f0", "#7bd88f", "#b58cff"];
  const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight * 0.45;
  const bits = [...Array(110)].map((_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 360 + Math.random() * 620; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, w: Math.random() * 9 - 4.5, s: 5 + Math.random() * 6, c: pal[i % pal.length]!, o: i % 4 === 0 }; });
  let was = performance.now(), age = 0;
  const step = (now: number) => {
    const dt = Math.min((now - was) / 1000, 0.04);
    was = now; age += dt;
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.globalAlpha = Math.max(0, Math.min(1, (2.8 - age) * 1.6));
    for (const b of bits) {
      b.vx *= 1 - 1.5 * dt; b.vy = b.vy * (1 - 1.1 * dt) + 1050 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c;
      if (b.o) { g.beginPath(); g.arc(0, 0, b.s / 2, 0, 7); g.fill(); } else { g.scale(1, Math.cos(b.r * 2.4)); g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); }
      g.restore();
    }
    if (age < 2.8 && c.isConnected) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

function ripple(b: HTMLElement) {
  b.addEventListener("pointerdown", (e) => {
    const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)), s = document.createElement("span");
    s.className = "ripple"; s.setAttribute("aria-hidden", "true"); s.style.cssText = `width:${d}px;height:${d}px;left:${x - d / 2}px;top:${y - d / 2}px`;
    b.append(s); s.addEventListener("animationend", () => s.remove()); setTimeout(() => s.remove(), 900);
  });
}

/** 虫めがね: <figure class="lens" data-lens="2"><img></figure> */
function lens(box: HTMLElement) {
  const img = box.querySelector("img")!, z = Number(box.dataset.lens) || 2, g = document.createElement("span");
  g.className = "lens__glass"; g.setAttribute("aria-hidden", "true"); box.append(g);
  const move = (e: PointerEvent) => {
    const r = img.getBoundingClientRect(), b = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = g.offsetWidth / 2;
    if (!g.style.backgroundImage) g.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    g.style.backgroundSize = `${r.width * z}px ${r.height * z}px`; g.style.backgroundPosition = `${s - x * z}px ${s - y * z}px`;
    g.style.left = `${e.clientX - b.left - s}px`; g.style.top = `${e.clientY - b.top - s}px`;
    box.classList.toggle("is-on", x >= 0 && y >= 0 && x <= r.width && y <= r.height);
  };
  box.addEventListener("pointerdown", move); box.addEventListener("pointermove", move);
  for (const t of ["pointerleave", "pointercancel"]) box.addEventListener(t, () => box.classList.remove("is-on"));
}

/** 流れ続ける帯: 切れ目が見えないように、中身を複製する。複製は読み上げない */
function marquee(box: HTMLElement) {
  const row = box.querySelector<HTMLElement>(".marquee__row")!;
  if (calm()) { box.tabIndex = 0; return; }
  const c = row.cloneNode(true) as HTMLElement;
  c.setAttribute("aria-hidden", "true"); c.inert = true; c.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id")); box.append(c);
  // スクロールの速さに合わせて、少し速く流れる
  if (box.hasAttribute("data-scroll-speed")) {
    let y = scrollY, t = 0;
    const rate = (v: number) => box.querySelectorAll(".marquee__row").forEach((r) => r.getAnimations().forEach((a) => (a.playbackRate = v)));
    live(box, window, "scroll", () => { const v = Math.abs(scrollY - y); y = scrollY; rate(1 + Math.min(v / 12, 5)); clearTimeout(t); t = window.setTimeout(() => rate(1), 160); });
  }
}

/** ターミナル: <p data-type="npm run dev"> は打つ、ふつうの <p> はそのまま出る。data-wait = 前に待つミリ秒 */
function term(box: HTMLElement) {
  const list = [...box.querySelectorAll<HTMLElement>("p")];
  list.forEach((p) => { if (p.dataset.type) p.textContent = p.dataset.type; });
  if (calm()) return;
  let run = 0;
  onSeen(box, async () => {
    const me = ++run;
    list.forEach((p) => p.classList.remove("is-on", "is-now"));
    for (const p of list) {
      await wait(Number(p.dataset.wait ?? (p.dataset.type ? 400 : 260)));
      if (me !== run) return;
      p.classList.add("is-on");
      if (!p.dataset.type) continue;
      p.classList.add("is-now");
      for (let k = 0; k <= p.dataset.type.length; k++) { p.textContent = p.dataset.type.slice(0, k); await wait(38); if (me !== run) { p.textContent = p.dataset.type; return; } }
      p.classList.remove("is-now");
    }
  });
}

/** 届いていく知らせ: 中の li を、上に 1 つずつ足す */
function feed(box: HTMLElement) {
  const list = [...box.children] as HTMLElement[];
  if (calm()) return;
  let run = 0;
  list.forEach((li) => (li.hidden = true));
  onSeen(box, async () => {
    const me = ++run;
    list.forEach((li) => { li.hidden = true; li.classList.remove("is-new"); });
    for (const li of list) { if (me !== run) return; box.prepend(li); li.hidden = false; li.classList.add("is-new"); await wait(Number(box.dataset.feed) || 1300); }
  });
}

/** ドック: マウスの近くだけ大きくする */
function dock(box: HTMLElement) {
  const items = [...box.querySelectorAll<HTMLElement>(":scope > :is(a, button)")];
  if (calm()) return;
  let mid: number[] = [];
  box.addEventListener("pointerenter", () => { const l = box.getBoundingClientRect(); mid = items.map((i) => { const r = i.getBoundingClientRect(); return r.left + r.width / 2 - l.left - l.width / 2; }); });
  box.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !mid.length) return;
    const l = box.getBoundingClientRect(), x = e.clientX - l.left - l.width / 2;
    items.forEach((i, k) => i.style.setProperty("--s", String(1 + 0.55 * Math.max(0, Math.cos(Math.min(1, Math.abs(x - mid[k]!) / 130) * Math.PI / 2)) ** 2)));
    setTimeout(() => box.matches(":hover") && box.classList.add("is-near"), 120);
  });
  box.addEventListener("pointerleave", () => { box.classList.remove("is-near"); items.forEach((i) => i.style.removeProperty("--s")); });
}

/** 線の中を光が流れる図: 丸に data-to="行き先の id" (いくつでも、空白で区切る)。data-back なら逆向き */
function flow(box: HTMLElement) {
  const NS = "http://www.w3.org/2000/svg", svg = box.insertBefore(document.createElementNS(NS, "svg"), box.firstChild);
  svg.setAttribute("aria-hidden", "true");
  const draw = () => {
    const b = box.getBoundingClientRect(), out: SVGPathElement[] = [];
    let i = 0;
    box.querySelectorAll<HTMLElement>("[data-to]").forEach((a) => a.dataset.to!.split(" ").forEach((id) => {
      const t = document.getElementById(id);
      if (!t) return;
      const p = a.getBoundingClientRect(), q = t.getBoundingClientRect(), [x1, y1, x2, y2] = [p.left + p.width / 2 - b.left, p.top + p.height / 2 - b.top, q.left + q.width / 2 - b.left, q.top + q.height / 2 - b.top], m = (x1 + x2) / 2;
      for (const on of [false, true]) { const e = document.createElementNS(NS, "path"); e.setAttribute("d", `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`); if (on) { e.setAttribute("class", `is-light${a.hasAttribute("data-back") ? " is-back" : ""}`); e.setAttribute("pathLength", "100"); e.style.setProperty("--i", String(i++)); } out.push(e); }
    }));
    svg.replaceChildren(...out);
  };
  new ResizeObserver(draw).observe(box);
}

/** 明るさの切り替え: 押した所から丸く広がる。対応していないブラウザでは、ふつうに変わる */
function dayNight(b: HTMLElement) {
  const html = document.documentElement, dark = () => html.dataset.theme ? html.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const mark = () => b.setAttribute("aria-pressed", String(dark()));
  mark();
  new MutationObserver(mark).observe(html, { attributes: true, attributeFilter: ["data-theme"] });
  b.addEventListener("click", () => {
    const go = () => setTheme(dark() ? "light" : "dark"), r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (calm() || !("startViewTransition" in document)) return go();
    html.style.setProperty("--tx", `${x}px`); html.style.setProperty("--ty", `${y}px`); html.style.setProperty("--tr", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    html.classList.add("is-theming");
    void (document as Document & { startViewTransition(f: () => void): { finished: Promise<void> } }).startViewTransition(go).finished.finally(() => html.classList.remove("is-theming"));
  });
}

// ---------------------------------------------------------------- 絵を描く背景 (canvas)
interface Pt { x: number; y: number; on: boolean }
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number, p: Pt) => void;
/** 陸地の点 (横 120 × たて 60)。Natural Earth の 110m の地図 (パブリックドメイン) から作った */
const LAND = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgH/wHwAAAAAAAAAAAAAA8Mf/PwALAAAYAAAAAACY9OP/HwAAAATAAQAAAAAYfQP+HwAAQID/LwgAwAPA0x/8BwAwAOz///8B4f///3X8AQD+8+//////wP///z04YAD3//////9/4P//HwwwAMD7//////86AMH/H1wAAETz/////wcCAAD/f/wAAAT5/////wEDAAD+//0BAPr//////w8BAAD4/z8AAPj//////w8AAAD4/z8AAPi/3v///wsAAAD4/x8AALof7v///wkAAAD4/wcAAA7O3///bwAAAAD4/wcAAA7p3///XwQAAADw/wMAAHwA////DwMAAADg/wEAAP4Z////nwAAAACADwEAAP9/7///HwAAAAAADwAAgP//H///DwAAAAAABgIAgP///vj7AwAAAAAAThAAgP//fPB4AQAAAAAAeAAAwP//PXD4EAAAAAAAwAAAwP//D2DgAAAAAAAAgLgAgP//H2CAAAAAAAAAAPwAAP//HwAAIAAAAAAAAPwHAML/DwAQDAAAAAAAAPwHAID/BwBgBwAAAAAAAP4fAID/AwBAFgEAAAAAAP5/AAD/AQBAAA4AAAAAAP7/AAD/AQAAAxwAAAAAAPz/AAD/AQAAAAAAAAAAAPh/AAD/EwAAgAkAAAAAAPB/AAD/GQAA4BsAAAAAAOB/AAD/CAAA8B8AAAAAAOA/AAD+DAAA/D8AAAAAAPAPAAB+AAAA/H8AAAAAAPAPAAB+AAAA/H8AAAAAAPAHAAA8AAAA+H8AAAAAAPADAAAEAAAACDwAAAAAAPgBAAAAAAAAADhAAAAAAHgAAAAAAAAAAABAAAAAADAAAAAAAAAAAAAgAAAAADgAAAAAAAAAAAAQAAAAABgAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
let land: [number, number][] | undefined;
const lands = () => (land ??= (() => { const b = atob(LAND), o: [number, number][] = []; for (let i = 0; i < 7200; i++) if (b.charCodeAt(i >> 3) & (1 << (i & 7))) o.push([(90 - ((i / 120 | 0) + 0.5) * 3) * Math.PI / 180, (((i % 120) + 0.5) * 3 - 180) * Math.PI / 180]); return o; })());
const marks = (el: HTMLElement) => (el.dataset.marks ?? "").split("|").filter(Boolean).map((s) => s.split(",").map((n) => (Number(n) * Math.PI) / 180) as [number, number]);
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

const KINDS: Record<string, (el: HTMLElement) => Draw> = {
  /** ちらちら光るマス目。載せた所が明るくなる */
  tiles() {
    const S = 26, hot = new Map<number, number>(), glow: number[] = [];
    return (g, w, h, t, dt, p) => {
      const nx = Math.ceil(w / S), ny = Math.ceil(h / S);
      if (p.on) hot.set(Math.floor(p.y / S) * nx + Math.floor(p.x / S), 1);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const i = y * nx + x;
        glow[i] ??= Math.random() * 9;
        const near = 1 - Math.min(1, Math.hypot((x / nx - 0.5) * 1.6, (y / ny - 0.5) * 1.6)), v = Math.max(0, Math.sin(t * 0.7 + glow[i]! * 7)) ** 6 * 0.3 * (0.25 + near), k = hot.get(i) ?? 0;
        g.globalAlpha = Math.max(v, k * 0.5); g.beginPath(); g.roundRect(x * S + 2, y * S + 2, S - 4, S - 4, 5); g.fill();
        if (k) { const n = k - dt * 1.3; if (n > 0) hot.set(i, n); else hot.delete(i); }
      }
    };
  },
  /** ただよう粒。マウスをよける */
  particles(el) {
    const n = Number(el.dataset.count) || 70, l = [...Array(n)].map(() => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, a: Math.random() * 7, dx: 0, dy: 0 }));
    return (g, w, h, t, dt, p) => {
      for (const o of l) {
        o.y -= dt * 0.03 * o.z; o.x += Math.sin(t * 0.5 + o.a) * dt * 0.012; if (o.y < -0.03) { o.y = 1.03; o.x = Math.random(); }
        const x = o.x * w, y = o.y * h, ex = x + o.dx - p.x, ey = y + o.dy - p.y, d = Math.hypot(ex, ey), f = p.on && d < 90 && d ? (90 - d) * 5 : 0;
        o.dx += ((f * ex) / (d || 1) - o.dx * 2.2) * dt; o.dy += ((f * ey) / (d || 1) - o.dy * 2.2) * dt;
        g.globalAlpha = (0.25 + 0.5 * o.z) * (0.6 + 0.4 * Math.sin(t * 1.4 + o.a * 3)); disc(g, x + o.dx, y + o.dy, 1 + o.z * 2.4);
      }
    };
  },
  /** 点でできた地球。引くと回る */
  globe(el) {
    let a = Number(el.dataset.lon ?? 138) * -Math.PI / 180, v = 0, drag = false, x0 = 0;
    const m = marks(el), tilt = 0.38;
    el.addEventListener("pointerdown", (e) => { drag = true; x0 = e.clientX; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", (e) => { if (drag) { v = (e.clientX - x0) * 0.35; a += (e.clientX - x0) * 0.008; x0 = e.clientX; el.dispatchEvent(new Event("fx-draw")); } });
    for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, () => (drag = false));
    return (g, w, h, t, dt) => {
      if (!drag) { v += ((calm() ? 0 : 0.16) - v) * Math.min(1, dt * 1.6); a += v * dt; }
      const R = Math.min(w, h) * 0.46, at = (la: number, lo: number): [number, number, number] => { const x = Math.cos(la) * Math.sin(lo + a), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo + a); return [x, y0 * Math.cos(tilt) - z0 * Math.sin(tilt), y0 * Math.sin(tilt) + z0 * Math.cos(tilt)]; };
      const s = g.createRadialGradient(w / 2 - R * 0.3, h / 2 - R * 0.4, R * 0.1, w / 2, h / 2, R); s.addColorStop(0, g.fillStyle as string); s.addColorStop(1, "transparent");
      const ink = g.fillStyle; g.globalAlpha = 0.16; g.fillStyle = s; disc(g, w / 2, h / 2, R); g.fillStyle = ink; g.globalAlpha = 0.07; disc(g, w / 2, h / 2, R);
      for (const [la, lo] of lands()) { if (Math.abs(la) > 1.05 && ((lo * 60) | 0) % 2) continue; const [x, y, z] = at(la, lo); if (z < 0) continue; g.globalAlpha = 0.18 + z * 0.62; disc(g, w / 2 + x * R, h / 2 - y * R, Math.max(0.5, R * 0.0105 * (0.5 + z * 0.5))); }
      m.forEach(([la, lo], i) => { const [x, y, z] = at(la, lo); if (z < 0.05) return; const q = (t * 0.6 + i * 0.37) % 1, X = w / 2 + x * R, Y = h / 2 - y * R; g.globalAlpha = (1 - q) * 0.5 * z; disc(g, X, Y, R * (0.02 + q * 0.09)); g.globalAlpha = 1; disc(g, X, Y, R * 0.022); });
    };
  },
  /** 点の世界地図。data-marks="35.6,139.7|48.8,2.3" の所が光る */
  map(el) {
    const m = marks(el), top = 1.35, low = -0.98;
    return (g, w, h, t) => {
      const X = (lo: number) => (lo / (2 * Math.PI) + 0.5) * w, Y = (la: number) => ((top - la) / (top - low)) * h, r = Math.max(0.8, w / 120 * 0.34);
      for (const [la, lo] of lands()) { g.globalAlpha = 0.34; disc(g, X(lo), Y(la), r); }
      m.forEach(([la, lo], i) => { const q = (t * 0.55 + i * 0.29) % 1; g.globalAlpha = (1 - q) * 0.5; disc(g, X(lo), Y(la), r * (1.6 + q * 7)); g.globalAlpha = 1; disc(g, X(lo), Y(la), r * 1.8); });
    };
  },
};
/** <div data-fx="tiles | particles | globe | map">。見えている間だけ動く */
function fx(el: HTMLElement) {
  const make = KINDS[el.dataset.fx!];
  if (!make) return;
  const c = el.insertBefore(document.createElement("canvas"), el.firstChild), g = c.getContext("2d")!, draw = make(el), p: Pt = { x: 0, y: 0, on: false };
  c.className = "fx"; c.setAttribute("aria-hidden", "true");
  let w = 0, h = 0, was = 0, t = 4, run = false, id = 0;
  const paint = (dt: number) => { if (!w) return; g.clearRect(0, 0, w, h); g.fillStyle = getComputedStyle(c).color; draw(g, w, h, t, dt, p); g.globalAlpha = 1; };
  const tick = (now: number) => { if (!run) return; id = requestAnimationFrame(tick); const dt = (now - was) / 1000; if (dt < 0.015) return; was = now; t += Math.min(dt, 0.05); if (!document.hidden) paint(Math.min(dt, 0.05)); };
  new ResizeObserver(() => { const k = Math.min(devicePixelRatio, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * k; c.height = h * k; g.setTransform(k, 0, 0, k, 0, 0); paint(0); }).observe(c);
  new IntersectionObserver((l) => { cancelAnimationFrame(id); run = l.at(-1)!.isIntersecting && !calm(); if (run) { was = performance.now(); id = requestAnimationFrame(tick); } else paint(0); }).observe(c);
  // 動かないときも、色を変えたら描き直す
  new MutationObserver(() => { if (!run) paint(0); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent"] });
  el.addEventListener("fx-draw", () => { if (!run) paint(0); });
  el.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); [p.x, p.y, p.on] = [e.clientX - r.left, e.clientY - r.top, true]; });
  el.addEventListener("pointerleave", () => (p.on = false));
}

export function initEffects(root: ParentNode = document) {
  each(root, "[data-text]", (el) => { split(el); if (!calm()) onSeen(el, () => again(el)); });
  each(root, "[data-typing]", typing);
  each(root, "[data-ticker]", ticker);
  each(root, "[data-words]", words);
  each(root, "[data-reading]", reading);
  each(root, ".marker", marker);
  each(root, "[data-confetti]", (b) => b.addEventListener("click", () => confetti(b)));
  if (!calm()) each(root, "[data-ripple]", ripple);
  each(root, "[data-lens]", lens);
  each(root, ".marquee", marquee);
  each(root, ".term", term);
  each(root, "[data-feed]", feed);
  each(root, ".dock", dock);
  each(root, ".flow", flow);
  each(root, "[data-daynight]", dayNight);
  each(root, "[data-fx]", fx);
  // 動画の入ったシートは、閉じたら止める
  each<HTMLDialogElement>(root, "dialog.sheet--video", (d) => d.addEventListener("close", () => d.querySelectorAll("video").forEach((v) => v.pause())));
  each(root, "[data-replay]", (b) => b.addEventListener("click", () => b.dataset.replay!.split(" ").forEach((id) => { const el = document.getElementById(id); if (el) [el, ...el.querySelectorAll("*")].forEach((x) => x.dispatchEvent(new CustomEvent("replay"))); })));
}
