// Datenquelle der App:
//   - mit Dropbox verbunden: Rezepte, Bilder und Bewertungen aus dem Dropbox-App-Ordner
//   - beim Entwickeln am PC ohne Dropbox: Rezepte aus data/ über den Dev-Server (/daten/…)
// Alles Geladene landet im Zwischenspeicher des Browsers (Cache API), damit die App offline läuft.
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Rezept } from "../../shared/rezept.ts";
import * as dbx from "./dropbox.ts";
import { DBX_INDEX, DBX_BEWERTUNGEN, dbxBild } from "./config.ts";

export type Index = { formatVersion: 1; rezepte: Rezept[]; bilder: Record<string, string> };
export type Quelle = "dropbox" | "lokal" | "keine";
export const quelle = (): Quelle => (dbx.isConnected() ? "dropbox" : import.meta.env.DEV ? "lokal" : "keine");

// ---------- kleiner Speicher mit Abo, für Status, Index und Bewertungen ----------
function speicher<T>(start: T) {
  let wert = start;
  const abos = new Set<() => void>();
  return {
    get: () => wert,
    set: (neu: T) => { wert = neu; abos.forEach(f => f()); },
    abo: (f: () => void) => { abos.add(f); return () => abos.delete(f); },
  };
}

export type SyncStatus = { zustand: "lokal" | "laeuft" | "synchron" | "offline" | "fehler" | "getrennt"; meldung?: string; zeit?: number };
const status = speicher<SyncStatus>({ zustand: quelle() === "dropbox" ? "laeuft" : quelle() === "lokal" ? "lokal" : "getrennt" });
export const useSyncStatus = () => useSyncExternalStore(status.abo, status.get);
const fehlerStatus = (e: unknown): SyncStatus =>
  navigator.onLine ? { zustand: "fehler", meldung: e instanceof Error ? e.message : String(e) } : { zustand: "offline" };

// ---------- Zwischenspeicher (Cache API) ----------
const CACHE = "rezepte-daten-v1";
const schluessel = (name: string) => `${location.origin}/__zwischenspeicher/${name}`;
const offen = () => ("caches" in window ? caches.open(CACHE) : Promise.resolve(null));
async function cacheJson<T>(name: string): Promise<T | null> {
  const r = await (await offen())?.match(schluessel(name));
  return r ? r.json() : null;
}
async function cacheSchreibe(name: string, inhalt: BodyInit, typ = "application/json") {
  await (await offen())?.put(schluessel(name), new Response(inhalt, { headers: { "Content-Type": typ } }));
}

// ---------- Rezept-Index ----------
const index = speicher<Index | null>(null);

async function ladeIndex() {
  const q = quelle();
  if (q === "lokal") {
    const r = await fetch("/daten/index.json");
    if (!r.ok) throw new Error(`Rezepte nicht gefunden (HTTP ${r.status})`);
    index.set(await r.json());
    return;
  }
  if (q !== "dropbox") return;
  // Erst sofort den gespeicherten Stand zeigen, dann bei Dropbox nachsehen, ob es Neues gibt
  const alt = await cacheJson<{ rev: string; daten: Index }>("index.json");
  if (alt && !index.get()) index.set(alt.daten);
  const rev = await dbx.getRev(DBX_INDEX);
  if (!rev) { if (!alt) index.set({ formatVersion: 1, rezepte: [], bilder: {} }); return; }
  if (alt?.rev === rev) return;
  const text = await dbx.download(DBX_INDEX);
  if (!text) return;
  const daten: Index = JSON.parse(text);
  await cacheSchreibe("index.json", JSON.stringify({ rev, daten }));
  index.set(daten);
  void raeumeBilderAuf(daten);
}

export function useIndex() {
  const daten = useSyncExternalStore(index.abo, index.get);
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    const lade = () => synchronisiere().then(() => setFehler(null), e => setFehler(String(e?.message ?? e)));
    void lade();
    const sichtbar = () => { if (document.visibilityState === "visible") void lade(); };
    document.addEventListener("visibilitychange", sichtbar);
    const takt = setInterval(lade, 60_000);
    return () => { document.removeEventListener("visibilitychange", sichtbar); clearInterval(takt); };
  }, []);
  return { daten, fehler: daten ? null : fehler };
}

// ---------- Bilder ----------
// Lokal direkt per URL; aus Dropbox als Datei geladen, im Zwischenspeicher abgelegt und als blob:-URL angezeigt.
const blobUrls = new Map<string, string>();
const warteschlange: (() => Promise<void>)[] = [];
let laufend = 0;
function einreihen(aufgabe: () => Promise<void>) {
  warteschlange.push(aufgabe);
  const weiter = () => {
    while (laufend < 4 && warteschlange.length) {
      laufend++;
      warteschlange.shift()!().finally(() => { laufend--; weiter(); });
    }
  };
  weiter();
}

export function bildLaden(id: string, version: string, klein: boolean): Promise<string | null> {
  const datei = klein ? "bild_klein.jpg" : "bild.jpg";
  if (quelle() === "lokal") return Promise.resolve(`/daten/rezepte/${id}/${datei}?v=${version}`);
  if (quelle() !== "dropbox") return Promise.resolve(null);
  const name = `bilder/${id}/${datei}?v=${version}`;
  const fertig = blobUrls.get(name);
  if (fertig) return Promise.resolve(fertig);
  return new Promise(ok => einreihen(async () => {
    try {
      let blob = await (await (await offen())?.match(schluessel(name)))?.blob();
      if (!blob) {
        blob = (await dbx.downloadBlob(dbxBild(id, klein))) ?? undefined;
        if (blob) await cacheSchreibe(name, blob, "image/jpeg");
      }
      const url = blob ? URL.createObjectURL(blob) : null;
      if (url) blobUrls.set(name, url);
      ok(url);
    } catch { ok(null); }
  }));
}

