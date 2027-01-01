// 組み合わせた部品の動き (日付・時刻・表・シートなど)。見た目は styles/more.css。mount.ts から呼ぶ。
import { each, live } from "./each";
import { isRtl, place, toast } from "./ui";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const emit = (el: Element, type: string, detail?: unknown) => el.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));
const half = (s: string) => s.replace(/[０-９：／．－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
const two = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** 中のボタンを ← → で移る。Tab で入るのは 1 つだけ */
function roving(box: HTMLElement, sel: string) {
  const list = () => [...box.querySelectorAll<HTMLElement>(sel)];
  list().forEach((b, i) => (b.tabIndex = i ? -1 : 0));
  box.addEventListener("keydown", (e) => {
    const l = list(), i = l.indexOf(e.target as HTMLElement), d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (i < 0 || !d) return;
    e.preventDefault();
    const to = l[(i + (isRtl(box) ? -d : d) + l.length) % l.length]!;
    l.forEach((b) => (b.tabIndex = b === to ? 0 : -1));
    to.focus();
  });
}

/** メニューバー: 1 つ開いたら、載せるだけで隣が開く。← → でも移る */
function menubar(bar: HTMLElement) {
  const tops = [...bar.querySelectorAll<HTMLElement>("[data-pop]")], menu = (b: HTMLElement) => document.getElementById(b.dataset.pop!);
  const opened = () => tops.findIndex((b) => menu(b)?.matches(":popover-open"));
  const go = (i: number, open: boolean) => {
    const b = tops[(i + tops.length) % tops.length]!;
    tops.forEach((x) => (x.tabIndex = x === b ? 0 : -1));
    if (!open) b.focus(); else if (!menu(b)?.matches(":popover-open")) b.click();
  };
  tops.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    const side = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; return isRtl(bar) ? -d : d; };
    b.addEventListener("pointerenter", (e) => { const o = opened(); if (e.pointerType === "mouse" && o >= 0 && o !== i) go(i, true); });
    b.addEventListener("keydown", (e) => { const d = side(e); if (d) { e.preventDefault(); go(i + d, false); } else if (e.key === "ArrowDown") { e.preventDefault(); go(i, true); } });
    menu(b)?.addEventListener("keydown", (e) => { const d = side(e); if (d && !e.defaultPrevented) { e.preventDefault(); go(i + d, true); } });
  });
}

/** 入力欄 + ポップオーバーの中のカレンダー (data-date) か時刻 (data-clock)。打っても、選んでも入る */
function picker(f: HTMLElement) {
  const input = f.querySelector<HTMLInputElement>("input")!, body = f.querySelector<HTMLElement>("[data-cal], [data-time]")!, pop = body.closest<HTMLElement>("[popover]"), err = f.querySelector<HTMLElement>(".field__err");
  const day = body.hasAttribute("data-cal"), hint = err?.textContent ?? "";
  const read = (s: string) => {
    const m = half(s).trim();
    if (!day) { const t = /^(\d{1,2})\D(\d{1,2})\D*$/.exec(m) ?? /^(\d{1,2})(\d{2})$/.exec(m); return t && +t[1]! < 24 && +t[2]! < 60 ? `${two(+t[1]!)}:${t[2]!.padStart(2, "0")}` : undefined; }
    const t = /^(?:(\d{4})\D+)?(\d{1,2})\D+(\d{1,2})\D*$/.exec(m) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(m);
    if (!t) return;
    const y = +(t[1] ?? new Date().getFullYear()), d = new Date(y, +t[2]! - 1, +t[3]!), v = `${y}-${two(+t[2]!)}-${two(+t[3]!)}`;
    return d.getMonth() === +t[2]! - 1 && d.getDate() === +t[3]! && v >= (body.dataset.min ?? "") && v <= (body.dataset.max ?? "9999") ? v : undefined;
  };
  const show = (v: string) => (input.value = day ? v.replaceAll("-", "/") : v);
  const ok = (good: boolean) => { if (good) input.removeAttribute("aria-invalid"); else input.setAttribute("aria-invalid", "true"); if (err) { err.hidden = good; err.textContent = hint || (day ? "2027/01/15 の形で入れてください" : "09:30 の形で入れてください"); } };
  if (err) err.hidden = true;
  body.addEventListener("change", (e) => {
    if (!(e instanceof CustomEvent)) return;
    show(e.detail as string); ok(true);
    if (day) { pop?.hidePopover(); input.focus(); }
  });
  input.addEventListener("change", (e) => {
    e.stopPropagation();
    const v = read(input.value);
    ok(!!v || !input.value.trim());
    if (!v) return;
    show(v); emit(body, "set", v); emit(f, "change", v);
  });
  pop?.addEventListener("toggle", (e) => { if ((e as ToggleEvent).newState === "open") (body.querySelector<HTMLElement>('[aria-pressed="true"]') ?? body.querySelector<HTMLElement>("[tabindex], button"))?.focus({ preventScroll: true }); });
}

