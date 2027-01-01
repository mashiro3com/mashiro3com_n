// 操作の部品の動き。mount.ts から呼ぶ。
import { each, live } from "./each";

export interface ToastOptions { host?: HTMLElement; /** 右に出すボタン。「元に戻す」など */ action?: { label: string; onClick: () => void }; tone?: "ok" | "err"; /** 消えるまでのミリ秒 */ duration?: number }
/** 短い知らせ。3 秒 (ボタン付きは 6 秒) で消える。載せている間は消えない */
export function toast(msg: string, opt: HTMLElement | ToastOptions = {}) {
  const { host = document.body, action, tone, duration = action ? 6000 : 3000 } = opt instanceof HTMLElement ? { host: opt } : opt;
  let box = host.querySelector<HTMLElement>(":scope > .toasts");
  if (!box) {
    box = document.createElement("div");
    box.className = "toasts";
    box.setAttribute("role", "status");
    host.append(box);
  }
  // 開いているダイアログの後ろに隠れないように、いちばん上の層に出す
  if (host === document.body && "popover" in box) { box.popover = "manual"; if (box.matches(":popover-open")) box.hidePopover(); box.showPopover(); }
  const t = document.createElement("div");
  t.className = `toast${tone ? ` toast--${tone}` : ""}${action ? " toast--act" : ""}`;
  t.append(Object.assign(document.createElement("span"), { textContent: msg }));
  let timer = 0;
  const out = () => { clearTimeout(timer); t.classList.add("is-out"); setTimeout(() => t.remove(), 220); };
  const wait = () => { clearTimeout(timer); timer = window.setTimeout(out, duration); };
  if (action) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: action.label });
    b.addEventListener("click", () => { out(); action.onClick(); });
    t.append(b);
    for (const e of ["pointerenter", "focusin"]) t.addEventListener(e, () => clearTimeout(timer));
    for (const e of ["pointerleave", "focusout"]) t.addEventListener(e, wait);
  }
  box.replaceChildren(t);
  wait();
}

function dropdown(dd: HTMLElement) {
  const btn = dd.querySelector<HTMLButtonElement>(".dd__btn")!;
  const list = dd.querySelector<HTMLElement>(".dd__list")!;
  const items = [...list.querySelectorAll<HTMLElement>("[role=option]")];
  let at = 0, typed = "", timer = 0;
  const isOpen = () => !list.hidden;
  const active = (i: number) => {
    at = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((el, k) => el.classList.toggle("is-active", k === at));
    btn.setAttribute("aria-activedescendant", items[at]!.id);
    items[at]!.scrollIntoView({ block: "nearest" });
  };
  const close = () => {
    list.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    btn.removeAttribute("aria-activedescendant");
    document.removeEventListener("pointerdown", outside);
  };
  const outside = (e: Event) => { if (!dd.contains(e.target as Node)) close(); };
  const open = () => {
    list.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    // 下に入らず、上の方が広ければ、上に開く
    const r = btn.getBoundingClientRect(), need = list.offsetHeight + 12;
    dd.classList.toggle("is-up", innerHeight - r.bottom < need && r.top > innerHeight - r.bottom);
    active(Math.max(0, items.findIndex((el) => el.getAttribute("aria-selected") === "true")));
    document.addEventListener("pointerdown", outside);
  };
  const pick = (i: number) => {
    const el = items[i]!, value = el.dataset.value!;
    close();
    if (value === dd.dataset.value) return;
    items.forEach((x) => x.setAttribute("aria-selected", String(x === el)));
    btn.firstElementChild!.textContent = el.textContent!.trim();
    dd.dataset.value = value;
    const hidden = dd.querySelector<HTMLInputElement>("input[type=hidden]");
    if (hidden) hidden.value = value;
    dd.dispatchEvent(new CustomEvent("change", { detail: value, bubbles: true }));
  };
  btn.addEventListener("click", () => (isOpen() ? close() : open()));
  btn.addEventListener("blur", close);
  list.addEventListener("pointerdown", (e) => e.preventDefault()); // ボタンのフォーカスを保つ
  items.forEach((el, i) => {
    el.addEventListener("click", () => pick(i));
    el.addEventListener("pointermove", () => { if (at !== i) active(i); });
  });
  btn.addEventListener("keydown", (e) => {
    const move = ({ ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[e.key];
    if (!isOpen()) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); }
      return;
    }
    if (move !== undefined) { e.preventDefault(); active(move); }
    else if (e.key === "Enter" || (e.key === " " && !typed)) { e.preventDefault(); pick(at); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      // 頭文字で飛ぶ
      typed += e.key.toLowerCase();
      clearTimeout(timer);
      timer = window.setTimeout(() => (typed = ""), 600);
      const i = items.findIndex((el) => el.textContent!.trim().toLowerCase().startsWith(typed));
      if (i >= 0) active(i);
    }
  });
}

