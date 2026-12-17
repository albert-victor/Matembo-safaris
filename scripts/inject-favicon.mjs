import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { FAVICON_HEAD_SNIPPET } from "../src/lib/favicon-snippet.js";

const ROOT = process.cwd();
const SKIP_DIRS = new Set(["dist", "node_modules", ".git"]);

const LEGACY_FAVICON_BLOCK =
  /\s*<link rel="icon" href="\/favicon\.svg"[^>]*\/>\s*<link rel="apple-touch-icon" href="\/apple-touch-icon\.svg" \/>\s*<link rel="manifest" href="\/site\.webmanifest" \/>\s*<meta name="theme-color" content="#268848" \/>/;

function walkHtml(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      walkHtml(full, files);
      continue;
    }
    if (entry.endsWith(".html")) files.push(full);
  }
  return files;
}

function updateFavicon(file) {
  let html = readFileSync(file, "utf8");
  if (!html.includes("<head>")) return false;

  if (html.includes('href="/favicon-32.png"')) return false;

  if (LEGACY_FAVICON_BLOCK.test(html)) {
    html = html.replace(LEGACY_FAVICON_BLOCK, FAVICON_HEAD_SNIPPET);
    writeFileSync(file, html, "utf8");
    return true;
  }

  if (html.includes('href="/favicon.svg"')) return false;

  html = html.replace("<head>", `<head>${FAVICON_HEAD_SNIPPET}`);
  writeFileSync(file, html, "utf8");
  return true;
}

let updated = 0;
for (const file of walkHtml(ROOT)) {
  if (updateFavicon(file)) updated += 1;
}

console.log(`Updated favicon links in ${updated} HTML files.`);