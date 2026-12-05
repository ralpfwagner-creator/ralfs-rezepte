// "App key" aus der Dropbox App Console (https://www.dropbox.com/developers/apps).
// Der App key ist nicht geheim – das "App secret" wird NICHT benötigt (PKCE).
export const DROPBOX_APP_KEY = '7jdq6w1u3zpy1nq';

// Dateien im App-Ordner Dropbox/Apps/<App-Name>/
//   index.json               alle Rezepte (schreibt tools/nach-dropbox.ts vom PC aus)
//   rezepte/<id>/bild.jpg     Titelbild, bild_klein.jpg = Vorschaubild
//   bewertungen.json         eigene Bewertungen (schreibt die App)
//   rezepte/<id>/rezept.json  einzelnes Rezept; in der App bearbeitete holt tools/nach-dropbox.ts zurück nach data/
export const DBX_INDEX = '/index.json';
export const DBX_BEWERTUNGEN = '/bewertungen.json';
// Import aus der App: Fotos/PDFs landen hier und werden am PC mit Claude Code zu Rezepten (danach in eingang/erledigt)
export const DBX_EINGANG = '/eingang';
export const dbxBild = (id: string, klein: boolean) => `/rezepte/${id}/${klein ? 'bild_klein.jpg' : 'bild.jpg'}`;

// Warenkorb: Zutaten gehen an „Ralfs To Do“ (eigene Dropbox-App, deshalb eigene Anmeldung).
// Je Klick eine Datei in Dropbox/Apps/Ralfs TODO App/einkauf/, die ToDo-App sortiert sie in den Einkaufszettel ein.
export const TODO_APP_KEY = 'qbupwcaoi5yeqc2';
export const TODO_EINKAUF = '/einkauf';
