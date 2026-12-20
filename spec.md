# mashiro3.com 現行サイト機能一覧（移行元仕様メモ）

- 調査対象: `C:\Users\mashi\Documents\programs\mashiro3\mashiro3com`（HEAD: `122a34c replace kawaii player`）
- 調査日: 2026-12-03
- 目的: 全面移行にあたり、現行機能の取りこぼしを防ぐためのチェックリスト
- 本番URL: `https://www.mashiro3.com`（manifest / リンクタグでは `https://mashiro3.com`）

---

## 1. 技術スタック（現行）

| 項目 | 内容 |
|---|---|
| フレームワーク | Next.js 15.4.10（App Router）/ React 19.2.3 / TypeScript |
| スタイル | Tailwind CSS v4 + shadcn/ui（avatar, badge, button, card, separator, sonner）+ tw-animate-css |
| アニメーション | framer-motion |
| アイコン | react-icons（io5 / fa6 / si / tb）, lucide-react, @web3icons/react |
| テーマ | next-themes（light / dark / system、class方式） |
| トースト | sonner |
| フォント | LINE Seed JP（ローカル woff2: Th100 / Rg400 / Bd700 / Eb800）|
| PWA | @ducanh2912/next-pwa（dev では無効、`public/sw.js` を生成）|
| DB | Upstash Redis（訪問者カウンタ）|
| 外部API | Alchemy NFT API（ETH / Polygon）|
| パッケージ管理 | bun（`bun.lock`）|
| ホスティング | Vercel 想定（`.vercel` が .gitignore）|
| 画像許可ドメイン | `github.com`（next/image）|

### 必要な環境変数
- `ALCHEMY_API_KEY`（/web3 の NFT 取得）
- Upstash Redis 用（`Redis.fromEnv()` → `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`）

---

## 2. ルーティング一覧

| パス | 種別 | 概要 | sitemap | トップからの導線 |
|---|---|---|---|---|
| `/` | (main) | プロフィール（リンク集） | ○ | - |
| `/service` | (main) | サービス一覧 | ○ | ○（Services）|
| `/game` | (main) | ゲーム一覧 | ○ | ×（/service 経由のみ）|
| `/software` | (main) | ソフトウェア一覧 | **×** | ×（/service 経由のみ）|
| `/character` | (main) | キャラクター紹介 | **×** | ○（Characters）|
| `/web3` | (main) | Web3 情報・NFT | **×** | ○（Web3 ボタン）|
| `/heisei` | 独立 | 平成風ホームページ（タイムマシン）| ○ | ○（Timemachine）|
| `/heisei/link` | 独立 | 平成風リンク同盟ページ | ○ | /heisei メニュー経由 |
| 404 | - | not-found ページ | - | - |
| `/sitemap.xml` | メタ | 自動生成 | - | - |
| `/robots.txt` | 静的 | AIクローラ拒否設定あり | - | - |
| `/manifest.json` | 静的 | PWA マニフェスト | - | - |

※ `.next` のビルドキャッシュに `/chibi` の痕跡あり（settings.local.json にも `/chibi` への curl 許可）。現行では `/character` に改名済み。**旧 `/chibi` からのリダイレクトは未設定**。

---

## 3. ページ別機能

### 3.1 `/` プロフィールページ（`ClientProfilePage.tsx`）
- ガラス風カード（`glassmorphism`）にアバター（`https://github.com/mashiro3com.png`、ホバーで拡大）、名前「ましろ㌠」、肩書き「Game / Dev / Accounting」
- **メインリンク（2列グリッド、6個）**
  1. Services → `/service`
  2. Blog → `https://blog.mashiro3.com`
  3. Discord Server → `https://discord.gg/sa8VhPuzhv`
  4. Timemachine → `/heisei`（赤→青→紫のグラデーション特別スタイル）
  5. Dashboard → `https://dash.mashiro3.com`
  6. Characters → `/character`
