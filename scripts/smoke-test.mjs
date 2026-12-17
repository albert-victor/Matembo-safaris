/**
 * Pre-deploy smoke checks: production build artifacts + optional HTTP probe.
 *
 * Usage:
 *   node scripts/smoke-test.mjs           # dist/ must exist (run npm run build first)
 *   node scripts/smoke-test.mjs --http      # also GET key URLs from vite preview
 *   SMOKE_BASE_URL=http://localhost:5174 node scripts/smoke-test.mjs --http-only
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

const args = new Set(process.argv.slice(2));
const httpOnly = args.has("--http-only");
const withHttp = args.has("--http") || args.has("--http-only");
const baseFromEnv = process.env.SMOKE_BASE_URL?.replace(/\/$/, "");

const failures = [];
const warnings = [];

function fail(id, message) {
  failures.push({ id, message });
}

function warn(id, message) {
  warnings.push({ id, message });
}

function pass(id) {
  console.log(`  ✓ ${id}`);
}

function walkHtml(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === "node_modules") continue;
      walkHtml(full, files);
      continue;
    }
    if (name.endsWith(".html")) files.push(full);
  }
  return files;
}

function checkDistStatic() {
  console.log("\n— Static dist checks —");

  if (!existsSync(DIST)) {
    fail("dist", "dist/ missing — run npm run build");
    return;
  }

  const required = [
    "index.html",
    "contact.html",
    "about.html",
    "robots.txt",
    "sitemap.xml",
    "favicon-32.png",
    "favicon-16.png",
    "apple-touch-icon.png",
    "site.webmanifest",
  ];

  const cfFunctions = "functions/api/enquiry.js";

  for (const rel of required) {
    const inDist = join(DIST, rel);
    const path = existsSync(inDist) ? inDist : null;
    if (!path) {
      fail(`file:${rel}`, `Missing ${rel}`);
      continue;
    }
    pass(`file:${rel}`);
  }

  if (existsSync(join(ROOT, cfFunctions))) pass(`file:${cfFunctions}`);
  else fail(`file:${cfFunctions}`, `Missing ${cfFunctions} (Cloudflare Pages)`);

  const robots = readFileSync(join(DIST, "robots.txt"), "utf8");
  if (!/Sitemap:\s*https:\/\/matembosafaris\.com\/sitemap\.xml/.test(robots)) {
    fail("robots-sitemap", "robots.txt missing production Sitemap line");
  } else pass("robots-sitemap");

  const htmlFiles = walkHtml(DIST);
  let missingFavicon = 0;
  let legacyFaviconSvg = 0;
  let contactEmptyShell = 0;

  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    const rel = relative(DIST, file).replace(/\\/g, "/");
    if (!html.includes('href="/favicon-32.png"')) missingFavicon += 1;
    if (html.includes('href="/favicon.svg"')) legacyFaviconSvg += 1;
    if (rel === "contact.html") {
      if (!html.includes("contact-main.js") && !html.includes("/assets/contact-")) {
        fail("contact-script", "contact.html has no contact JS bundle reference");
      } else pass("contact-script");
      if (!html.includes('id="contact-page-root"')) {
        fail("contact-root", "contact.html missing #contact-page-root");
      } else pass("contact-root");
    }
  }

  if (missingFavicon > 0) {
    warn("favicon-coverage", `${missingFavicon} HTML file(s) in dist/ lack favicon-32.png link`);
  } else pass("favicon-coverage");

  if (legacyFaviconSvg > 0) {
    warn("favicon-legacy", `${legacyFaviconSvg} file(s) still reference favicon.svg`);
  }

  const sitemapIndex = readFileSync(join(DIST, "sitemap.xml"), "utf8");
  const childMaps = [...sitemapIndex.matchAll(/<loc>([^<]+sitemap-[^<]+\.xml)<\/loc>/g)].map(
    (m) => m[1]
  );
  const locs = [];
  for (const mapUrl of childMaps) {
    try {
      const name = new URL(mapUrl).pathname.split("/").pop();
      const xml = readFileSync(join(DIST, name), "utf8");
      locs.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
    } catch {
      /* ignore */
    }
  }
  if (!locs.length) {
    locs.push(...[...sitemapIndex.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  }
  const pathFromLoc = (loc) => {
    try {
      const u = new URL(loc);
      return decodeURIComponent(u.pathname).replace(/^\//, "");
    } catch {
      return "";
    }
  };

  let missingSitemapPages = 0;
  for (const loc of locs.slice(0, 120)) {
    const relPath = pathFromLoc(loc);
    if (!relPath) continue;
    const disk = join(DIST, relPath);
    if (!existsSync(disk)) {
      missingSitemapPages += 1;
      if (missingSitemapPages <= 5) {
        fail(`sitemap-404:${relPath}`, `Sitemap URL not in dist: ${relPath}`);
      }
    }
  }
  if (missingSitemapPages === 0) pass("sitemap-paths-sample");
  else if (missingSitemapPages > 5) {
    fail("sitemap-paths", `${missingSitemapPages} sitemap URLs missing from dist (showing first 5)`);
  }

  if (!locs.some((l) => l.includes("/contact.html"))) {
    fail("sitemap-contact", "contact.html not listed in sitemap");
  } else pass("sitemap-contact");

  const assetDirs = ["assets"];
  let assetCount = 0;
  for (const d of assetDirs) {
    const p = join(DIST, d);
    if (existsSync(p)) assetCount += walkHtml(p).length;
  }
  const distAssets = existsSync(join(DIST, "assets"))
    ? readdirSync(join(DIST, "assets")).length
    : 0;
  if (distAssets < 3) {
    fail("assets", `dist/assets looks too small (${distAssets} entries)`);
  } else pass("assets");

  let srcLeak = 0;
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    if (html.includes('href="/src/') || html.includes("src=\"/src/")) srcLeak += 1;
  }
  if (srcLeak > 0) fail("dist-src-leak", `${srcLeak} built HTML file(s) still point at /src/`);
  else pass("dist-src-leak");

  const contactBundles = readdirSync(join(DIST, "assets")).filter((n) =>
    /^contact-.*\.js$/.test(n)
  );
  if (!contactBundles.length) {
    fail("contact-bundle", "No contact-*.js in dist/assets");
  } else {
    const js = readFileSync(join(DIST, "assets", contactBundles[0]), "utf8");
    if (!js.includes("safari-enquiry-form")) {
      fail("contact-bundle", "Contact bundle missing #safari-enquiry-form markup");
    } else pass("contact-bundle");
  }

  void assetCount;
}

async function probeUrl(base, path) {
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, { redirect: "follow" });
  const ct = res.headers.get("content-type") || "";
  const text = ct.includes("text") || ct.includes("json") || ct.includes("xml")
    ? await res.text()
    : "";
  return { url, status: res.status, ok: res.ok, text, ct };
}