/** 時刻: 回して選ぶ 2 つの列。<div class="wheels" data-time="09:30" data-step="5">。選ぶと change が出る (detail = 09:30) */
function wheels(el: HTMLElement) {
  const ROW = 40, step = Number(el.dataset.step) || 1, now = (el.dataset.time || "12:00").split(":").map(Number) as [number, number];
  const cols = [[...Array(24).keys()], [...Array(Math.ceil(60 / step)).keys()].map((i) => i * step)], names = [el.dataset.hour ?? "時", el.dataset.minute ?? "分"];
  el.innerHTML = cols.map((c, k) => `<div class="wheel" role="spinbutton" tabindex="0" aria-label="${names[k]}" aria-valuemin="0" aria-valuemax="${c.at(-1)}">${c.map((v) => `<span aria-hidden="true">${two(v)}</span>`).join("")}</div>`).join('<b aria-hidden="true">:</b>');
  const list = [...el.querySelectorAll<HTMLElement>(".wheel")], sel = cols.map((c, k) => c.reduce((a, v, i) => (Math.abs(v - now[k]!) < Math.abs(c[a]! - now[k]!) ? i : a), 0));
  const text = () => sel.map((i, k) => two(cols[k]![i]!)).join(":");
  list.forEach((w, k) => {
    const rows = [...w.children] as HTMLElement[];
    let timer = 0;
    const paint = () => {
      const at = w.scrollTop / ROW;
      rows.forEach((r, i) => { const d = i - at; if (Math.abs(d) < 4) { r.style.transform = `perspective(400px) rotateX(${clamp(-d * 20, -75, 75)}deg)`; r.style.opacity = String(Math.max(0.15, 1 - Math.abs(d) * 0.34)); } });
    };
    const mark = () => { w.setAttribute("aria-valuenow", String(cols[k]![sel[k]!])); w.setAttribute("aria-valuetext", two(cols[k]![sel[k]!]!) + names[k]); };
    const go = (i: number, smooth = true) => w.scrollTo({ top: clamp(i, 0, rows.length - 1) * ROW, behavior: smooth && !calm() ? "smooth" : "instant" });
    const settle = () => { const i = clamp(Math.round(w.scrollTop / ROW), 0, rows.length - 1); if (!w.offsetHeight || i === sel[k]) return; sel[k] = i; mark(); el.dataset.time = text(); emit(el, "change", text()); };
    w.addEventListener("scroll", () => { paint(); clearTimeout(timer); timer = window.setTimeout(settle, 110); }, { passive: true });
    w.addEventListener("click", (e) => { const i = rows.indexOf(e.target as HTMLElement); if (i >= 0) go(i); });
    w.addEventListener("keydown", (e) => { const d = ({ ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); go(Math.round(w.scrollTop / ROW) + d, false); } });
    // 隠れている間は動かせないので、見えた時に合わせる
    new ResizeObserver(() => { if (w.offsetHeight) { go(sel[k]!, false); paint(); } }).observe(w);
    mark();
    el.addEventListener("set", (e) => { const v = Number((e as CustomEvent<string>).detail.split(":")[k]), i = cols[k]!.reduce((a, x, n) => (Math.abs(x - v) < Math.abs(cols[k]![a]! - v) ? n : a), 0); sel[k] = i; mark(); el.dataset.time = text(); go(i, false); });
  });
  el.dataset.time = text();
}

/** 下から出るシート: つまみを引くと、広がる・閉じる。data-detents があれば、半分と全部の 2 段 */
function bottomSheet(d: HTMLDialogElement) {
  const steps = d.hasAttribute("data-detents"), grab = d.querySelector<HTMLElement>(".sheet__grab");
  let y0 = 0, h0 = 0, t0 = 0, dy = 0, on = false, moved = false;
  const head = (d.querySelector<HTMLElement>(".sheet__head") ?? grab)!;
  const large = (v: boolean) => { d.classList.toggle("is-large", v); grab?.setAttribute("aria-expanded", String(v)); };
  const start = (e: PointerEvent) => {
    if (e.button || (e.target as Element).closest("button:not(.sheet__grab), a, input")) return;
    [y0, h0, t0, dy, on, moved] = [e.clientY, d.offsetHeight, e.timeStamp, 0, true, false];
  };
  const move = (e: PointerEvent) => {
    if (!on) return;
    dy = e.clientY - y0;
    if (!moved && Math.abs(dy) < 4) return;
    if (!moved) { moved = true; d.setPointerCapture(e.pointerId); d.style.transition = "none"; }
    const up = steps && !d.classList.contains("is-large") && dy < 0;
    d.style.height = up ? `${Math.min(h0 - dy, innerHeight - 24)}px` : "";
    d.style.transform = dy > 0 ? `translateY(${dy}px)` : up ? "" : `translateY(${-Math.sqrt(-dy) * 2}px)`;
  };
  const end = (e: PointerEvent) => {
    if (!on) return;
    on = false;
    if (!moved) return;
    const v = dy / Math.max(1, e.timeStamp - t0), far = dy > Math.min(140, h0 * 0.35);
    void d.offsetHeight;
    d.style.transition = d.style.transform = d.style.height = "";
    if (dy > 0 && (far || v > 0.5)) { if (steps && d.classList.contains("is-large") && dy < h0 * 0.5) large(false); else d.close(); }
    else if (steps && (dy < -60 || v < -0.4)) large(true);
  };
  head.addEventListener("pointerdown", start);
  // つまみは細いので、速く引くとすぐ外れる。動きは、シート全体で追う
  d.addEventListener("pointermove", move);
  d.addEventListener("pointerup", end);
  d.addEventListener("pointercancel", end);
  // 引いた後のクリックで、外を押したと見なされて閉じないように
  d.addEventListener("click", (e) => { if (moved) { moved = false; e.stopImmediatePropagation(); } }, true);
  grab?.addEventListener("click", () => { if (steps) large(!d.classList.contains("is-large")); else d.close(); });
  d.addEventListener("close", () => large(false));
}

/** 入力の確かめ: <form data-check>。文は data-need (空のとき) と data-msg (形がちがうとき) */
function check(f: HTMLFormElement) {
  f.noValidate = true;
  const list = () => [...f.querySelectorAll<HTMLInputElement>(".field :is(input, textarea, select)")];
  const show = (el: HTMLInputElement) => {
    const err = el.closest(".field")!.querySelector<HTMLElement>(".field__err"), bad = !el.validity.valid;
    if (bad) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    if (err) { err.textContent = bad ? ((el.validity.valueMissing ? el.dataset.need : el.dataset.msg) ?? el.validationMessage) : ""; err.id ||= `err-${Math.random().toString(36).slice(2, 8)}`; if (bad) el.setAttribute("aria-describedby", err.id); else el.removeAttribute("aria-describedby"); }
    return !bad;
  };
  // 書き終えてから知らせる。直している間は、直った瞬間に消す
  f.addEventListener("focusout", (e) => { const el = e.target as HTMLInputElement; if (list().includes(el) && el.value) show(el); });
  f.addEventListener("input", (e) => { const el = e.target as HTMLInputElement; if (el.getAttribute("aria-invalid")) show(el); });
  f.addEventListener("submit", (e) => {
    const bad = list().filter((el) => !show(el));
    if (bad.length || !f.hasAttribute("action")) e.preventDefault();
    if (bad.length) { bad[0]!.focus(); return; }
    emit(f, "valid", Object.fromEntries(new FormData(f)));
    if (f.dataset.ok) toast(f.dataset.ok, { tone: "ok" });
  });
}

