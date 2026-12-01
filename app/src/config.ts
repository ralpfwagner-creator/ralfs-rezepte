// "App key" aus der Dropbox App Console (https://www.dropbox.com/developers/apps).
// Der App key ist nicht geheim – das "App secret" wird NICHT benötigt (PKCE).
export const DROPBOX_APP_KEY = '7jdq6w1u3zpy1nq';

// Dateien im App-Ordner Dropbox/Apps/<App-Name>/
//   index.json               alle Rezepte (schreibt tools/nach-dropbox.ts vom PC aus)
//   rezepte/<id>/bild.jpg     Titelbild, bild_klein.jpg = Vorschaubild
//   bewertungen.json         eigene Bewertungen (schreibt die App)
export const DBX_INDEX = '/index.json';
export const DBX_BEWERTUNGEN = '/bewertungen.json';
export const dbxBild = (id: string, klein: boolean) => `/rezepte/${id}/${klein ? 'bild_klein.jpg' : 'bild.jpg'}`;
