// =========================================================
// ORIZONTUL din VerbGame: un apus, munții, stelele și drumul cu careuri care vine spre tine.
// Merge înainte la viitor, înapoi la trecut; cerul își schimbă culorile după modul verbului.
//
// E o bucată de canvas, fără nimic de descărcat. Cerul, soarele și munții se desenează o
// singură dată (la fiecare mărime și temă), iar la fiecare cadru se pun gata făcute; se
// mișcă numai stelele și careurile, deci merge lin și pe un telefon slab.
//
// Îl folosesc jocul (joc-verb.js) și cartonașul lui din „Jocuri” (jocuri-demo.js).
// =========================================================

import { timp as ceas } from "./joc-comun.js";

/* Fiecare temă: cerul de sus până la orizont, soarele, munții, podeaua, liniile. Le folosește și scena nouă (joc-scena.js). */
export const TEME = {
  apus: { cer: ["#1c0a4f", "#4c1791", "#a1209a", "#f0508a", "#ffb062"], soare: ["#ffe98a", "#ff4d8d"], munti: ["#5a1a8c", "#33106b"], jos: ["#3a0f73", "#14042f"], linii: "92, 242, 255" },
  aur: { cer: ["#2b1206", "#6b2f08", "#b8620c", "#f0a52a", "#ffe08a"], soare: ["#fffbe0", "#ffc531"], munti: ["#8a4a0c", "#4f2606"], jos: ["#5c2f08", "#1f0e02"], linii: "255, 226, 122" },
  trecut: { cer: ["#2a1230", "#5c2440", "#9c4a3c", "#d9824a", "#f7c98a"], soare: ["#fff0c2", "#f09a4e"], munti: ["#6e3440", "#3d1b30"], jos: ["#472038", "#190a18"], linii: "255, 190, 130" },
  acum: { cer: ["#0b2a7a", "#1a56c4", "#2f8fe6", "#7cc8f5", "#ffe9b0"], soare: ["#ffffff", "#ffe07a"], munti: ["#2a63b0", "#173c80"], jos: ["#173a86", "#081a44"], linii: "190, 235, 255" },
  viitor: { cer: ["#03163f", "#073a6e", "#0a7a8f", "#2fc4a6", "#c2ffcf"], soare: ["#eaffef", "#3fe0b0"], munti: ["#0c5572", "#063350"], jos: ["#06405e", "#021526"], linii: "120, 255, 225" },
  poate: { cer: ["#2b1468", "#5b38b8", "#9a6ae0", "#e0a5ee", "#ffe0ec"], soare: ["#ffffff", "#ffb3dd"], munti: ["#6a4bc0", "#3f2a8a"], jos: ["#402a8c", "#180e42"], linii: "240, 200, 255" },
  ordin: { cer: ["#3a0418", "#7a0a2c", "#c21a3a", "#f25a45", "#ffc07a"], soare: ["#fff2cf", "#ff6a3d"], munti: ["#8c1236", "#520822"], jos: ["#5c0a28", "#1f020e"], linii: "255, 170, 150" },
  fara: { cer: ["#04061c", "#0c1440", "#1c2a70", "#3a4aa0", "#7a86d0"], soare: ["#eef2ff", "#8fa0f0"], munti: ["#1e2a66", "#101842"], jos: ["#141d52", "#050822"], linii: "170, 190, 255" },
};

const LENT = 0.16;     // mersul obișnuit: careuri pe secundă
const RANDURI = 13;    // câte linii se văd deodată pe podea

/** `liniste`: un singur cadru, fără mișcare. `orizont(inaltime)`: pe ce rând de pixeli stă
 *  linia lui. `soare`: raza, din înălțimea cerului (în joc e mic, ca verbul scris cu alb să nu
 *  cadă pe el). */
