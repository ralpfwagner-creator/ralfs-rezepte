// Einheitliches Rezeptformat – gilt für App, Import und Speicherung (Dropbox).
// Jedes Rezept liegt als eigener Ordner: rezepte/<id>/rezept.json + bild.jpg + bild_klein.jpg
import { z } from "zod";

export const KATEGORIEN = [
  "Vorspeise", "Suppe", "Salat", "Dressing", "Sauce", "Dip",
  "Hauptgericht", "Beilage", "Snack", "Raclette", "Grillen",
  "Brot", "Kuchen", "Gebäck", "Dessert", "Frühstück", "Getränk", "Grundrezept",
] as const;

// Auswahlfelder „Gang“ und „Art“ der App
import { GAENGE, ARTEN } from "./auswahl.ts";
export { GAENGE, ARTEN };

/** Eine Zutat. menge=null bei „Salz“, „etwas Öl“ usw. – die wird beim Umrechnen nicht verändert. */
export const Zutat = z.object({
  menge: z.number().positive().nullable(),       // 0.5 statt „1/2“
  mengeBis: z.number().positive().nullable(),    // „2–3 Zehen“ → menge 2, mengeBis 3
  einheit: z.string().nullable(),                // g, kg, ml, l, EL, TL, Prise, Stück, Dose, Bund, Zehe …; null = Stück ohne Wort („2 Eier“)
  name: z.string().min(1),                       // „Zwiebel“
  hinweis: z.string().nullable(),                // „fein gewürfelt“, „oder Dose“
  skalieren: z.boolean(),                        // false z. B. bei „1 Prise Salz“, „Öl zum Braten“
});
export type Zutat = z.infer<typeof Zutat>;

export const ZutatenGruppe = z.object({
  titel: z.string().nullable(),                  // „Für den Teig“, null wenn nur eine Gruppe
  zutaten: z.array(Zutat),
});

export const Quelle = z.object({
  art: z.enum(["onenote", "foto", "pdf", "web", "buch", "manuell"]),
  name: z.string().nullable(),                   // „Chefkoch.de“, „Ottolenghi – Simple“, „Oma“
  url: z.string().nullable(),
  autor: z.string().nullable(),                  // Verfasser bei Rezeptseiten
  seite: z.string().nullable(),                  // Buchseite
  importiertAus: z.string().nullable(),          // z. B. „OneNote: Rezepte / Main Course / ISRAEL : Shakshuka“
});

export const Rezept = z.object({
  id: z.string(),                                // Kleinbuchstaben-Kurzname, z. B. „shakshuka-israel“
  formatVersion: z.literal(1),
  titel: z.string().min(1),
  untertitel: z.string().nullable(),
  bild: z.string().nullable(),                   // Dateiname im Rezeptordner („bild.jpg“) oder null
  portionen: z.object({
    anzahl: z.number().positive(),               // wie im Original
    einheit: z.string(),                         // „Personen“, „Stück“, „Gläser“, „Springform 26 cm“ …
  }),
  zutatenGruppen: z.array(ZutatenGruppe).min(1),
  zubereitung: z.array(z.string().min(1)).min(1), // ein Eintrag je Schritt
  zeiten: z.object({
    arbeitMin: z.number().int().nonnegative().nullable(),
    gesamtMin: z.number().int().nonnegative().nullable(),
  }),
  kategorien: z.array(z.enum(KATEGORIEN)).min(1),
  gang: z.array(z.enum(GAENGE)).default([]),     // Auswahlfeld „Gang“
  art: z.array(z.enum(ARTEN)).default([]),       // Auswahlfeld „Art“
  tags: z.array(z.string()),                     // frei: „vegetarisch“, „vegan“, „scharf“, „Tajine“ …
  land: z.string().nullable(),                   // deutscher Ländername: „Israel“, „Italien“
  koch: z.string().nullable(),                   // Auswahlfeld „Koch“: genannte Person mit vollem Namen („Jamie Oliver“)
  quelle: Quelle,
  notizen: z.string().nullable(),                // eigene Anmerkungen, Tipps, Varianten
  bewertung: z.number().int().min(0).max(3),     // 0–3 wie in der Movie App
  erstellt: z.string(),                          // ISO-Datum (Original-Datum aus OneNote, sonst Import)
  geaendert: z.string(),
});
export type Rezept = z.infer<typeof Rezept>;

/** Menge für eine andere Personenzahl, linear. */
// Umrechnen auf andere Portionen: shared/skaliere.ts (ohne zod, damit die App klein bleibt)
export { skaliere } from "./skaliere.ts";
