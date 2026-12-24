import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://mashiro3.com",
  output: "static",
  trailingSlash: "ignore",
  build: { format: "preserve", inlineStylesheets: "always" },
  integrations: [sitemap({ serialize(item) { if (item.url.endsWith("/heisei")) item.url += "/"; return item; } })],
  prefetch: false,
});