async function checkHttp(base) {
  console.log(`\n— HTTP probes (${base}) —`);

  const paths = [
    "/",
    "/contact.html",
    "/about.html",
    "/robots.txt",
    "/sitemap.xml",
    "/favicon-32.png",
    "/assets/about/descriptions.jpg",
  ];

  for (const path of paths) {
    try {
      const { ok, status, text } = await probeUrl(base, path);
      if (!ok) {
        fail(`http:${path}`, `GET ${path} → ${status}`);
        continue;
      }
      pass(`http:${path} (${status})`);

      if (path === "/contact.html") {
        if (text.includes('id="contact-page-root"')) pass("http:contact-root");
        else fail("http:contact-root", "contact page HTML missing root mount");
        if (!text.includes("favicon-32.png")) warn("http:contact-favicon", "contact HTML missing favicon link");
      }
      if (path === "/" && !text.includes("site-nav-root") && !text.includes("data-site-header")) {
        warn("http:home-nav", "home HTML may be missing nav mount (unexpected)");
      }
    } catch (err) {
      fail(`http:${path}`, err.message || String(err));
    }
  }
}

function startPreview(port) {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["vite", "preview", "--port", String(port), "--strictPort"], {
      cwd: ROOT,
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let ready = false;
    const timer = setTimeout(() => {
      if (!ready) {
        child.kill();
        reject(new Error("vite preview did not start within 25s"));
      }
    }, 25000);

    const onData = (chunk) => {
      const s = chunk.toString();
      if (s.includes("Local:") || s.includes(`localhost:${port}`)) {
        ready = true;
        clearTimeout(timer);
        resolve(child);
      }
    };
    child.stdout?.on("data", onData);
    child.stderr?.on("data", onData);
    child.on("error", reject);
    child.on("exit", (code) => {
      if (!ready) reject(new Error(`vite preview exited with ${code}`));
    });
  });
}

async function main() {
  console.log("Matembo Safaris — smoke test");

  if (!httpOnly) checkDistStatic();

  if (withHttp) {
    let previewProc = null;
    let base = baseFromEnv;

    if (!base) {
      const port = 4178;
      try {
        previewProc = await startPreview(port);
        base = `http://127.0.0.1:${port}`;
        await new Promise((r) => setTimeout(r, 800));
      } catch (err) {
        fail("preview", err.message);
      }
    }

    if (base) await checkHttp(base);

    if (previewProc) previewProc.kill();
  }

  if (warnings.length) {
    console.log("\n— Warnings —");
    for (const w of warnings) console.log(`  ⚠ ${w.id}: ${w.message}`);
  }

  if (failures.length) {
    console.log("\n— FAILED —");
    for (const f of failures) console.log(`  ✗ ${f.id}: ${f.message}`);
    process.exit(1);
  }

  console.log("\nSmoke test passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});