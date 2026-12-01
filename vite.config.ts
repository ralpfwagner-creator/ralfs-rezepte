import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { baueIndex } from "./tools/index.ts";

// Beim Entwickeln am PC liefert der Dev-Server die Rezepte direkt aus data/ unter /daten/ aus.
// In die gebaute App (GitHub Pages, öffentlich!) kommen KEINE Rezepte – dort kommen sie aus Dropbox.
const TYPEN: Record<string, string> = { ".json": "application/json; charset=utf-8", ".jpg": "image/jpeg" };
const lokaleDaten = (): Plugin => ({
  name: "lokale-rezepte",
  apply: "serve",
  configureServer(server) {
    baueIndex();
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
