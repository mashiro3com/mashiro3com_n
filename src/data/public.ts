import { characters, services, serviceKinds, socials, ids, archive, DISCORD } from "./site";

const SITE = "https://mashiro3.com";

// 画像などビルド専用の値を除いた、公開用の素のデータ。site.json / llms.txt / MCP が共有する。
export function publicData() {
  return {
    name: "ましろ㌠",
    site: SITE,
    description: "ゲーム・開発・会計。ましろ㌠のポートフォリオ。",
    discord: DISCORD,
    serviceKinds: [...serviceKinds],
    services: services.map((s) => ({ ...s })),
    characters: characters.map(({ name, group, role, text, href }) => ({ name, group, role, text, ...(href ? { href } : {}) })),
    socials: socials.map((s) => ({ ...s })),
    contacts: ids.map((i) => ({ name: i.name, value: i.value })),
    archive: archive
      .filter((a) => !a.unpublished)
      .map((a) => ({
        name: a.name, platform: a.platform, text: a.text, deprecated: !!a.deprecated,
        versions: a.versions.map((v) => ({ ...v })),
      })),
    pages: [
      { path: "/", title: "トップ" },
      { path: "/archive", title: "Archive（過去ソフトの配布）" },
      { path: "/web3", title: "Web3（mashiro3.brave / MSR3）" },
      { path: "/heisei/", title: "Timemachine（平成風ページ）" },
    ],
  };
}
