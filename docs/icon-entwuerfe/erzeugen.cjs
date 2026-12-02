// Sechs Entwürfe fürs Rezepte-Symbol: Schüssel mit R, Essstäbchen, Dampf.
// Gleiche Familie wie Audiobook-/Ebook-App: dunkelblau, flaches Gelb-Orange, fettes R.
// Aufruf (im Projektordner):  node docs/icon-entwuerfe/erzeugen.cjs
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')

const DIR = __dirname
const BG = '#0f1b33', GELB = '#f5b21a', DUNKEL = '#d8950c', WEISS = '#eef1f6'

const rahmen = inhalt => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect x="8" y="8" width="496" height="496" rx="88" fill="${BG}"/>
${inhalt}
</svg>
`
const R = (x, y, size, fill = BG) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, 'Liberation Sans', sans-serif" font-weight="700" font-size="${size}" fill="${fill}">R</text>`

// Essstäbchen: oben dicker, unten spitzer (Trapez mit runden Enden)
function stab(x1, y1, x2, y2, wOben = 24, wUnten = 14, fill = WEISS) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy)
  const nx = -dy / l, ny = dx / l
  const p = [
    [x1 + nx * wUnten / 2, y1 + ny * wUnten / 2], [x2 + nx * wOben / 2, y2 + ny * wOben / 2],
    [x2 - nx * wOben / 2, y2 - ny * wOben / 2], [x1 - nx * wUnten / 2, y1 - ny * wUnten / 2]]
  return `<path d="M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>` +
    `<circle cx="${x2}" cy="${y2}" r="${wOben / 2}" fill="${fill}"/>`
}
const linie = (d, w = 20) =>
  `<path d="${d}" fill="none" stroke="${WEISS}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
// gewellte Dampflinie von unten (x,y) nach oben, h hoch
const welle = (x, y, h = 130, a = 18, w = 20) => {
  const s = h / 4
  return linie(`M${x} ${y} c${-a} ${-s * 0.5} ${-a} ${-s * 1.5} 0 ${-s * 2} s${a} ${-s * 1.5} 0 ${-s * 2}`, w)
}

const entwuerfe = []

// 1 · Klassisch: runde Schüssel, Stäbchen schräg rechts, drei Dampfwellen
entwuerfe.push(['Klassisch', rahmen(`
  ${welle(150, 228, 140)} ${welle(212, 220, 170)} ${welle(274, 228, 140)}
  ${stab(300, 280, 410, 78)} ${stab(332, 284, 456, 112)}
  <rect x="211" y="404" width="90" height="40" rx="12" fill="${DUNKEL}"/>
  <path d="M80 262H432A176 156 0 0 1 80 262Z" fill="${GELB}"/>
  <rect x="68" y="244" width="376" height="38" rx="19" fill="${DUNKEL}"/>
  ${R(256, 396, 140)}`)])

// 2 · Gekreuzte Stäbchen in der Mitte, zwei Dampfwellen außen
entwuerfe.push(['Gekreuzte Stäbchen', rahmen(`
  ${welle(120, 230, 150)} ${welle(392, 230, 150)}
  ${stab(300, 280, 196, 62)} ${stab(212, 280, 316, 62)}
  <rect x="211" y="404" width="90" height="40" rx="12" fill="${DUNKEL}"/>
  <path d="M80 262H432A176 156 0 0 1 80 262Z" fill="${GELB}"/>
  <rect x="68" y="244" width="376" height="38" rx="19" fill="${DUNKEL}"/>
  ${R(256, 396, 140)}`)])

// 3 · Dampf als Balken wie die Tonspur der Audiobook-Vorschläge
entwuerfe.push(['Dampf-Balken', rahmen(`
  ${[[108, 60], [150, 100], [192, 140], [234, 100], [276, 70]].map(([x, h]) => linie(`M${x} 222V${222 - h}`, 24)).join(' ')}
  ${stab(314, 280, 418, 70)} ${stab(346, 284, 460, 104)}
  <rect x="211" y="404" width="90" height="40" rx="12" fill="${DUNKEL}"/>
  <path d="M80 262H432A176 156 0 0 1 80 262Z" fill="${GELB}"/>
  <rect x="68" y="244" width="376" height="38" rx="19" fill="${DUNKEL}"/>
  ${R(256, 396, 140)}`)])

// 4 · Blick in die Schüssel: dunkle Suppenfläche oben, Stäbchen stecken darin
entwuerfe.push(['Mit Suppe', rahmen(`
  ${welle(170, 196, 130)} ${welle(236, 188, 150)}
  <rect x="211" y="412" width="90" height="36" rx="12" fill="${DUNKEL}"/>
  <path d="M72 250H440A184 170 0 0 1 72 250Z" fill="${GELB}"/>
  <ellipse cx="256" cy="250" rx="184" ry="36" fill="${DUNKEL}"/>
  <ellipse cx="256" cy="252" rx="160" ry="24" fill="#b87a06"/>
  ${stab(306, 252, 408, 60)} ${stab(338, 254, 452, 96)}
  ${R(256, 398, 140)}`)])

// 5 · Breite, flache Schüssel (Pho-Stil), Stäbchen links, Dampf rechts
entwuerfe.push(['Flache Schale', rahmen(`
  ${welle(268, 232, 140)} ${welle(330, 224, 166)} ${welle(392, 232, 140)}
  ${stab(206, 288, 96, 84)} ${stab(176, 290, 58, 120)}
  <rect x="196" y="392" width="120" height="40" rx="12" fill="${DUNKEL}"/>
  <path d="M56 270H456C456 350 380 404 256 404S56 350 56 270Z" fill="${GELB}"/>
  <rect x="44" y="252" width="424" height="38" rx="19" fill="${DUNKEL}"/>
  ${R(256, 388, 120)}`)])

// 6 · Kompakt für kleine Größen: dicke Formen, großes R, kurzer Dampf
entwuerfe.push(['Kompakt', rahmen(`
  ${welle(176, 186, 110, 16, 26)} ${welle(256, 176, 130, 16, 26)}
  ${stab(316, 250, 404, 64, 30, 18)} ${stab(350, 254, 452, 100, 30, 18)}
  <rect x="206" y="420" width="100" height="40" rx="12" fill="${DUNKEL}"/>
  <path d="M60 236H452A196 196 0 0 1 60 236Z" fill="${GELB}"/>
  <rect x="48" y="216" width="416" height="42" rx="21" fill="${DUNKEL}"/>
  ${R(256, 404, 170)}`)])

;(async () => {
  const kacheln = []
  for (const [i, [name, svg]] of entwuerfe.entries()) {
    const datei = path.join(DIR, `entwurf-${i + 1}.svg`)
    fs.writeFileSync(datei, svg)
    const gross = await sharp(Buffer.from(svg), { density: 300 }).resize(300, 300).png().toBuffer()
    const klein = await sharp(Buffer.from(svg), { density: 300 }).resize(32, 32).png().toBuffer()
    kacheln.push({ name: `${i + 1}. ${name}`, gross, klein })
  }
  const B = 340, H = 400, spalten = 3, zeilen = Math.ceil(kacheln.length / spalten)
  const titel = `<svg xmlns="http://www.w3.org/2000/svg" width="${B * spalten}" height="${H * zeilen + 50}">
    <text x="20" y="32" font-family="Segoe UI, Arial" font-size="20" fill="#9aa3b2">Vorschläge Rezepte-Symbol · klein jeweils in Infobereich-Größe (32 px)</text>
    ${kacheln.map((k, i) => `<text x="${(i % spalten) * B + 70}" y="${50 + Math.floor(i / spalten) * H + 350}" font-family="Segoe UI, Arial" font-size="19" fill="#e6e9ef">${k.name}</text>`).join('')}
  </svg>`
  const teile = [{ input: Buffer.from(titel), left: 0, top: 0 }]
  kacheln.forEach((k, i) => {
    const x = (i % spalten) * B + 20, y = 50 + Math.floor(i / spalten) * H
    teile.push({ input: k.gross, left: x, top: y + 10 }, { input: k.klein, left: x + 10, top: y + 327 })
  })
  await sharp({ create: { width: B * spalten, height: H * zeilen + 50, channels: 3, background: '#1e1f24' } })
    .composite(teile).png().toFile(path.join(DIR, 'vorschau.png'))
  console.log('Entwürfe und vorschau.png erzeugt')
})()
