// Baut aus allen Bildern einer Seite ein Übersichtsbild (nebeneinander, nummeriert), damit man
// schnell sieht, welches Bild ein Foto des Gerichts ist und welches ein Rezept-Scan.
// Aufruf: npx tsx tools/vorschau.ts <seitenordner> <ausgabe.jpg> [hoehe=700]
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [dir, aus, h = "700"] = process.argv.slice(2);
const hoehe = Number(h);
const bilder = fs.readdirSync(dir).filter(f => /^bild_\d+\./.test(f))
  .sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
const teile = await Promise.all(bilder.map(async f => {
  const buf = await sharp(path.join(dir, f)).resize({ height: hoehe }).png().toBuffer();
  const w = (await sharp(buf).metadata()).width!;
  const label = Buffer.from(`<svg width="${w}" height="40"><rect width="${w}" height="40" fill="black"/><text x="8" y="29" font-size="26" fill="yellow" font-family="Arial">${f}</text></svg>`);
  return { buf: await sharp(buf).composite([{ input: label, top: 0, left: 0 }]).toBuffer(), w };
}));
const breite = teile.reduce((s, t) => s + t.w + 10, 0);
let x = 0;
await sharp({ create: { width: Math.max(breite, 10), height: hoehe, channels: 3, background: "white" } })
  .composite(teile.map(t => { const c = { input: t.buf, left: x, top: 0 }; x += t.w + 10; return c; }))
  .jpeg({ quality: 80 }).toFile(aus);
console.log(`${bilder.length} Bilder -> ${aus}`);
