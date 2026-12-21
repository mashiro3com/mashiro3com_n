export const GET = () =>
  new Response(
    JSON.stringify({
      serverInfo: { name: "mashiro3-site", title: "mashiro3.com", version: "1.0.0" },
      description: "mashiro3.com のサービス・キャラクター・リンク・配布ソフトを読み取る MCP サーバー（読み取り専用・認証なし）。",
      transport: { type: "streamable-http", endpoint: "https://mashiro3.com/mcp" },
      capabilities: { tools: {} },
      authentication: { required: false },
    }, null, 2),
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
