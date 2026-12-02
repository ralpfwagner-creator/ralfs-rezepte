import { useLayoutEffect, useMemo, type ReactNode } from "react";
import type { Rezept } from "../../shared/rezept.ts";
import { ARTEN, GAENGE } from "../../shared/auswahl.ts";
import { istNachgekocht, normal, suchtext, type Index, type useBewertungen } from "./daten.ts";
import { Bewertung } from "./Bewertung.tsx";
import { Bild } from "./Bild.tsx";

export type Filter = {
  suche: string; gang: string | null; land: string | null; koch: string | null; art: string | null;
  bewertung: number | null; // 1–3 = mindestens so viele R
  nachgekocht: boolean; // „Getestet“ im Feld Bewertung = in OneNote mit 🥄 markiert
  sortierung: "titel" | "bewertung" | "neu";
};
export const OHNE_FILTER: Filter = { suche: "", gang: null, land: null, koch: null, art: null, bewertung: null, nachgekocht: false, sortierung: "titel" };
const BEWERTUNG_TEXT = ["R", "RR", "RRR"]; // jeweils „mindestens“

type Auswahl = "gang" | "land" | "koch" | "art";
// Werte eines Rezepts je Auswahlfeld (ältere Rezepte ohne gang/art: leer)
const werte = (r: Rezept, feld: Auswahl): string[] =>
  feld === "gang" ? r.gang ?? [] : feld === "art" ? r.art ?? [] : feld === "land" ? (r.land ? [r.land] : []) : (r.koch ? [r.koch] : []);

type Props = {
  index: Index; kopfLeiste: ReactNode; filter: Filter; setFilter: (f: Filter) => void;
  bewertungen: ReturnType<typeof useBewertungen>; scroll: number; merkeScroll: (y: number) => void;
};

export function Liste({ index: { rezepte, bilder }, kopfLeiste, filter, setFilter, bewertungen, scroll, merkeScroll }: Props) {
  useLayoutEffect(() => { scrollTo(0, scroll); }, []);
  const suchIndex = useMemo(() => new Map<string, string>(rezepte.map((r: Rezept) => [r.id, suchtext(r)])), [rezepte]);

  // Auswahlmöglichkeiten mit Anzahl; Gang/Art in fester Reihenfolge, Land/Koch alphabetisch
  const optionen = useMemo(() => {
    const zaehle = (feld: Auswahl, reihenfolge?: readonly string[]) => {
      const zahl = new Map<string, number>();
      for (const r of rezepte) for (const w of werte(r, feld)) zahl.set(w, (zahl.get(w) ?? 0) + 1);
      return [...zahl].sort((a, b) => reihenfolge
        ? reihenfolge.indexOf(a[0]) - reihenfolge.indexOf(b[0])
        : a[0].localeCompare(b[0], "de"));
    };
    return { gang: zaehle("gang", GAENGE), land: zaehle("land"), koch: zaehle("koch"), art: zaehle("art", ARTEN) };
  }, [rezepte]);

  const anzahlNachgekocht = useMemo(() => rezepte.filter(istNachgekocht).length, [rezepte]);
  const ausgewaehlt = filter.gang || filter.land || filter.koch || filter.art || filter.bewertung !== null || filter.nachgekocht;
  const passtBewertung = (r: Rezept, b: number | null) => b === null || bewertungen.lies(r) >= b;

  // Jedes Suchwort muss vorkommen (Titel, Zutaten, Tags, Land, Koch, Notizen …)
  const woerter = normal(filter.suche).split(/\s+/).filter(Boolean);
  const passt = (r: Rezept, feld: Auswahl) => !filter[feld] || werte(r, feld).includes(filter[feld]!);
  const treffer = rezepte
    .filter(r => !filter.nachgekocht || istNachgekocht(r))
    .filter(r => passt(r, "gang") && passt(r, "land") && passt(r, "koch") && passt(r, "art"))
    .filter(r => passtBewertung(r, filter.bewertung))
    .filter(r => woerter.every(w => suchIndex.get(r.id)!.includes(w)))
    .sort((a, b) =>
      filter.sortierung === "bewertung" ? bewertungen.lies(b) - bewertungen.lies(a) || a.titel.localeCompare(b.titel, "de")
      : filter.sortierung === "neu" ? b.erstellt.localeCompare(a.erstellt)
      : a.titel.localeCompare(b.titel, "de"));

  const auswahl = (feld: Auswahl, titel: string) => (
    <label className={filter[feld] ? "auswahl an" : "auswahl"}>
      <span>{titel}</span>
      <select value={filter[feld] ?? ""} onChange={e => setFilter({ ...filter, [feld]: e.target.value || null })}>
        <option value="">Alle</option>
        {optionen[feld].map(([w, n]) => <option key={w} value={w}>{w} ({n})</option>)}
      </select>
    </label>
  );

  return (
    <div className="seite">
      <header className="kopf">
        <div className="titelzeile"><h1><img className="logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />Ralfs Rezepte</h1>{kopfLeiste}</div>
        <input className="suche" type="search" placeholder="Suchen: Titel, Zutat, Land, Tag …" value={filter.suche}
          onChange={e => setFilter({ ...filter, suche: e.target.value })} />
        <div className="auswahlfelder">
          <button className={ausgewaehlt ? "chip alle" : "chip alle an"} title="Alle Auswahlfelder zurücksetzen"
            onClick={() => setFilter({ ...filter, gang: null, land: null, koch: null, art: null, bewertung: null, nachgekocht: false })}>Alle</button>
          {auswahl("gang", "Gang")}
          {auswahl("land", "Land")}
          {auswahl("koch", "Koch")}
          {auswahl("art", "Art")}
          <label className={filter.bewertung !== null || filter.nachgekocht ? "auswahl an" : "auswahl"}>
            <span>Bewertung</span>
            <select value={filter.nachgekocht ? "getestet" : filter.bewertung ?? ""}
              onChange={e => { const v = e.target.value;
                setFilter({ ...filter, nachgekocht: v === "getestet", bewertung: v === "" || v === "getestet" ? null : Number(v) }); }}>
              <option value="">Alle</option>
              {BEWERTUNG_TEXT.map((text, i) => (
                <option key={i} value={i + 1}>{text} ({rezepte.filter(r => passtBewertung(r, i + 1)).length})</option>
              ))}
              <option value="getestet">🥄 Getestet ({anzahlNachgekocht})</option>
            </select>
          </label>
        </div>
        <div className="leiste">
          <p className="anzahl">{treffer.length} von {rezepte.length} Rezepten</p>
          <select value={filter.sortierung} onChange={e => setFilter({ ...filter, sortierung: e.target.value as Filter["sortierung"] })}>
            <option value="titel">A–Z</option>
            <option value="bewertung">Bewertung</option>
            <option value="neu">Neueste</option>
          </select>
        </div>
      </header>
      <ul className="raster">
        {treffer.map(r => {
          return (
            <li key={r.id}>
              <a className="karte" href={`#/r/${r.id}`} onClick={() => merkeScroll(scrollY)}>
                {bilder[r.id] ? <Bild className="vorschau" id={r.id} version={bilder[r.id]} klein alt="" /> : <div className="vorschau ohne-bild">{r.titel.slice(0, 1)}</div>}
                <div className="karte-text">
                  <strong>{r.titel}</strong>
                  <span className="karte-meta">
                    <span>{[(r.art ?? []).find(a => a !== "Vegetarisch") ?? r.kategorien[0], r.land].filter(Boolean).join(" · ")}</span>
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
