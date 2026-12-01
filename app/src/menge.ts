// Mengen nach dem Umrechnen lesbar machen: Brüche bei Löffeln und Stück, gerundete Werte bei Gramm
const BRUECHE: [number, string][] = [[1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"]];
const GENAU = new Set(["g", "ml", "kg", "l", "cl", "dl", "mg"]);

export function zahl(x: number, einheit: string | null): string {
  const e = (einheit ?? "").toLowerCase();
  if (GENAU.has(e)) {
    if (x >= 200) x = Math.round(x / 10) * 10;
    else if (x >= 50) x = Math.round(x / 5) * 5;
    else if (x >= 10) x = Math.round(x);
    return x.toLocaleString("de-DE", { maximumFractionDigits: x < 10 ? 2 : 0 });
  }
  // Löffel, Päckchen, Stück: auf küchentaugliche Brüche runden (1,1 EL → 1 EL, 2,2 Päckchen → 2 ¼)
  const ganz = Math.floor(x);
  const teile = !e && x >= 3 ? [0, 1 / 2, 1] : [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];
  let rest = teile.reduce((best, t) => (Math.abs(x - ganz - t) < Math.abs(x - ganz - best) ? t : best));
  if (ganz === 0 && rest === 0) rest = 1 / 4;
  if (rest === 1) return String(ganz + 1);
  const bruch = BRUECHE.find(([w]) => w === rest)?.[1];
  return bruch ? (ganz ? `${ganz} ${bruch}` : bruch) : String(ganz);
}

export function mengeText(menge: number | null, mengeBis: number | null, einheit: string | null) {
  if (menge === null) return einheit ?? "";
  const m = zahl(menge, einheit) + (mengeBis !== null ? `–${zahl(mengeBis, einheit)}` : "");
  return einheit ? `${m} ${einheit}` : m;
}
