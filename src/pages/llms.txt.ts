import { publicData } from "../data/public";

export const GET = () => {
  const d = publicData();
  const L: string[] = [];
  L.push(`# ${d.name}`, "", `> ${d.description}`, "");
  L.push("機械可読データ: /site.json（全データ） / MCP: /mcp（Streamable HTTP, 読み取り専用） / WebMCP: ブラウザ上で自動登録", "");
  L.push("## ページ", ...d.pages.map((p) => `- [${p.title}](${d.site}${p.path})`), "");
  for (const k of d.serviceKinds) {
    L.push(`## Services: ${k}`, ...d.services.filter((s) => s.kind === k).map((s) => `- [${s.name}](${s.href}): ${s.text}`), "");
  }
  L.push("## キャラクター", ...d.characters.map((c) => `- ${c.name}（${c.group} / ${c.role}）: ${c.text}${c.href ? ` ${c.href}` : ""}`), "");
  L.push("## SNS・連絡先", ...d.socials.map((s) => `- [${s.name}](${s.href}): ${s.id}`), ...d.contacts.map((c) => `- ${c.name}: ${c.value}`), `- Discord サーバー: ${d.discord}`, "");
  L.push("## Archive（配布中のソフト）", ...d.archive.map((a) => `- ${a.name}（${a.platform}${a.deprecated ? "・非推奨" : ""}）${a.versions ? `最新 ${a.versions[0].version}` : a.href}: ${a.text}`), "");
  L.push("## Assets（3Dモデルの配布）", ...d.models.map((m) => m.files
    ? `- ${m.name}（${m.height}・骨${m.bones}本）: ${m.files.map((f) => `[${f.label} ${f.size}](${f.href})`).join(" / ")}`
    : `- ${m.name}（${m.height}・骨${m.bones}本）: ${m.distributedAt} で配布`), "");
  return new Response(L.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
