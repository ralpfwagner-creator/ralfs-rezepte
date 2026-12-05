// Warenkorb: Zutaten für die gewählte Personenzahl auf den Einkaufszettel von „Ralfs To Do“ schicken.
// Die Zutaten landen als Datei in Dropbox/Apps/Ralfs TODO App/einkauf/; die ToDo-App sortiert sie beim
// nächsten Abgleich nach Abteilungen (Gemüse, Obst, Milchprodukte …) in den Einkaufszettel ein.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Rezept, Zutat } from "../../shared/rezept.ts";
import { skaliere } from "../../shared/skaliere.ts";
import { todo } from "./dropbox.ts";
import { TODO_EINKAUF } from "./config.ts";
import { mengeText, zahl } from "./menge.ts";

// Hat man meist im Haus – im Dialog vorab abgewählt
const VORRAT = /^(wasser|salz|pfeffer|salz und pfeffer|salz & pfeffer|eiswürfel|leitungswasser|heißes wasser|kaltes wasser)$/i;
const GENAU = new Set(["g", "kg", "ml", "l", "cl", "dl", "mg"]);
const STUECK = /^(stück|stk\.?|bund|dose|dosen|glas|gläser|packung|pck\.?|päckchen|beutel|flasche|zehe|zehen|knolle|kopf|stange|stangen|scheibe|scheiben|zweig|zweige)$/i;

/** Menge zum Einkaufen: bei Bereichen die größere, Stückzahlen aufgerundet, Gramm sinnvoll gerundet. */
export function einkaufMenge(z: Zutat): number | null {
  const x = z.mengeBis ?? z.menge;
  if (x === null) return null;
  const e = z.einheit ?? "";
  if (GENAU.has(e.toLowerCase())) return Number(zahl(x, e).replace(/\./g, "").replace(",", "."));
  if (!e || STUECK.test(e)) return Math.max(1, Math.ceil(x - 0.05));
  return Math.max(0.25, Math.round(x * 4) / 4);
}

type Zeile = { name: string; menge: number | null; einheit: string | null; text: string; an: boolean };

export function WarenkorbKnopf({ rezept, portionen }: { rezept: Rezept; portionen: number }) {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <button className="warenkorb" onClick={() => setOffen(true)} title="Zutaten auf den Einkaufszettel">
        🛒 <span>Einkaufen</span>
      </button>
      {offen && createPortal(<WarenkorbDialog rezept={rezept} portionen={portionen} schliessen={() => setOffen(false)} />, document.body)}
    </>
  );
}

function WarenkorbDialog({ rezept: r, portionen, schliessen }: { rezept: Rezept; portionen: number; schliessen: () => void }) {
  const faktor = portionen / r.portionen.anzahl;
  const [zeilen, setZeilen] = useState<Zeile[]>(() =>
    r.zutatenGruppen.flatMap(g => g.zutaten).map(z0 => {
      const z = skaliere(z0, faktor);
      const menge = einkaufMenge(z);
      const einheit = z.menge === null ? null : z.einheit;
      return { name: z.name, menge, einheit, text: menge === null ? (z.einheit ?? "") : mengeText(menge, null, einheit), an: !VORRAT.test(z.name.trim()) };
    }));
  const [zustand, setZustand] = useState<{ art: "bereit" | "sendet" | "fertig" | "fehler"; text?: string }>({ art: "bereit" });
  const verbunden = todo.isConnected();
  const anzahl = zeilen.filter(z => z.an).length;
  const portionenText = `${zahl(portionen, null)} ${r.portionen.einheit}`;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") schliessen(); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [schliessen]);

  const senden = async () => {
    setZustand({ art: "sendet" });
    const jetzt = new Date();
    const datei = {
      version: 1,
      erstellt: jetzt.toISOString(),
      rezept: { id: r.id, titel: r.titel, portionen: portionenText },
      zutaten: zeilen.filter(z => z.an).map(({ name, menge, einheit }) => ({ name, menge, einheit })),
    };
    const name = `${jetzt.toISOString().replace(/[:.]/g, "-")}-${r.id}.json`;
    try {
      await todo.uploadBlob(`${TODO_EINKAUF}/${name}`, new Blob([JSON.stringify(datei, null, 2)], { type: "application/json" }), true);
      setZustand({ art: "fertig", text: `${anzahl} ${anzahl === 1 ? "Zutat ist" : "Zutaten sind"} auf dem Einkaufszettel.` });
    } catch (e) {
      setZustand({ art: "fehler", text: navigator.onLine ? (e instanceof Error ? e.message : String(e)) : "Keine Internetverbindung – bitte später nochmal." });
    }
  };

  return (
    <div className="dialog-hintergrund" onClick={schliessen}>
      <div className="dialog warenkorb-dialog" role="dialog" aria-label="Einkaufszettel" onClick={e => e.stopPropagation()}>
        <button className="dialog-zu" onClick={schliessen} aria-label="Schließen">✕</button>
        <h2>🛒 Auf den Einkaufszettel</h2>
        <p className="leise">{r.titel} · für {portionenText}</p>

        {!verbunden ? (
          <>
            <p>
              Die Zutaten kommen in den Einkaufszettel von <strong>Ralfs To Do</strong> und werden dort nach
              Abteilungen einsortiert (Gemüse, Obst, Milchprodukte …).
            </p>
            <p>Dafür muss die Rezepte-App einmalig auf die Dropbox der ToDo-App zugreifen dürfen.</p>
            {zustand.art === "fehler" && <p className="fehler">{zustand.text}</p>}
            <div className="knoepfe">
              <button className="knopf" onClick={() => void todo.startLogin()}>Mit ToDo-App verbinden</button>
            </div>
          </>
        ) : zustand.art === "fertig" ? (
          <>
            <p className="erfolg">✓ {zustand.text}</p>
            <p className="leise">Sie erscheinen in der ToDo-App beim nächsten Öffnen, nach Abteilungen sortiert.</p>
            <div className="knoepfe"><button className="knopf" onClick={schliessen}>Fertig</button></div>
          </>
        ) : (
          <>
            <p className="leise klein">Was du schon zu Hause hast, einfach abwählen.</p>
            <ul className="einkauf-liste">
              {zeilen.map((z, i) => (
                <li key={i}>
                  <label>
                    <input type="checkbox" checked={z.an}
                      onChange={() => setZeilen(zs => zs.map((x, j) => (j === i ? { ...x, an: !x.an } : x)))} />
                    <span className="menge">{z.text}</span>
                    <span>{z.name}</span>
                  </label>
                </li>
              ))}
            </ul>
            {zustand.art === "fehler" && <p className="fehler">{zustand.text}</p>}
            <div className="knoepfe">
              <button className="knopf" disabled={!anzahl || zustand.art === "sendet"} onClick={() => void senden()}>
                {zustand.art === "sendet" ? "Wird übertragen …" : `${anzahl} ${anzahl === 1 ? "Zutat" : "Zutaten"} auf den Einkaufszettel`}
              </button>
              <button className="knopf leise" onClick={() => setZeilen(zs => { const alle = zs.every(z => z.an); return zs.map(z => ({ ...z, an: !alle })); })}>
                {zeilen.every(z => z.an) ? "Keine" : "Alle"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