- **Web3 セクション**（2ボタン）
  - 「About ましろ㌠GO (MSR3)」→ `/web3#go`（プライマリ色）
  - 「mashiro3.brave information」→ `/web3`
- **Socials（3列、6個）**: Sharkey(`s.mashiro3.com/@mashirovoc`) / X(`@mashiro3com`) / Instagram(`mashiro3com`) / Steam(`mashirovoc`) / Twitch(`mashiro3com`) / GitHub(`mashiro3com`)
- **IDs（クリックでコピー、3個）**: Discord `mashirovoc` / Riot `mashiro3#0000` / Email `me@mashiro3.com`
- 外部リンクは `target=_blank`、`*.mashiro3.com` 以外は `rel="noopener noreferrer"`
- 入場アニメーション（stagger、ボタンの hover:scale 1.05 / tap:scale 0.95）
- データ定義に `web3.domain` / `web3.coins`（MSR3,BAT,ETH,SOL,BTC,MATIC）/ `lamb`(`https://lamb.moe`) / `serverUrl` があるが **画面では未使用**（デッドデータ）

### 3.2 `/service` サービス一覧
2列グリッドの正方形カード、8件:
| 名称 | リンク |
|---|---|
| Games | `/game`（内部）|
| Softwares | `/software`（内部）|
| Blog | `https://blog.mashiro3.com` |
| Media | `https://media.mashiro3.com` |
| Search | `https://search.mashiro3.com` |
| Auth | `https://auth.mashiro3.com` |
| Drive | `https://drive.mashiro3.com` |
| Sharkey | `https://s.mashiro3.com` |

- title: 「Services」/ 説明「ましろ㌠が運営しているサービスです。」

### 3.3 `/game` ゲーム一覧
- 「ゲーム」（metadata title）。2件:
  - League Sliding Puzzle → `https://leaguepuzzle.mashiro3.com`
  - Minecraft ましろ鯖 → `https://minecraft.mashiro3.com`

### 3.4 `/software` ソフトウェア一覧
6件:
| 名称 | リンク |
|---|---|
| ましろ㌠ツール | `https://tool.mashiro3.com` |
| ましろ㌠サウンド | `https://sound.mashiro3.com` |
| kawaiiplayer2 | `https://kawaiiplayer2.mashiro3.com/` |
| Kawaii Sound Studio | `https://kawaiisoundstudio.mashiro3.com/` |
| Vocal Editor | `https://vocaledit.mashiro3.com/` |
| Nightcore Creator | `https://nightcore.mashiro3.com/` |

### 3.5 `/character` キャラクター紹介（`ChibiPickPage.tsx`、約760行・最も複雑）
- 3グループ（表示順）: **mashiro3 / Gothic / Software**
- 10キャラ:
  | グループ | 名前 | 画像 | 外部リンク |
  |---|---|---|---|
  | mashiro3 | ましろ㌠（新/旧の2バリアント）| chibi_n.png / chibi.png | なし |
  | mashiro3 | アイリス | chibi_iris.png | なし |
  | mashiro3 | ポップちゃん | chibi_popchan.png | なし |
  | mashiro3 | クオリア | chibi_qnt.png | `quantum.mashiro3.com` |
  | Software | かわそふと | chibi_kawaiisoft.png | `kawaiiplayer.mashiro3.com` ※他所は kawaiiplayer**2** |
  | Software | ナイコア | nightcore-chan-tachie.png | `nightcore.mashiro3.com` |
  | Software | ボカえでぃ | vocaedi-chan-tachie.png | `vocaledit.mashiro3.com` |
  | Gothic | ミルフィー | chibi_millefy.png | なし |
  | Gothic | ヴィオラ | chibi_viola.png | なし |
  | Gothic | ロゼック | chibi_rosec.png | なし |
