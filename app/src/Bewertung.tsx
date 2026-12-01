// Eigene Bewertung wie in der Movie App: drei "R", vergebene in Gold.
// Klick auf die aktuelle Stufe setzt die Bewertung auf 0 zurück.
export function Bewertung({ wert, gross = false, onChange }: { wert: number; gross?: boolean; onChange?: (w: number) => void }) {
  return (
    <span className={`bewertung${gross ? " gross" : ""}`} title={onChange ? undefined : wert ? `Bewertung: ${"R".repeat(wert)}` : "Noch nicht bewertet"}>
      {[1, 2, 3].map(stufe => {
        const cls = `r${stufe <= wert ? " an" : ""}`;
        return onChange
          ? <button key={stufe} type="button" className={cls} onClick={() => onChange(stufe === wert ? 0 : stufe)}
              title={stufe === wert ? "Bewertung entfernen" : `${"R".repeat(stufe)} vergeben`}>R</button>
          : <span key={stufe} className={cls}>R</span>;
      })}
    </span>
  );
}