// Bilder alter Versionen und gelöschter Rezepte aus dem Zwischenspeicher entfernen
async function raeumeBilderAuf(daten: Index) {
  const c = await offen();
  if (!c) return;
  for (const req of await c.keys()) {
    const m = /\/__zwischenspeicher\/bilder\/([^/]+)\/[^?]+\?v=(.+)$/.exec(req.url);
    if (m && daten.bilder[decodeURIComponent(m[1])] !== m[2]) await c.delete(req);
  }
}

// ---------- Bewertungen ----------
// Jede Bewertung trägt ihren Zeitpunkt. Beim Abgleich gewinnt je Rezept die neuere –
// so gehen gleichzeitige Bewertungen auf zwei Geräten nicht verloren.
type Bewertungen = Record<string, { wert: number; zeit: number }>;
const LS_BEW = "rezepte.bewertungen.v2";
const lokal = (): { werte: Bewertungen; offen: boolean } => {
  try { return JSON.parse(localStorage.getItem(LS_BEW) ?? "") ; } catch { return { werte: {}, offen: false }; }
};
const bewertungen = speicher(lokal());
const merke = (neu: { werte: Bewertungen; offen: boolean }) => { localStorage.setItem(LS_BEW, JSON.stringify(neu)); bewertungen.set(neu); };

export function useBewertungen() {
  const { werte } = useSyncExternalStore(bewertungen.abo, bewertungen.get);
  return {
    lies: (r: Rezept) => werte[r.id]?.wert ?? r.bewertung,
    setze: (id: string, wert: number) => {
      merke({ werte: { ...bewertungen.get().werte, [id]: { wert, zeit: Date.now() } }, offen: true });
      planeSync();
    },
  };
}

async function gleicheBewertungenAb() {
  for (let versuch = 0; versuch < 3; versuch++) {
    const rev = await dbx.getRev(DBX_BEWERTUNGEN);
    const fern: Bewertungen = rev ? JSON.parse((await dbx.download(DBX_BEWERTUNGEN)) ?? "{}").werte ?? {} : {};
    const hier = bewertungen.get();
    const zusammen: Bewertungen = { ...fern };
    for (const [id, b] of Object.entries(hier.werte)) if (!zusammen[id] || zusammen[id].zeit < b.zeit) zusammen[id] = b;
    const geaendert = JSON.stringify(zusammen) !== JSON.stringify(fern);
    if (geaendert) {
      try {
        await dbx.upload(DBX_BEWERTUNGEN, JSON.stringify({ formatVersion: 1, werte: zusammen }, null, 1), rev);
      } catch (e) {
        if (e instanceof dbx.ConflictError) continue; // anderes Gerät war schneller – neu einlesen und nochmal
        throw e;
      }
    }
    // Lokale Änderungen, die während des Abgleichs dazukamen, nicht überschreiben
    const jetzt = bewertungen.get();
    const neuer = Object.fromEntries(Object.entries(jetzt.werte).filter(([id, b]) => !zusammen[id] || zusammen[id].zeit < b.zeit));
    merke({ werte: { ...zusammen, ...neuer }, offen: Object.keys(neuer).length > 0 });
    if (Object.keys(neuer).length) planeSync();
    return;
  }
  throw new Error("Bewertungen: zu viele gleichzeitige Änderungen");
}

// ---------- Abgleich insgesamt ----------
let laeuft: Promise<void> | null = null;
export function synchronisiere(): Promise<void> {
  if (laeuft) return laeuft;
  laeuft = (async () => {
    const q = quelle();
    if (q === "dropbox") status.set({ ...status.get(), zustand: "laeuft" });
    try {
      await ladeIndex();
      if (q === "dropbox") {
        await gleicheBewertungenAb();
        status.set({ zustand: "synchron", zeit: Date.now() });
      }
    } catch (e) {
      if (q === "dropbox") status.set(fehlerStatus(e));
      if (!index.get()) throw e;
    } finally {
      laeuft = null;
    }
  })();
  return laeuft;
}

let timer: ReturnType<typeof setTimeout> | undefined;
function planeSync() {
  if (quelle() !== "dropbox") return;
  clearTimeout(timer);
  timer = setTimeout(() => void synchronisiere(), 1000);
}
addEventListener("online", () => planeSync());

// ---------- Verbinden / Trennen ----------
export async function nachAnmeldung(): Promise<string | null> {
  try {
    if (await dbx.handleRedirect()) { status.set({ zustand: "laeuft" }); index.set(null); }
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}
export async function trennen() {
  await dbx.logout();
  const c = await offen();
  if (c) await caches.delete(CACHE);
  blobUrls.clear();
  index.set(null);
  status.set({ zustand: quelle() === "lokal" ? "lokal" : "getrennt" });
  void synchronisiere().catch(() => {});
}

// Rezepte, die Ralf schon nachgekocht hat (in OneNote mit 🥄 markiert)
export const NACHGEKOCHT = "nachgekocht";
export const istNachgekocht = (r: Rezept) => r.tags.includes(NACHGEKOCHT);

// ---------- Suche ----------
// klein, ohne Akzente, ß → ss ("Gebäck" findet man auch mit "geback")
export const normal = (s: string) =>
  s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "");

export function suchtext(r: Rezept) {
  return normal([
    r.titel, r.untertitel, r.land, r.koch, r.notizen, r.quelle.name,
    ...r.kategorien, ...r.tags,
    ...r.zutatenGruppen.flatMap(g => g.zutaten.map(z => z.name)),
  ].filter(Boolean).join(" "));
}