/** タブ: <div class="tabs" role="tablist"><button role="tab" aria-selected data-tab="パネルの id">。← → でも動く */
function tabs(list: HTMLElement) {
  const btns = [...list.querySelectorAll<HTMLButtonElement>("[role=tab]")];
  const go = (i: number, focus = false) => {
    btns.forEach((b, k) => {
      b.setAttribute("aria-selected", String(k === i));
      b.tabIndex = k === i ? 0 : -1;
      const p = document.getElementById(b.dataset.tab!);
      if (p) p.hidden = k !== i;
    });
    if (focus) btns[i]!.focus();
  };
  btns.forEach((b, i) => {
    b.addEventListener("click", () => go(i));
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); go((i + d + btns.length) % btns.length, true); }
    });
  });
  go(Math.max(0, btns.findIndex((b) => b.getAttribute("aria-selected") === "true")));
}

/** 横に並ぶ物の上でホイールを回すと、ページでなく、その物が 1 つずつ送られる。
 *  端まで来て、いちど手を止めたら、次はページが動く (閉じこめない)。ページを送っている途中に通っただけのときも、止めない */
let pageMoved = -1e4;
function wheelAcross(t: HTMLElement) {
  let sum = 0, last = -1e4, busy = 0;
  t.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; // 拡大と、横の動きは、そのまま
    const now = e.timeStamp, d = Math.sign(e.deltaY), fresh = now - last > 220, max = t.scrollWidth - t.clientWidth, x = Math.abs(t.scrollLeft);
    if (fresh && now - pageMoved < 220) return;
    // 端 = もう動けないか、端の物が全部見えている (まん中で止まる並びは、少し残して止まる)
    const edge = (d > 0 ? t.lastElementChild : t.firstElementChild)!.getBoundingClientRect(), box = t.getBoundingClientRect();
    const end = (d > 0 ? x >= max - 2 : x <= 2) || (edge.left >= box.left - 2 && edge.right <= box.right + 2);
    if (max < 2 || (end && fresh)) return;
    e.preventDefault();
    if (fresh || Math.sign(sum) !== d) sum = 0;
    last = now;
    sum += e.deltaMode ? e.deltaY * 40 : e.deltaY;
    if (end || now < busy || Math.abs(sum) < 40) return;
    sum = 0; busy = now + 320;
    const rtl = getComputedStyle(t).direction === "rtl" ? -1 : 1, kids = [...t.children] as HTMLElement[], step = kids.length > 1 ? Math.abs(kids[1]!.offsetLeft - kids[0]!.offsetLeft) : t.clientWidth;
    t.scrollBy({ left: d * rtl * step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, { passive: false });
}

/** 浮かぶものを (x, y) に置く。下に入らなければ、up の上に */
export function place(p: HTMLElement, x: number, y: number, up: number) {
  const w = p.offsetWidth, h = p.offsetHeight;
  // キャラクターが顔を出す分は、上にはみ出させる
  if (p.classList.contains("menu--chibi")) y -= parseFloat(getComputedStyle(p).paddingTop);
  const left = Math.max(12, Math.min(x, innerWidth - w - 12)), flip = y + h > innerHeight - 12 && up - h > 12;
  p.style.setProperty("--ox", `${Math.max(0, Math.min(x - left, w))}px`);
  p.style.setProperty("--oy", flip ? "100%" : "0%");
  p.style.left = `${left}px`;
  p.style.top = `${flip ? up - h : Math.max(12, Math.min(y, innerHeight - h - 12))}px`;
}
export const isRtl = (el: Element) => getComputedStyle(el).direction === "rtl";

/** メニューの中の動き: 矢印・頭文字・チェック・サブメニュー (data-sub="id"。中身は、このメニューの中に置く) */
function menu(p: HTMLElement, back: () => void) {
  const items = () => [...p.querySelectorAll<HTMLButtonElement>("button, a")].filter((el) => el.closest("[role=menu]") === p && !el.disabled);
  const sub = (b: HTMLElement | null) => (b?.dataset.sub ? document.getElementById(b.dataset.sub) : null);
  const hit = (e: Event) => { const b = (e.target as Element).closest<HTMLButtonElement>("button, a"); return b && b.closest("[role=menu]") === p ? b : null; };
  let timer = 0, typed = "", clear = 0;
  const fold = (keep?: HTMLElement | null) => items().forEach((b) => { const s = sub(b); if (b !== keep && s?.matches(":popover-open")) s.hidePopover(); });
  const open = (b: HTMLElement, focus: boolean) => {
    const s = sub(b)!;
    if (!s.matches(":popover-open")) {
      s.showPopover();
      const r = b.getBoundingClientRect(), w = s.offsetWidth, right = r.right - 2, left = r.left - w + 2;
      const fit = right + w <= innerWidth - 8, side = isRtl(b) ? left < 8 && fit : fit || left < 8;
      // 横に入らない画面 (スマホ) では、少しずらして重ねる
      const x = fit || left >= 8 ? (side ? right : left) : Math.min(r.left + 24, innerWidth - w - 12);
      s.style.left = `${x}px`;
      s.style.top = `${Math.max(12, Math.min(r.top - 6, innerHeight - s.offsetHeight - 12))}px`;
      s.style.setProperty("--ox", side ? "0%" : "100%");
      s.style.setProperty("--oy", "20px");
    }
    if (focus) s.querySelector<HTMLElement>("button:not(:disabled), a")?.focus({ preventScroll: true });
  };
  items().forEach((b) => {
    const s = sub(b);
    if (!s) return;
    b.setAttribute("aria-expanded", "false");
    s.addEventListener("toggle", (e) => b.setAttribute("aria-expanded", String((e as ToggleEvent).newState === "open")));
    menu(s, () => b.focus());
  });
  p.addEventListener("pointerover", (e) => {
    const b = hit(e);
    if (!b || e.pointerType !== "mouse" || b.disabled) return;
    b.focus({ preventScroll: true });
    // 斜めに動かしてサブメニューへ入れるように、少し待ってから切り替える
    clearTimeout(timer);
    timer = window.setTimeout(() => { fold(b); if (sub(b)) open(b, false); }, 140);
  });
  p.addEventListener("pointerleave", () => clearTimeout(timer));
  p.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button, a");
    if (!b) return;
    if (sub(b)) { clearTimeout(timer); open(b, e.detail === 0); e.stopPropagation(); return; }
    if (b.closest("[role=menu]") === p && /checkbox|radio/.test(b.role ?? b.getAttribute("role") ?? "")) {
      const radio = b.getAttribute("role") === "menuitemradio";
      if (radio) (b.closest("[role=group]") ?? p).querySelectorAll("[role=menuitemradio]").forEach((x) => x.setAttribute("aria-checked", "false"));
      b.setAttribute("aria-checked", String(radio || b.getAttribute("aria-checked") !== "true"));
    }
    p.hidePopover();
    back();
  });
  p.addEventListener("keydown", (e) => {
    const l = items(), i = l.indexOf(document.activeElement as HTMLButtonElement), cur = l[i];
    const to = ({ ArrowDown: i + 1, ArrowUp: i < 0 ? -1 : i - 1, Home: 0, End: l.length - 1 } as Record<string, number>)[e.key];
    const into = isRtl(p) ? "ArrowLeft" : "ArrowRight", out = isRtl(p) ? "ArrowRight" : "ArrowLeft";
    if (to !== undefined) { e.preventDefault(); e.stopPropagation(); l[(to + l.length) % l.length]?.focus(); }
    else if (e.key === into && cur && sub(cur)) { e.preventDefault(); e.stopPropagation(); open(cur, true); }
    else if (e.key === out && p.parentElement?.closest("[role=menu]")) { e.preventDefault(); e.stopPropagation(); p.hidePopover(); back(); }
    else if (e.key === "Tab") { p.hidePopover(); }
    else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey) {
      e.stopPropagation();
      typed += e.key.toLowerCase();
      clearTimeout(clear);
      clear = window.setTimeout(() => (typed = ""), 600);
      l.find((x) => x.textContent!.trim().toLowerCase().startsWith(typed))?.focus();
    }
  });
}