- 各キャラ属性: name / role / color / glowColor / description / tags / href(nullable) / variants(任意)
- **機能**
  - 選択中キャラの大表示 + 情報パネル（グループ名・役割・説明・タグ・外部リンクボタン）
  - キャラ固有色のグロー / 背景演出、切替時のフラッシュ＋バースト演出
  - 下部にグループ別キャラ選択カード（hover 状態あり、クリックで選択）
  - **5秒ごとの自動切替**（rAF ベース、ページ上にマウスが乗っている間は一時停止、「next in Ns」/「— paused —」表示＋プログレスバー）
  - 前/次ボタン、キーボード ←/→ 操作（操作でタイマーリセット）
  - バリアント切替（ましろ㌠の新/旧、`aria-pressed`）
  - ダーク/ライトに応じた色調整（`resolvedTheme`）
  - 初回 ready 遅延(100ms)後の登場アニメーション（spring）
- metadata: title「キャラクター紹介」/ description あり

### 3.6 `/web3` Web3 ページ（`page.tsx` + `ClientWeb3Page.tsx`、約450行）
- **サーバー側データ取得**: Alchemy NFT API v3 `getNFTsForOwner` を ETH mainnet / Polygon mainnet 並列取得、`revalidate: 3600`（1時間 ISR 相当）、ミント日時 or 最終更新日時の降順ソート、失敗時は空配列
  - ウォレットアドレス（公開情報）: `0x94E86B04c6A74216D45A2a72131292074c2DF134`
- **ヒーロー**: 六角形マスク付きアバター（Alchemy CDN の NFT 画像を直指定 → フォールバックで NFT 先頭 / GitHub アイコン）、Web3 バッジ、タイトル「ましろ㌠ Web3」、`mashiro3.brave` ドメイン表示＋コピーボタン、Unstoppable Domains（`https://ud.me/mashiro3.brave`）リンク
- **トークンアイコン帯**: MSR3 / ETH / SOL / BTC / BAT / MATIC（grayscale → hover でカラー）
- **`#go` セクション「ましろ㌠GO (MSR3)」**（Polygon Network バッジ）
  - レート表示 `1 MSR3 = 0 POL = 0 JPY`（カウントアップアニメ）
  - 発行量 `1,000,000`（カウントアップアニメ）
  - 「【MSR3トークンに関する重要事項説明】」: 暗号資産・有価証券に非該当、経済的価値を持たない、換金/転売禁止 等の**法的免責文言（文言は一字一句保持すること）**
  - コントラクトアドレス `0x03388aDf7856E0d5fe9E6fE10d4d91DbAe618790` のコピーボタン
  - Thirdweb リンク `https://thirdweb.com/polygon/<contract>`
- **NFT Collections**: 取得件数バッジ（`N NFTS`）、OpenSea プロフィール `https://opensea.io/mashirovoc` リンク、NFT カードグリッド（画像 / コレクション名 / 名前 / OpenSea 個別リンク。チェーンは画像URLに "polygon" を含むかで判定、画像なし時の警告表示あり）
- ページ全体で `ChibiDecoration` を非表示にする特例（`pathname.startsWith("/web3")`）
- metadata title: 「Web3」

### 3.7 `/heisei` 平成風ホームページ（タイムマシン）
独立レイアウト（`app/heisei/layout.tsx`、`app/(main)` 外）。**2000年代個人サイト風の演出ページ**。
- レイアウト: 左サイドバー（幅 w-50、スクロール可）＋右メイン、MS PGothic 系フォント、白背景、専用スクロールバー（`.heisei-scrollbar`）、`<body>` 背景を白に強制上書き（ダークモード無効化）
- サイドバー: 「ましろ㌠」見出し（マゼンタ）、アバター、**キリ番カウンタ**、メニュー（トップ / リンク同盟（駅） / ブログ(外部) / タイムマシン=`/` に戻る）
- メイン上部: **流れる文字（マーキー）**「いらっしゃいませ！ … 最終更新日：平成３８年１月２９日 …」（framer-motion で無限ループ、15秒）
- `/heisei` 本文: 挨拶、「ましろ㌠の紹介」、肩書き「バーチャルネットアイドル」、「未来へ戻りたい方はこちら」(`/`)、プロフィール（平成38年1月29日開設、近況）、連絡先（Discord `mashirovoc` / ツイッター `mashirovoc` / ミスキー `@mashirovoc@s.mashiro3.com`）、バナー画像(200x40)、リンクフリー表記
- ※「平成38年」= 2026年。世界観設定（架空の元号）

