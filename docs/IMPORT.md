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
| **🥄 im OneNote-Titel** | Heißt „schon nachgekocht“. Wird zum Tag `nachgekocht` (App: Filter „🥄 Nachgekocht“). Der 🥄 kommt nicht in den Titel. |
| **Länder-Präfix** („ITALIEN _ …“, „MAROKKO Tajine _ …“) | Wird zu `land`, nicht in den Titel übernommen. |
| **Land ohne Präfix** | Nur eintragen, wenn es eindeutig ist (z. B. Bolo de chocolate → Portugal). Sonst `null`. |
| **Portionen unbekannt** | Nicht erfinden. Sinnvolle Einheit mit Anzahl 1: „Rezept“, „Kuchen“, „Schüssel“. |
| **Portionen als Bereich** („3–4“) | Obere Zahl nehmen, Original in den Notizen vermerken. |
| **Bild** | Foto des Gerichts, kein Scan. Fotos aus Screenshots mit `bildAusschnitt` ausschneiden, Wasserzeichen und Ränder weglassen. Kein Foto → `bildQuelle: null`. |
| **Zubereitung** | In Schritte gliedern, sprachlich glätten, Inhalt nicht ändern. |
| **Tipps, Varianten, Kalorien** | In `notizen`. |
| **erstellt** | Erstellungsdatum der OneNote-Seite (`import/onenote/index.json`). |
| **Keine Rezepte** (nur Titelbild, Artikel ohne Rezept) | Mit `{ "_ordner": "…", "_ueberspringen": "Grund" }` als übersprungen markieren, dann gilt die Seite nicht mehr als offen. Noch zu klären: „Schärfste Chili der Welt“, „Steak Doneness“. |
| **Mehrere Rezepte auf einer Seite** | Das vollständigste übernehmen. Kurze Varianten in die Notizen, unvollständige dort nur erwähnen. |
| **Fehlende oder widersprüchliche Angaben** | Nicht raten. Weglassen oder ohne Menge aufnehmen und in den Notizen erklären. |
