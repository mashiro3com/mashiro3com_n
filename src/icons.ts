// アイコンは Lucide (https://lucide.dev/icons)。名前はサイトの表記と同じ。GPUI・macroquad とも同じ名前。
// 全部のデータを読むので、ブラウザで動くコード (<script> や ui.ts) からは読み込まない。.astro の --- の中だけで使う
import nodes from "lucide-static/icon-nodes.json";

export type IconName = keyof typeof nodes;
/** <svg> の中身。無い名前なら、似た名前を出して止める */
export function iconBody(name: string): string {
  const list = (nodes as unknown as Record<string, [string, Record<string, string>][]>)[name];
  if (!list) throw new Error(`Lucide にアイコンがありません: ${name} (近い名前: ${Object.keys(nodes).filter((n) => name.split("-").some((w) => n.includes(w))).slice(0, 8).join(", ") || "なし"})`);
  return list.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join("");
}
