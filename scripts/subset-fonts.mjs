// Subsets LINE Seed JP to the glyphs the site really uses.
//   bun scripts/subset-fonts.mjs           -> pass 1: every character found in src/ (safe superset, for dev)
//   bun scripts/subset-fonts.mjs --dist    -> pass 2: reads dist/*.html, keeps the regular face to the
//                                             visible text and the bold face to text that is actually bold
// Output goes to src/styles/fonts/ (git-ignored); Vite hashes them, so they can be cached forever.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import subsetFont from "subset-font";
import { parseHTML } from "linkedom";

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const BASE = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\]^_`abcdefghijklmnopqrstuvwxyz{|}~、。！？・「」（）";
const uniq = (s) => [...new Set(s)].filter((c) => c.codePointAt(0) > 31).join("");

const BOLD = "h1,h2,h3,h4,strong,button,dt,.btn,.nav__mark,.tag,.versions__v,.foot__say p,.foot__mark,.nav__links a,.fig dd,.domain code";

let regular, bold;
if (process.argv.includes("--dist")) {
  let all = "", b = "";
  for (const f of walk("dist").filter((f) => f.endsWith(".html") && !f.includes("heisei"))) {
    const { document } = parseHTML(readFileSync(f, "utf8"));
    document.querySelectorAll("script,style,noscript").forEach((e) => e.remove());
    all += document.body.textContent;
    document.querySelectorAll(BOLD).forEach((e) => { b += e.textContent; });
  }
  regular = uniq(BASE + all);
  bold = uniq(BASE + b);
} else {
  const text = walk("src").filter((f) => /\.(astro|ts|css|md|json)$/.test(f)).map((f) => readFileSync(f, "utf8")).join("");
  regular = bold = uniq(BASE + text);
}

mkdirSync("src/styles/fonts", { recursive: true });
for (const [w, chars] of [["Rg", regular], ["Bd", bold]]) {
  const src = readFileSync(`fonts-src/LINESeedJP_OTF_${w}.woff2`);
  const out = await subsetFont(src, chars, { targetFormat: "woff2" });
  writeFileSync(`src/styles/fonts/LINESeedJP-${w}.woff2`, out);
  console.log(`LINE Seed JP ${w}: ${[...chars].length} glyphs, ${(src.length / 1024) | 0}KB -> ${(out.length / 1024) | 0}KB`);
}
