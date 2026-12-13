import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const dist = join(root, "sites/austin/dist");
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

function lin(channel) {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const value = hex.replace("#", "");
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a, b) {
  const left = luminance(a);
  const right = luminance(b);
  const [hi, lo] = left > right ? [left, right] : [right, left];
  return (hi + 0.05) / (lo + 0.05);
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

function read(path) {
  return readFileSync(join(dist, path), "utf8");
}

function pageUrl(page) {
  if (page === "index.html") return "https://austinmcgaugh.com/";
  if (page === "404.html") return "https://austinmcgaugh.com/404.html";
  return `https://austinmcgaugh.com/${page.replace(/index\.html$/, "")}`;
}

function localTarget(href, page) {
  if (!href || href.startsWith("mailto:") || href.startsWith("tel:"))
    return null;
  let url;
  try {
    url = new URL(href, pageUrl(page));
  } catch {
    return { missing: href };
  }
  if (url.origin !== "https://austinmcgaugh.com") return null;
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith("/")) pathname += "index.html";
  else if (!extname(pathname)) pathname += "/index.html";
  return { file: pathname.replace(/^\//, ""), hash: url.hash.replace("#", "") };
}

const leftovers = [
  "Gemfile",
  "Gemfile.lock",
  "_config.yml",
  ".ruby-version",
  "index.html",
  "assets/js/forge.js",
  "assets/css/site.css",
];
for (const leftover of leftovers) {
  check(
    !existsSync(join(root, leftover)),
    `Jekyll leftover still present: ${leftover}`,
  );
}

check(existsSync(dist), "dist/ was not built");
const files = existsSync(dist) ? walk(dist) : [];
const retired = [
  "you're in the plaza",
  "the apartment is gone",
  "boot-forge",
  "forge-plaza",
];
for (const file of files) {
  const text = readFileSync(file)
    .toString("latin1")
    .toLowerCase()
    .replaceAll("â\x80\x99", "'");
  for (const token of retired)
    check(!text.includes(token), "Retired scene text in " + file);
}
console.log(
  "Searched all " +
    files.length +
    " shipped files for legacy scene strings and module names",
);
const htmlFiles = files
  .filter((file) => file.endsWith(".html"))
  .map((file) => relative(dist, file).replaceAll("\\", "/"));

const routes = ["", "about/", "games/", "work/", "contact/"];
const pages = routes.map((p) => p + "index.html").concat("404.html");
const sitemap = read("sitemap-0.xml");
const docs = new Map();
for (const page of htmlFiles) {
  check(pages.includes(page), "Stale route " + page);
  const doc = parseHTML(read(page)).document;
  docs.set(page, doc);
  check(doc.querySelectorAll("h1").length === 1, "One heading " + page);
  const ids = [...doc.querySelectorAll("[id]")].map((n) => n.id);
  check(new Set(ids).size === ids.length, "Duplicate ids " + page);
  const ld = JSON.parse(
    doc.querySelector('[type="application/ld+json"]').textContent,
  );
  check(ld.mainEntity?.name === "Austin Hunter McGaugh", "Person schema " + page);
  check(doc.title.includes("Austin Hunter McGaugh") && doc.querySelector('[property="og:title"]')?.getAttribute("content")===doc.title && doc.querySelector('[name="twitter:title"]')?.getAttribute("content")===doc.title,"Display name "+page);
  check(!/Austin McGaugh|Kansas City apartment|Visit in the apartment/i.test(read(page)),"Stale identity "+page);
  if (page !== "404.html") {
    check(
      sitemap.includes("<loc>" + pageUrl(page) + "</loc>"),
      "Sitemap " + page,
    );
    check(
      doc.querySelector('link[rel="canonical"]')?.href === pageUrl(page),
      "Canonical " + page,
    );
  }
}
let linkCount = 0;
for (const page of pages) {
  const doc = docs.get(page);
  check(doc, "Missing route " + page);
  if (!doc) continue;
  for (const a of doc.querySelectorAll(
    "a[href],link[href],script[src],img[src]",
  )) {
    const href = a.getAttribute("href") ?? a.getAttribute("src");
    const loc = localTarget(href, page);
    if (loc) {
      check(
        !!loc.file && existsSync(join(dist, loc.file)),
        "Missing target " + href + " in " + page,
      );
      if (loc.hash) {
        const d = docs.get(loc.file);
        check(
          d?.getElementById(loc.hash) ||
            (loc.file === "index.html" &&
              d?.getElementById("item-" + loc.hash)),
          "Missing fragment " + href,
        );
      }
    } else if (a.localName === "a") {
      check(
        a.target === "_blank" &&
          a.rel.includes("noopener") &&
          a.textContent.includes("new tab"),
        "Unwarned exit " + href,
      );
    }
    linkCount++;
  }
}
const home = docs.get("index.html");
const map = readFileSync(join(root, "docs/room-v4/CONTENT-MAP.md"), "utf8");
const rows = map
  .split("\n")
  .filter((l) => l.startsWith("| "))
  .slice(2);
const compact = (s) => s.replace(/\s+/g, " ").trim();
const mapped = new Set();
for (const row of rows) {
  const [source, id, room, slug, witness] = row
    .split("|")
    .slice(1)
    .map((s) => s.trim());
  const target = docs.get(slug + "/index.html"),
    panel = home.getElementById("item-" + id);
  mapped.add(id);
  const result =
    !!panel &&
    !!target?.getElementById(id) &&
    !!home.querySelector('[data-id="' + id + '"]') &&
    compact(target.body.textContent).includes(witness);
  check(result, source + " → " + room + " " + id + " missing " + witness);
  console.log(
    (result ? "PASS " : "FAIL ") + source + " → " + id + " → /" + slug + "/",
  );
}
check(rows.length >= 22, "Map incomplete");
for (const item of home.querySelectorAll("[data-id]"))
  check(mapped.has(item.dataset.id), "Unmapped object " + item.dataset.id);
for (const folder of ["journal", "projects"]) {
  const src = join(root, "sites/austin/src/content", folder);
  for (const file of readdirSync(src).filter((f) => f.endsWith(".md"))) {
    const id = folder === "journal" ? "journal" : file.split(".")[0],
      route = folder === "journal" ? "work" : "games";
    const article = docs.get(route + "/index.html").getElementById(id);
    const words = (s) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    const text = words(article.textContent.replaceAll("↗ (new tab)", ""));
    const body = readFileSync(join(src, file), "utf8")
      .split(/^---\s*$/m)
      .pop();
    for (const line of body.split("\n").filter((l) => l.trim())) {
      const expected = words(line.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
      check(
        text.includes(expected),
        "Missing article line " + file + " " + expected.slice(0, 34),
      );
    }
  }
}
for (const file of [
  "robots.txt",
  "sitemap-index.xml",
  "sitemap.xml",
  "resume.pdf",
  "CNAME",
  "door.webp",
])
  check(existsSync(join(dist, file)), file);
check(read("resume.pdf").startsWith("%PDF"), "Résumé");
check(
  contrast("#faf4eb", "#121214") >= 7 && contrast("#ffc389", "#161516") >= 4.5,
  "Text contrast",
);
let total = 0,
  tris = 0;
const models = join(dist, "models/room");
for (const file of readdirSync(models)) {
  const path = join(models, file),
    bytes = statSync(path).size,
    b = readFileSync(path);
  const gl = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const n = gl.meshes
    .flatMap((m) => m.primitives)
    .reduce((t, p) => t + gl.accessors[p.indices].count / 3, 0);
  total += bytes;
  tris += n;
  console.log(file, n, "triangles", bytes, "bytes");
}
check(total <= 25000000 && tris <= 1500000, "Modeled budget");
console.log(
  htmlFiles.length +
    " pages, " +
    linkCount +
    " links/resources, " +
    rows.length +
    " map rows, " +
    tris +
    " triangles, " +
    total +
    " bytes",
);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else console.log("Route verification passed.");
