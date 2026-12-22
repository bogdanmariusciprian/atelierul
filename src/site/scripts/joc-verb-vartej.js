// Imaginea vârtejului din porțile VerbGame (alegerea 44; vezi joc-verb-porti.js): trei brațe de spirală
// logaritmică, ca la o galaxie, și câteva fire subțiri între ele, stinse spre mijloc, unde e scrisul, și spre
// margini. Se face o singură dată, pe alt fir (ca pagina să nu se oprească nicio clipă, oricât de ocupată ar fi cu
// scena), iar dacă nu se poate, pe bucăți, în pagină. E albă: lumina stă în alfa, fiindcă imaginea e o mască.

const neted = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* Cât lumină are vârtejul într-un punct (dx, dy de la -1 la 1, cu 0 la mijloc). Brațele: unde 3u + 4,4·ln r e un
   multiplu de 2π (o spirală logaritmică, cu brațele tot mai strânse spre mijloc); firele: la fel, cu 5 și 7,6. */
function lumina(dx, dy) {
  const r = Math.hypot(dx, dy);
  if (r >= 1 || r < 0.03) return 0;
  const u = Math.atan2(dy, dx), l = Math.log(r);
  const brat = (0.5 + 0.5 * Math.cos(3 * u + 4.4 * l)) ** 4;
  const fir = (0.5 + 0.5 * Math.cos(5 * u + 7.6 * l + 1.3)) ** 10;
  const val = 0.78 + 0.22 * Math.cos(2 * u - 3 * l + 0.7); // brațele nu-s la fel de tari peste tot
  return (brat * val + 0.32 * fir) * neted(0.05, 0.33, r) * (1 - neted(0.56, 0.98, r));
}

/** Un zar care dă mereu aceleași numere (aceeași imagine, oriunde se face). */
export function zarul(s = 0x2f6e2b1) {
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** Rândurile de la `de` până înainte de `pana` ale imaginii cu latura `lat`, în `d` (RGBA). */
export function randuri(d, lat, de, pana, zar) {
  const R = lat / 2;
  for (let y = de; y < pana; y++) {
    for (let x = 0; x < lat; x++) {
      const i = (y * lat + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      // o granulație cât o jumătate de treaptă: lumina scade lin, fără dungi
      d[i + 3] = Math.max(0, Math.min(255, Math.round(lumina((x + 0.5 - R) / R, (y + 0.5 - R) / R) * 255 + zar() - 0.5)));
    }
  }
}

// Pe alt fir: primește latura, face toată imaginea și o trimite înapoi (fără copie).
if (typeof document === "undefined" && typeof self !== "undefined") {
  self.onmessage = ({ data: lat }) => {
    const d = new Uint8ClampedArray(lat * lat * 4);
    randuri(d, lat, 0, lat, zarul());
    self.postMessage(d, [d.buffer]);
  };
}
