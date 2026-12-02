// Listet die Dateien, die aus der App importiert wurden und noch auf ihr Rezept warten:
//   Dropbox: <App-Ordner>/eingang   (App mit Dropbox verbunden)
//   lokal:   import/eingang         (App am PC ohne Dropbox)
// Erledigte Dateien verschiebt tools/speichern.ts (Feld "_eingang") nach eingang/erledigt.
// Aufruf: npx tsx tools/eingang.ts
import fs from "node:fs";
import path from "node:path";
import { DROPBOX_APP_ORDNER } from "./nach-dropbox.ts";

const ORDNER = [path.join(DROPBOX_APP_ORDNER, "eingang"), path.resolve("import/eingang")];
let anzahl = 0;
for (const ordner of ORDNER) {
  if (!fs.existsSync(ordner)) continue;
  for (const d of fs.readdirSync(ordner, { withFileTypes: true })) {
    if (!d.isFile()) continue;
    const voll = path.join(ordner, d.name);
    console.log(`${voll}  (${Math.round(fs.statSync(voll).size / 1024)} KB)`);
    anzahl++;
  }
}
console.log(anzahl ? `${anzahl} Datei(en) warten auf den Import` : "Eingang ist leer");