/** 絞り込み・並べ替え・選択・ページ送りの付いた表: <div class="dtable" data-dtable data-size="5"> */
function dtable(box: HTMLElement) {
  const body = box.querySelector("table")!.tBodies[0]!, q = box.querySelector<HTMLInputElement>("input[type=search]"), size = Number(box.dataset.size) || 10;
  const count = box.querySelector<HTMLElement>("[data-count]"), pages = box.querySelector<HTMLElement>(".pages"), bar = box.querySelector<HTMLElement>(".dtable__bar"), picked = box.querySelector<HTMLElement>("[data-picked]"), none = box.querySelector<HTMLElement>(".dtable__none");
  const all = box.querySelector<HTMLInputElement>("thead input[type=checkbox]"), box1 = (r: HTMLTableRowElement) => r.querySelector<HTMLInputElement>("input[type=checkbox]");
  const gone = new Set<HTMLTableRowElement>(), say = (t: string, v: Record<string, number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k]));
  const textCount = count?.dataset.count || "{n} 件中 {a}–{b}", textPicked = picked?.dataset.picked || "{n} 件を選びました", empty = box.querySelector<HTMLElement>(".tablebox")!;
  let page = 0;
  const hits = () => { const w = (q?.value ?? "").trim().toLowerCase().split(/\s+/); return [...body.rows].filter((r) => !gone.has(r) && w.every((x) => r.textContent!.toLowerCase().includes(x))); };
  const draw = () => {
    const h = hits(), n = Math.max(1, Math.ceil(h.length / size));
    page = clamp(page, 0, n - 1);
    const on = new Set(h.slice(page * size, (page + 1) * size));
    [...body.rows].forEach((r) => (r.hidden = !on.has(r)));
    if (none) none.hidden = h.length > 0;
    empty.hidden = !!none && !h.length;
    if (count) count.textContent = h.length ? say(textCount, { n: h.length, a: page * size + 1, b: page * size + on.size }) : "";
    if (pages) {
      const back = pages.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.to : undefined;
      pages.replaceChildren(...[...Array(n).keys()].map((i) => { const b = Object.assign(document.createElement("button"), { type: "button", textContent: String(i + 1) }); b.dataset.to = String(i); if (i === page) b.setAttribute("aria-current", "page"); return b; }));
      pages.hidden = n < 2;
      if (back) pages.querySelector<HTMLElement>(`[data-to="${back}"]`)?.focus();
    }
    const sel = [...body.rows].filter((r) => !gone.has(r) && box1(r)?.checked), here = [...on];
    if (bar) bar.classList.toggle("is-on", sel.length > 0);
    if (bar) bar.inert = !sel.length;
    if (picked) picked.textContent = say(textPicked, { n: sel.length });
    if (all) { const k = here.filter((r) => box1(r)?.checked).length; all.checked = !!k && k === here.length; all.indeterminate = !!k && k < here.length; }
    return sel;
  };
  q?.addEventListener("input", () => { page = 0; draw(); });
  box.addEventListener("change", (e) => { if (e.target === all) [...body.rows].forEach((r) => { const b = box1(r); if (!r.hidden && b) b.checked = all!.checked; }); if ((e.target as Element).matches("[type=checkbox]")) { const s = draw(); emit(box, "select", s); } });
  box.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.to) { page = Number(b.dataset.to); draw(); }
    else if (b.closest("th")) { page = 0; draw(); }
    else if (b.dataset.act === "clear") { body.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach((x) => (x.checked = false)); draw(); }
    else if (b.dataset.act === "remove") {
      const s = draw();
      s.forEach((r) => { gone.add(r); box1(r)!.checked = false; });
      draw();
      emit(box, "remove", s);
      toast(say(b.dataset.done ?? "{n} 件を消しました", { n: s.length }), { action: { label: b.dataset.undo ?? "元に戻す", onClick: () => { s.forEach((r) => gone.delete(r)); draw(); emit(box, "undo", s); } } });
    }
  });
  draw();
}

/** 載せると出るカード: <a data-hover="id">。指では出ないので、リンク先でも同じことが分かるようにする */
function hoverCard(a: HTMLElement) {
  const p = document.getElementById(a.dataset.hover!);
  if (!p) return;
  p.popover = "manual";
  let t = 0;
  const open = (ms: number) => { clearTimeout(t); t = window.setTimeout(() => { if (p.matches(":popover-open")) return; p.showPopover(); const r = a.getBoundingClientRect(); place(p, r.left, r.bottom + 8, r.top - 8); }, ms); };
  const close = () => { clearTimeout(t); t = window.setTimeout(() => p.matches(":popover-open") && p.hidePopover(), 180); };
  a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") open(350); });
  a.addEventListener("focus", () => { if (a.matches(":focus-visible")) open(0); });
  p.addEventListener("pointerenter", () => clearTimeout(t));
  for (const el of [a, p]) el.addEventListener("pointerleave", close);
  a.addEventListener("blur", close);
  a.addEventListener("keydown", (e) => { if (e.key === "Escape" && p.matches(":popover-open")) { clearTimeout(t); p.hidePopover(); } });
  live(a, window, "scroll", () => { if (p.matches(":popover-open")) p.hidePopover(); }, true);
}

