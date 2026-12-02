// Zutaten als Textzeile – für Import-Entwürfe (tools/speichern.ts) und das Bearbeiten in der App.
//   "600 g | Tomaten | frisch oder aus der Dose"
//   Mengenteil leer ("| Salz") → keine Menge, wird nicht umgerechnet; "=1 Prise | Salz" → Menge bleibt fest
//   Bereiche "2-3 Zehen", Brüche "1/2 TL" und "1 1/2 EL", Komma "1,25 kg"
// Ohne zod, damit die App es klein einbinden kann.
import type { Zutat } from "./rezept.ts";

const zahl = (s: string) => {
  s = s.trim().replace(",", ".");
  const m = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
  const b = /^(\d+)\/(\d+)$/.exec(s);
  return b ? Number(b[1]) / Number(b[2]) : Number(s);
};

/** Textzeile → Zutat. Wirft einen Fehler, wenn die Menge nicht lesbar ist. */
export function zutatAusText(z: string): Zutat {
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

const zahlText = (x: number) => {
  const ganz = Math.floor(x), rest = x - ganz;
  const bruch = ([[1 / 4, "1/4"], [1 / 3, "1/3"], [1 / 2, "1/2"], [2 / 3, "2/3"], [3 / 4, "3/4"]] as const)
    .find(([w]) => Math.abs(w - rest) < 0.001)?.[1];
  if (bruch) return ganz ? `${ganz} ${bruch}` : bruch;
  return String(Math.round(x * 1000) / 1000).replace(".", ",");
};

/** Zutat → Textzeile (Umkehrung von zutatAusText). */
export function zutatAlsText(z: Zutat): string {
  let menge = "";
  if (z.menge !== null) {
    menge = (z.skalieren ? "" : "=") + zahlText(z.menge) + (z.mengeBis !== null ? `-${zahlText(z.mengeBis)}` : "");
    if (z.einheit) menge += ` ${z.einheit}`;
  } else if (z.einheit) menge = z.einheit;
  return [menge, z.name, z.hinweis].filter((t, i) => i < 2 || t).join(" | ");
}
