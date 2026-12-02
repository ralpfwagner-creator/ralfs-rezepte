// Spiegelt die Rezepte aus data/ in den Dropbox-App-Ordner. Den Upload erledigt der Dropbox-Client am PC.
// Kopiert nur geänderte Dateien und löscht nichts (bewertungen.json und eingang/ gehören der App und bleiben unberührt).
// Vorher holt es Rezepte zurück, die in der App bearbeitet wurden (rezept.json dort neuer als in data/).
// Aufruf: npx tsx tools/nach-dropbox.ts   (läuft auch automatisch am Ende von speichern.ts)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { baueIndex } from "./index.ts";

// Entsteht, sobald die App zum ersten Mal mit Dropbox verbunden wurde (Name = Name der Dropbox-App)
export const DROPBOX_APP_ORDNER = process.env.REZEPTE_DROPBOX ?? "T:/Cloudspace/Dropbox/Apps/Ralf REZEPTE App";

export function nachDropbox(): string {
  if (!fs.existsSync(DROPBOX_APP_ORDNER)) {
    return `Dropbox-Ordner ${DROPBOX_APP_ORDNER} gibt es noch nicht – erst die App einmal mit Dropbox verbinden.`;
  }
  const quelle = path.resolve("data");
  const zurueck = vonDropbox(quelle);
  if (zurueck.length) baueIndex();
  let kopiert = 0;
  const gleich = (a: string, b: string) => {
    if (!fs.existsSync(b)) return false;
    const sa = fs.statSync(a), sb = fs.statSync(b);
    return sa.size === sb.size && fs.readFileSync(a).equals(fs.readFileSync(b));
  };
  const kopiere = (rel: string) => {
    const von = path.join(quelle, rel), nach = path.join(DROPBOX_APP_ORDNER, rel);
    if (gleich(von, nach)) return;
    fs.mkdirSync(path.dirname(nach), { recursive: true });
    fs.copyFileSync(von, nach);
    kopiert++;
  };
  const ids = fs.readdirSync(path.join(quelle, "rezepte"), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  for (const id of ids) {
    for (const f of ["rezept.json", "bild.jpg", "bild_klein.jpg"]) {
      if (fs.existsSync(path.join(quelle, "rezepte", id, f))) kopiere(path.join("rezepte", id, f));
    }
  }
  kopiere("index.json"); // zuletzt, damit die App nie auf Bilder verweist, die noch fehlen
  const dort = fs.existsSync(path.join(DROPBOX_APP_ORDNER, "rezepte")) ? fs.readdirSync(path.join(DROPBOX_APP_ORDNER, "rezepte")) : [];
  const verwaist = dort.filter(id => !ids.includes(id));
  return (zurueck.length ? `In der App bearbeitet, nach data/ übernommen: ${zurueck.join(", ")}
` : "") +
    `${kopiert} Dateien nach Dropbox kopiert` + (verwaist.length ? ` (nur noch in Dropbox: ${verwaist.join(", ")})` : "");
}

// In der App bearbeitete Rezepte (geaendert neuer als in data/) samt Bildern nach data/ übernehmen
function vonDropbox(quelle: string): string[] {
  const dort = path.join(DROPBOX_APP_ORDNER, "rezepte");
  if (!fs.existsSync(dort)) return [];
  const geholt: string[] = [];
  for (const id of fs.readdirSync(dort)) {
    const fern = path.join(dort, id, "rezept.json");
    if (!fs.existsSync(fern)) continue;
    const hier = path.join(quelle, "rezepte", id, "rezept.json");
    const zeit = (p: string) => { try { return JSON.parse(fs.readFileSync(p, "utf8")).geaendert ?? ""; } catch { return ""; } };
    if (fs.existsSync(hier) && zeit(fern) <= zeit(hier)) continue;
    fs.mkdirSync(path.dirname(hier), { recursive: true });
    for (const f of ["rezept.json", "bild.jpg", "bild_klein.jpg"]) {
      if (fs.existsSync(path.join(dort, id, f))) fs.copyFileSync(path.join(dort, id, f), path.join(quelle, "rezepte", id, f));
    }
    geholt.push(id);
  }
  return geholt;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(nachDropbox());
}
