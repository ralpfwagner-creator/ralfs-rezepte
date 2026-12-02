import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { baueIndex } from "./tools/index.ts";
import { Rezept } from "./shared/rezept.ts";

// Beim Entwickeln am PC liefert der Dev-Server die Rezepte direkt aus data/ unter /daten/ aus.
// In die gebaute App (GitHub Pages, öffentlich!) kommen KEINE Rezepte – dort kommen sie aus Dropbox.
const TYPEN: Record<string, string> = { ".json": "application/json; charset=utf-8", ".jpg": "image/jpeg" };
const lokaleDaten = (): Plugin => ({
  name: "lokale-rezepte",
  apply: "serve",
  configureServer(server) {
    baueIndex();
    // Bearbeiten und Import aus der App (nur lokal): PUT schreibt nach data/rezepte bzw. import/eingang
    const eingangOrdner = path.resolve("import/eingang");
    server.middlewares.use("/daten", (req, res, next) => {
      const url = decodeURIComponent((req.url ?? "").split("?")[0]);
      if (req.method === "GET" && url === "/eingang") {
        const dateien = fs.existsSync(eingangOrdner)
          ? fs.readdirSync(eingangOrdner, { withFileTypes: true }).filter(d => d.isFile()).map(d => d.name).sort() : [];
        res.setHeader("Content-Type", TYPEN[".json"]);
        return res.end(JSON.stringify(dateien));
      }
      if (req.method !== "PUT") return next();
      const rezept = /^\/rezepte\/([a-z0-9-]+)\/(rezept\.json|bild\.jpg|bild_klein\.jpg)$/.exec(url);
      const eingang = /^\/eingang\/([^/\\]+)$/.exec(url);
      const fehler = (code: number, text: string) => { res.statusCode = code; res.end(text); };
      if (!rezept && !eingang) return fehler(400, "Unbekanntes Ziel");
      const teile: Buffer[] = [];
      req.on("data", (t: Buffer) => teile.push(t));
      req.on("end", () => {
        const inhalt = Buffer.concat(teile);
        if (eingang) {
          fs.mkdirSync(eingangOrdner, { recursive: true });
          fs.writeFileSync(path.join(eingangOrdner, path.basename(eingang[1])), inhalt);
          return res.end("ok");
        }
        const ordner = path.resolve("data/rezepte", rezept![1]);
        fs.mkdirSync(ordner, { recursive: true });
        if (rezept![2] === "rezept.json") {
          const geprueft = Rezept.safeParse(JSON.parse(inhalt.toString("utf8")));
          if (!geprueft.success) return fehler(422, geprueft.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "));
          fs.writeFileSync(path.join(ordner, "rezept.json"), JSON.stringify(geprueft.data, null, 2), "utf8");
          baueIndex();
        } else {
          fs.writeFileSync(path.join(ordner, rezept![2]), inhalt);
        }
        res.end("ok");
      });
    });
    server.middlewares.use("/daten", (req, res, next) => {
      const datei = path.join(path.resolve("data"), decodeURIComponent((req.url ?? "").split("?")[0]));
      if (!datei.startsWith(path.resolve("data")) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) return next();
      res.setHeader("Content-Type", TYPEN[path.extname(datei)] ?? "application/octet-stream");
      res.setHeader("Cache-Control", "no-cache");
      fs.createReadStream(datei).pipe(res);
    });
  },
});

export default defineConfig({
  root: "app",
  // Lokal '/', auf GitHub Pages '/<repo-name>/' (wird beim Veröffentlichen gesetzt)
  base: process.env.BASE_PATH ?? "/",
  publicDir: "public",
  server: { port: 5180, strictPort: true, host: true },
  build: { outDir: "../dist", emptyOutDir: true },
  plugins: [
    react(),
    lokaleDaten(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Ralfs Rezepte",
        short_name: "Rezepte",
        description: "Rezeptsammlung – synchronisiert über Dropbox",
        lang: "de",
        theme_color: "#b4532a",
        background_color: "#faf6f0",
        display: "standalone",
        start_url: ".",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: { navigateFallbackDenylist: [/^\/daten\//] },
    }),
  ],
});
