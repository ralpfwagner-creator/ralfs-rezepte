// Werte der Auswahlfelder „Gang“ und „Art“ (ohne zod, damit die App sie klein einbinden kann).

/** Ein Rezept kann mehrere Gänge haben oder keinen (Dressing, Getränk …). */
export const GAENGE = ["Vorspeise", "Hauptgang", "Beilage", "Dessert", "Salat"] as const;

/** Was für ein Gericht. Mehrere möglich (Raclette + Fisch). Alphabetisch – so erscheint es auch in der App. */
export const ARTEN = [
  "Auflauf", "Brot", "Burger", "Cocktail", "Curry", "Dessert", "Dip", "Dressing", "Eier", "Fisch", "Fleisch",
  "Fondue", "Frühstück", "Gebäck", "Gemüse", "Getränk", "Grillen", "Kuchen", "Pasta", "Pizza", "Raclette",
  "Reis", "Risotto", "Salat", "Sandwich", "Sauce", "Suppe", "Tajine", "Vegetarisch",
] as const;