/** ボタンの近くに開くもの: <button data-pop="id"> と <div class="pop" id popover>。右クリック (スマホは長押し) のメニューは data-context="id" */
function pop(b: HTMLElement) {
  const ctx = b.dataset.context, p = document.getElementById(ctx ?? b.dataset.pop!) as HTMLElement | null;
  if (!p) return;
  const isMenu = p.matches("[role=menu]");
  const open = (x: number, y: number, up: number) => {
    if (!p.matches(":popover-open")) p.showPopover();
    place(p, x, y, up);
    if (isMenu) p.querySelector<HTMLElement>("button:not(:disabled), a")?.focus({ preventScroll: true });
  };
  let was = false;
  if (ctx) {
    // 指を離したときに、外を押したと見なされて閉じないように、指で開くときだけ、自分で閉じる形にする
    const touch = (x: number, y: number) => {
      if (p.matches(":popover-open")) return;
      p.popover = "manual";
      navigator.vibrate?.(8);
      open(x, y, y);
      const away = (e: Event) => { if (!p.contains(e.target as Node)) p.hidePopover(); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") p.hidePopover(); };
      document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
      const end = (e: Event) => { if (e.target !== p || (e as ToggleEvent).newState !== "closed") return; p.popover = "auto"; document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); p.removeEventListener("toggle", end); };
      p.addEventListener("toggle", end);
    };
    let hold = 0, sx = 0, sy = 0, finger = false;
    const drop = () => { clearTimeout(hold); b.classList.remove("is-held"); };
    b.addEventListener("pointerdown", (e) => {
      finger = e.pointerType === "touch";
      if (!finger) return;
      [sx, sy] = [e.clientX, e.clientY];
      b.classList.add("is-held");
      hold = window.setTimeout(() => { drop(); touch(sx, sy); }, 450);
    });
    b.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) drop(); });
    for (const t of ["pointerup", "pointercancel"]) b.addEventListener(t, drop);
    b.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (finger) { drop(); touch(sx, sy); return; }
      const r = b.getBoundingClientRect(); // キーボードのメニューキーなら、場所が無い
      open(e.clientX || r.left + 20, e.clientY || r.top + 20, e.clientY);
    });
  } else {
    b.setAttribute("aria-expanded", "false");
    // 外を押すと閉じる動きが先に走るので、押した時に開いていたかを覚えておく
    b.addEventListener("pointerdown", () => (was = p.matches(":popover-open")));
    b.addEventListener("click", () => {
      if (was) { was = false; p.hidePopover?.(); return; }
      const r = b.getBoundingClientRect();
      // 幅が分かってから、右から書く言語では、右をそろえる
      if (isRtl(b)) { p.showPopover(); open(r.right - p.offsetWidth, r.bottom + 6, r.top - 6); } else open(r.left, r.bottom + 6, r.top - 6);
    });
  }
  p.addEventListener("toggle", (e) => { if (!ctx && e.target === p) b.setAttribute("aria-expanded", String((e as ToggleEvent).newState === "open")); });
  // 開いたままページが動くと、位置がずれるので閉じる
  live(p, window, "scroll", (e) => { if (!p.contains(e.target as Node) && p.matches(":popover-open")) p.hidePopover(); }, true);
  if (isMenu) menu(p, () => b.focus({ preventScroll: true }));
}

