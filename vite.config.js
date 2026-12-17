import { defineConfig, loadEnv } from "vite";
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { generateSitemap } from "./scripts/generate-sitemap.mjs";

function getHtmlInputsFromDir(dir, prefix) {
  if (!existsSync(dir)) return {};
  return Object.fromEntries(
    readdirSync(dir)
      .filter((name) => name.endsWith(".html"))
      .map((name) => [`${prefix}-${name.replace(".html", "")}`, resolve(dir, name)])
  );
}

function sitemapPlugin() {
  return {
    name: "matembo-sitemap",
    closeBundle() {
      generateSitemap("dist");
    },
  };
}

import { FONT_AWESOME_HEAD_SNIPPET } from "./src/lib/font-awesome-snippet.js";
import { FAVICON_HEAD_SNIPPET } from "./src/lib/favicon-snippet.js";

const FONT_AWESOME_SNIPPET = FONT_AWESOME_HEAD_SNIPPET;

function fontAwesomePlugin() {
  return {
    name: "matembo-font-awesome",
    transformIndexHtml(html) {
      if (html.includes("font-awesome/6.5.1")) return html;
      return html.replace("<head>", `<head>${FONT_AWESOME_SNIPPET}`);
    },
  };
}

function faviconPlugin() {
  return {
    name: "matembo-favicon",
    transformIndexHtml(html) {
      if (html.includes('href="/favicon-32.png"')) return html;
      return html.replace("<head>", `<head>${FAVICON_HEAD_SNIPPET}`);
    },
  };
}

function enquiryApiDevPlugin(runtimeEnv) {
  return {
    name: "matembo-enquiry-api-dev",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split("?")[0];
        if (path !== "/api/enquiry") return next();

        import("./functions/lib/handle-enquiry.js")
          .then(({ handleEnquiryRequest }) => {
            const env = {
              WEB3FORMS_ACCESS_KEY: runtimeEnv.WEB3FORMS_ACCESS_KEY || "",
              RESEND_API_KEY: runtimeEnv.RESEND_API_KEY || "",
              ENQUIRY_FROM_EMAIL: runtimeEnv.ENQUIRY_FROM_EMAIL || "",
            };

            const chunks = [];
            req.on("data", (chunk) => chunks.push(chunk));
            req.on("end", async () => {
              try {
                const body = Buffer.concat(chunks);
                const request = new Request(`http://127.0.0.1${req.url}`, {
                  method: req.method,
                  headers: {
                    "Content-Type": req.headers["content-type"] || "application/json",
                  },
                  body: req.method === "POST" ? body : undefined,
                });
                const response = await handleEnquiryRequest(request, env);
                res.statusCode = response.status;
                response.headers.forEach((value, key) => {
                  if (key.toLowerCase() === "content-length") return;
                  res.setHeader(key, value);
                });
                const text = await response.text();
                res.end(text);
              } catch (error) {
                res.statusCode = 500;
                res.setHeader("Content-Type", "application/json; charset=utf-8");
                res.end(JSON.stringify({ ok: false, error: "Dev enquiry handler failed." }));
              }
            });
          })
          .catch(next);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const runtimeEnv = loadEnv(mode, process.cwd(), "");

  return {
  root: ".",
  server: {
    port: 5173,
    open: true,
  },
  plugins: [sitemapPlugin(), faviconPlugin(), fontAwesomePlugin(), enquiryApiDevPlugin(runtimeEnv)],
  build: {
    rollupOptions: {
      input: {
        main: resolve("index.html"),
        about: resolve("about.html"),
        contact: resolve("contact.html"),
        circuits: resolve("circuits.html"),
        destinations: resolve("destinations.html"),
        experiences: resolve("experiences.html"),
        safaris: resolve("safaris.html"),
        trekkings: resolve("trekkings.html"),
        gameDrives: resolve("game-drives.html"),
        birdWatching: resolve("bird-watching.html"),
        nightGameDrives: resolve("night-game-drives.html"),
        culturalVisits: resolve("cultural-visits.html"),
        beachHoliday: resolve("beach-holiday.html"),
        walkingSafaris: resolve("walking-safaris.html"),
        touristAttractions: resolve("tourist-attractions.html"),
        adventureSafaris: resolve("adventure-safaris.html"),
        ruahaSafaris: resolve("ruaha-safaris.html"),
        bcard: resolve("bcard.html"),
        ...getHtmlInputsFromDir("activities", "activity"),
        packageView: resolve("package-view.html"),
        uiDemo: resolve("ui-demo.html"),
        ...getHtmlInputsFromDir("destinations", "dest"),
        ...getHtmlInputsFromDir("experiences", "exp"),
        ...getHtmlInputsFromDir("circuits", "circuit"),
        ...getHtmlInputsFromDir("packages", "pkg"),
      },
      output: {
        manualChunks(id) {
          if (id.includes("safari-packages.js")) return "safari-packages";
          if (id.includes("all-destinations.js")) return "destinations-data";
          if (id.includes("game-drive-packages.js")) return "game-drive-packages";
          if (id.includes("activity-packages.js")) return "activity-packages";
        },
      },
    },
  },
};
});
