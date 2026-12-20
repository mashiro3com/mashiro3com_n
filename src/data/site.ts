import n from "../assets/chibi/chibi_n.webp";
import iris from "../assets/chibi/chibi_iris.webp";
import pop from "../assets/chibi/chibi_popchan.webp";
import qnt from "../assets/chibi/chibi_qnt.webp";
import kawaii from "../assets/chibi/chibi_kawaiisoft.webp";
import night from "../assets/chibi/nightcore-chan-tachie.webp";
import voca from "../assets/chibi/vocaedi-chan-tachie.webp";
import millefy from "../assets/chibi/chibi_millefy.webp";
import viola from "../assets/chibi/chibi_viola.webp";
import rosec from "../assets/chibi/chibi_rosec.webp";

export { n as avatar };

export const DISCORD = "https://discord.gg/sa8VhPuzhv";

export type Character = {
  name: string;
  group: string;
  role: string;
  text: string;
  image: ImageMetadata;
  href?: string;
};

export const characters: Character[] = [
  { name: "ましろ㌠", group: "mashiro3", role: "ゲーム / 開発 / 会計", text: "サイトのオーナー。ゲーム・開発・会計が得意。", image: n },
  { name: "アイリス", group: "mashiro3", role: "Super Intelligence AI", text: "ましろ㌠を支えるスーパーインテリジェンスAI。", image: iris },
  { name: "ポップちゃん", group: "mashiro3", role: "Game / Pop", text: "ゲームコントローラーのリボンがトレードマークの、元気でポップな女の子。", image: pop, href: "https://kawaiiplayer2.mashiro3.com/" },
  { name: "クオリア", group: "mashiro3", role: "Quantum Entity", text: "量子をモチーフにした不思議な存在。観測されるまで姿が定まらない。", image: qnt, href: "https://quantum.mashiro3.com/" },
  { name: "かわそふと", group: "Software", role: "Mascot", text: "かわいいソフトウェアの化身。", image: kawaii, href: "https://kawaiisoundstudio.mashiro3.com/" },
  { name: "ナイコア", group: "Software", role: "DJ / Nightcore", text: "ナイトコアを体現するDJキャラクター。", image: night, href: "https://nightcore.mashiro3.com/" },
  { name: "ボカえでぃ", group: "Software", role: "Vocal Editor", text: "ボーカル編集ソフトの化身。", image: voca, href: "https://vocaledit.mashiro3.com/" },
  { name: "ミルフィー", group: "Gothic", role: "Gothic Sweet", text: "銀髪にクロスとハートをまとった、ゴシックで甘い雰囲気の女の子。", image: millefy },
  { name: "ヴィオラ", group: "Gothic", role: "Gothic Violet", text: "紫のリボンとレースをまとった、物静かでゴシックな銀髪の女の子。", image: viola },
  { name: "ロゼック", group: "Gothic", role: "Gothic Punk", text: "黒と赤のメッシュ髪に、くまのぬいぐるみを抱えたパンクなゴシック少女。", image: rosec },
];

const DISTRIBUTION = "https://distribution.mashiro3.com";

export type ArchiveVersion = { version: string; date: string; size: string; href: string };
// versions は新しい順。先頭が最新版で、2つ以上あるときは「ダウンロード」の右に▽が出て選べる。
// deprecated = 非推奨 (ダウンロードはできる)。unpublished = 公開停止 (ダウンロードを出さない)。
export type ArchiveItem = { name: string; platform: string; text: string; deprecated?: boolean; unpublished?: boolean; versions: ArchiveVersion[] };

