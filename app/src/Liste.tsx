import { useLayoutEffect, useMemo, type ReactNode } from "react";
import type { Rezept } from "../../shared/rezept.ts";
import { istNachgekocht, normal, suchtext, type Index, type useBewertungen } from "./daten.ts";
import { Bewertung } from "./Bewertung.tsx";
import { Bild } from "./Bild.tsx";

export type Filter = { suche: string; kategorie: string | null; nachgekocht: boolean; sortierung: "titel" | "bewertung" | "neu" };

type Props = {
  index: Index; kopfLeiste: ReactNode; filter: Filter; setFilter: (f: Filter) => void;
  bewertungen: ReturnType<typeof useBewertungen>; scroll: number; merkeScroll: (y: number) => void;
};

export function Liste({ index: { rezepte, bilder }, kopfLeiste, filter, setFilter, bewertungen, scroll, merkeScroll }: Props) {
  useLayoutEffect(() => { scrollTo(0, scroll); }, []);
  const suchIndex = useMemo(() => new Map<string, string>(rezepte.map((r: Rezept) => [r.id, suchtext(r)])), [rezepte]);
  const kategorien = useMemo(() => {
    const zahl = new Map<string, number>();
    for (const r of rezepte) for (const k of r.kategorien) zahl.set(k, (zahl.get(k) ?? 0) + 1);
    return [...zahl].sort((a, b) => b[1] - a[1]);
  }, [rezepte]);

  const anzahlNachgekocht = useMemo(() => rezepte.filter(istNachgekocht).length, [rezepte]);

  // Jedes Suchwort muss vorkommen (Titel, Zutaten, Tags, Land, Koch, Notizen …)
  const woerter = normal(filter.suche).split(/\s+/).filter(Boolean);
  const treffer = rezepte
    .filter(r => !filter.nachgekocht || istNachgekocht(r))
    .filter(r => !filter.kategorie || (r.kategorien as string[]).includes(filter.kategorie))
    .filter(r => woerter.every(w => suchIndex.get(r.id)!.includes(w)))
    .sort((a, b) =>
      filter.sortierung === "bewertung" ? bewertungen.lies(b) - bewertungen.lies(a) || a.titel.localeCompare(b.titel, "de")
      : filter.sortierung === "neu" ? b.erstellt.localeCompare(a.erstellt)
      : a.titel.localeCompare(b.titel, "de"));

  return (
    <div className="seite">
      <header className="kopf">
        <div className="titelzeile"><h1>Ralfs Rezepte</h1>{kopfLeiste}</div>
        <input className="suche" type="search" placeholder="Suchen: Titel, Zutat, Land, Tag …" value={filter.suche}
          onChange={e => setFilter({ ...filter, suche: e.target.value })} />
        <div className="leiste">
          <div className="chips">
            <button className={!filter.kategorie && !filter.nachgekocht ? "chip an" : "chip"}
              onClick={() => setFilter({ ...filter, kategorie: null, nachgekocht: false })}>Alle</button>
            <button className={filter.nachgekocht ? "chip an" : "chip"} title="Schon nachgekocht"
              onClick={() => setFilter({ ...filter, nachgekocht: !filter.nachgekocht })}>🥄 Nachgekocht <small>{anzahlNachgekocht}</small></button>
            {kategorien.map(([k, n]) => (
              <button key={k} className={filter.kategorie === k ? "chip an" : "chip"}
                onClick={() => setFilter({ ...filter, kategorie: filter.kategorie === k ? null : k })}>{k} <small>{n}</small></button>
            ))}
          </div>
          <select value={filter.sortierung} onChange={e => setFilter({ ...filter, sortierung: e.target.value as Filter["sortierung"] })}>
            <option value="titel">A–Z</option>
            <option value="bewertung">Bewertung</option>
            <option value="neu">Neueste</option>
          </select>
        </div>
      </header>
      <p className="anzahl">{treffer.length} von {rezepte.length} Rezepten</p>
      <ul className="raster">
        {treffer.map(r => {
          return (
            <li key={r.id}>
              <a className="karte" href={`#/r/${r.id}`} onClick={() => merkeScroll(scrollY)}>
                {bilder[r.id] ? <Bild className="vorschau" id={r.id} version={bilder[r.id]} klein alt="" /> : <div className="vorschau ohne-bild">{r.titel.slice(0, 1)}</div>}
                <div className="karte-text">
                  <strong>{r.titel}</strong>
                  <span className="karte-meta">
                    <span>{[r.kategorien[0], r.land].filter(Boolean).join(" · ")}</span>
                    <span className="karte-rechts">{istNachgekocht(r) && <span title="Schon nachgekocht">🥄</span>}<Bewertung wert={bewertungen.lies(r)} /></span>
                  </span>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