### 3.8 `/heisei/link` リンク同盟（駅）
- 当サイトバナー(`/banner/banner.png` 200x40)、サイト名/URL、**リンク用 HTML タグ**（readonly textarea）
- 「お世話になっているサイト様」リンク集（現状1件: ちゆ１２歳 `https://tiyu.to/`、バナー `/banner/tiyu_bar.gif`）。バナー無し時は「NO BANNER」プレースホルダー、リンクは `rel="noreferrer noindex"`
- 「[ トップに戻る ]」→ `/heisei`

### 3.9 404 ページ（`not-found.tsx`）
- 「ページが見つかりません」＋ヘルプアイコン＋「トップへ戻る」ボタン

---

## 4. 共通機能・コンポーネント

| 機能 | 実装 | 備考 |
|---|---|---|
| 訪問者カウンタ（キリ番） | `app/actions/counter.ts`（Server Action）+ `HeiseiCounter` | Upstash Redis の `page_views` を INCR。Cookie `v_tok`（24h, httpOnly, lax）が無い訪問のみ加算、あれば値を取得するだけ。8桁ゼロ埋め・緑の7セグ風表示。エラー時 0。**/heisei のみ表示** |
| テーマ切替 | `ThemeSwitcher`（右下固定、3ボタン＋スライド式インジケーター） | light/dark/system、defaultTheme=system。**URL に "heisei" を含むページでは非表示** |
| ホームボタン | `HomeButton`（右下、テーマ切替の上） | `/` では非表示。heisei 配下では非表示（FloatingMenus 経由）|
| FloatingMenus | 上2つをまとめて制御 | `<ThemeProvider>` 内の全ページに配置 |
| ちびキャラ装飾 | `ChibiDecoration`（右下固定、opacity 20%、上下にふわふわ 5s ループ） | `(main)` レイアウト内のみ、`/web3` 以外 |
| ページ遷移アニメ | `(main)/template.tsx`（fade + y:10 → 0, 0.3s）| heisei には無し |
| コピーボタン | `CopyButton`（list / grid 2形態）+ web3 内 `InlineCopyButton` | clipboard 書込み + sonner トースト「◯◯ をコピーしました！」|
| 展開カード | `ExpandableGameCard` | **現状どこからも使われていない**（未使用コンポーネント）|
| トースト | sonner（`top-right`）| |
| ガラス風スタイル | `.glassmorphism`（globals.css）| |
| ダークモード | `.dark` CSS 変数（oklch）| shadcn 標準トークン |
| 共通メタデータ | title template「%s / ましろ㌠」、default「ましろ㌠」、description「ましろ㌠のご紹介です。」、`lang="ja"` | OGP / Twitter Card は**未設定** |
| 共通フォント | LINE Seed JP 4ウェイト | heisei は MS PGothic 系を指定 |

---

## 5. SEO / PWA / インフラ

- **sitemap**（`app/sitemap.ts`）: `/`, `/game`, `/service`, `/heisei`, `/heisei/link`（monthly, priority 0.8）。※ `route === ""` 判定のため `/` も 0.8 になる（意図は 1.0 と思われる）。`/software` `/character` `/web3` が未掲載
- **robots.txt**: `Content-signal: search=yes,ai-train=no`、AI系クローラ拒否（Amazonbot, Applebot-Extended, Bytespider, CCBot, ChatGPT-User, ClaudeBot, Google-Extended, GPTBot, ImagesiftBot, Magpie-Crawler, Meltwater, meta-externalagent, OAI-SearchBot, PerplexityBot, PetalBot, YouBot）、その他は許可、Sitemap 指定
- **PWA**: manifest（name「ましろ㌠公式」/ short_name「ましろ㌠」/ standalone / theme・background `#171717` / lang ja / start_url・scope `https://mashiro3.com`（絶対URL固定）/ icon 512 maskable + any）、Service Worker 自動生成（`sw.js`, `workbox-*.js` は **生成物**で git 管理されているが移行時は再生成でよい）
- `trailingSlash: false`
- favicon: `app/favicon.ico`

