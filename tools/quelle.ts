// Zeigt alles, was zu einer exportierten OneNote-Seite vorliegt, kompakt an:
// Text der Seite, jedes Bild mit Größe und dem von OneNote erkannten Text.
// Aufruf: npx tsx tools/quelle.ts "import/onenote/Main Course/001_ISRAEL _ Shakshuka"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const dir = process.argv[2];
if (!dir) throw new Error("Ordner fehlt");
const xml = fs.readFileSync(path.join(dir, "page.xml"), "utf8");
const decode = (s: string) => s.replace(/&#xA;/g, "\n").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = decode(fs.readFileSync(path.join(dir, "text.txt"), "utf8").replace(/^﻿/, ""));

console.log(`# ${path.basename(dir)}\n\n## Seitentext\n${text.trim() || "(leer)"}\n`);
const re = /<one:Image\b([^>]*)>[\s\S]*?<one:Data>([^<]+)<\/one:Data>/g;
for (const m of xml.matchAll(re)) {
  const datei = m[2].trim();
  const alt = /alt="([^"]*)"/.exec(m[1]);
  let info = "";
  try {
    const meta = await sharp(path.join(dir, datei)).metadata();
    info = `${meta.width}x${meta.height}, ${Math.round(fs.statSync(path.join(dir, datei)).size / 1024)} KB`;
  } catch { info = "nicht lesbar"; }
  console.log(`## ${datei} (${info})\n${alt ? decode(alt[1]).trim() || "(kein erkannter Text)" : "(kein erkannter Text)"}\n`);
}
