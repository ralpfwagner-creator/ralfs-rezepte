// Prüft Rezept-Entwürfe gegen das Format und legt sie ab:
//   data/rezepte/<id>/rezept.json, bild.jpg (max. 1600 px), bild_klein.jpg (480x360)
// Aufruf: npx tsx tools/speichern.ts <entwuerfe.json>
// Die Datei enthält ein Rezept oder eine Liste. Zusatzfelder je Entwurf:
//   "_ordner":        Seitenordner unter import/onenote (füllt quelle.importiertAus und den Import-Status)
//   "bildQuelle":     Bilddatei in diesem Ordner, null = kein Bild
//   "bildAusschnitt": {links, oben, breite, hoehe} in Pixeln, um ein Foto aus einem Screenshot zu schneiden
// Zutaten dürfen in Kurzschreibweise stehen: "600 g | Tomaten | frisch oder aus der Dose"
//   Mengenteil leer ("| Salz") → keine Menge, wird nicht umgerechnet; "=1 Prise | Salz" → Menge bleibt fest
//   Bereiche "2-3 Zehen", Brüche "1/2 TL" und "1 1/2 EL", Komma "1,25 kg"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { Rezept } from "../shared/rezept.ts";
import { baueIndex } from "./index.ts";
import { nachDropbox } from "./nach-dropbox.ts";

const IMPORT = path.resolve("import/onenote");
const ZIEL = path.resolve("data/rezepte");

const zahl = (s: string) => {
  s = s.trim().replace(",", ".");
  const m = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
  const b = /^(\d+)\/(\d+)$/.exec(s);
  return b ? Number(b[1]) / Number(b[2]) : Number(s);
};

function zutat(z: unknown) {
  if (typeof z !== "string") return z;
  const [mengeTeil = "", name = "", hinweis = ""] = z.split("|").map(t => t.trim());
  let fest = false, menge: number | null = null, mengeBis: number | null = null, einheit: string | null = null;
  let mt = mengeTeil;
  if (mt.startsWith("=")) { fest = true; mt = mt.slice(1).trim(); }
  const m = /^((?:\d+\s+)?\d+(?:[.,]\d+)?(?:\/\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?(?:\/\d+)?))?\s*(.*)$/.exec(mt);
  if (mt && m) { menge = zahl(m[1]); mengeBis = m[2] ? zahl(m[2]) : null; einheit = m[3] || null; }
  else if (mt) { einheit = mt; }
  if (Number.isNaN(menge)) throw new Error(`Menge nicht lesbar: ${z}`);
  return { menge, mengeBis, einheit, name, hinweis: hinweis || null, skalieren: menge !== null && !fest };
}

// Fortschritt merken, damit spätere Sitzungen wissen, was schon importiert ist
function merkeStatus(ordner: string, wert: string) {
  const statusPfad = path.resolve("data/import-status.json");
  const status = fs.existsSync(statusPfad) ? JSON.parse(fs.readFileSync(statusPfad, "utf8")) : {};
  status[ordner] = wert;
  fs.writeFileSync(statusPfad, JSON.stringify(status, null, 2), "utf8");
}

async function speichere(roh: any): Promise<boolean> {
  // Seite ohne verwertbares Rezept: { "_ordner": "...", "_ueberspringen": "Grund" }
  if (roh._ueberspringen) {
    merkeStatus(roh._ordner, `übersprungen: ${roh._ueberspringen}`);
    console.log(`ÜBERSPRUNGEN ${roh._ordner} (${roh._ueberspringen})`);
    return true;
  }
  const { _ordner, bildQuelle, bildAusschnitt, ...r } = roh;
  // Ordnernamen aus OneNote können Umlaute zerlegt (NFD) enthalten – passend auflösen
  const finde = (basis: string, name: string) =>
    fs.readdirSync(basis).find(n => n.normalize("NFC") === name.normalize("NFC")) ?? name;
  const quellordner = _ordner
    ? _ordner.split("/").reduce((p: string, teil: string) => path.join(p, finde(p, teil)), IMPORT)
    : null;

  for (const g of r.zutatenGruppen ?? []) { g.titel ??= null; g.zutaten = g.zutaten.map(zutat); }
  const jetzt = new Date().toISOString();
  r.formatVersion ??= 1; r.untertitel ??= null; r.land ??= null; r.koch ??= null; r.notizen ??= null;
  r.tags ??= []; r.bewertung ??= 0; r.erstellt ??= jetzt; r.geaendert = jetzt;
  r.zeiten = { arbeitMin: null, gesamtMin: null, ...r.zeiten };
  r.quelle = { name: null, url: null, autor: null, seite: null, importiertAus: null, ...r.quelle };
  if (_ordner && !r.quelle.importiertAus) {
    const [abschnitt, seite] = _ordner.split("/");
    r.quelle.importiertAus = `OneNote: Rezepte / ${abschnitt} / ${seite.replace(/^\d+_/, "")}`;
  }
  r.bild = bildQuelle ? "bild.jpg" : null;

  const ergebnis = Rezept.safeParse(r);
  if (!ergebnis.success) {
    console.error(`FEHLER ${r.id ?? "(ohne id)"}:\n` + ergebnis.error.issues.map(i => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
    return false;
  }
  const ordner = path.join(ZIEL, r.id);
  fs.mkdirSync(ordner, { recursive: true });
  if (bildQuelle) {
    if (!quellordner) throw new Error(`${r.id}: bildQuelle ohne _ordner`);
    let img = sharp(path.join(quellordner, bildQuelle)).rotate();
    if (bildAusschnitt) img = img.extract({ left: bildAusschnitt.links, top: bildAusschnitt.oben, width: bildAusschnitt.breite, height: bildAusschnitt.hoehe });
    const buf = await img.toBuffer();
    await sharp(buf).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(ordner, "bild.jpg"));
    await sharp(buf).resize({ width: 480, height: 360, fit: "cover" }).jpeg({ quality: 75, mozjpeg: true }).toFile(path.join(ordner, "bild_klein.jpg"));
  } else {
    for (const f of ["bild.jpg", "bild_klein.jpg"]) fs.rmSync(path.join(ordner, f), { force: true });
  }
  fs.writeFileSync(path.join(ordner, "rezept.json"), JSON.stringify(ergebnis.data, null, 2), "utf8");

  if (_ordner) merkeStatus(_ordner, r.id);
  console.log(`OK ${r.id}${bildQuelle ? " (mit Bild)" : ""}`);
  return true;
}

const datei = process.argv[2];
if (!datei) throw new Error("Entwurfsdatei fehlt");
const inhalt = JSON.parse(fs.readFileSync(datei, "utf8").replace(/^﻿/, ""));
let fehler = 0;
for (const e of Array.isArray(inhalt) ? inhalt : [inhalt]) if (!(await speichere(e))) fehler++;
if (fehler) { console.error(`${fehler} Entwürfe mit Fehlern`); process.exit(1); }
console.log(`${baueIndex()} Rezepte im Index`);
console.log(nachDropbox());
