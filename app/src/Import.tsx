import { useEffect, useState } from "react";
import { eingang, legeInEingang, quelle } from "./daten.ts";

// Knopf oben neben dem Sync-Status: Foto oder PDF eines Rezepts in den Eingang legen.
// Ausgelesen wird es am PC mit Claude Code (docs/IMPORT.md, „Eingang aus der App“).
export function ImportKnopf() {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <button className="sync import-knopf" onClick={() => setOffen(true)} title="Rezept aus Foto oder PDF importieren">＋ Import</button>
      {offen && <ImportDialog schliessen={() => setOffen(false)} />}
    </>
  );
}

function ImportDialog({ schliessen }: { schliessen: () => void }) {
  const [wartend, setWartend] = useState<string[] | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; fehler?: boolean } | null>(null);
  const [laedt, setLaedt] = useState(false);

  const aktualisiere = () => eingang().then(setWartend, () => setWartend([]));
  useEffect(() => { void aktualisiere(); }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") schliessen(); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [schliessen]);

  async function hochladen(liste: FileList | null) {
    const dateien = Array.from(liste ?? []); // Kopie: das Dateifeld wird gleich danach geleert
    if (!dateien.length) return;
    setLaedt(true); setMeldung(null);
    try {
      for (const d of dateien) await legeInEingang(d);
      setMeldung({ text: `${dateien.length === 1 ? "1 Datei liegt" : `${dateien.length} Dateien liegen`} jetzt im Eingang.` });
      await aktualisiere();
    } catch (e) {
      setMeldung({ text: e instanceof Error ? e.message : String(e), fehler: true });
    } finally {
      setLaedt(false);
    }
  }

  return (
    <div className="dialog-hintergrund" onClick={schliessen}>
      <div className="dialog" role="dialog" aria-label="Rezept importieren" onClick={e => e.stopPropagation()}>
        <button className="dialog-zu" onClick={schliessen} aria-label="Schließen">✕</button>
        <h2>Rezept importieren</h2>
        <p>
          Foto, Screenshot oder PDF eines Rezepts auswählen. Die Datei kommt in den Eingang
          {quelle() === "dropbox" ? <> (Dropbox: <code>Apps/Ralf REZEPTE App/eingang</code>)</> : <> (<code>import/eingang</code> im Projekt)</>}.
          Am PC liest Claude Code sie aus und legt das Rezept an.
        </p>
        <div className="knoepfe">
          <label className={laedt ? "knopf datei-knopf aus" : "knopf datei-knopf"}>
            {laedt ? "Lädt hoch …" : "Datei auswählen"}
            <input type="file" accept="image/*,application/pdf" multiple disabled={laedt}
              onChange={e => { void hochladen(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
        {meldung && <p className={meldung.fehler ? "fehler" : "leise"}>{meldung.text}</p>}
        <h3>Wartet auf Import</h3>
        {wartend === null ? <p className="leise">Lade …</p>
          : wartend.length === 0 ? <p className="leise">Nichts – der Eingang ist leer.</p>
          : <ul className="eingang-liste">{wartend.map(n => <li key={n}>{n}</li>)}</ul>}
      </div>
    </div>
  );
}