/** 大きなメニュー: <nav class="mega"><button aria-controls="id"> と <div class="mega__panel" id hidden> */
function mega(nav: HTMLElement) {
  const btns = [...nav.querySelectorAll<HTMLElement>("button[aria-controls]")], panel = (b: HTMLElement) => document.getElementById(b.getAttribute("aria-controls")!)!;
  let t = 0, cur: HTMLElement | null = null, byHover = 0;
  const show = (b: HTMLElement | null) => {
    clearTimeout(t);
    if (b === cur) return;
    const i = b ? btns.indexOf(b) : 0, was = cur ? btns.indexOf(cur) : i;
    nav.classList.toggle("is-swap", !!b && !!cur);
    nav.style.setProperty("--dir", String(Math.sign(i - was)));
    btns.forEach((x) => { x.setAttribute("aria-expanded", String(x === b)); panel(x).hidden = x !== b; });
    cur = b;
    if (!b) return;
    // 画面の端からはみ出すときは、中へ寄せる
    const p = panel(b); p.style.marginInlineStart = "";
    const r = nav.getBoundingClientRect(), w = p.offsetWidth, over = isRtl(nav) ? 12 - r.right + w : r.left + w - document.documentElement.clientWidth + 12; // 開く動きの途中なので、板の位置は測らない
    if (over > 0) p.style.marginInlineStart = `${-over}px`;
  };
  btns.forEach((b) => {
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { clearTimeout(t); t = window.setTimeout(() => { if (cur !== b) byHover = performance.now(); show(b); }, cur ? 60 : 120); } });
    // 載せて開いた直後に押しても、閉じない
    b.addEventListener("click", () => show(cur === b && performance.now() - byHover > 500 ? null : b));
  });
  nav.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(t); t = window.setTimeout(() => show(null), 250); } });
  nav.addEventListener("pointerenter", () => clearTimeout(t));
  nav.addEventListener("keydown", (e) => { if (e.key === "Escape" && cur) { const b = cur; show(null); b.focus(); } });
  nav.addEventListener("focusout", (e) => { if (e.relatedTarget && !nav.contains(e.relatedTarget as Node)) show(null); });
  live(nav, document, "pointerdown", (e) => { if (cur && !nav.contains(e.target as Node)) show(null); });
}

/** 幅を変えられる 2 つの面: <div class="panes" data-panes><div/><div role="separator" tabindex="0"/><div/></div> */
function panes(box: HTMLElement) {
  const bar = box.querySelector<HTMLElement>(":scope > [role=separator]")!, y = box.dataset.panes === "y", min = Number(bar.getAttribute("aria-valuemin") ?? 20), max = Number(bar.getAttribute("aria-valuemax") ?? 80), first = Number(bar.getAttribute("aria-valuenow") ?? 50);
  bar.setAttribute("aria-orientation", y ? "horizontal" : "vertical");
  const set = (v: number) => { const n = Math.round(clamp(v, min, max) * 10) / 10; box.style.setProperty("--a", `${n}%`); bar.setAttribute("aria-valuenow", String(Math.round(n))); return n; };
  bar.addEventListener("pointerdown", (e) => { bar.setPointerCapture(e.pointerId); box.classList.add("is-drag"); });
  bar.addEventListener("pointermove", (e) => {
    if (!bar.hasPointerCapture(e.pointerId)) return;
    const r = box.getBoundingClientRect(), f = y ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    set((!y && isRtl(box) ? 1 - f : f) * 100);
  });
  for (const t of ["pointerup", "pointercancel"]) bar.addEventListener(t, () => { if (box.classList.contains("is-drag")) { box.classList.remove("is-drag"); emit(box, "change", Number(bar.getAttribute("aria-valuenow"))); } });
  bar.addEventListener("dblclick", () => emit(box, "change", set(first)));
  bar.addEventListener("keydown", (e) => {
    const s = isRtl(box) ? -5 : 5, d = (y ? { ArrowDown: 5, ArrowUp: -5 } : { ArrowRight: s, ArrowLeft: -s } as Record<string, number>)[e.key as "ArrowDown"], v = e.key === "Home" ? min : e.key === "End" ? max : d ? Number(bar.getAttribute("aria-valuenow")) + d : undefined;
    if (v !== undefined) { e.preventDefault(); emit(box, "change", set(v)); }
  });
  set(first);
}

/** 横に引くと操作が出る行: <li class="swipe"><div class="swipe__acts"><button/></div><div class="item"/></li>。いっぱいに引くと、最後の操作 */
let openRow: (() => void) | undefined;
function swipe(row: HTMLElement) {
  const acts = row.querySelector<HTMLElement>(".swipe__acts")!, face = acts.nextElementSibling as HTMLElement, side = () => (isRtl(row) ? 1 : -1);
  let x0 = 0, y0 = 0, base = 0, x = 0, on = false, mine = false;
  const put = (v: number, still = false) => { x = v; face.style.transition = still ? "none" : ""; face.style.transform = v ? `translateX(${v * side()}px)` : ""; row.style.setProperty("--open", `${Math.max(v, 0)}px`); };
  const close = () => { put(0); row.classList.remove("is-open", "is-full"); if (openRow === close) openRow = undefined; };
  const open = () => { if (openRow !== close) openRow?.(); openRow = close; row.classList.add("is-open"); put(acts.scrollWidth); };
  face.addEventListener("pointerdown", (e) => { if (e.button) return; [x0, y0, base, on, mine] = [e.clientX, e.clientY, x, true, false]; if (openRow !== close) openRow?.(); });
  face.addEventListener("pointermove", (e) => {
    if (!on) return;
    const dx = (e.clientX - x0) * side(), dy = e.clientY - y0;
    if (!mine) { if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { on = false; return; } if (Math.abs(dx) < 8) return; mine = true; face.setPointerCapture(e.pointerId); }
    const v = base + dx, w = row.clientWidth;
    put(v < 0 ? -Math.sqrt(-v) * 1.5 : v, true);
    row.classList.toggle("is-full", v > w * 0.6);
  });
  const end = () => {
    if (!on) return;
    on = false;
    if (!mine) { if (base) close(); return; }
    if (row.classList.contains("is-full")) { put(row.clientWidth); const b = acts.querySelector<HTMLElement>("button:last-child")!; setTimeout(() => { b.click(); close(); }, calm() ? 0 : 200); }
    else if (x > acts.scrollWidth * (base ? 0.8 : 0.4)) open(); else close();
  };
  face.addEventListener("pointerup", end); face.addEventListener("pointercancel", () => { on = false; close(); });
  // 引いた後に、行のボタンが押されないように
  row.addEventListener("click", (e) => { if (mine && face.contains(e.target as Node)) { e.preventDefault(); e.stopPropagation(); mine = false; } else if (acts.contains(e.target as Node)) close(); }, true);
  // キーボードでは、Tab で操作に入ると開く
  acts.addEventListener("focusin", () => { if ((document.activeElement as HTMLElement).matches(":focus-visible")) open(); });
  acts.addEventListener("focusout", (e) => { if (!acts.contains(e.relatedTarget as Node)) close(); });
  live(row, document, "pointerdown", (e) => { if (openRow === close && !row.contains(e.target as Node)) close(); });
}

