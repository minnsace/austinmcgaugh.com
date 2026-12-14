import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

const models = fileURLToPath(new URL("./public/models/room/", import.meta.url));
const versions = {};
for (const file of readdirSync(models)
  .filter((f) => f.endsWith(".glb"))
  .sort())
  versions[file.slice(0, -4)] = createHash("sha256")
    .update(readFileSync(join(models, file)))
    .digest("hex")
    .slice(0, 16);
export default defineConfig({
  site: "https://austinmcgaugh.com",
  trailingSlash: "always",
  compressHTML: true,
  prefetch: false,
  devToolbar: { enabled: false },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !/\.(?:ico|png|xml|svg|pdf)$|\/404\.html$/.test(page),
      serialize(item) {
        return { ...item, lastmod: item.lastmod ?? new Date().toISOString() };
      },
    }),
    {
      name: "sitemap-xml",
      hooks: {
        "astro:build:done": async ({ dir }) => {
          const root = fileURLToPath(dir);
          await copyFile(
            join(root, "sitemap-index.xml"),
            join(root, "sitemap.xml"),
          );
        },
      },
    },
  ],
  markdown: {
    rehypePlugins: [
      function outbound() {
        return (tree) => {
          function visit(node) {
            if (node.tagName === "a") {
              const url = node.properties?.href;
              if (url?.startsWith("/journal/"))
                node.properties.href = "/work/#journal";
              if (url?.startsWith("https://")) {
                node.properties.rel = ["noopener", "noreferrer"];
                node.properties.target = "_blank";
                node.children.push({ type: "text", value: " ↗ (new tab)" });
              }
            }
            node.children?.forEach(visit);
          }
          visit(tree);
        };
      },
    ],
  },
  build: {
    format: "directory",
  },
  vite: {
    define: {
      "import.meta.env.PUBLIC_ROOM_ASSETS": JSON.stringify(versions),
    },
    ssr: {
      noExternal: ["@digital-forge/ui"],
    },
  },
});
