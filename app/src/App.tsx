import { useEffect, useState } from "react";
import { useIndex, useBewertungen, nachAnmeldung, quelle } from "./daten.ts";
import { Liste, type Filter } from "./Liste.tsx";
import { RezeptAnsicht } from "./RezeptAnsicht.tsx";
import { Einstellungen, SyncAnzeige } from "./Einstellungen.tsx";

// Einfache Navigation über den Hash: #/ = Liste, #/r/<id> = Rezept
const route = () => decodeURIComponent(location.hash.replace(/^#\/?/, ""));

export function App() {
  const [anmeldung, setAnmeldung] = useState<{ fertig: boolean; fehler: string | null }>({ fertig: false, fehler: null });
  useEffect(() => { void nachAnmeldung().then(fehler => setAnmeldung({ fertig: true, fehler })); }, []);
  if (!anmeldung.fertig) return <p className="hinweis">Einen Moment …</p>;
  return <Haupt anmeldeFehler={anmeldung.fehler} />;
}

function Haupt({ anmeldeFehler }: { anmeldeFehler: string | null }) {
  const { daten, fehler } = useIndex();
  const bewertungen = useBewertungen();
  const [pfad, setPfad] = useState(route);
  const [filter, setFilter] = useState<Filter>({ suche: "", kategorie: null, nachgekocht: false, sortierung: "titel" });
  const [scrollListe, setScrollListe] = useState(0);
  const [einstellungen, setEinstellungen] = useState(!!anmeldeFehler || quelle() === "keine");

  useEffect(() => {
    const f = () => setPfad(route());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  const dialog = einstellungen && <Einstellungen fehler={anmeldeFehler} schliessen={() => setEinstellungen(false)} />;
  const kopfLeiste = <SyncAnzeige oeffnen={() => setEinstellungen(true)} />;

  if (!daten) {
    return (
      <div className="seite">
        <header className="titelzeile"><h1>Ralfs Rezepte</h1>{kopfLeiste}</header>
        <p className="hinweis">{fehler ? `Rezepte konnten nicht geladen werden: ${fehler}` : quelle() === "keine" ? "Noch nicht mit Dropbox verbunden." : "Lade Rezepte …"}</p>
        {dialog}
      </div>
    );
  }

  const id = pfad.startsWith("r/") ? pfad.slice(2) : null;
  const rezept = id ? daten.rezepte.find(r => r.id === id) : null;

  return (
    <>
      {rezept
        ? <RezeptAnsicht rezept={rezept} bildVersion={daten.bilder[rezept.id]} bewertungen={bewertungen} />
        : <Liste index={daten} filter={filter} setFilter={setFilter} bewertungen={bewertungen}
            scroll={scrollListe} merkeScroll={setScrollListe} kopfLeiste={kopfLeiste} />}
      {dialog}
    </>
  );
}
