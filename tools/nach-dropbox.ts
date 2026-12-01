// Spiegelt die Rezepte aus data/ in den Dropbox-App-Ordner. Den Upload erledigt der Dropbox-Client am PC.
// Kopiert nur geänderte Dateien und löscht nichts (bewertungen.json gehört der App und bleibt unberührt).
// Aufruf: npx tsx tools/nach-dropbox.ts   (läuft auch automatisch am Ende von speichern.ts)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Entsteht, sobald die App zum ersten Mal mit Dropbox verbunden wurde (Name = Name der Dropbox-App)
export const DROPBOX_APP_ORDNER = process.env.REZEPTE_DROPBOX ?? "T:/Cloudspace/Dropbox/Apps/Ralf REZEPTE App";

export function nachDropbox(): string {
  if (!fs.existsSync(DROPBOX_APP_ORDNER)) {
    return `Dropbox-Ordner ${DROPBOX_APP_ORDNER} gibt es noch nicht – erst die App einmal mit Dropbox verbinden.`;
  }
  const quelle = path.resolve("data");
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
  return `${kopiert} Dateien nach Dropbox kopiert` + (verwaist.length ? ` (nur noch in Dropbox: ${verwaist.join(", ")})` : "");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(nachDropbox());
}
