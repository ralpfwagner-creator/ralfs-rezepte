# Rezepte importieren (mit Claude Code)

Rezepte werden in einer Claude-Code-Sitzung in diesem Projekt importiert, ohne die kostenpflichtige Claude API.
Claude liest die Quelle, schreibt Entwürfe im Standardformat (`shared/rezept.ts`) und speichert sie mit
`tools/speichern.ts`. Das Werkzeug prüft das Format, legt Bilder an, baut `data/index.json` neu und kopiert
alles in den Dropbox-App-Ordner.

## Ablauf je Durchgang (ca. 9 Seiten)

1. `npx tsx tools/offen.ts` – welche OneNote-Seiten sind noch nicht importiert?
2. `npx tsx tools/quelle.ts "import/onenote/<Abschnitt>/<Seite>"` – Seitentext und erkannter Text der Bilder
3. `npx tsx tools/vorschau.ts <Seitenordner> <ausgabe.jpg> 500` – Übersicht aller Bilder einer Seite
4. Entwürfe als JSON-Liste schreiben (Kurzschreibweise der Zutaten siehe Kopf von `tools/speichern.ts`)
5. `npx tsx tools/speichern.ts <entwuerfe.json>`
6. Ausgeschnittene Bilder über `data/rezepte/<id>/bild_klein.jpg` prüfen

## Regeln

| Thema | Regel |
|---|---|
| **🥄 im OneNote-Titel** | Heißt „schon nachgekocht“. Wird zum Tag `nachgekocht` (App: Auswahlfeld Bewertung → „🥄 Getestet“). Der 🥄 kommt nicht in den Titel. |
| **Länder-Präfix** („ITALIEN _ …“, „MAROKKO Tajine _ …“) | Wird zu `land`, nicht in den Titel übernommen. |
| **Land ohne Präfix** | Nur eintragen, wenn es eindeutig ist (z. B. Bolo de chocolate → Portugal). Sonst `null`. |
| **Gang** (`gang`, App-Auswahlfeld) | Eines oder mehrere aus Vorspeise, Hauptgang, Beilage, Dessert, Salat (`shared/auswahl.ts`). Raclette-Pfännchen = Hauptgang, Suppe ohne Hauptgericht = Vorspeise, Kuchen/Torten = Dessert. Dressings, Saucen, Dips, Getränke, Toasts/Snacks: leer lassen. |
| **Art** (`art`, App-Auswahlfeld) | Was für ein Gericht, mehrere möglich (Raclette + Fisch, Tajine + Fleisch). Nur Werte aus `ARTEN` in `shared/auswahl.ts`. Fleisch schließt Geflügel und Wild ein, Fisch auch Garnelen. Speck/Schinken als Nebenzutat macht kein Fleischgericht. „Gemüse“ nur für fleisch- und fischlose Gerichte ohne andere passende Art. „Vegetarisch“ für jedes herzhafte Rezept ohne Fleisch und Fisch – auch versteckt (Brühe vom Huhn, Fischsauce, Anchovis, Worcestershire, Gelatine); Süßes und Getränke bekommen es nicht. |
| **Cocktails** (OneNote-Notizbuch „Cocktails“) | Export mit `powershell -File tools\onenote-export.ps1 -Notebook Cocktails`, die Abschnitte heißen dann „Cocktails - Gin Cocktail“ usw. Kategorie `Getränk`, Art `Cocktail`, Gang leer, Portionen meist „1 Glas“. Spirituose als Tag (Gin, Rum, Campari …). |
| **Koch** (`koch`, App-Auswahlfeld) | Person mit vollem Namen, die als Urheber genannt ist (Jamie Oliver, Yotam Ottolenghi, Kochbuch- oder Kolumnenautor). Nur ein Vorname („Sven“) gehört in `quelle.autor`, nicht in `koch`. Nichts erfinden. |
| **Portionen unbekannt** | Nicht erfinden. Sinnvolle Einheit mit Anzahl 1: „Rezept“, „Kuchen“, „Schüssel“. |
| **Portionen als Bereich** („3–4“) | Obere Zahl nehmen, Original in den Notizen vermerken. |
| **Bild** | Foto des Gerichts, kein Scan. Fotos aus Screenshots mit `bildAusschnitt` ausschneiden, Wasserzeichen und Ränder weglassen. Kein Foto → `bildQuelle: null`. |
| **Zubereitung** | In Schritte gliedern, sprachlich glätten, Inhalt nicht ändern. |
| **Tipps, Varianten, Kalorien** | In `notizen`. |
| **erstellt** | Erstellungsdatum der OneNote-Seite (`import/onenote/index.json`). |
| **Keine Rezepte** (nur Titelbild, Artikel ohne Rezept) | Mit `{ "_ordner": "…", "_ueberspringen": "Grund" }` als übersprungen markieren, dann gilt die Seite nicht mehr als offen. „Schärfste Chili der Welt“ und „Steak Doneness“ sind so übersprungen. |
| **Mehrere Rezepte auf einer Seite** | Das vollständigste übernehmen. Kurze Varianten in die Notizen, unvollständige dort nur erwähnen. |
| **Fehlende oder widersprüchliche Angaben** | Nicht raten. Weglassen oder ohne Menge aufnehmen und in den Notizen erklären. |

## Eingang aus der App

In der App legt „＋ Import“ Fotos, Screenshots oder PDFs in den Eingang
(Dropbox: `Apps/Ralf REZEPTE App/eingang`, ohne Dropbox: `import/eingang`).

1. `npx tsx tools/eingang.ts` listet die wartenden Dateien mit vollem Pfad.
2. Datei lesen (Bild direkt ansehen, PDF seitenweise) und einen Entwurf nach den Regeln oben schreiben.
   - `"_eingang"`: voller Pfad der Datei
   - `quelle.art`: `"foto"` bzw. `"pdf"`; Kochbuch/Seite in `quelle.name`/`quelle.seite`, wenn erkennbar
   - `bildQuelle`: die Datei selbst (Foto vom Gericht, ggf. mit `bildAusschnitt`) oder `null`
3. `npx tsx tools/speichern.ts <entwurf.json>` legt das Rezept an, setzt `importiertAus` auf
   „App-Import: …“ und verschiebt die Datei nach `eingang/erledigt`.