/** 中を開ける一覧。← で閉じる、→ で開く */
function tree(t: HTMLElement) {
  const all = () => [...t.querySelectorAll<HTMLElement>("[role=treeitem]")].filter((x) => !x.parentElement!.closest('[aria-expanded="false"]'));
  const focus = (x?: HTMLElement | null) => { if (!x) return; t.querySelectorAll<HTMLElement>("[role=treeitem]").forEach((i) => (i.tabIndex = i === x ? 0 : -1)); x.focus({ preventScroll: true }); x.scrollIntoView({ block: "nearest" }); };
  const fold = (x: HTMLElement, v: boolean) => { if (x.hasAttribute("aria-expanded")) x.setAttribute("aria-expanded", String(v)); };
  const pick = (x: HTMLElement) => { t.querySelectorAll("[aria-selected]").forEach((i) => i.setAttribute("aria-selected", "false")); x.setAttribute("aria-selected", "true"); emit(t, "change", x.dataset.value ?? x.querySelector("span")!.textContent!.trim()); };
  all().forEach((x, i) => (x.tabIndex = i ? -1 : 0));
  t.addEventListener("click", (e) => { const x = (e.target as Element).closest<HTMLElement>("[role=treeitem]"); if (!x) return; focus(x); fold(x, x.getAttribute("aria-expanded") !== "true"); pick(x); });
  t.addEventListener("keydown", (e) => {
    const l = all(), x = (e.target as Element).closest<HTMLElement>("[role=treeitem]")!, i = l.indexOf(x), ex = x.getAttribute("aria-expanded"), k = isRtl(t) ? ({ ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" } as Record<string, string>)[e.key] ?? e.key : e.key;
    if (k === "ArrowDown") focus(l[i + 1]); else if (k === "ArrowUp") focus(l[i - 1]); else if (k === "Home") focus(l[0]); else if (k === "End") focus(l.at(-1));
    else if (k === "ArrowRight") { if (ex === "false") fold(x, true); else if (ex === "true") focus(x.querySelector<HTMLElement>("[role=treeitem]")); }
    else if (k === "ArrowLeft") { if (ex === "true") fold(x, false); else focus(x.parentElement!.closest<HTMLElement>("[role=treeitem]")); }
    else if (k === "Enter" || k === " ") pick(x); else return;
    e.preventDefault(); e.stopPropagation();
  });
}

/** タグの入力: Enter か 、 で 1 つになる。空で Backspace を押すと、最後の 1 つを消す */
function tokens(box: HTMLElement) {
  const input = box.querySelector<HTMLInputElement>("input:not([type=hidden])")!, hidden = box.querySelector<HTMLInputElement>("input[type=hidden]"), X = '<svg class="icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const list = () => [...box.querySelectorAll<HTMLElement>(".chip:not([hidden])")], name = (c: HTMLElement) => c.textContent!.trim();
  const done = () => { const v = list().map(name); if (hidden) hidden.value = v.join(","); emit(box, "change", v); };
  const add = (s: string) => {
    const v = s.trim();
    if (!v || list().some((c) => name(c) === v)) return;
    const c = document.createElement("span"), b = Object.assign(document.createElement("button"), { type: "button", innerHTML: X });
    c.className = "chip is-new"; c.textContent = v;
    b.setAttribute("aria-label", `${v}${box.dataset.remove ?? " を消す"}`);
    c.append(b); input.before(c);
  };
  const flush = () => { const v = input.value.split(/[,、，\n]/); input.value = ""; v.forEach(add); done(); };
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" && input.value.trim()) { e.preventDefault(); flush(); }
    else if (e.key === "Backspace" && !input.value) { const c = list().at(-1); if (c) { e.preventDefault(); if (c.classList.contains("is-aim")) { c.hidden = true; done(); } else c.classList.add("is-aim"); } }
    else list().forEach((c) => c.classList.remove("is-aim"));
  });
  input.addEventListener("input", (e) => { if (!(e as InputEvent).isComposing && /[,、，]/.test(input.value)) flush(); });
  input.addEventListener("compositionend", () => setTimeout(() => { if (/[,、，]/.test(input.value)) flush(); }));
  input.addEventListener("blur", () => { list().forEach((c) => c.classList.remove("is-aim")); if (input.value.trim()) flush(); });
  input.addEventListener("change", (e) => e.stopPropagation());
  box.addEventListener("click", (e) => { const b = (e.target as Element).closest("button"); if (b) { b.closest<HTMLElement>(".chip")!.hidden = true; done(); } input.focus(); });
}

/** 範囲: つまみ 2 つ。<div class="range" data-range><i></i><input type="range" /><input type="range" /></div> */
function range(r: HTMLElement) {
  const [a, b] = [...r.querySelectorAll<HTMLInputElement>("input")] as [HTMLInputElement, HTMLInputElement], out = r.parentElement!.querySelector<HTMLElement>("[data-range-text]"), text = out?.dataset.rangeText || "{a} – {b}";
  const set = (from?: HTMLInputElement) => {
    if (+a.value > +b.value) { if (from === a) a.value = b.value; else b.value = a.value; }
    const f = (x: HTMLInputElement) => (+x.value - +x.min) / ((+x.max || 100) - +x.min);
    r.style.setProperty("--a", String(f(a))); r.style.setProperty("--b", String(f(b)));
    a.style.zIndex = f(a) > 0.9 ? "2" : ""; // 右の端で重なっても、左のつまみを戻せるように
    if (out) out.textContent = text.replace("{a}", (+a.value).toLocaleString()).replace("{b}", (+b.value).toLocaleString());
  };
  for (const x of [a, b]) { x.addEventListener("input", () => set(x)); x.addEventListener("change", (e) => { e.stopPropagation(); emit(r, "change", [+a.value, +b.value]); }); }
  set();
}

