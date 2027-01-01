// サイト共通の動き。mount.ts から呼ぶ。
import { each, live, web } from "./each";
const reduce = web && matchMedia("(prefers-reduced-motion: reduce)").matches;
const io = web ? new IntersectionObserver(
  (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io!.unobserve(e.target); } }),
  { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
) : undefined;
// いまあるセグメント。消えた物は、次に見たときに外す
const segs = new Set<HTMLElement>();
const place = (s: HTMLElement) => {
  const on = s.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!on?.offsetWidth) return;
  s.style.setProperty("--x", `${on.offsetLeft}px`);
  s.style.setProperty("--w", `${on.offsetWidth}px`);
};
const placeAll = () => segs.forEach((s) => (s.isConnected ? place(s) : segs.delete(s)));
const ro = web ? new ResizeObserver(placeAll) : undefined;
if (web) document.fonts?.ready.then(placeAll);

/** いちばん近いスクロール枠。無ければ null (= ページ全体) */
const scroller = (el: Element) => {
  let box = el.parentElement;
  while (box && box !== document.body && box !== document.documentElement) { if (/auto|scroll/.test(getComputedStyle(box).overflowY)) return box; box = box.parentElement; }
  return null;
};

const html = () => document.documentElement;
const save = (k: string, v?: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch {} };
const markTheme = () => {
  const cur = html().dataset.theme ?? "system";
  document.querySelectorAll<HTMLElement>("[data-set-theme]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setTheme === cur)));
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const dark = cur === "system" ? m.media.includes("dark") : cur === "dark";
    m.content = dark ? "#000000" : "#ffffff";
  });
};
/** 明るさを変えて、覚えておく */
export function setTheme(v: "light" | "dark" | "system") {
  if (v === "system") delete html().dataset.theme; else html().dataset.theme = v;
  save("theme", v === "system" ? undefined : v);
  markTheme();
}
const markAccent = () => document.querySelectorAll<HTMLElement>("[data-set-accent]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setAccent === html().dataset.accent)));
/** 色のテーマを変えて、覚えておく */
export function setAccent(v: string) { html().dataset.accent = v; save("accent", v); markAccent(); }

export function initMotion(root: ParentNode = document) {
  // 1) arrival: [data-reveal] は、画面に入ったら 1 回だけ現れる。[data-stagger] の子は順番に (遅れは 8 個分まで)
  each(root, "[data-stagger]", (p) =>
    [...p.children].forEach((c, i) => {
      const el = c as HTMLElement;
      el.dataset.reveal = "";
      el.style.setProperty("--i", String(Math.min(i, 8)));
    }),
  );
  each(root, "[data-reveal]", (el) => io!.observe(el));

  // 2) セグメント: つまみが、aria-pressed="true" のボタンに付いていく
  each(root, ".seg", (s) => {
    segs.add(s);
    s.classList.add("is-still");
    place(s);
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove("is-still")));
    ro!.observe(s);
    new MutationObserver(() => place(s)).observe(s, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "hidden"] });
  });
  // body のほかに、あとから開く物 (スマホのメニューなど) の中のセグメントも見る
  if (segs.size) ro!.observe(document.body);

  // 3) .spot の面で、光がポインターに付いてくる
  if (!reduce) each(root, ".spot", (el) =>
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }),
  );

  // 4) 上に貼り付くバー (.nav = ページ全体 / .bar = スクロール枠の中)。
  //    少しスクロールしたら下に細い線を出し、いま読んでいる節のリンクに印を付ける (href が #id のリンクだけ)
  each(root, ".nav, .bar", (bar) => {
    const box = scroller(bar), page = box ?? document.documentElement;
    let all: HTMLAnchorElement[] = [], spots = new Map<Element, string>();
    // ページが切り替わって節が入れ替わることがあるので、見つからないときは数え直す
    const find = () => {
      all = [...bar.querySelectorAll<HTMLAnchorElement>(".nav__links a"), ...(box ? [] : document.querySelectorAll<HTMLAnchorElement>(".tabbar a, .navmenu a"))].filter((a) => a.pathname === location.pathname);
      spots = new Map();
      all.forEach((a) => { const el = a.hash && document.getElementById(decodeURIComponent(a.hash.slice(1))); if (el) spots.set(el, a.hash); });
    };
    find();
    const top = () => (box ? box.getBoundingClientRect().top : 0);
    const run = () => {
      bar.classList.toggle("is-scrolled", page.scrollTop > 8);
      if (!spots.size || [...spots.keys()].some((el) => !el.isConnected)) find();
      if (!spots.size) return;
      // 上から 1/3 を過ぎた、いちばん下の節。終わりまで来たら、最後の節
      const end = page.scrollTop > 8 && page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
      const hit = [...spots].filter(([el]) => end || el.getBoundingClientRect().top - top() < page.clientHeight / 3).pop()?.[1] ?? "";
      all.forEach((a) => (a.hash === hit ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    };
    // 枠の中のリンクは、枠だけを動かす (ページは動かさない)
    if (box) spots.forEach((hash, el) => all.find((a) => a.hash === hash)!.addEventListener("click", (e) => {
      e.preventDefault();
      box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - top() - bar.offsetHeight, behavior: reduce ? "instant" : "smooth" });
    }));
    live(bar, box ?? window, "scroll", run);
    run();
  });

  // 4b) 読んだ所まで伸びるバー。CSS だけで動かないブラウザ (Firefox など) では、ここで長さを入れる
  if (reduce || !CSS.supports("animation-timeline: scroll()")) each(root, ".scroll-line", (line) => {
    const box = scroller(line), el = box ?? document.documentElement;
    const set = () => line.style.setProperty("--read", String(el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)));
    live(line, box ?? window, "scroll", set);
    live(line, window, "resize", set);
    set();
  });

  // 5) コピー: ラベルがチェックに変わって、1.6 秒で戻る
  each(root, "[data-copy]", (b) => {
    let t = 0;
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy || (b.closest(".codeblock")?.querySelector("pre")?.textContent ?? "")); } catch { return; }
      b.classList.add("is-done");
      clearTimeout(t);
      t = window.setTimeout(() => b.classList.remove("is-done"), 1600);
    });
  });

  // 6) シート: data-open="id" で開き、data-close か背景のクリックで閉じる (Esc は dialog が処理する)
  each(root, "[data-open]", (b) =>
    b.addEventListener("click", () => (document.getElementById(b.dataset.open!) as HTMLDialogElement | null)?.showModal()),
  );
  each<HTMLDialogElement>(root, "dialog.sheet", (d) =>
    d.addEventListener("click", (e) => { if (e.target === d || (e.target as Element).closest("[data-close]")) d.close(); }),
  );

  // 7) テーマ: ライト / ダーク / システム
  each(root, "[data-set-theme]", (b) => { b.addEventListener("click", () => setTheme(b.dataset.setTheme as "light")); markTheme(); });

  // 8) 色のテーマを選ばせるとき: <button data-set-accent="mint">。選んだものは、次に来たときも使う
  each(root, "[data-set-accent]", (b) => { b.addEventListener("click", () => setAccent(b.dataset.setAccent!)); markAccent(); });

  // 9) キャラクター紹介 (.showcase): 5 秒ごとに次へ。載せている間・入力中は止まる。動きを減らす設定なら、自動では動かない
  each(root, ".showcase", (box) => {
    const panels = [...box.querySelectorAll<HTMLElement>(".showcase__panel")], thumbs = [...box.querySelectorAll<HTMLButtonElement>(".thumb")];
    const btn = box.querySelector<HTMLButtonElement>(".showcase__play");
    let cur = 0, timer = 0, stopped = reduce;
    const show = (i: number) => {
      cur = (i + panels.length) % panels.length;
      panels.forEach((p, k) => { p.classList.toggle("is-active", k === cur); p.inert = k !== cur; });
      thumbs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === cur)));
    };
    const play = () => {
      clearTimeout(timer);
      if (!box.isConnected) return;
      box.classList.remove("is-playing", "is-paused");
      if (stopped) return;
      void box.offsetWidth; // 輪を、はじめから
      box.classList.add("is-playing");
      timer = window.setTimeout(() => { show(cur + 1); play(); }, 5000);
    };
    const hold = () => { if (!stopped) { clearTimeout(timer); box.classList.add("is-paused"); } };
    box.classList.add("is-js");
    box.classList.toggle("is-auto", !reduce);
    btn?.addEventListener("click", () => {
      stopped = !stopped;
      box.classList.toggle("is-stopped", stopped);
      btn.setAttribute("aria-pressed", String(stopped));
      play();
    });
    thumbs.forEach((t, i) => {
      t.addEventListener("click", () => { show(i); play(); });
      t.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { show(cur + d); thumbs[cur]!.focus(); } });
    });
    box.addEventListener("pointerenter", hold);
    box.addEventListener("pointerleave", play);
    box.addEventListener("focusin", hold);
    box.addEventListener("focusout", play);
    show(0);
    play();
  });

  // 10) 絞り込み: <div class="filter seg" data-filter-for="一覧の id"> のボタン (data-filter) と、行の data-kind。空なら全部
  each(root, "[data-filter-for]", (f) => {
    const rows = [...document.querySelectorAll<HTMLElement>(`#${f.dataset.filterFor} [data-kind]`)], btns = [...f.querySelectorAll<HTMLButtonElement>("[data-filter]")];
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      let i = 0;
      rows.forEach((r) => {
        r.classList.remove("is-shown");
        r.hidden = !!b.dataset.filter && r.dataset.kind !== b.dataset.filter;
        if (!r.hidden) { r.style.setProperty("--i", String(Math.min(i++, 8))); void r.offsetWidth; r.classList.add("is-shown"); }
      });
    }));
  });

  // 11) 下にひらく一覧
  each(root, "[data-expand]", (b) => b.addEventListener("click", () => {
    const el = document.getElementById(b.dataset.expand!);
    if (el) { el.hidden = !el.hidden; b.setAttribute("aria-expanded", String(!el.hidden)); }
  }));
}
