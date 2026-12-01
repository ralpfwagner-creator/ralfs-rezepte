// Erzeugt die App-Symbole aus app/public/favicon.svg. Aufruf: npx tsx tools/icons.ts
import sharp from "sharp";
const svg = "app/public/favicon.svg";
for (const [datei, groesse] of [["icon-192.png", 192], ["icon-512.png", 512], ["apple-touch-icon.png", 180]] as const) {
  await sharp(svg, { density: 300 }).resize(groesse, groesse).png().toFile(`app/public/${datei}`);
}
// "maskable": Android schneidet den Rand ab – Symbol verkleinert auf vollflächigem Hintergrund
const innen = await sharp(svg, { density: 300 }).resize(400, 400).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#b4532a" } })
  .composite([{ input: innen, left: 56, top: 56 }]).png().toFile("app/public/icon-maskable-512.png");
console.log("Symbole erzeugt");