/** 質問票: 1 問ずつ出す。数字キーでも選べる。終わると done が出る (detail = 答え) */
function quiz(f: HTMLFormElement) {
  const qs = [...f.querySelectorAll<HTMLElement>(".quiz__q")], back = f.querySelector<HTMLButtonElement>("[data-back]"), next = f.querySelector<HTMLButtonElement>("[data-next]")!, step = f.querySelector<HTMLElement>("[data-step]"), last = f.dataset.last ?? "送る", word = next.textContent!;
  let at = 0;
  const ready = () => { next.disabled = !qs[at]!.querySelector(":checked") && ![...qs[at]!.querySelectorAll<HTMLInputElement>("input[type=text]")].some((i) => i.value.trim()); };
  const show = (i: number, focus = true) => {
    at = i;
    qs.forEach((q, k) => (q.hidden = k !== i));
    if (back) back.style.visibility = i ? "" : "hidden";
    next.textContent = i === qs.length - 1 ? last : word;
    if (step) step.textContent = `${i + 1} / ${qs.length}`;
    f.style.setProperty("--v", `${((i + 1) / qs.length) * 100}%`);
    ready();
    if (focus) (qs[i]!.querySelector<HTMLElement>(":checked") ?? qs[i]!.querySelector<HTMLElement>("input"))?.focus();
  };
  back?.addEventListener("click", () => show(at - 1));
  f.addEventListener("input", (e) => {
    // 自分で書いたら、選んだ物は外す
    const t = e.target as HTMLInputElement;
    if (t.type === "text" && t.value) qs[at]!.querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((r) => (r.checked = false));
    else if (t.type === "radio") qs[at]!.querySelectorAll<HTMLInputElement>("input[type=text]").forEach((x) => (x.value = ""));
    ready();
  });
  f.addEventListener("keydown", (e) => { const t = e.target as HTMLInputElement, r = /^[1-9]$/.test(e.key) && t.type !== "text" ? qs[at]!.querySelectorAll<HTMLInputElement>("input[type=radio], input[type=checkbox]")[+e.key - 1] : null; if (r) { e.preventDefault(); r.click(); r.focus(); } });
  f.addEventListener("submit", (e) => { e.preventDefault(); if (next.disabled) return; if (at < qs.length - 1) show(at + 1); else { emit(f, "done", Object.fromEntries(new FormData(f))); if (f.dataset.ok) toast(f.dataset.ok, { tone: "ok" }); show(0, false); } });
  show(0, false);
}

/** 会話の枠: 下まで見ているときだけ、新しい文についていく。上を読んでいる間は、ボタンを出す */
function follow(box: HTMLElement) {
  const log = box.querySelector<HTMLElement>(".talk__log")!, btn = box.querySelector<HTMLElement>(".talk__down");
  const end = () => log.scrollHeight - log.scrollTop - log.clientHeight < 24;
  let stick = true;
  const mark = () => { stick = end(); btn?.classList.toggle("is-on", !stick); if (btn) btn.inert = stick; };
  const go = (smooth: boolean) => log.scrollTo({ top: log.scrollHeight, behavior: smooth && !calm() ? "smooth" : "instant" });
  log.addEventListener("scroll", mark, { passive: true });
  btn?.addEventListener("click", () => go(true));
  new MutationObserver(() => { if (stick) go(true); else btn?.classList.add("is-new"); }).observe(log, { childList: true, subtree: true, characterData: true });
  new ResizeObserver(() => { if (stick) go(false); }).observe(log);
  btn?.addEventListener("transitionend", () => { if (stick) btn.classList.remove("is-new"); });
  go(false); mark();
}

/** 浮かぶボタンのメニュー: <div class="fabmenu"><div class="fabmenu__items" role="menu">…</div><button class="fab" aria-expanded="false"></div> */
function fabMenu(box: HTMLElement) {
  const fab = box.querySelector<HTMLElement>(".fab")!, items = [...box.querySelectorAll<HTMLElement>(".fabmenu__items button")];
  items.forEach((b, i) => { b.style.setProperty("--i", String(items.length - 1 - i)); b.tabIndex = -1; });
  const set = (on: boolean, back = false) => { fab.setAttribute("aria-expanded", String(on)); if (back) fab.focus(); };
  const on = () => fab.getAttribute("aria-expanded") === "true";
  fab.addEventListener("click", (e) => { set(!on()); if (on() && !e.detail) items.at(-1)!.focus(); });
  box.addEventListener("click", (e) => { if (items.includes((e.target as Element).closest("button")!)) set(false, true); });
  box.addEventListener("keydown", (e) => {
    const i = items.indexOf(document.activeElement as HTMLElement), to = e.key === "ArrowUp" ? (i < 0 ? items.length : i) - 1 : e.key === "ArrowDown" ? i + 1 : undefined;
    if (e.key === "Escape" && on()) { e.stopPropagation(); set(false, true); }
    else if (to !== undefined) { e.preventDefault(); if (!on()) set(true); items[(to + items.length) % items.length]!.focus(); }
  });
  box.addEventListener("focusout", (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget as Node)) set(false); });
  live(box, document, "pointerdown", (e) => { if (!box.contains(e.target as Node)) set(false); });
}

