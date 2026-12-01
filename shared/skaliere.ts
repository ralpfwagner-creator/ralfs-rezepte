import type { Zutat } from "./rezept.ts";

// Menge einer Zutat auf eine andere Portionenzahl umrechnen (linear).
// Zutaten ohne Menge oder mit skalieren=false bleiben unverändert.
export function skaliere(z: Zutat, faktor: number): Zutat {
  if (!z.skalieren || z.menge === null) return z;
  return { ...z, menge: z.menge * faktor, mengeBis: z.mengeBis === null ? null : z.mengeBis * faktor };
}