export function faOrizontul(canvas, { liniste = false, orizont = (h) => h * 0.74, soare = 0.4, tema = "apus" } = {}) {
  const c = canvas.getContext("2d");
  const stele = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() ** 1.4, m: Math.random(), f: Math.random() * 6.28 }));
  const varfuri = Array.from({ length: 2 }, (_, k) => Array.from({ length: 13 }, (_, i) => (i % 2 ? 0.35 + Math.random() * 0.65 : 0.05 + Math.random() * 0.3) * (k ? 0.62 : 1)));
  let w = 0, h = 0, dpr = 1, yo = 0;
  let acum = tema, fundal = null, vechi = null, trece = 1; // trecerea de la un cer la altul
  let repaus = LENT, viteza = LENT, tinta = LENT, pana = 0;
  let drum = 0, raf = 0, ultim = 0, timp = 0;

  const raza = () => Math.min(yo, w * 0.6) * soare;
  /* Cerul, soarele, munții și podeaua unei teme, gata desenate. */
  const pregateste = (cheie) => {
    const t = TEME[cheie], p = document.createElement("canvas");
    p.width = Math.max(1, Math.round(w * dpr)); p.height = Math.max(1, Math.round(h * dpr));
    const g = p.getContext("2d");
    g.scale(dpr, dpr);
    const umple = (culori, y0, y1) => {
      const d = g.createLinearGradient(0, y0, 0, y1);
      culori.forEach((x, i) => d.addColorStop(i / (culori.length - 1), x));
      return d;
    };
    g.fillStyle = umple(t.cer, 0, yo); g.fillRect(0, 0, w, yo + 1);
    // soarele, cu dungile lui
    const r = raza(), xs = w / 2, ys = yo - r * 0.42;
    const halo = g.createRadialGradient(xs, ys, r * 0.6, xs, ys, r * 2.6);
    halo.addColorStop(0, `${t.soare[1]}88`); halo.addColorStop(1, `${t.soare[1]}00`);
    g.fillStyle = halo; g.fillRect(0, 0, w, yo);
    g.save();
    g.beginPath(); g.rect(0, 0, w, yo); g.clip();
    g.beginPath(); g.arc(xs, ys, r, 0, 6.2832); g.clip();
    g.fillStyle = umple(t.soare, ys - r, yo); g.fillRect(xs - r, ys - r, 2 * r, 2 * r);
    for (let k = 0; k < 6; k++) { // dungi tot mai groase spre orizont
      const y = ys + r * (-0.12 + k * 0.13), gros = r * (0.018 + k * 0.013);
      g.save(); g.beginPath(); g.rect(xs - r, y, 2 * r, gros); g.clip();
      g.fillStyle = umple(t.cer, 0, yo); g.fillRect(xs - r, ys - r, 2 * r, 2 * r); g.restore();
    }
    g.restore();
    // munții, pe două rânduri
    varfuri.forEach((v, k) => {
      const inalt = Math.min(yo * 0.26, 64);
      g.beginPath(); g.moveTo(0, yo);
      v.forEach((x, i) => {
        const px = (i / (v.length - 1)) * w, departe = Math.abs(px - xs) / (w / 2);
        g.lineTo(px, yo - x * inalt * (0.15 + 0.85 * Math.min(1, departe * 1.25)));
      });
      g.lineTo(w, yo); g.closePath();
      g.fillStyle = t.munti[k]; g.fill();
    });
    g.fillStyle = umple(t.jos, yo, h); g.fillRect(0, yo, w, h - yo);
    return p;
  };

  const masoara = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    yo = Math.round(orizont(h));
    fundal = pregateste(acum); vechi = null; trece = 1;
    cadru(0); // și când doarme: canvasul redimensionat e gol
  };

  const cadru = (dt) => {
    if (!fundal) return;
    timp += dt;
    drum = (((drum + viteza * dt) % 1) + 1) % 1;
    trece = Math.min(1, trece + dt * 2.2);
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (vechi && trece < 1) { c.globalAlpha = 1; c.drawImage(vechi, 0, 0); c.globalAlpha = trece; }
    c.drawImage(fundal, 0, 0);
    c.globalAlpha = 1;
    if (trece >= 1) vechi = null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    // stelele: sclipesc, iar în salt se fac dungi dinspre orizont
    const salt = Math.min(1, Math.max(0, Math.abs(viteza) - 0.4) / 2.4), semn = viteza < 0 ? -1 : 1;
    for (const s of stele) {
      const dx = s.x - 0.5, dy = s.y - 1;
      if (dt) { // se depărtează de punctul de fugă, ori vin înapoi spre el
        const pas = viteza * dt * 0.09 * (0.4 + s.m);
        s.x += dx * pas; s.y += dy * pas;
        if (s.x < -0.02 || s.x > 1.02 || s.y < -0.02) { s.x = 0.2 + Math.random() * 0.6; s.y = 0.55 + Math.random() * 0.4; }
        if (viteza < 0 && s.y > 0.93) { s.x = Math.random(); s.y = Math.random() * 0.3; }
      }
      const a = (0.35 + 0.65 * s.m) * (0.65 + 0.35 * Math.sin(timp * (1 + 2 * s.m) + s.f)) * Math.min(1, (1 - s.y) * 2.2);
      const x = s.x * w, y = s.y * yo, l = 1 + salt * 26 * (0.3 + s.m);
      if (Math.hypot(x - w / 2, y - yo + raza() * 0.42) < raza() + 2) continue; // stelele stau în spatele soarelui
      c.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
      c.lineWidth = 0.8 + 1.3 * s.m; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + dx * l * semn + 0.01, y + dy * l * 0.6 * semn); c.stroke();
    }

    // drumul cu careuri
    const { linii } = TEME[acum], jos = h - yo, xs = w / 2;
    const tare = 0.5 + 0.5 * Math.min(1, Math.abs(viteza) / 1.2);
    c.lineCap = "butt";
    for (const [gros, alfa] of [[5, 0.14], [1.3, 0.85]]) { // întâi lumina din jur, apoi linia
      c.lineWidth = gros;
      c.strokeStyle = `rgba(${linii}, ${(alfa * tare).toFixed(2)})`;
      c.beginPath();
      for (let i = -11; i <= 11; i++) { c.moveTo(xs + i * w * 0.028, yo); c.lineTo(xs + i * w * 0.3, h); }
      c.stroke();
      for (let k = 0; k < RANDURI; k++) {
        const z = (k + 1 - drum) / RANDURI, y = yo + jos * ((1 / (z * 7 + 0.45) - 1 / 7.45) / (1 / 0.45 - 1 / 7.45));
        if (y > h + 3 || z <= 0) continue;
        c.globalAlpha = Math.min(1, (y - yo) / (jos * 0.16) + 0.12);
        c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
      }
      c.globalAlpha = 1;
    }
    // linia orizontului, aprinsă
    const d = c.createLinearGradient(0, 0, w, 0);
    d.addColorStop(0, `rgba(${linii}, 0)`); d.addColorStop(0.5, "rgba(255, 255, 255, 0.95)"); d.addColorStop(1, `rgba(${linii}, 0)`);
    c.fillStyle = d; c.fillRect(0, yo - 1, w, 2);
  };

  const pas = (t) => {
    raf = requestAnimationFrame(pas);
    const dt = Math.min(0.05, (t - (ultim || t)) / 1000) * ceas.k;
    ultim = t;
    if (t > pana) tinta = repaus;
    viteza += (tinta - viteza) * Math.min(1, dt * 5);
    cadru(dt);
  };
  const ro = new ResizeObserver(masoara);
  ro.observe(canvas);
  masoara();
  if (!liniste) raf = requestAnimationFrame(pas);

  return {
    /** O vreme, cu altă viteză: 3 = saltul dintre verbe, negativ = înapoi în timp. */
    mergi(v, ms) { if (raf) { tinta = v; pana = performance.now() + ms; } },
    /** Mersul obișnuit: crește cu șirul de răspunsuri bune. */
    ritm(x) { repaus = LENT * x; },
    /** Altă lume: „apus”, „aur”, „trecut”, „acum”, „viitor”, „poate”, „ordin”, „fara”. */
    tema(cheie) {
      if (cheie === acum || !TEME[cheie]) return;
      acum = cheie;
      if (!w) return;
      vechi = fundal; fundal = pregateste(cheie); trece = raf ? 0 : 1;
      if (!raf) cadru(0);
    },
    /** Se oprește cât nu se vede și pornește la loc. */
    doarme(da) {
      if (liniste || da === !raf) return;
      if (da) { cancelAnimationFrame(raf); raf = 0; } else { ultim = 0; raf = requestAnimationFrame(pas); }
    },
    opreste() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); },
  };
}

const hex = (rgb) => `#${rgb.split(",").map((x) => Number(x).toString(16).padStart(2, "0")).join("")}`;
/** Lumina unei lumi, pentru astronaut: cerul de sus, orizontul, podeaua și cele două lumini de contur (soarele, liniile). */
export const luminaLumii = (cheie) => { const t = TEME[cheie] || TEME.apus; return { sus: t.cer[1], orizont: t.cer[4], jos: t.jos[0], rim1: t.soare[1], rim2: hex(t.linii) }; };

/** Lumea unui timp (1–17, ca în verb-coduri.js). */
export const lumeaTimpului = (g) => (g === 1 ? "acum" : g <= 5 ? "trecut" : g <= 7 ? "viitor" : g <= 11 ? "poate" : g === 12 ? "ordin" : "fara");
