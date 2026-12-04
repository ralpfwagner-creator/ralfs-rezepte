// Werte der Auswahlfelder „Gang“ und „Art“ (ohne zod, damit die App sie klein einbinden kann).

/** Ein Rezept kann mehrere Gänge haben oder keinen (Dressing, Getränk …). */
export const GAENGE = ["Vorspeise", "Hauptgang", "Beilage", "Dessert", "Salat"] as const;

/** Was für ein Gericht. Mehrere möglich (Raclette + Fisch). Reihenfolge = Reihenfolge in der App. */
export const ARTEN = [
  "Dressing", "Sauce", "Dip", "Suppe", "Salat", "Curry", "Tajine", "Risotto", "Pasta", "Pizza", "Reis",
  "Fleisch", "Fisch", "Gemüse", "Vegetarisch", "Eier", "Auflauf", "Burger", "Sandwich", "Raclette", "Fondue", "Grillen",
  "Brot", "Kuchen", "Gebäck", "Dessert", "Frühstück", "Getränk", "Cocktail",
] as const;
