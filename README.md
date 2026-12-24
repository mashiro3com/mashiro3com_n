# mashiro3.com

ましろ㌠の公式サイト。キャラクター、サービス、ソフトウェアの紹介と配布アーカイブ。

**Astro · TypeScript · Bun**

[公式サイト / Web](https://mashiro3.com/)

---

Astro 5 + bun の静的サイト（Cloudflare Pages 向け）。JS はテーマ切替・コピーボタン・キャラクター自動再生・スクロール演出のみ。

```bash
bun install
bun run dev        # フォントのサブセット化 → astro dev
bun run build      # dist/ に静的出力
bun run chibi      # art-src/chibi の元画像を体の面積をそろえて、同じ大きさ・同じ足元の位置に正規化 → src/assets/chibi
```

- Cloudflare Pages: Build command `bun run build` / Output directory `dist`
- テーマ: Apple 風（ライトは白背景、ダークは黒、アクセントは青）。アニメーションは `src/styles/global.css`、reduced motion で停止。ライト / ダーク / システム（`<html data-theme>` と localStorage）
- フォント: `fonts-src/` の LINE Seed JP 全体版から、`src/` 内で使う文字だけを `public/fonts/` に生成（ビルド時に自動、git管理外）
- Archive: `src/data/site.ts` の `archive` 配列にダウンロード項目を追加（name / href 必須、version / date / size / text 任意）
- 旧URL（/chibi /character /service /game /software）は `public/_redirects` でトップのアンカーへ転送
