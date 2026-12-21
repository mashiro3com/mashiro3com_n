// Cloudflare Pages Function: 読み取り専用・ステートレスな MCP サーバー (Streamable HTTP, JSON-RPC)。
// データはビルド時に生成される /site.json を読む。サイトとデータが1か所で済む。
const PROTOCOL = "2025-06-18";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version" };

const tools = [
  { name: "list_services", description: "運営・開発しているサービスの一覧。kind で絞り込める。", inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["Game", "Web service", "Software", "Tools"] } } } },
  { name: "list_characters", description: "キャラクターの一覧。", inputSchema: { type: "object", properties: {} } },
  { name: "list_downloads", description: "配布中のソフトと、バージョンごとのダウンロードURL。", inputSchema: { type: "object", properties: { include_deprecated: { type: "boolean" } } } },
  { name: "get_contact", description: "SNS・連絡先・Discordサーバーの招待リンク。", inputSchema: { type: "object", properties: {} } },
  { name: "search", description: "サービス・キャラクター・ソフトを文字列で横断検索する。", inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
];
for (const t of tools) t.annotations = { readOnlyHint: true, openWorldHint: false };

function run(name, args, d) {
  switch (name) {
    case "list_services": return args.kind ? d.services.filter((s) => s.kind === args.kind) : d.services;
    case "list_characters": return d.characters;
    case "list_downloads": return args.include_deprecated ? d.archive : d.archive.filter((a) => !a.deprecated);
    case "get_contact": return { socials: d.socials, contacts: d.contacts, discord: d.discord };
    case "search": {
      const q = String(args.query ?? "").toLowerCase();
      if (!q) throw new Error("query is required");
      const hit = (o) => JSON.stringify(o).toLowerCase().includes(q);
      return { services: d.services.filter(hit), characters: d.characters.filter(hit), downloads: d.archive.filter(hit).map(({ name, platform, text }) => ({ name, platform, text })) };
    }
    default: return undefined;
  }
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });
const rpcErr = (id, code, message) => json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

export const onRequestOptions = () => new Response(null, { status: 204, headers: CORS });
const page = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="robots" content="noindex"><title>MCP / ましろ㌠</title>
<style>
:root{--bg:#f7f4f2;--fg:#1f1b19;--mut:#6b625d;--card:#fff;--line:#e4ddd8;--acc:#c8553d}
@media(prefers-color-scheme:dark){:root{--bg:#151210;--fg:#f3eeea;--mut:#a39a94;--card:#1e1a17;--line:#332d29;--acc:#f0866d}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.7 system-ui,-apple-system,"Hiragino Sans","Yu Gothic",sans-serif;padding:max(24px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(40px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
main{max-width:640px;margin:0 auto;display:grid;gap:20px}h1{font-size:1.75rem;line-height:1.2;margin:8px 0 0}p{margin:0;color:var(--mut)}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;display:grid;gap:10px}h2{font-size:1rem;margin:0}
code{font:0.9rem ui-monospace,Consolas,monospace;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;display:block;overflow-x:auto;white-space:pre;color:var(--fg)}
ul{margin:0;padding-left:1.2em;color:var(--mut)}li b{color:var(--fg);font-family:ui-monospace,Consolas,monospace;font-weight:600}
a{color:var(--acc)}.pill{justify-self:start;font-size:.8rem;border:1px solid var(--line);border-radius:999px;padding:2px 10px;color:var(--mut)}
</style></head><body><main>
<span class="pill">MCP サーバー · 読み取り専用 · 認証なし</span>
<h1>これは AI 用の入り口です</h1>
<p>ブラウザで開くと説明だけが出ます。AI アプリに登録すると、ましろ㌠のサービスやダウンロードを AI が直接調べられます。</p>
<section class="card"><h2>Claude Code に登録</h2><code>claude mcp add --transport http mashiro3 https://mashiro3.com/mcp</code></section>
<section class="card"><h2>その他のクライアント</h2><p>Remote MCP (Streamable HTTP) の URL に次を指定してください。</p><code>https://mashiro3.com/mcp</code></section>
<section class="card"><h2>使えるツール</h2><ul>
<li><b>list_services</b> サービス一覧</li><li><b>list_characters</b> キャラクター</li><li><b>list_downloads</b> 配布ソフトと DL リンク</li><li><b>get_contact</b> SNS・連絡先</li><li><b>search</b> 横断検索</li></ul></section>
<p><a href="/">サイトに戻る</a> · <a href="/llms.txt">llms.txt</a> · <a href="/site.json">site.json</a></p>
</main></body></html>`;

export const onRequestGet = ({ request }) => {
  // MCP クライアントが SSE を要求した場合は仕様どおり 405。人間のブラウザには説明ページを返す。
  if ((request.headers.get("accept") ?? "").includes("text/event-stream"))
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS } });
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
};

export async function onRequestPost({ request, env }) {
  let msg;
  try { msg = await request.json(); } catch { return rpcErr(null, -32700, "Parse error"); }
  if (Array.isArray(msg)) return rpcErr(null, -32600, "Batch requests are not supported");
  const { id, method, params = {} } = msg;
  if (id === undefined) return new Response(null, { status: 202, headers: CORS }); // notification
  switch (method) {
    case "initialize":
      return json({ jsonrpc: "2.0", id, result: { protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: { name: "mashiro3-site", version: "1.0.0" }, instructions: "mashiro3.com の公開情報を返す読み取り専用サーバー。" } });
    case "ping": return json({ jsonrpc: "2.0", id, result: {} });
    case "tools/list": return json({ jsonrpc: "2.0", id, result: { tools } });
    case "tools/call": {
      const res = await env.ASSETS.fetch(new URL("/site.json", request.url));
      const data = await res.json();
      try {
        const out = run(params.name, params.arguments ?? {}, data);
        if (out === undefined) return rpcErr(id, -32602, `Unknown tool: ${params.name}`);
        return json({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], structuredContent: Array.isArray(out) ? { items: out } : out } });
      } catch (e) {
        return json({ jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: String(e.message ?? e) }] } });
      }
    }
    default: return rpcErr(id, -32601, `Method not found: ${method}`);
  }
}
