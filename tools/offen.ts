// Listet die OneNote-Seiten, die noch nicht importiert sind. Aufruf: npx tsx tools/offen.ts [ab=0] [anzahl=alle]
import fs from "node:fs";
const idx = JSON.parse(fs.readFileSync("import/onenote/index.json", "utf8").replace(/^﻿/, ""));
const st = fs.existsSync("data/import-status.json") ? JSON.parse(fs.readFileSync("data/import-status.json", "utf8")) : {};
const schluessel = (s: string) => s.replaceAll("\\", "/").normalize("NFC");
const fertig = new Set(Object.keys(st).map(schluessel));
const offen = idx.filter((e: any) => !fertig.has(schluessel(e.ordner)));
const [ab = "0", anzahl] = process.argv.slice(2);
console.log(`${offen.length} von ${idx.length} Seiten offen`);
for (const e of offen.slice(Number(ab), anzahl ? Number(ab) + Number(anzahl) : undefined))
  console.log(`${schluessel(e.ordner)} | Bilder ${e.bilder} | Text ${e.textZeichen}`);
