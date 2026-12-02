import { useEffect, useMemo, useState } from "react";
import type { Rezept, Zutat } from "../../shared/rezept.ts";
import { ARTEN, GAENGE } from "../../shared/auswahl.ts";
import { zutatAlsText, zutatAusText } from "../../shared/zutattext.ts";
import { NACHGEKOCHT, speichereRezept, type NeuesBild } from "./daten.ts";
import { Bild } from "./Bild.tsx";

// Zutaten als Text: je Zeile eine Zutat „Menge Einheit | Name | Hinweis“, „# Titel“ beginnt eine Gruppe
const zutatenAlsText = (r: Rezept) => r.zutatenGruppen
  .map(g => [...(g.titel ? [`# ${g.titel}`] : []), ...g.zutaten.map(zutatAlsText)].join("\n")).join("\n\n");

function zutatenAusText(text: string): Rezept["zutatenGruppen"] {
  const gruppen: { titel: string | null; zutaten: Zutat[] }[] = [];
  for (const roh of text.split("\n")) {
    const zeile = roh.trim();
    if (!zeile) continue;
    if (zeile.startsWith("#")) { gruppen.push({ titel: zeile.replace(/^#+\s*/, "") || null, zutaten: [] }); continue; }
    if (!gruppen.length) gruppen.push({ titel: null, zutaten: [] });
    // ohne „|“ geschrieben („Salz“) → nur Name, keine Menge
    gruppen.at(-1)!.zutaten.push(zutatAusText(zeile.includes("|") ? zeile : `| ${zeile}`));
  }
  return gruppen.filter(g => g.zutaten.length);
}

// Foto fürs Rezept vorbereiten: groß max. 1600 px, klein 480×360 zugeschnitten (wie tools/speichern.ts)
async function bildVorbereiten(datei: File): Promise<NeuesBild> {
  const bmp = await createImageBitmap(datei);
  const jpeg = (c: HTMLCanvasElement, q: number) =>
    new Promise<Blob>((ok, nein) => c.toBlob(b => (b ? ok(b) : nein(new Error("Bild konnte nicht umgewandelt werden"))), "image/jpeg", q));
  const f = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const gross = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * f), height: Math.round(bmp.height * f) });
  gross.getContext("2d")!.drawImage(bmp, 0, 0, gross.width, gross.height);
  const klein = Object.assign(document.createElement("canvas"), { width: 480, height: 360 });
  const s = Math.max(480 / bmp.width, 360 / bmp.height);
  const w = 480 / s, h = 360 / s;
  klein.getContext("2d")!.drawImage(bmp, (bmp.width - w) / 2, (bmp.height - h) / 2, w, h, 0, 0, 480, 360);
  return { gross: await jpeg(gross, 0.82), klein: await jpeg(klein, 0.75) };
}

type Props = { rezept: Rezept; bildVersion: string | undefined; alle: Rezept[] };

export function Bearbeiten({ rezept: r, bildVersion, alle }: Props) {
  useEffect(() => { scrollTo(0, 0); }, []);
  const [titel, setTitel] = useState(r.titel);
  const [untertitel, setUntertitel] = useState(r.untertitel ?? "");
  const [anzahl, setAnzahl] = useState(String(r.portionen.anzahl).replace(".", ","));
  const [einheit, setEinheit] = useState(r.portionen.einheit);
  const [arbeit, setArbeit] = useState(r.zeiten.arbeitMin?.toString() ?? "");
  const [gesamt, setGesamt] = useState(r.zeiten.gesamtMin?.toString() ?? "");
  const [zutaten, setZutaten] = useState(() => zutatenAlsText(r));
  const [schritte, setSchritte] = useState(r.zubereitung.join("\n\n"));
  const [notizen, setNotizen] = useState(r.notizen ?? "");
  const [gang, setGang] = useState<string[]>(r.gang ?? []);
  const [art, setArt] = useState<string[]>(r.art ?? []);
  const [land, setLand] = useState(r.land ?? "");
  const [koch, setKoch] = useState(r.koch ?? "");
  const [nachgekocht, setNachgekocht] = useState(r.tags.includes(NACHGEKOCHT));
  const [bild, setBild] = useState<{ daten: NeuesBild; url: string } | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [speichert, setSpeichert] = useState(false);

  const laender = useMemo(() => [...new Set(alle.map(x => x.land).filter(Boolean))].sort() as string[], [alle]);
  const koeche = useMemo(() => [...new Set(alle.map(x => x.koch).filter(Boolean))].sort() as string[], [alle]);
  useEffect(() => () => { if (bild) URL.revokeObjectURL(bild.url); }, [bild]);

  const umschalten = (liste: string[], setze: (l: string[]) => void, wert: string, reihenfolge: readonly string[]) =>
    setze(liste.includes(wert) ? liste.filter(x => x !== wert) : [...liste, wert].sort((a, b) => reihenfolge.indexOf(a) - reihenfolge.indexOf(b)));

  async function waehleBild(datei: File | undefined) {
    if (!datei) return;
    setFehler(null);
    try {
      const daten = await bildVorbereiten(datei);
      setBild({ daten, url: URL.createObjectURL(daten.gross) });
    } catch (e) {
      setFehler(`Das Bild ließ sich nicht öffnen (${e instanceof Error ? e.message : e}). JPG oder PNG verwenden.`);
    }
  }

  async function speichern() {
    setFehler(null);
    const zahl = (s: string) => (s.trim() ? Number(s.trim().replace(",", ".")) : null);
    try {
      if (!titel.trim()) throw new Error("Der Titel fehlt.");
      const n = zahl(anzahl);
      if (!n || n <= 0) throw new Error("Portionen: bitte eine Zahl größer 0 eintragen.");
      const a = zahl(arbeit), g = zahl(gesamt);
      if ([a, g].some(x => x !== null && (!Number.isInteger(x) || x < 0))) throw new Error("Zeiten bitte in ganzen Minuten.");
      const gruppen = zutatenAusText(zutaten);
      if (!gruppen.length) throw new Error("Mindestens eine Zutat eintragen.");
      const zubereitung = schritte.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
      if (!zubereitung.length) throw new Error("Mindestens einen Zubereitungsschritt eintragen.");
      const tags = r.tags.filter(t => t !== NACHGEKOCHT).concat(nachgekocht ? [NACHGEKOCHT] : []);
      setSpeichert(true);
      await speichereRezept({
        ...r,
        titel: titel.trim(), untertitel: untertitel.trim() || null,
        portionen: { anzahl: n, einheit: einheit.trim() || "Portionen" },
        zeiten: { arbeitMin: a, gesamtMin: g },
        zutatenGruppen: gruppen, zubereitung, notizen: notizen.trim() || null,
        gang: gang as Rezept["gang"], art: art as Rezept["art"],
        land: land.trim() || null, koch: koch.trim() || null, tags,
      }, bild?.daten ?? null);
      location.hash = `#/r/${r.id}`;
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
      setSpeichert(false);
    }
  }

  return (
    <article className="seite rezept bearbeiten">
      <nav className="bearbeiten-kopf">
        <a href={`#/r/${r.id}`} className="zurueck">‹ Abbrechen</a>
        <button className="knopf" onClick={() => void speichern()} disabled={speichert}>{speichert ? "Speichert …" : "Speichern"}</button>
      </nav>
      {fehler && <p className="fehler">{fehler}</p>}

      <div className="feld bild-feld">
        {bild ? <img className="titelbild" src={bild.url} alt="" />
          : bildVersion ? <Bild className="titelbild" id={r.id} version={bildVersion} klein={false} alt="" />
          : <div className="titelbild ohne-bild">Noch kein Bild</div>}
        <label className="knopf leise datei-knopf">
          {bild || bildVersion ? "Bild austauschen" : "Bild hinzufügen"}
          <input type="file" accept="image/*" onChange={e => void waehleBild(e.target.files?.[0])} />
        </label>
      </div>

      <label className="feld"><span>Titel</span>
        <input value={titel} onChange={e => setTitel(e.target.value)} /></label>
      <label className="feld"><span>Untertitel</span>
        <input value={untertitel} onChange={e => setUntertitel(e.target.value)} /></label>

      <div className="feld-reihe">
        <label className="feld"><span>Portionen</span>
          <input inputMode="decimal" value={anzahl} onChange={e => setAnzahl(e.target.value)} /></label>
        <label className="feld"><span>Einheit</span>
          <input value={einheit} onChange={e => setEinheit(e.target.value)} /></label>
        <label className="feld"><span>Arbeitszeit (Min.)</span>
          <input inputMode="numeric" value={arbeit} onChange={e => setArbeit(e.target.value)} /></label>
        <label className="feld"><span>Gesamtzeit (Min.)</span>
          <input inputMode="numeric" value={gesamt} onChange={e => setGesamt(e.target.value)} /></label>
      </div>

      <label className="feld"><span>Zutaten</span>
        <small>Je Zeile eine Zutat: <code>200 g | Mehl | gesiebt</code> · ohne Menge: <code>| Salz</code> · <code>=1 Prise | Salz</code> wird nicht umgerechnet · <code># Für den Teig</code> beginnt eine Gruppe</small>
        <textarea rows={Math.min(24, zutaten.split("\n").length + 2)} value={zutaten} onChange={e => setZutaten(e.target.value)} /></label>

      <label className="feld"><span>Zubereitung</span>
        <small>Schritte durch eine Leerzeile trennen.</small>
        <textarea rows={Math.min(30, schritte.split("\n").length + 4)} value={schritte} onChange={e => setSchritte(e.target.value)} /></label>

      <label className="feld"><span>Notizen</span>
        <textarea rows={4} value={notizen} onChange={e => setNotizen(e.target.value)} /></label>

      <div className="feld"><span>Gang</span>
        <div className="wahl">{GAENGE.map(w => (
          <button key={w} type="button" className={gang.includes(w) ? "chip an" : "chip"} onClick={() => umschalten(gang, setGang, w, GAENGE)}>{w}</button>
        ))}</div></div>
      <div className="feld"><span>Art</span>
        <div className="wahl">{ARTEN.map(w => (
          <button key={w} type="button" className={art.includes(w) ? "chip an" : "chip"} onClick={() => umschalten(art, setArt, w, ARTEN)}>{w}</button>
        ))}</div></div>

      <div className="feld-reihe">
        <label className="feld"><span>Land</span>
          <input list="laender" value={land} onChange={e => setLand(e.target.value)} />
          <datalist id="laender">{laender.map(l => <option key={l} value={l} />)}</datalist></label>
        <label className="feld"><span>Koch</span>
          <input list="koeche" value={koch} onChange={e => setKoch(e.target.value)} />
          <datalist id="koeche">{koeche.map(k => <option key={k} value={k} />)}</datalist></label>
      </div>
      <label className="feld haken"><input type="checkbox" checked={nachgekocht} onChange={e => setNachgekocht(e.target.checked)} /> 🥄 Schon nachgekocht (getestet)</label>

      <div className="knoepfe">
        <button className="knopf" onClick={() => void speichern()} disabled={speichert}>{speichert ? "Speichert …" : "Speichern"}</button>
        <a className="knopf leise" href={`#/r/${r.id}`}>Abbrechen</a>
      </div>
    </article>
  );
}