/** 使い方の案内: data-coach="id" を付けた物の近くに、#id を出す。<button data-coach-go="id"> で開く・次へ。data-coach-once="名前" なら、はじめて来たときだけ自動で出す */
const aimed = (id: string) => document.querySelector<HTMLElement>(`[data-coach="${CSS.escape(id)}"]`);
function coachShow(id: string) {
  const p = document.getElementById(id), a = aimed(id);
  if (!p || !a) return;
  p.popover = "auto";
  document.querySelectorAll<HTMLElement>(".coach:popover-open").forEach((x) => x !== p && x.hidePopover());
  a.scrollIntoView({ block: "nearest", behavior: "instant" });
  if (!p.matches(":popover-open")) p.showPopover();
  const r = a.getBoundingClientRect(), mid = r.left + r.width / 2;
  place(p, mid - p.offsetWidth / 2, r.bottom + 14, r.top - 14);
  p.style.setProperty("--ax", `${mid - parseFloat(p.style.left)}px`);
  p.classList.toggle("is-up", parseFloat(p.style.top) < r.top);
  p.querySelector<HTMLElement>(".btn--primary")?.focus({ preventScroll: true });
}
function coach(a: HTMLElement) {
  const id = a.dataset.coach!, p = document.getElementById(id), once = a.dataset.coachOnce;
  p?.addEventListener("toggle", (e) => a.classList.toggle("is-aimed", (e as ToggleEvent).newState === "open"));
  p?.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-close]")) p.hidePopover(); });
  if (once) try { if (!localStorage.getItem(`coach-${once}`)) { localStorage.setItem(`coach-${once}`, "1"); setTimeout(() => coachShow(id), 600); } } catch {}
}

/** 書きかけのまま閉じようとしたら、先に聞く: <dialog class="sheet" data-guard="確かめるダイアログの id">。捨てるボタンには data-discard */
function guard(d: HTMLDialogElement) {
  const ask = document.getElementById(d.dataset.guard!) as HTMLDialogElement | null, form = d.querySelector("form");
  let dirty = false;
  if (!ask || !form) return;
  form.addEventListener("input", () => (dirty = true));
  form.addEventListener("submit", (e) => { if (!form.hasAttribute("action")) e.preventDefault(); dirty = false; d.close(); emit(form, "save", Object.fromEntries(new FormData(form))); if (form.dataset.ok) toast(form.dataset.ok, { tone: "ok" }); form.reset(); });
  d.addEventListener("click", (e) => { if (dirty && (e.target === d || (e.target as Element).closest("[data-close]"))) { e.stopImmediatePropagation(); ask.showModal(); } }, true);
  d.addEventListener("cancel", (e) => { if (dirty && e.target === d) { e.preventDefault(); ask.showModal(); } });
  ask.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-discard]")) { dirty = false; form.reset(); ask.close(); d.close(); } });
}

/** 検索の画面。空のときは [data-when="empty"]、打つと [data-when="typed"] を出す。種類は <button class="chip" data-kind> と <li data-kind> */
function searchView(d: HTMLDialogElement) {
  const input = d.querySelector("input")!, box = d.querySelector<HTMLElement>("[role=listbox]")!, opts = [...box.querySelectorAll<HTMLElement>("[role=option]")], groups = [...box.querySelectorAll<HTMLElement>("[data-when]")], chips = [...d.querySelectorAll<HTMLElement>(".chip[data-kind]")], none = d.querySelector<HTMLElement>("[data-none]"), clear = d.querySelector<HTMLElement>("[data-clear]");
  let at = -1, kind = "";
  const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const shown = () => opts.filter((o) => !o.hidden && !o.closest("[hidden]"));
  const mark = (i: number) => { const s = shown(); at = s.length && i >= 0 ? i % s.length : -1; opts.forEach((o) => { const on = o === s[at]; o.classList.toggle("is-active", on); o.setAttribute("aria-selected", String(on)); }); if (s[at]) { input.setAttribute("aria-activedescendant", s[at]!.id); s[at]!.scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant"); };
  const draw = () => {
    const q = norm(input.value.trim()), typed = !!q || !!kind;
    groups.forEach((g) => (g.hidden = (g.dataset.when === "typed") !== typed));
    opts.forEach((o) => { if (o.closest('[data-when="typed"]')) o.hidden = !norm(o.textContent! + (o.dataset.read ?? "")).includes(q) || (!!kind && o.dataset.kind !== kind); });
    if (none) none.hidden = !typed || shown().length > 0;
    if (clear) clear.style.visibility = input.value ? "" : "hidden";
    mark(q ? 0 : -1);
  };
  opts.forEach((o) => (o.id ||= `sv-${Math.random().toString(36).slice(2, 8)}`));
  input.addEventListener("input", draw);
  input.addEventListener("keydown", (e) => {
    const s = shown();
    if (e.isComposing) return;
    if (e.key === "ArrowDown") { e.preventDefault(); mark(at + 1); } else if (e.key === "ArrowUp") { e.preventDefault(); mark(at <= 0 ? s.length - 1 : at - 1); }
    else if (e.key === "Enter") { e.preventDefault(); s[at]?.click(); }
  });
  clear?.addEventListener("click", () => { input.value = ""; draw(); input.focus(); });
  chips.forEach((c) => c.addEventListener("click", () => { kind = kind === c.dataset.kind ? "" : c.dataset.kind!; chips.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.kind === kind))); draw(); }));
  box.addEventListener("click", (e) => {
    const o = (e.target as Element).closest<HTMLElement>("[role=option]");
    if (!o) return;
    // 前にさがした言葉を選んだら、その言葉でさがす。結果を選んだら閉じる
    if (o.closest('[data-when="empty"]')) { input.value = o.dataset.value ?? o.textContent!.trim(); draw(); input.focus(); }
    else { emit(d, "pick", o.dataset.value ?? o.querySelector("b")?.textContent ?? o.textContent!.trim()); d.close(); }
  });
  d.addEventListener("close", () => { input.value = kind = ""; chips.forEach((x) => x.setAttribute("aria-pressed", "false")); draw(); });
  draw();
}