/** 打って絞り込む一覧 (コンボボックス [data-combo]・コマンド .cmdk)。選ぶと change が出る */
function filter(box: HTMLElement) {
  const input = box.querySelector("input")!, list = box.querySelector<HTMLElement>("[role=listbox]")!, none = box.querySelector<HTMLElement>(".dd__empty");
  const items = [...list.querySelectorAll<HTMLElement>("[role=option]")], combo = box.matches("[data-combo]");
  items.forEach((el, i) => (el.id ||= `${list.id}-${i}`));
  let at = 0;
  const shown = () => items.filter((el) => !el.hidden);
  const mark = (i: number) => {
    const s = shown();
    at = s.length ? (i + s.length) % s.length : 0;
    items.forEach((el) => el.classList.toggle("is-active", el === s[at]));
    if (s[at]) { input.setAttribute("aria-activedescendant", s[at].id); if (!list.hidden) s[at].scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
  };
  const show = (on: boolean) => { if (combo) { list.hidden = !on; input.setAttribute("aria-expanded", String(on)); } };
  const narrow = (q: string) => { items.forEach((el) => (el.hidden = !el.textContent!.toLowerCase().includes(q.trim().toLowerCase()))); if (none) none.hidden = shown().length > 0; mark(0); };
  const pick = (el?: HTMLElement) => {
    if (!el) return;
    const value = el.dataset.value ?? el.textContent!.trim();
    if (combo) { input.value = el.textContent!.trim(); show(false); } else { (box as HTMLDialogElement).close(); el.querySelector<HTMLAnchorElement>("a")?.click(); }
    box.dispatchEvent(new CustomEvent("change", { detail: value, bubbles: true }));
  };
  input.addEventListener("input", (e) => { e.stopPropagation(); show(true); narrow(input.value); });
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return; // 日本語の変換中の Enter では決めない
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (combo && list.hidden) { show(true); narrow(""); } else mark(at + (e.key === "ArrowDown" ? 1 : -1)); }
    else if (e.key === "Enter" && !list.hidden) { e.preventDefault(); pick(shown()[at]); }
    else if (e.key === "Escape" && combo && !list.hidden) { e.preventDefault(); e.stopPropagation(); show(false); }
  });
  list.addEventListener("pointerdown", (e) => e.preventDefault());
  items.forEach((el) => { el.addEventListener("click", () => pick(el)); el.addEventListener("pointermove", () => { const i = shown().indexOf(el); if (i !== at) mark(i); }); });
  if (combo) { input.addEventListener("click", () => { show(true); narrow(""); }); input.addEventListener("blur", () => show(false)); show(false); }
  else new MutationObserver(() => { if ((box as HTMLDialogElement).open) { input.value = ""; narrow(""); input.focus(); } }).observe(box, { attributes: true, attributeFilter: ["open"] });
  narrow("");
  if (combo) items.forEach((el) => (el.hidden = false));
}