### 静的アセット（`public/`）
- `banner/banner.png`（200x40 自サイトバナー）, `banner/tiyu_bar.gif`
- `chibi/*.png` 10種 + 立ち絵2種（nightcore / vocaedi）
- `icon.png`, `icon512_maskable.png`, `icon512_rounded.png`, `tokenIcon.jpeg`（MSR3トークン画像）
- `manifest.json`, `robots.txt`

---

## 6. 外部連携サイト（`*.mashiro3.com` サブドメイン）

リンク先として参照されているもの（移行後もURL維持が必要）:
`blog` / `dash` / `media` / `search` / `auth` / `drive` / `s`(Sharkey) / `leaguepuzzle` / `minecraft` / `tool` / `sound` / `kawaiiplayer2` / `kawaiisoundstudio` / `vocaledit` / `nightcore` / `quantum` / `kawaiiplayer`

その他の外部: Discord 招待 / X / Instagram / Steam / Twitch / GitHub / OpenSea / Thirdweb / Unstoppable Domains / tiyu.to / Alchemy API / Upstash Redis

---

## 7. 現行の課題・気づき（移行時に決めること）

1. **sitemap 漏れ**: `/software` `/character` `/web3`
2. **sitemap priority バグ**: `/` が 1.0 にならない（`route === ""`）
3. **旧 `/chibi` → `/character` のリダイレクト無し**
4. **未使用コード**: `ExpandableGameCard`、プロフィールの `web3.coins` / `lamb` / `serverUrl` / `domain`
5. **リンク不統一**: かわそふとは `kawaiiplayer`、ソフトウェア一覧は `kawaiiplayer2`
6. **OGP / Twitter Card / canonical 未設定**
7. **`/game` `/software` は /service 経由のみ**でトップから直行できない
8. **heisei 判定が `pathname.includes("heisei")`**（部分一致）で脆い
9. **MSR3 の免責文言**は法的意味を持つ文章のため、移行時に改変しない
10. **カウンタの Redis キー `page_views` の現在値**を移行先でも引き継ぐ必要あり（カウンタ値が 0 に戻らないように）
11. `manifest.json` の `start_url` / `scope` が絶対URL固定（ドメイン変更時は要修正）
12. Web3 の NFT 取得は ALCHEMY_API_KEY 必須（無いと空表示）
13. README は create-next-app の初期テンプレのまま

---

## 8. 移行チェックリスト（機能単位）

- [ ] プロフィール `/`（リンク6 / Web3 2 / Socials 6 / IDs 3 コピー）
- [ ] `/service`（8件）/ `/game`（2件）/ `/software`（6件）
- [ ] `/character`（10キャラ・3グループ・自動切替・キーボード・バリアント・演出）
- [ ] `/web3`（NFT取得 ETH+Polygon / MSR3 説明・免責 / コピー / 外部リンク）
- [ ] `/heisei` + `/heisei/link`（独立レイアウト・マーキー・キリ番カウンタ・リンクタグ）
- [ ] 訪問者カウンタ（Redis `page_views` + Cookie `v_tok` 24h）
- [ ] テーマ切替（light/dark/system）・ホームボタン・ちびキャラ装飾
- [ ] 404 ページ
- [ ] metadata（title template）/ sitemap / robots.txt / manifest / PWA / favicon
- [ ] フォント（LINE Seed JP）/ ガラス風 UI / ページ遷移アニメ
- [ ] 全アセット（`public/`）移行
- [ ] 環境変数（`ALCHEMY_API_KEY`, Upstash）設定
- [ ] 全外部リンクの疎通確認
