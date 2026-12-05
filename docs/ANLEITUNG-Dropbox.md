# Dropbox einrichten

**Adresse der App:** https://ralpfwagner-creator.github.io/ralfs-rezepte/

Die App speichert Rezepte, Bilder und Bewertungen in deiner Dropbox im Ordner
`Dropbox/Apps/Ralf REZEPTE App/`. Dafür braucht es einmalig eine eigene „Dropbox-App“,
genau wie bei der ToDo-App.

## 1. Dropbox-App anlegen (einmalig, ca. 3 Minuten)

1. https://www.dropbox.com/developers/apps öffnen und anmelden.
2. **„Create app“** klicken.
   - **Choose an API:** „Scoped access“
   - **Choose the type of access:** **„App folder“**
   - **Name your app:** `Ralfs Rezepte App` (bei Dropbox angelegt als „Ralf REZEPTE App“)
   - **„Create app“** klicken.
3. Reiter **„Permissions“**: Diese Haken setzen und unten **„Submit“** klicken:
   - `files.metadata.read`
   - `files.content.read`
   - `files.content.write`
4. Reiter **„Settings“**:
   - Unter **„OAuth 2 → Redirect URIs“** eintragen und jeweils **„Add“** klicken:
     `http://localhost:5180/` (zum Entwickeln am PC)
     `https://ralpfwagner-creator.github.io/ralfs-rezepte/` (die veröffentlichte App)
   - **„Allow public clients (Implicit Grant & PKCE)“** muss auf **„Allow“** stehen.
   - Den **„App key“** kopieren. Das **„App secret“** wird nicht gebraucht.
5. Den App key in `app/src/config.ts` bei `DROPBOX_APP_KEY` eintragen (oder Claude geben).

## 2. Verbinden

1. App starten (`npm run dev`) und http://localhost:5180 öffnen.
2. Oben rechts auf die Statusanzeige (⚙) → **„Mit Dropbox verbinden“** → anmelden → **„Zulassen“**.
3. Dropbox legt jetzt den Ordner `Apps/Ralf REZEPTE App` an.

## 3. Rezepte hochladen

```
npm run nach-dropbox
```

kopiert alle Rezepte und Bilder in den Dropbox-Ordner am PC (`T:\Cloudspace\Dropbox\Apps\Ralf REZEPTE App`).
Der Dropbox-Client lädt sie hoch. Neue Importe (`tools/speichern.ts`) werden ab dann automatisch mitkopiert.

## 4. Warenkorb: Zutaten auf den Einkaufszettel der ToDo-App

Im Rezept die Personenzahl einstellen und auf **🛒 Einkaufen** tippen. Im Fenster stehen alle
Zutaten mit umgerechneter Menge; was schon im Haus ist, abwählen (Salz, Pfeffer und Wasser sind
vorab abgewählt). Danach landen die Zutaten im **EINKAUFSZETTEL** von „Ralfs To Do“, nach
Abteilungen sortiert (Obst, Gemüse & Kräuter, Fleisch, Milchprodukte & Eier, Konserven, Gewürze …).

**Einmalig einrichten (ca. 2 Minuten):**
1. https://www.dropbox.com/developers/apps öffnen → App **„Ralfs TODO App“** → Reiter **„Settings“**.
2. Unter **„OAuth 2 → Redirect URIs“** zusätzlich eintragen und jeweils **„Add“** klicken:
   `https://ralpfwagner-creator.github.io/ralfs-rezepte/` und `http://localhost:5180/`
3. In der Rezepte-App auf **🛒 Einkaufen** → **„Mit ToDo-App verbinden“** → **„Zulassen“**.
   Das ist auf jedem Gerät einmal nötig.

**So funktioniert es:** Jede Dropbox-App sieht nur ihren eigenen Ordner. Die Rezepte-App meldet
sich deshalb zusätzlich bei der ToDo-App an und legt je Klick eine kleine Datei in
`Apps/Ralfs TODO App/einkauf/` ab. Die ToDo-App holt sie beim nächsten Abgleich ab, sortiert jede
Zutat als eigenen Eintrag ein, zählt gleiche Artikel zusammen (2 + 1 Zwiebel = 3 Zwiebel) und
löscht die Datei. Unter jedem Artikel steht, für welches Rezept er gedacht ist.

## Gut zu wissen

| Thema | Erklärung |
|---|---|
| **Abgleich** | Beim Öffnen der App, beim Zurückwechseln zur App und jede Minute. Bewertungen gehen ca. 1 Sekunde nach dem Klick nach Dropbox. |
| **Offline** | Einmal angesehene Rezepte und Bilder bleiben im Gerät gespeichert und sind ohne Internet da. |
| **Bewertungen** | Liegen in `bewertungen.json` im Dropbox-Ordner. Bewerten zwei Geräte gleichzeitig, bleibt je Rezept die neuere Bewertung. |
| **Rezepte** | Werden am PC erzeugt (Import über Claude Code) und nur von dort in die Dropbox kopiert. Die App liest sie nur. |
| **Datenschutz** | Die veröffentlichte App enthält keine Rezepte. Ohne Dropbox-Anmeldung zeigt sie nichts an. |