/** 日付: <div class="cal" data-cal="2027-01-15">。選ぶと data-cal が変わり、change が出る */
function calendar(el: HTMLElement) {
  const lang = document.documentElement.lang || "ja", iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const date = (s: string) => { const [y, m, d] = s.split("-").map(Number) as [number, number, number]; return new Date(y, m - 1, d); };
  // data-end があれば、期間を選ぶ (1 回目 = はじめ、2 回目 = おわり)
  const span = el.hasAttribute("data-end");
  let view = date(el.dataset.cal || iso(new Date())), zoom = 0, aim = "";
  el.dataset.cal = iso(view);
  view.setDate(1);
  const svg = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  /** 選んだ所・間の日に、印を付ける */
  const paint = () => {
    const a = el.dataset.cal!, b = span ? el.dataset.end || aim : "", [from, to] = b && b < a ? [b, a] : [a, b];
    el.querySelectorAll<HTMLElement>("[data-day]").forEach((x) => {
      const k = x.dataset.day!, inside = !!to && from !== to && k >= from && k <= to;
      x.setAttribute("aria-pressed", String(k === a || (span && k === el.dataset.end)));
      x.classList.toggle("is-in", inside); x.classList.toggle("is-from", inside && k === from); x.classList.toggle("is-to", inside && k === to);
    });
    const out = el.parentElement?.querySelector<HTMLElement>("[data-cal-text]");
    if (out && span) {
      const t = (s: string) => date(s).toLocaleDateString(lang, { month: "short", day: "numeric", weekday: "short" }), n = el.dataset.end ? Math.round((+date(el.dataset.end) - +date(a)) / 864e5) : 0;
      out.textContent = el.dataset.end ? (out.dataset.calText || "{a} – {b}").replace("{a}", t(a)).replace("{b}", t(el.dataset.end)).replace("{n}", String(n)).replace("{d}", String(n + 1)) : out.dataset.wait || t(a);
    }
  };
  const draw = (focus?: string) => {
    const week = [...Array(7)].map((_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(lang, { weekday: "narrow" }));
    const y = view.getFullYear(), days = new Date(y, view.getMonth() + 1, 0).getDate(), today = iso(new Date()), y0 = y - (y % 12), sel = date(el.dataset.cal!);
    const label = zoom === 2 ? `${y0} – ${y0 + 11}` : view.toLocaleDateString(lang, zoom ? { year: "numeric" } : { year: "numeric", month: "long" });
    const words = zoom ? ["前へ", "次へ"] : ["前の月", "次の月"];
    const pick = (on: boolean, v: number, text: string) => `<button type="button" data-pick="${v}" aria-pressed="${on}">${text}</button>`;
    el.innerHTML = `<div class="between"><button class="btn btn--icon is-back" type="button" data-go="-1" aria-label="${el.dataset.prev ?? words[0]}">${svg}</button><button class="cal__head" type="button" data-zoom ${zoom === 2 ? "disabled" : ""}><span aria-live="polite">${label}</span>${zoom === 2 ? "" : svg}</button><button class="btn btn--icon" type="button" data-go="1" aria-label="${el.dataset.next ?? words[1]}">${svg}</button></div>` + (zoom
      ? `<div class="cal__zoom">${[...Array(12)].map((_, i) => zoom === 1 ? pick(sel.getFullYear() === y && sel.getMonth() === i, i, new Date(y, i, 1).toLocaleDateString(lang, { month: "short" })) : pick(sel.getFullYear() === y0 + i, y0 + i, String(y0 + i))).join("")}</div>`
      : `<div class="cal__grid">${week.map((w) => `<span>${w}</span>`).join("")}${[...Array(days)].map((_, i) => {
      const day = new Date(y, view.getMonth(), i + 1), k = iso(day);
      return `<button type="button" data-day="${k}" aria-label="${day.toLocaleDateString(lang, { dateStyle: "long" })}" ${(el.dataset.min && k < el.dataset.min) || (el.dataset.max && k > el.dataset.max) ? "disabled " : ""}class="${k === today ? "is-today" : ""}" ${i ? "" : `style="grid-column-start:${day.getDay() + 1}"`}>${i + 1}</button>`;
    }).join("")}</div>`);
    paint();
    if (focus) el.querySelector<HTMLElement>(focus)?.focus();
  };
  const choose = (k: string) => {
    if (!span) { el.dataset.cal = k; draw(`[data-day="${k}"]`); el.dispatchEvent(new CustomEvent("change", { detail: k, bubbles: true })); return; }
    aim = "";
    if (el.dataset.end) { el.dataset.cal = k; el.dataset.end = ""; paint(); return; }
    const [a, b] = [el.dataset.cal!, k].sort() as [string, string];
    el.dataset.cal = a; el.dataset.end = b; paint();
    el.dispatchEvent(new CustomEvent("change", { detail: [a, b], bubbles: true }));
  };
  el.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.go) { view = new Date(view.getFullYear() + Number(b.dataset.go) * [0, 1, 12][zoom]!, view.getMonth() + (zoom ? 0 : Number(b.dataset.go)), 1); draw(`[data-go="${b.dataset.go}"]`); }
    else if ("zoom" in b.dataset) { zoom++; draw('[data-pick][aria-pressed="true"], [data-pick]'); }
    else if (b.dataset.pick) { const v = Number(b.dataset.pick); view = zoom === 1 ? new Date(view.getFullYear(), v, 1) : new Date(v, view.getMonth(), 1); zoom--; draw("[data-zoom]"); }
    else if (b.dataset.day) choose(b.dataset.day);
  });
  // 期間: 2 回目を選ぶ前に、載せた日までを薄く見せる
  const look = (e: Event) => { const k = (e.target as HTMLElement).dataset?.day; if (span && !el.dataset.end && k && k !== aim) { aim = k; paint(); } };
  el.addEventListener("pointerover", look);
  el.addEventListener("focusin", look);
  // 外から日付を入れる (入力欄とつなぐとき): el.dispatchEvent(new CustomEvent("set", { detail: "2027-01-15" }))。期間なら ["2027-01-15", "2027-01-18"]
  el.addEventListener("set", (e) => {
    const v = (e as CustomEvent<string | [string, string]>).detail;
    if (Array.isArray(v)) { [el.dataset.cal, el.dataset.end] = v; } else el.dataset.cal = v;
    view = date(el.dataset.cal!); view.setDate(1); zoom = 0;
    draw();
  });
  el.addEventListener("keydown", (e) => {
    const now = (e.target as HTMLElement).dataset?.day, rtl = isRtl(el) ? -1 : 1, step = ({ ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (e.key === "Escape" && zoom) { e.preventDefault(); e.stopPropagation(); zoom = 0; draw("[data-zoom]"); return; }
    if (!now || !step) return;
    e.preventDefault();
    const to = date(now);
    to.setDate(to.getDate() + step);
    view = new Date(to.getFullYear(), to.getMonth(), 1);
    draw(`[data-day="${iso(to)}"]`);
  });
  draw();
}

let keys = false;
export function initUi(root: ParentNode = document) {
  // Ctrl+K (⌘K) で、コマンドの一覧を開く
  if (!keys) {
    keys = true;
    addEventListener("keydown", (e) => {
      if (e.key?.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      const d = document.querySelector<HTMLDialogElement>("dialog.cmdk");
      if (d) { e.preventDefault(); if (!d.open) d.showModal(); }
    });
  }
  // スマホのメニュー: 同じページの中へ飛ぶリンクでも、押したら閉じる
  each(root, ".navmenu", (m) => m.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) m.hidePopover(); }));
  each(root, "[data-dd]", dropdown);
  each(root, "[role=tablist]:has([data-tab])", tabs);
  each<HTMLInputElement>(root, ".slider", (s) => {
    const out = s.id ? document.querySelector<HTMLOutputElement>(`output[for="${s.id}"]`) : null;
    const set = () => {
      const f = (+s.value - +s.min) / ((+s.max || 100) - +s.min);
      const at = (x: number) => `calc(12px + ${x} * (100% - 24px))`;
      s.style.setProperty("--v", at(f));
      s.style.setProperty("--f", String(f));
      s.toggleAttribute("data-low", f < 0.2); // 太い形で、塗りがアイコンに届いていない
      // まん中から伸びる形: 0 の所が起点
      if (s.matches(".slider--center")) { const c = (0 - +s.min) / ((+s.max || 100) - +s.min); s.style.setProperty("--a", at(Math.min(f, c))); s.style.setProperty("--b", at(Math.max(f, c))); }
      if (out) out.textContent = s.value + (out.dataset.unit ?? "");
    };
    s.addEventListener("input", set);
    set();
  });
  each(root, "[data-pop], [data-context]", pop);
  each(root, "[data-combo], .cmdk:not([data-search])", filter);
  each(root, "[data-cal]", calendar);
  // 数: <div class="numin" data-num><button>−</button><input type="number"><button>+</button></div>
  each(root, "[data-num]", (n) => {
    const i = n.querySelector("input")!, [down, up] = n.querySelectorAll("button");
    const go = (f: () => void) => () => { f(); i.dispatchEvent(new Event("change", { bubbles: true })); };
    down!.addEventListener("click", go(() => i.stepDown()));
    up!.addEventListener("click", go(() => i.stepUp()));
  });
  // 確認の番号: 1 文字ごとに次の欄へ。貼り付けると、全部に入る
  each(root, "[data-otp]", (o) => {
    const c = [...o.querySelectorAll("input")];
    const put = (i: number, s: string) => { [...s.replace(/\D/g, "")].slice(0, c.length - i).forEach((ch, k) => { c[i + k]!.value = ch; c[Math.min(i + k + 1, c.length - 1)]!.focus(); }); };
    c.forEach((x, i) => {
      x.addEventListener("focus", () => x.select());
      x.addEventListener("input", () => { const v = x.value; x.value = ""; put(i, v); });
      x.addEventListener("keydown", (e) => { if (e.key === "Backspace" && !x.value) c[i - 1]?.focus(); });
    });
  });
  each(root, "[data-toggle]", (b) => b.addEventListener("click", () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"))));
  // ファイル: 選んだ名前を [data-name] に出す
  each(root, ".drop:has(input[type=file])", (d) => {
    const i = d.querySelector<HTMLInputElement>("input[type=file]")!, name = d.querySelector<HTMLElement>("[data-name]")!;
    i.addEventListener("change", () => { if (i.files?.length) name.textContent = [...i.files].map((f) => f.name).join(", "); });
    for (const t of ["dragover", "dragleave", "drop"]) d.addEventListener(t, (e) => { e.preventDefault(); d.classList.toggle("is-over", t === "dragover"); });
    d.addEventListener("drop", (e) => { if (e.dataTransfer?.files.length) { i.files = e.dataTransfer.files; i.dispatchEvent(new Event("change", { bubbles: true })); } });
  });
  if (pageMoved < -5e3) { pageMoved = -5e3; addEventListener("scroll", () => { pageMoved = performance.now(); }, { passive: true }); }
  each(root, ".carousel", (c) => {
    const t = c.querySelector<HTMLElement>(".carousel__track")!;
    wheelAcross(t);
    c.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => b.addEventListener("click", () => t.scrollBy({ left: Number(b.dataset.go) * (t.firstElementChild as HTMLElement).offsetWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })));
  });
  // 並べ替え: 見出しの中のボタン
  each<HTMLTableElement>(root, ".table", (t) => t.querySelectorAll<HTMLElement>("th button").forEach((b) => b.addEventListener("click", () => {
    const th = b.closest("th")!, col = th.cellIndex, dir = th.getAttribute("aria-sort") === "ascending" ? -1 : 1, body = t.tBodies[0]!;
    t.querySelectorAll("th").forEach((x) => x.removeAttribute("aria-sort"));
    th.setAttribute("aria-sort", dir > 0 ? "ascending" : "descending");
    const val = (r: HTMLTableRowElement) => r.cells[col]!.textContent!.trim().replace(/,(?=\d)/g, "");
    body.append(...[...body.rows].sort((a, c) => dir * val(a).localeCompare(val(c), undefined, { numeric: true })));
  })));
  // ページ番号 (見本と、ページを移らない一覧のとき)
  each(root, ".pages[data-choice]", (p) => p.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button:not([aria-label])");
    if (b) { p.querySelectorAll("[aria-current]").forEach((x) => x.removeAttribute("aria-current")); b.setAttribute("aria-current", "page"); }
  }));
  // 押すと選択が移るセグメント (テーマ切り替えのように、自分で処理するものには付けない)
  each(root, ".seg[data-choice]", (s) =>
    s.addEventListener("click", (e) => {
      const b = (e.target as Element).closest("button");
      if (b) s.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }),
  );
  each(root, "[data-toast]", (b) => b.addEventListener("click", () => {
    // 見た目を変えた範囲 (data-style) の中なら、その見た目で出す
    const host = b.closest<HTMLElement>("[data-style]");
    const undo = b.dataset.undo;
    toast(b.dataset.toast!, { host: !host || host === document.documentElement ? undefined : host, action: undo ? { label: undo, onClick: () => b.dispatchEvent(new CustomEvent("undo", { bubbles: true })) } : undefined });
  }));
}