/** 引いて更新: <div class="pull" data-pull>。引くと refresh が出る。読み終わったら e.detail.done() を呼ぶ (その前に e.preventDefault()) */
function pull(box: HTMLElement) {
  const body = box.querySelector<HTMLElement>(".pull__body")!, HOLD = 68;
  let y0 = 0, on = false, mine = false, busy = false, y = 0;
  const put = (v: number, drag = false) => { y = v; box.style.setProperty("--y", `${v}px`); box.style.setProperty("--p", String(Math.min(v / HOLD, 1))); box.classList.toggle("is-drag", drag); };
  const done = () => { if (!busy) return; busy = false; box.removeAttribute("aria-busy"); put(0); if (box.dataset.ok) toast(box.dataset.ok, { tone: "ok" }); };
  const run = () => {
    if (busy) return;
    busy = true;
    box.setAttribute("aria-busy", "true"); put(HOLD);
    if (box.dispatchEvent(new CustomEvent("refresh", { bubbles: true, cancelable: true, detail: { done } }))) setTimeout(done, 1400);
  };
  const start = (v: number) => { on = !busy && body.scrollTop <= 0; mine = false; y0 = v; };
  const move = (v: number, e: Event) => {
    const d = v - y0;
    if (!on) return;
    if (!mine && (d < 0 || body.scrollTop > 0)) { on = false; return; }
    if (d < 6 && !mine) return;
    mine = true;
    if (e.cancelable) e.preventDefault();
    put(Math.max(0, 130 * (1 - Math.exp(-d / 190))), true);
  };
  const end = () => { if (on && mine) { if (y >= HOLD) run(); else put(0); } on = false; };
  body.addEventListener("touchstart", (e) => start(e.touches[0]!.clientY), { passive: true });
  body.addEventListener("touchmove", (e) => move(e.touches[0]!.clientY, e), { passive: false });
  body.addEventListener("touchend", end); body.addEventListener("touchcancel", end);
  body.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) start(e.clientY); });
  live(body, window, "pointermove", (e) => { if ((e as PointerEvent).pointerType === "mouse") move((e as PointerEvent).clientY, e); });
  live(body, window, "pointerup", (e) => { if ((e as PointerEvent).pointerType === "mouse") end(); });
  box.querySelector("[data-pull-now]")?.addEventListener("click", run);
}

/** 大きな見出しが隠れたら、上のバーに小さく出す: <header class="bar bigbar" data-bigbar="見出しの id"> */
function bigBar(bar: HTMLElement) {
  const t = document.getElementById(bar.dataset.bigbar!);
  if (t) new IntersectionObserver((l) => bar.classList.toggle("is-small", !l.at(-1)!.isIntersecting), { root: bar.closest(".scrollbox"), rootMargin: `-${bar.offsetHeight + 12}px 0px 0px` }).observe(t);
}

export function initMore(root: ParentNode = document) {
  each(root, ".fabmenu", fabMenu);
  each(root, "[data-coach]", coach);
  each(root, "[data-coach-go]", (b) => b.addEventListener("click", () => coachShow(b.dataset.coachGo!)));
  each<HTMLDialogElement>(root, "dialog[data-guard]", guard);
  each<HTMLDialogElement>(root, "dialog.searchview", searchView);
  each(root, "[data-pull]", pull);
  each(root, "[data-bigbar]", bigBar);
  each(root, ".rail > [aria-expanded]", (b) => b.addEventListener("click", () => { const on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", String(on)); emit(b, "change", on); }));
  each(root, "[data-menubar]", menubar);
  each(root, "[role=toolbar]", (t) => roving(t, "button:not(:disabled)"));
  each(root, "[data-time]", wheels);
  each(root, "[data-date], [data-clock]", picker);
  each<HTMLDialogElement>(root, "dialog.sheet--bottom", bottomSheet);
  each<HTMLFormElement>(root, "form[data-check]", check);
  each(root, "[data-dtable]", dtable);
  each(root, "[data-hover]", hoverCard);
  each(root, ".mega", mega);
  each(root, "[data-panes]", panes);
  each(root, ".swipe", swipe);
  each(root, "[role=tree]", tree);
  each(root, "[data-tokens]", tokens);
  each(root, "[data-range]", range);
  each<HTMLFormElement>(root, "form[data-quiz]", quiz);
  each(root, "[data-follow]", follow);
  // 1 つを消す: <div data-item>…<button data-dismiss="消しました" data-undo="元に戻す">。隠すだけなので、戻せる
  each(root, "[data-dismiss]", (b) => b.addEventListener("click", () => {
    const it = b.closest<HTMLElement>("[data-item]")!;
    it.classList.add("is-leaving");
    setTimeout(() => { it.hidden = true; it.classList.remove("is-leaving"); emit(it, "dismiss"); }, calm() ? 0 : 200);
    if (b.dataset.dismiss) toast(b.dataset.dismiss, { action: { label: b.dataset.undo ?? "元に戻す", onClick: () => { it.hidden = false; emit(it, "undo"); } } });
  }));
  // 色: 選んだ色の番号を <output> に出す
  each(root, ".well", (w) => { const i = w.querySelector<HTMLInputElement>("input[type=color]")!, o = w.querySelector("output"), set = () => { w.style.setProperty("--c", i.value); if (o) o.textContent = i.value.toUpperCase(); }; i.addEventListener("input", set); set(); });
  // 浮かぶ主役のボタン: 下へ読み進めると、文字をたたんで丸くなる
  each(root, ".fab--wide", (f) => {
    const box = f.closest<HTMLElement>(".scrollbox"), top = () => (box ? box.scrollTop : scrollY);
    let last = top();
    live(f, box ?? window, "scroll", () => { const y = top(); if (Math.abs(y - last) > 6) { f.classList.toggle("is-small", y > last && y > 24); last = y; } });
  });
  // 絵を送る点: カルーセルの中の <div class="pagedots"></div> に、枚数分の点を作る
  each(root, ".carousel .pagedots", (d) => {
    const t = d.closest(".carousel")!.querySelector<HTMLElement>(".carousel__track")!, n = t.children.length, at = () => Math.round(Math.abs(t.scrollLeft) / ((t.scrollWidth - t.clientWidth) / Math.max(1, n - 1) || 1));
    d.replaceChildren(...[...Array(n).keys()].map((i) => { const b = Object.assign(document.createElement("button"), { type: "button" }); b.setAttribute("aria-label", `${i + 1} / ${n}`); b.addEventListener("click", () => t.scrollTo({ left: ((t.scrollWidth - t.clientWidth) / Math.max(1, n - 1)) * i * (isRtl(t) ? -1 : 1), behavior: calm() ? "instant" : "smooth" })); return b; }));
    const mark = () => { const k = at(); [...d.children].forEach((b, i) => (i === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); };
    t.addEventListener("scroll", mark, { passive: true });
    mark();
  });
}
