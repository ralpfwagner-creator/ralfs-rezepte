import { useEffect, useState } from "react";
import type { Rezept } from "../../shared/rezept.ts";
import { skaliere } from "../../shared/skaliere.ts";
import { istNachgekocht, NACHGEKOCHT, type useBewertungen } from "./daten.ts";
import { Bild } from "./Bild.tsx";
import { mengeText, zahl } from "./menge.ts";
import { Bewertung } from "./Bewertung.tsx";
import { WarenkorbKnopf } from "./Warenkorb.tsx";

const dauer = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} Std.${min % 60 ? ` ${min % 60} Min.` : ""}` : `${min} Min.`);

type Props = { rezept: Rezept; bildVersion: string | undefined; bewertungen: ReturnType<typeof useBewertungen> };

export function RezeptAnsicht({ rezept: r, bildVersion, bewertungen }: Props) {
  const [portionen, setPortionen] = useState(r.portionen.anzahl);
  useEffect(() => { scrollTo(0, 0); }, [r.id]);
  const faktor = portionen / r.portionen.anzahl;
  const schritt = r.portionen.anzahl < 2 ? 0.5 : 1;

  return (
    <article className="seite rezept">
      <nav className="rezept-nav">
        <a href="#/" className="zurueck">‹ Alle Rezepte</a>
        <a href={`#/r/${r.id}/bearbeiten`} className="knopf leise">✎ Bearbeiten</a>
      </nav>

      <h1>{r.titel}</h1>
      {r.untertitel && <p className="untertitel">{r.untertitel}</p>}
      <div className="meta">
        <Bewertung wert={bewertungen.lies(r)} gross onChange={w => bewertungen.setze(r.id, w)} />
        {istNachgekocht(r) && <span className="marke nachgekocht">🥄 Nachgekocht</span>}
        {[...new Set([...(r.gang ?? []), ...(r.art ?? [])].length ? [...(r.gang ?? []), ...(r.art ?? [])] : r.kategorien)]
          .map(k => <span key={k} className="marke">{k}</span>)}
        {r.land && <span className="marke land">{r.land}</span>}
        {r.koch && <span className="marke">von {r.koch}</span>}
        {r.zeiten.arbeitMin && <span className="zeit">Arbeit {dauer(r.zeiten.arbeitMin)}</span>}
        {r.zeiten.gesamtMin && <span className="zeit">Gesamt {dauer(r.zeiten.gesamtMin)}</span>}
      </div>

      {bildVersion && <Bild key={r.id} className="titelbild" id={r.id} version={bildVersion} klein={false} alt={r.titel} />}

      <div className="spalten">
        <section className="zutaten">
          <h2>Zutaten</h2>
          <div className="portionen">
            <button onClick={() => setPortionen(p => Math.max(schritt, p - schritt))} aria-label="weniger">−</button>
            <span><strong>{zahl(portionen, null)}</strong> {r.portionen.einheit}</span>
            <button onClick={() => setPortionen(p => p + schritt)} aria-label="mehr">+</button>
            {faktor !== 1 && (
              <button className="zuruecksetzen" onClick={() => setPortionen(r.portionen.anzahl)}>
                Original: {zahl(r.portionen.anzahl, null)}
              </button>
            )}
            <WarenkorbKnopf rezept={r} portionen={portionen} />
          </div>
          <table><tbody>
            {r.zutatenGruppen.map((g, i) => [
              g.titel && <tr key={`g${i}`} className="gruppe"><th colSpan={2}>{g.titel}</th></tr>,
              ...g.zutaten.map((z0, j) => {
                const z = skaliere(z0, faktor);
                return (
                  <tr key={`${i}-${j}`}>
                    <td className="menge">{mengeText(z.menge, z.mengeBis, z.einheit)}</td>
                    <td>{z.name}{z.hinweis && <span className="zutat-hinweis">, {z.hinweis}</span>}</td>
                  </tr>
                );
              }),
            ])}
          </tbody></table>
        </section>

        <section className="zubereitung">
          <h2>Zubereitung</h2>
          <ol>{r.zubereitung.map((s, i) => <li key={i}>{s}</li>)}</ol>
          {r.notizen && <><h2>Notizen</h2><p className="notizen">{r.notizen}</p></>}
        </section>
      </div>

      <footer className="quelle">
        {r.tags.some(t => t !== NACHGEKOCHT) && <p>{r.tags.filter(t => t !== NACHGEKOCHT).map(t => <span key={t} className="tag">#{t}</span>)}</p>}
        <p>
          Quelle:{" "}
          {r.quelle.url
            ? <a href={r.quelle.url} target="_blank" rel="noreferrer">{r.quelle.name ?? r.quelle.url}</a>
            : (r.quelle.name ?? "unbekannt")}
          {r.quelle.autor && ` · ${r.quelle.autor}`}
          {r.quelle.seite && ` · S. ${r.quelle.seite}`}
        </p>
        {r.quelle.importiertAus && <p className="klein">Importiert aus {r.quelle.importiertAus}</p>}
      </footer>
    </article>
  );
}
