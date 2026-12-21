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
export const onRequestGet = () => new Response("Method Not Allowed: POST JSON-RPC to this endpoint.", { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS } });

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