// 現在公開中の kawaiiplayer2 と、7z のパッケージは載せない。
export const archive: ArchiveItem[] = [
  {
    name: "kawaii-player", platform: "Windows", text: "かわいい音楽・動画プレイヤー。",
    versions: [
      { version: "1.0.1", date: "2026-06-16", size: "23.6 MB", href: `${DISTRIBUTION}/kawaii-player/1.0.1/kawaii-player-installer.exe` },
      { version: "1.0.0", date: "2026-06-14", size: "23.6 MB", href: `${DISTRIBUTION}/kawaii-player/1.0.0/kawaii-player-installer.exe` },
    ],
  },
  {
    name: "kawaii-player（Mac）", platform: "macOS", text: "かわいい音楽・動画プレイヤーの Mac 版。", deprecated: true,
    versions: [
      { version: "1.0.1", date: "2026-06-16", size: "48.1 MB", href: `${DISTRIBUTION}/kawaii-player-mac/1.0.1/kawaii-player_0.1.0_universal.dmg` },
    ],
  },
  {
    name: "nightcore-creator", platform: "Windows", text: "曲をナイトコア風に変換するツール。",
    versions: [
      { version: "0.1.0", date: "2026-09-23", size: "15.6 MB", href: `${DISTRIBUTION}/nightcore-creator/0.1.0/nightcore-app_0.1.0_x64-setup.exe` },
    ],
  },
  {
    name: "mashiro3GRID", platform: "Windows", text: "新感覚ブックマーク。",
    versions: [
      { version: "0.1.0", date: "2026-09-23", size: "75.1 MB", href: `${DISTRIBUTION}/mashiro3GRID/0.1.0/mashiro3GRID_0.1.0_x64-setup.exe` },
    ],
  },
  {
    name: "mashiro3IMDL", platform: "Windows", text: "インターネット動画ダウンロードツール。", unpublished: true,
    versions: [
      { version: "0.1.0", date: "2026-09-22", size: "74.3 MB", href: `${DISTRIBUTION}/mashiro3IMDL/0.1.0/mashiro3IMDL_0.1.0_x64-setup.exe` },
    ],
  },
  {
    name: "rightclick", platform: "Windows", text: "LoL 練習ツール。右クリを鍛える。", deprecated: true,
    versions: [
      { version: "0.1.0", date: "2026-05-08", size: "7.9 MB", href: `${DISTRIBUTION}/rightclick/0.1.0/rightclick.exe` },
    ],
  },
  {
    name: "GlobalBookmarks", platform: "Windows", text: "ウェブのいかなる場所もブックマーク。", deprecated: true,
    versions: [
      { version: "0.1.1", date: "2026-02-26", size: "8.2 MB", href: `${DISTRIBUTION}/GlobalBookmarks-installer/0.1.1/GlobalBookmarks-installer.exe` },
    ],
  },
  {
    name: "mashiro3sound", platform: "Windows", text: "ましろ㌠サウンド。VST 詰め合わせ。",
    versions: [
      { version: "0.1.0", date: "2026-02-22", size: "2.8 MB", href: `${DISTRIBUTION}/mashiro3sound-installer/0.1.0/mashiro3sound-installer.exe` },
    ],
  },
  {
    name: "mashiro3tools", platform: "Windows", text: "ましろ㌠ツール。ユーティリティツール詰め合わせ。", deprecated: true,
    versions: [
      { version: "1.0.0", date: "2026-01-29", size: "101.5 MB", href: `${DISTRIBUTION}/mashiro3tools-amd64-installer/1.0.0/mashiro3tools-amd64-installer.exe` },
    ],
  },
];

export const serviceKinds = ["Game", "Web service", "Software", "Tools"] as const;
export type ServiceKind = (typeof serviceKinds)[number];

export const services: { name: string; kind: ServiceKind; href: string }[] = [
  { name: "Minecraft ましろ鯖", kind: "Game", href: "https://minecraft.mashiro3.com" },
  { name: "LoL スキンビュアー", kind: "Game", href: "https://leagueskins.mashiro3.com" },
  { name: "Morse Code Typer", kind: "Game", href: "https://morse.mashiro3.com" },
  { name: "Sharkey", kind: "Web service", href: "https://s.mashiro3.com" },
  { name: "量子コンピュータ入門", kind: "Web service", href: "https://quantum.mashiro3.com" },
  { name: "kawaiiplayer2", kind: "Software", href: "https://kawaiiplayer2.mashiro3.com/" },
  { name: "kawaiicodeeditor", kind: "Software", href: "https://kawaiicodeeditor.mashiro3.com/" },
  { name: "Kawaii Sound Studio", kind: "Software", href: "https://kawaiisoundstudio.mashiro3.com/" },
  { name: "m3imdl", kind: "Software", href: "https://m3imdl.mashiro3.com/" },
  { name: "m3AMRS", kind: "Software", href: "https://m3amrs.mashiro3.com/" },
  { name: "m3-mmd-engine", kind: "Software", href: "https://m3mmd.mashiro3.com/" },
  { name: "Vocal Editor", kind: "Tools", href: "https://vocaledit.mashiro3.com/" },
  { name: "Nightcore Creator", kind: "Tools", href: "https://nightcore.mashiro3.com/" },
  { name: "ましろ㌠ドロー", kind: "Tools", href: "https://draw.mashiro3.com" },
  { name: "ましろ㌠IT - Tools", kind: "Tools", href: "https://ittools.mashiro3.com" },
  { name: "ましろ㌠PDF", kind: "Tools", href: "https://pdf.mashiro3.com" },
];

export const socials = [
  { name: "X", id: "@mashiro3com", href: "https://x.com/mashiro3com" },
  { name: "Instagram", id: "mashiro3com", href: "https://instagram.com/mashiro3com" },
  { name: "Twitch", id: "mashiro3com", href: "https://www.twitch.tv/mashiro3com" },
  { name: "Steam", id: "mashirovoc", href: "https://steamcommunity.com/id/mashirovoc/" },
  { name: "GitHub", id: "mashiro3com", href: "https://github.com/mashiro3com" },
  { name: "Sharkey", id: "@mashirovoc", href: "https://s.mashiro3.com/@mashirovoc" },
];

export const ids = [
  { name: "Discord", value: "mashiro3com" },
  { name: "Riot", value: "mashiro3#0000" },
  { name: "Email", value: "me@mashiro3.com" },
];
