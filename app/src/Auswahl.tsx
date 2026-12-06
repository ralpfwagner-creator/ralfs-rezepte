// Auswahlfeld mit Überschrift (PC) bzw. als Pille in einer wischbaren Chip-Zeile (Handy).
// Das echte <select> liegt auf dem Handy unsichtbar über der Pille – ein Tippen öffnet die iPhone-Auswahl.
export type Option = { wert: string; text: string; zahl?: number };

type Props = { titel: string; wert: string | null; optionen: Option[]; setze: (wert: string | null) => void };

export function Auswahl({ titel, wert, optionen, setze }: Props) {
  const gewaehlt = wert === null ? undefined : optionen.find(o => o.wert === wert);
  return (
    <label className={gewaehlt ? "auswahl an" : "auswahl"}>
      <span>{titel}</span>
      <b className="pille" aria-hidden="true">{gewaehlt ? gewaehlt.text : titel} ▾</b>
      <select value={wert ?? ""} aria-label={titel} onChange={e => setze(e.target.value === "" ? null : e.target.value)}>
        <option value="">Alle</option>
        {optionen.map(o => <option key={o.wert} value={o.wert}>{o.text}{o.zahl !== undefined ? ` (${o.zahl})` : ""}</option>)}
      </select>
    </label>
  );
}
