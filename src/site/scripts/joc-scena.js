// =========================================================
// SCENA din VerbGame, pe placa grafică (WebGL): cerul unei nopți întregi, munți care se apropie
// și drumul cu careuri, care cotește și urcă. Înlocuiește orizontul desenat cu pensula
// (joc-orizont.js); acela rămâne pentru aparatele fără WebGL și pentru cartonașul din „Jocuri”.
//
// O RUNDĂ E O NOAPTE. La primul verb soarele apune; pe la mijloc e noapte adâncă: stele, Calea
// Lactee, nebuloase, luna și o planetă cu inele, cu luna ei, care trece prin fața ei la verbul 10;
// la al douăzecilea, soarele răsare. Cât se răspunde, scena nu arată timpul verbului: culoarea
// lui vine numai după răspuns (lumea timpului) și se retrage la verbul următor.
//
// MUNȚII stau pe cinci straturi. Fiecare se apropie odată cu drumul, iar cel mai apropiat se
// stinge și renaște departe, cu altă formă: silueta nu se repetă. În cotituri, straturile alunecă
// fiecare cu viteza lui (cele apropiate mai mult), iar camera se înclină puțin.
//
// CUM SE DESENEAZĂ. Întâi „cerul moale”, la jumătate din rezoluție: nebuloasele, Calea Lactee,
// aurora, razele soarelui și norii. Apoi restul, punct cu punct, la rezoluția întreagă: degradeul
// cerului, stelele, soarele cu dungi, luna, planeta, munții și podeaua cu grila. Liniile grilei se
// filtrează după cât de dese ajung (fără pâlpâire la depărtare), iar culoarea primește o granulație
// fină, ca degradeurile să nu facă trepte. Cât de fin, după treapta aparatului (joc-calitate.js).
// =========================================================

import { timp as ceas } from "./joc-comun.js";
import { calitate } from "./joc-calitate.js";
import { faOrizontul, TEME, luminaLumii, lumeaTimpului } from "./joc-orizont.js";

// ---------- culorile ----------

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const dinLista = (s) => s.split(",").map((x) => Number(x) / 255);
const amesteca = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const lumina = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const neted = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const prins = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* Noaptea rundei, fără nicio lume: cerul (de sus până la orizont), munții (aproape, departe), podeaua (orizont, aproape),
   liniile grilei și soarele (sus, jos). Între chei, culorile trec lin. */
const NOAPTEA = [
  { t: 0, cer: ["#1c0a4f", "#4c1791", "#a1209a", "#f0508a", "#ffb062"], munti: ["#5a1a8c", "#33106b"], jos: ["#3a0f73", "#14042f"], linii: "92, 242, 255", soare: ["#ffe98a", "#ff4d8d"] },
  { t: 0.12, cer: ["#150839", "#36107b", "#6e1a87", "#c63e7d", "#ff7c5e"], munti: ["#3e1372", "#250a54"], jos: ["#2b0b5e", "#0f0327"], linii: "105, 220, 255", soare: ["#ffd27a", "#ff4d7a"] },
  { t: 0.26, cer: ["#0a0527", "#180a4b", "#2b1061", "#4c1b73", "#8c3b79"], munti: ["#200d4a", "#130736"], jos: ["#170744", "#08021b"], linii: "125, 175, 255", soare: ["#ffc27a", "#ff4d7a"] },
  { t: 0.42, cer: ["#03020f", "#07062a", "#0d0c3e", "#17134e", "#2c1c60"], munti: ["#100b30", "#09061f"], jos: ["#0b0629", "#030111"], linii: "150, 135, 255", soare: ["#ffc27a", "#ff4d7a"] },
  { t: 0.62, cer: ["#02010c", "#050524", "#0a0a36", "#121248", "#221a58"], munti: ["#0d0a2a", "#07051b"], jos: ["#090624", "#02010d"], linii: "160, 125, 255", soare: ["#ffc27a", "#ff4d7a"] },
  { t: 0.8, cer: ["#040a28", "#0c1748", "#1e2264", "#48287a", "#8e3e7a"], munti: ["#1b1548", "#100c31"], jos: ["#140e44", "#06041a"], linii: "205, 140, 255", soare: ["#ffd6a0", "#ff6a8a"] },
  { t: 0.92, cer: ["#101c56", "#263a88", "#5a4aa0", "#d0689a", "#ffa878"], munti: ["#3b2b7c", "#251b59"], jos: ["#24205e", "#0c0a2a"], linii: "255, 160, 210", soare: ["#fff0b8", "#ff7a7a"] },
  { t: 1, cer: ["#173688", "#3466be", "#8288d0", "#ffaca0", "#ffe0a0"], munti: ["#4b3b93", "#2f2569"], jos: ["#2c2c70", "#10123a"], linii: "255, 200, 190", soare: ["#fff6c8", "#ff8a6a"] },
].map((k) => ({ t: k.t, cer: k.cer.map(rgb), munti: k.munti.map(rgb), jos: k.jos.map(rgb), linii: dinLista(k.linii), soare: k.soare.map(rgb) }));
/* Cât de tare se colorează scena în lumea unui timp (0 = deloc). */
const CAT_LUME = { apus: 0, aur: 0.5 };

/** Culorile nopții la ora `T` (0 apus … 1 răsărit), lin între chei (Catmull-Rom). */
function noaptea(T) {
  const k = NOAPTEA, n = k.length;
  let i = 0;
  while (i < n - 2 && T > k[i + 1].t) i++;
  const t = prins((T - k[i].t) / (k[i + 1].t - k[i].t));
  const a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(n - 1, i + 2)];
  const cr = (p0, p1, p2, p3) => p1.map((_, j) => {
    const x0 = p0[j], x1 = p1[j], x2 = p2[j], x3 = p3[j];
    return prins(0.5 * (2 * x1 + (-x0 + x2) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t * t + (-x0 + 3 * x1 - 3 * x2 + x3) * t * t * t));
  });
  const lista = (cheie) => b[cheie].map((_, j) => cr(a[cheie][j], b[cheie][j], c[cheie][j], d[cheie][j]));
  return { cer: lista("cer"), munti: lista("munti"), jos: lista("jos"), linii: cr(a.linii, b.linii, c.linii, d.linii), soare: lista("soare") };
}

/* O culoare a unei lumi, adusă la luminozitatea nopții: lumea dă nuanța, noaptea rămâne noapte. */
function nuanta(n, c) {
  const k = prins(((lumina(n) + 0.03) / (lumina(c) + 0.03)) ** 0.75, 0.3, 1.5);
  return c.map((x) => prins(x * k));
}
/** Culorile scenei: noaptea de la ora `T`, colorată după lumea `cheie`. */
function paleta(cheie, T) {
  const p = noaptea(T), t = TEME[cheie], w = cheie in CAT_LUME ? CAT_LUME[cheie] : 0.6;
  if (!t || !w) return p;
  const pe = (n, c) => amesteca(n, nuanta(n, c), w);
  return {
    cer: p.cer.map((x, i) => pe(x, rgb(t.cer[i]))),
    munti: p.munti.map((x, i) => pe(x, rgb(t.munti[i]))),
    jos: p.jos.map((x, i) => pe(x, rgb(t.jos[i]))),
    linii: amesteca(p.linii, dinLista(t.linii), Math.min(1, w * 1.3)),
    soare: p.soare.map((x, i) => amesteca(x, rgb(t.soare[i]), w)),
  };
}
const amestecaPaleta = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k][0]) ? a[k].map((x, i) => amesteca(x, b[k][i], t)) : amesteca(a[k], b[k], t)]));

/* Întâmplarea rundei: aceeași sămânță dă aceeași scenă (munții, stelele, norii). */
const noroc = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const amesteca32 = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- desenul, pe placa grafică ----------

const VARF = `attribute vec2 aP; void main() { gl_Position = vec4(aP, 0., 1.); }`;

/* Ce folosesc toate trecerile: zgomotul (fără sinus, ca să fie la fel pe orice placă) și munții. */
const COMUN = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#ifdef DERIV
#define FW(x) fwidth(x)
#else
#define FW(x) uPxFw
#endif
uniform float uPxFw;
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
/* Zgomot cu pantă, pe o dimensiune: valoarea (−1…1) și cât de repede urcă. */
vec2 gn1(float x) {
  float i = floor(x), f = x - i, g0 = h11(i) * 2. - 1., g1 = h11(i + 1.) * 2. - 1.;
  float u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.), a = g0 * f, b = g1 * (f - 1.);
  return vec2(a + (b - a) * u, g0 + (g1 - g0) * u + (b - a) * du) * 2.;
}
float vn2(vec2 p) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), u.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), u.x), u.y);
}
/* Zgomot în straturi; \`o\`: câte straturi (cel mult 6). */
float fbm(vec2 p, float o) {
  float s = 0., a = .5, t = 0.;
  for (int k = 0; k < 6; k++) {
    if (float(k) >= o) break;
    s += a * vn2(p); t += a; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.31; a *= .5;
  }
  return s / t;
}

/* MUNȚII: cinci straturi, de aproape spre departe.
   uMl: adâncimea (0 aproape … 1 departe), sămânța, cât se văd (0…1), felul crestei.
   uMs: lățimea unei unități de creastă (puncte), înălțimea cea mai mare (puncte), baza față de punctul de fugă (puncte), alunecarea în lături (puncte). */
uniform vec4 uMl[5];
uniform vec4 uMs[5];
uniform float uVale; // jumătatea văii din fața drumului, în puncte: acolo munții se dau la o parte (soarele, ținta, verbul)
/* Creasta: înălțimea (0…1), panta ei și panta „mare” (din primele două straturi), după fel: 0 vârfuri ascuțite,
   1 dealuri rotunde; \`oct\`: câte straturi (pentru umbrire ajung trei). */
vec3 creastaO(float x, float s, float fel, float oct) {
  float h = 0., d = 0., dm = 0., a = .5, f = 1., t = 0.;
  for (int o = 0; o < 5; o++) {
    if (float(o) >= oct) break;
    vec2 n = gn1(x * f + s);
    float hh = n.x * .5 + .5, dd = .5 * n.y * f;
    if (fel < .5) { float r = 1. - abs(n.x); hh = r * r; dd = 2. * r * (-sign(n.x) * n.y) * f; }
    h += a * hh; d += a * dd; if (o < 2) dm += a * dd;
    t += a; a *= .48; f *= 2.07; s += 13.7;
  }
  return vec3(h, d, dm) / t;
}
vec3 creasta(float x, float s, float fel) { return creastaO(x, s, fel, 5.); }
/* Valea din fața drumului: munții se fac mici spre mijloc. */
vec2 valea(float x) {
  float v = abs(x) / uVale, t = clamp((v - .06) / .9, 0., 1.), u = t * t * (3. - 2. * t);
  return vec2(.14 + .86 * u, .86 * 6. * t * (1. - t) / .9 / uVale * sign(x) * step(.06, v) * step(v, .96));
}
`;

/* Cerul moale, la jumătate de rezoluție: nebuloase, Calea Lactee, aurora și lumina de pe cer (rgb), razele soarelui (a). */
const MOALE = `
uniform vec2 uRes, uVp, uMare;
uniform float uF, uRoll, uSkyH, uNoapte, uTimp, uAur, uRaze, uPanCer, uRotCer, uSem;
uniform vec3 uNeb0, uNeb1, uNeb2, uAerLum;
uniform vec4 uSoare, uLinis;
void main() {
  vec2 r = gl_FragCoord.xy * uMare - uVp; float cr = cos(uRoll), sr = sin(uRoll);
  vec2 p = vec2(cr * r.x - sr * r.y, sr * r.x + cr * r.y);
  if (p.y < -2. * uMare.x) { gl_FragColor = vec4(0.); return; }
  float sus = clamp(p.y / uSkyH, 0., 1.);
  // cerul se rotește încet peste noapte
  vec2 q = vec2(p.x + uPanCer, p.y) / uSkyH; float cq = cos(uRotCer), sq = sin(uRotCer);
  q = vec2(cq * q.x - sq * (q.y + 1.6), sq * q.x + cq * (q.y + 1.6)) - vec2(0., 1.6);
  vec2 L = (p - uLinis.xy) / uLinis.zw; float linis = 1. - .62 * exp(-dot(L, L)); // în spatele verbului, mai liniștit
  vec3 c = vec3(0.);
  // nebuloasele: un nor de gaz, răsucit, cu marginile rupte
  vec2 w = q * 1.15 + uSem;
  vec2 ws = vec2(fbm(w * .9, 3.), fbm(w * .9 + 5.2, 3.));
  float n = fbm(w * 1.4 + ws * 1.7, 5.), m = fbm(w * 2.7 - ws, 4.);
  float banda = exp(-pow((q.y - .62 - .16 * sin(q.x * 1.7 + uSem)) / .3, 2.));
  float neb = smoothstep(.42, .82, n) * banda;
  vec3 cn = mix(uNeb0, uNeb1, smoothstep(.35, .75, m)); cn = mix(cn, uNeb2, smoothstep(.62, .9, n * m * 1.6));
  c += cn * neb * (.55 + .45 * smoothstep(.4, .8, m)) * .5;
  // Calea Lactee: o fâșie piezișă, cu praf întunecat pe mijloc și o pulbere de stele
  vec2 dir = normalize(vec2(1., .42)); float a = dot(q, dir), b = dot(q - vec2(0., .5), vec2(-dir.y, dir.x));
  float fasie = exp(-b * b / .055) * (.55 + .45 * fbm(vec2(a * 2.2, b * 6.) + uSem, 4.));
  float praf = smoothstep(.48, .74, fbm(vec2(a * 3.1, b * 9.) + 3. + uSem, 5.)) * exp(-pow(b - .03, 2.) / .012);
  float pulbere = .6 + .8 * (vn2(q * 160. + uSem) - .5) + .5 * (vn2(q * 61.) - .5);
  c += mix(vec3(.62, .58, .95), vec3(1., .86, .8), smoothstep(-.2, .3, b)) * fasie * (1. - .85 * praf) * pulbere * .2;
  c *= uNoapte * linis;
  // lumina aerului de noapte: o fâșie verzuie, slabă, deasupra orizontului
  c += uAerLum * exp(-pow((sus - .07) / .06, 2.)) * uNoapte * .05;
  // aurora: perdele de lumină cu falduri (unde perdeaua se strânge, e mai vie), dungi fine în sus,
  // marginea de jos aprinsă, verde-alb, apoi verde, iar sus mov, care se stinge
  if (uAur > .001) {
    for (int k = 0; k < 2; k++) {
      float fk = float(k), x0 = q.x * (1.9 + fk * .6) + fk * 3.7 + uTimp * .018;
      vec2 g1 = gn1(x0 * 2.7 + uTimp * .06);
      float xw = x0 + .32 * sin(x0 * 1.3 + uTimp * .05) + .18 * g1.x;
      float dx = 1. + .416 * cos(x0 * 1.3 + uTimp * .05) + .486 * g1.y;
      float strans = clamp(.75 / (abs(dx) + .45), .6, 1.45);
      float baza = .27 + fk * .13 + .06 * gn1(xw * .7 + uTimp * .03).x;
      float h = q.y - baza, hp = max(h, 0.);
      float profil = smoothstep(-.01, .003, h) * (exp(-hp * (24. + 6. * fk)) * .75 + exp(-hp * (3.6 + fk)) * .42);
      float raze = mix(1., .55 + .45 * (.6 * gn1(xw * 17. + uTimp * .22).x + .4 * gn1(xw * 7. - uTimp * .1).x + .5), smoothstep(0., .05, h));
      vec3 ca = mix(vec3(.6, 1., .78), vec3(.2, .95, .56), smoothstep(0., .05, h));
      ca = mix(ca, vec3(.72, .32, 1.), smoothstep(.07, .33, h));
      c += ca * profil * raze * strans * uAur * (.55 - .18 * fk) * linis;
    }
  }
  // razele soarelui de la orizont, printre munți: cât din drumul până la soare e liber
  float raze = 0.;
  if (uRaze > .001) {
    vec2 s = uSoare.xy, d = s - p; float l = length(d);
    float liber = 0.;
    for (int k = 0; k < 6; k++) {
      vec2 x = p + d * ((float(k) + .5) / 6.);
      float acoperit = 0.;
      for (int i = 2; i < 5; i++) {
        vec4 M = uMl[i], S = uMs[i];
        float xl = (x.x - S.w) / S.x; vec2 v = valea(x.x - S.w);
        float hy = creasta(xl + M.y, 0., M.w).x * S.y * v.x + S.z;
        acoperit = max(acoperit, step(x.y, hy) * M.z);
      }
      liber += 1. - acoperit;
    }
    float ung = atan(d.y, d.x);
    float fir = .5 + .5 * gn1(ung * 23. + uSem).x, fir2 = .5 + .5 * gn1(ung * 61. + uSem * 1.7).x;
    raze = (liber / 6.) * exp(-l / (uSkyH * .95)) * (.25 + .75 * fir * fir) * (.7 + .3 * fir2) * smoothstep(0., uSkyH * .12, p.y) * uRaze;
  }
  gl_FragColor = vec4(c, raze);
}
`;

/* Norii, la jumătate de rezoluție: un strat văzut în perspectivă, luminat de soare ori de lună. Culoarea e înmulțită cu acoperirea. */
const NORI = `
uniform vec2 uMare, uVp;
uniform float uF, uRoll, uSkyH, uPanCer, uZ, uTimp, uSem;
uniform vec4 uNori;      // cât acoperă, cât de deși, vântul, cât de luminoși
uniform vec3 uNorJos, uNorSus, uNorLum;
uniform vec4 uSoare;
void main() {
  vec2 r = gl_FragCoord.xy * uMare - uVp; float cr = cos(uRoll), sr = sin(uRoll);
  vec2 p = vec2(cr * r.x - sr * r.y, sr * r.x + cr * r.y);
  if (p.y < 1. || uNori.x < .01) { gl_FragColor = vec4(0.); return; }
  float t = 9. / (p.y / uF);                            // cât de departe e norul din acest punct
  vec2 x = vec2((p.x + uPanCer) / uF * t, t) * .034 + vec2(uSem, uZ * .012 + uTimp * uNori.z);
  float dep = clamp(t / 320., 0., 1.);
  float o = mix(5., 2., dep);
  float d0 = fbm(x, o), d1 = fbm(x + normalize(vec2((uSoare.x - p.x) * .4, -1.)) * .06, o);
  float acop = smoothstep(1. - uNori.x, 1. - uNori.x + .22 * uNori.y, d0);
  acop *= smoothstep(1., .5, dep) * smoothstep(0., uSkyH * .04, p.y);
  float margine = clamp((d0 - d1) * 9., 0., 1.);
  float spreSoare = exp(-length((p - uSoare.xy) / vec2(uSkyH * 1.6, uSkyH * .9))) * uSoare.w;
  vec3 c = mix(uNorJos, uNorSus, clamp(p.y / uSkyH, 0., 1.));
  c = mix(c, uNorLum, clamp(margine * .75 + spreSoare * .9, 0., 1.) * uNori.w);
  gl_FragColor = vec4(c * acop, acop);
}
`;

/* Totul, la rezoluția întreagă. */
const MARE = `
uniform vec2 uRes, uVp;
uniform float uF, uRoll, uHc, uA, uB, uZ, uZfar, uZceata, uSkyH, uPodH, uMarg, uPx, uYaw;
uniform vec3 uCer[5];
uniform vec3 uMunti0, uMunti1, uJos0, uJos1, uLinii, uSoare0, uSoare1, uLunaC;
uniform vec4 uSoare, uLuna, uPlan, uLinis;
uniform vec3 uPlanLuna;           // luna planetei: x, y (față de punctul de fugă), raza
uniform float uPlanLunaF;         // 1: trece prin fața planetei, 0: prin spate
uniform vec3 uPlanC0, uPlanC1;    // planeta: dungile, inelul
uniform float uNoapte, uTimp, uPanCer, uRotCer, uReflex, uTrec, uUmbraNori;
uniform vec2 uEclipsa;            // umbra de pe lună: unde e (în raze), cât de tare
uniform vec3 uLunaH;              // lumina din jurul lunii (se înroșește la eclipsă)
uniform float uAurS;              // cât e lumea de aur: stelele se fac aurii
uniform vec4 uStea[3];            // stelele căzătoare: x, y (cap), dx, dy (coada)
uniform vec2 uSteaV[3];           // cât de aprinse, câtă coadă
uniform vec4 uGrila;              // grosimea liniei (puncte), cât strălucesc, cât se văd, lățimea luminii
uniform sampler2D uMoale, uNoriT;
uniform vec4 uCeataM;             // ceața pe munți: culoarea de la orizont se amestecă după adâncime
/* Degradeul cerului: cinci culori, de la orizont (0) până sus (1), amestecate lin. */
vec3 cerul(float t) {
  float w0 = exp(-pow(t / .17, 2.)), w1 = exp(-pow((t - .25) / .17, 2.)), w2 = exp(-pow((t - .5) / .17, 2.)), w3 = exp(-pow((t - .75) / .17, 2.)), w4 = exp(-pow((t - 1.) / .17, 2.));
  return (uCer[4] * w0 + uCer[3] * w1 + uCer[2] * w2 + uCer[1] * w3 + uCer[0] * w4) / (w0 + w1 + w2 + w3 + w4);
}
/* O linie a grilei, filtrată: miezul (grosimea dată, în puncte) și lumina din jur; când liniile se îndesesc, rămâne media lor. */
vec2 linia(float x) {
  float d = max(FW(x), 1e-5), dp = abs(fract(x + .5) - .5) / d;
  float miez = clamp(uGrila.x * .5 - dp + .5, 0., 1.), lum = exp(-dp * dp / (2. * uGrila.w * uGrila.w));
  // cât acoperă în medie, pe o bucată de podea: peste prag, liniile se sting cât să nu se adune într-o fâșie
  float mm = uGrila.x * d, ml = 2.5 * uGrila.w * d;
  miez *= min(1., .3 / mm); lum *= min(1., .2 / ml);
  float m = smoothstep(.28, .55, d); // mai dese de două puncte: rămâne media
  return vec2(mix(miez, min(mm, .3), m), mix(lum, min(ml, .2), m));
}
/* Stelele: două straturi (multe și slabe, puține și tari), fiecare cu sclipirea și culoarea ei. */
vec3 stelele(vec2 q) {
  vec3 s = vec3(0.);
  for (int k = 0; k < 2; k++) {
    float fk = float(k), cel = (fk < .5 ? 8.5 : 21.) * uPx;
    vec2 g = q / cel + fk * 31.7, id = floor(g), f = g - id - .5;
    float h = h21(id + fk * 71.3);
    if (h < (fk < .5 ? .52 : .74)) continue;
    vec2 o = (h22(id * 1.7 + 3.1) - .5) * .7;
    float d = length(f - o) * cel, m = pow(h21(id + 9.1), fk < .5 ? 5. : 2.5);
    float raza = ((fk < .5 ? .45 : .7) + 1.15 * m) * uPx;
    float sclip = .7 + .3 * sin(uTimp * (1.1 + 2.6 * h21(id + 5.)) + 6.283 * h) * sin(uTimp * (.7 + 1.3 * h21(id + 8.)) + 2. * h);
    float b = exp(-d * d / (raza * raza)) * (.28 + 1.1 * m) * sclip;
    if (fk > .5 && m > .55) { vec2 e = abs(f - o) * cel; b += (exp(-e.x / (.5 * uPx)) * exp(-e.y / (5. * uPx)) + exp(-e.y / (.5 * uPx)) * exp(-e.x / (5. * uPx))) * (m - .55) * .55; }
    s += mix(mix(vec3(.7, .8, 1.), vec3(1., .86, .7), h21(id + 2.)), vec3(1., .82, .4), uAurS * .8) * b * (1. + .35 * uAurS);
  }
  return s;
}
/* Soarele cu dungi și lumina lui. Întoarce culoarea (înmulțită cu acoperirea) și acoperirea. */
vec4 soarele(vec2 p) {
  vec2 d = p - uSoare.xy; float r = uSoare.z, l = length(d), aa = max(FW(l), 1e-3);
  float disc = clamp((r - l) / aa + .5, 0., 1.);
  float y = d.y / r, gol = 0.;
  for (int k = 0; k < 6; k++) {
    float sus = .12 - .13 * float(k), g = .018 + .013 * float(k), a = aa / r;
    gol = max(gol, clamp((sus - y) / a + .5, 0., 1.) * clamp((y - sus + g) / a + .5, 0., 1.));
  }
  disc *= 1. - gol;
  vec3 c = mix(uSoare1, uSoare0, smoothstep(-r, r * .9, d.y));
  return vec4(c * disc, disc) * uSoare.w;
}
/* Luna: un glob luminat dintr-o parte, cu mări întunecate și cratere. */
vec4 luna(vec2 p) {
  vec2 d = (p - uLuna.xy) / uLuna.z; float l = length(d), aa = max(FW(l), 1e-3);
  float acop = clamp((1. - l) / aa + .5, 0., 1.);
  if (acop <= 0.) return vec4(0.);
  vec3 n = vec3(d, sqrt(max(0., 1. - dot(d, d))));
  float lum = smoothstep(-.08, .16, dot(n, normalize(vec3(-.62, .22, .75))));
  float mare = smoothstep(.5, .68, fbm(d * 2.4 + 11.3, 4.)) * .32;
  vec2 cr = d * 7.; vec2 ci = floor(cr); float crat = 0.;
  for (int k = 0; k < 4; k++) { vec2 o = vec2(mod(float(k), 2.), floor(float(k) / 2.)); vec2 c = ci + o; vec2 cc = c + h22(c + 4.) ; float rr = .18 + .25 * h21(c + 1.); float dd = length(cr - cc); crat += smoothstep(rr, rr * .7, dd) * .14 - smoothstep(rr * 1.25, rr, dd) * smoothstep(rr * .9, rr * 1.2, dd) * .05; }
  vec3 c = uLunaC * (1. - mare - crat) * (.05 + .95 * lum);
  // eclipsa de la verbul al zecelea: umbra Pământului trece peste lună și o înroșește
  if (uEclipsa.y > 0.) {
    float de = length(d - vec2(uEclipsa.x, uEclipsa.x * .22));
    float umbra = smoothstep(1.5, 1.18, de) * uEclipsa.y, pen = smoothstep(2.15, 1.3, de) * uEclipsa.y;
    c = mix(c * (1. - .45 * pen), vec3(.6, .19, .11) * (.3 + .7 * lum) * (1. - .7 * mare), umbra);
  }
  return vec4(c * acop, acop) * uLuna.w;
}
/* Luna planetei: un glob mic, luminat din aceeași parte. */
vec4 lunaPlanetei(vec2 p) {
  vec2 lm = (p - uPlanLuna.xy) / uPlanLuna.z; float ll = length(lm);
  float a = clamp((1. - ll) / max(FW(ll), 1e-3) + .5, 0., 1.);
  vec3 n = vec3(lm, sqrt(max(0., 1. - ll * ll)));
  return vec4(vec3(.82, .8, .9) * (.1 + .9 * smoothstep(-.1, .2, dot(n, normalize(vec3(-.55, .3, .78))))), 1.) * a;
}
/* Planeta cu inele (în spate jumătatea de sus a inelului, în față cea de jos) și luna ei, care trece prin față ori prin spate. */
vec4 planeta(vec2 p) {
  vec2 d = p - uPlan.xy; float r = uPlan.z, ti = .32, ct = cos(ti), st = sin(ti);
  vec2 e = vec2(ct * d.x + st * d.y, -st * d.x + ct * d.y) / r;
  float l = length(e), aa = max(FW(l), 1e-3);
  float disc = clamp((1. - l) / aa + .5, 0., 1.);
  vec2 ie = vec2(e.x, e.y / .27); float ri = length(ie), fr = max(FW(ri), 1e-4);
  // inelul: marginile și golul din el netezite după cât de mic se vede; dungile se sting când ar fi mai dese de câteva puncte
  float inel = clamp((ri - 1.34) / fr + .5, 0., 1.) * clamp((2.27 - ri) / fr + .5, 0., 1.);
  inel *= 1. - .85 * clamp((ri - 1.915) / fr + .5, 0., 1.) * clamp((1.985 - ri) / fr + .5, 0., 1.);
  inel *= .55 + .45 * mix(sin(ri * 31.) * sin(ri * 13. + 1.), 0., smoothstep(.05, .16, fr * 31. / 6.283));
  vec3 ci = uPlanC1 * (.75 + .25 * smoothstep(1.4, 2.2, ri));
  vec4 lu = lunaPlanetei(p);
  float spate = inel * step(0., e.y);
  vec4 c = vec4(ci * spate, spate);
  if (uPlanLunaF < .5) c = c + (1. - c.a) * lu;                        // luna în spate: inelul din spate o acoperă
  if (disc > 0.) {
    vec3 n = vec3(e, sqrt(max(0., 1. - l * l)));
    float lum = smoothstep(-.12, .2, dot(n, normalize(vec3(-.55, .3, .78))));
    float dungi = .82 + .18 * sin(e.y * 17. + 1.3 * gn1(e.y * 5. + 3.).x) + .08 * sin(e.y * 41.);
    float umbraInel = 1. - .45 * smoothstep(.06, .0, abs(e.y + .12 - .05 * e.x)) * step(abs(e.x), .95);
    vec3 cp = uPlanC0 * dungi * (.06 + .94 * lum) * umbraInel;
    // umbra lunii pe planetă, când trece prin față
    vec2 um = (p - uPlanLuna.xy - vec2(.35, -.2) * uPlanLuna.z) / uPlanLuna.z;
    cp *= 1. - .8 * smoothstep(1.05, .85, length(um)) * uPlanLunaF;
    c = mix(c, vec4(cp, 1.), disc);
  }
  float fata = inel * (1. - step(0., e.y));
  c = mix(c, vec4(ci, 1.), fata);
  if (uPlanLunaF > .5) c = lu + (1. - lu.a) * c;                       // luna în față
  return c * uPlan.w;
}
void main() {
  vec2 r = gl_FragCoord.xy - uVp; float cr = cos(uRoll), sr = sin(uRoll);
  vec2 p = vec2(cr * r.x - sr * r.y, sr * r.x + cr * r.y);
  vec2 uv = gl_FragCoord.xy / uRes;
  // unde atinge raza podeaua: drumul urcă ori coboară (uB), apoi se oprește la uZfar
  float s = -p.y / uF, disc = s * s + 4. * uB * uHc, Z = 1e6;
  if (disc > 0.) { float num = s + sqrt(disc); if (num > 1e-6) Z = 2. * uHc / num; }
  if (Z > uZfar) { float hp = uHc - uB * uZfar * uZfar; Z = s > 0. && hp > 0. && hp / s >= uZfar ? hp / s : 1e6; } // dincolo de deal, câmpia (numai sub ochi), până la orizont
  bool podea = Z < 1e5;
  vec3 orz = cerul(0.);
  vec3 c;
  float ePodea = 0.;
  if (podea) {
    // cotitura: drumul se îndoaie, apoi o ia drept în noua direcție; camera e întoarsă puțin (uYaw)
    float X = p.x / uF * Z, u = X + uYaw * Z - uA * Z * Z / (1. + Z / 22.), w = Z + uZ;
    float ceata = 1. - exp(-Z / uZceata);
    c = mix(uJos1, uJos0, smoothstep(0., 1., ceata));
    // umbrele norilor, mișcate de vânt
    c *= 1. - uUmbraNori * smoothstep(.5, .72, fbm(vec2(u * .07, w * .07) + uTimp * .01, 3.));
    // soarele (ori luna) în podeaua lucioasă
    float jos = -p.y / uPodH;
    float rx = (p.x - uSoare.x) / (uSoare.z * (.28 + .55 * jos));
    c += uSoare1 * exp(-rx * rx) * exp(-jos * 3.2) * uReflex * (1. - ceata * .5);
    float lx = (p.x - uLuna.x) / (uLuna.z * (.6 + 2. * jos));
    c += uLunaC * exp(-lx * lx) * exp(-jos * 3.) * uLuna.w * .1;
    // grila: liniile în lungul drumului și de-a curmezișul lui
    vec2 a = linia(u), b = linia(w);
    float miez = 1. - (1. - a.x) * (1. - b.x), lum = 1. - (1. - a.y) * (1. - b.y);
    float stinge = (1. - ceata * .92) * uGrila.z;
    c += uLinii * (miez * .95 + lum * uGrila.y) * stinge;
    c = mix(c, orz, ceata * .94);
    ePodea = 1.;
  } else {
    float t = clamp(p.y / uSkyH, 0., 1.);
    c = cerul(t);
    vec2 L = (p - uLinis.xy) / uLinis.zw; float linis = 1. - .55 * exp(-dot(L, L));
    // stelele, cât e noapte, mai stinse jos (aerul gros) și în spatele verbului
    vec2 q = vec2(p.x + uPanCer, p.y); float cq = cos(uRotCer), sq = sin(uRotCer);
    q = vec2(cq * q.x - sq * (q.y + uSkyH * 1.6), sq * q.x + cq * (q.y + uSkyH * 1.6));
    c += stelele(q) * uNoapte * smoothstep(0., .35, t) * linis;
    // stelele căzătoare
    for (int k = 0; k < 3; k++) {
      vec4 S = uStea[k]; vec2 V = uSteaV[k];
      if (V.x <= 0.) continue;
      vec2 ab = S.zw, ap = p - S.xy; float h = clamp(dot(ap, ab) / dot(ab, ab), 0., 1.), dd = length(ap - ab * h);
      c += vec3(.85, .92, 1.) * exp(-dd * dd / (uPx * uPx * (.5 + 1.1 * (1. - h)))) * pow(1. - h, 1.6) * V.x * smoothstep(0., uSkyH * .05, p.y);
    }
    vec4 m = texture2D(uMoale, uv);
    c += m.rgb;
    // planeta, luna, soarele, apoi norii peste ele
    vec4 pl = planeta(p); c = c * (1. - pl.a) + pl.rgb;
    vec4 lu = luna(p); c = c * (1. - lu.a) + lu.rgb;
    float ls = length(p - uSoare.xy);
    c += uSoare1 * (exp(-max(ls - uSoare.z, 0.) / (uSoare.z * .75)) * .42 + exp(-ls / (uSoare.z * 3.4)) * .2) * uSoare.w;
    c += uLunaH * exp(-max(length(p - uLuna.xy) - uLuna.z, 0.) / (uLuna.z * 1.1)) * .16 * uLuna.w;
    vec4 so = soarele(p); c = c * (1. - so.a) + so.rgb;
    vec4 no = texture2D(uNoriT, uv); c = c * (1. - no.a) + no.rgb;
    c += uSoare1 * m.a * .55;
    // lumina soarelui pe orizont
    c += uSoare1 * exp(-abs(p.y) / (uSkyH * .16)) * exp(-pow((p.x - uSoare.x) / (uRes.x * .42), 2.)) * uSoare.w * .35;
  }
  // munții, de aproape spre departe: fiecare acoperă ce e în spatele lui
  vec3 mc = vec3(0.); float ma = 0.;
  float lx = mix(uSoare.x, uLuna.x, uNoapte);                             // de unde vine lumina: soarele, noaptea luna
  vec3 lumC = mix(uSoare1, uLunaC * .55, uNoapte);
  for (int i = 0; i < 5; i++) {
    vec4 M = uMl[i], S = uMs[i];
    if (M.z < .003) continue;
    float D = uCeataM.w * pow(700. / uCeataM.w, M.x);
    if (podea && Z < D) continue;
    vec2 v = valea(p.x - S.w);
    float sus = p.y - S.z;                                                 // cât deasupra poalelor
    if (sus > S.y * v.x * 1.02 + 2.) continue;
    float xl = (p.x - S.w) / S.x;
    vec3 k = creasta(xl + M.y, 0., M.w);
    float hy = k.x * S.y * v.x, e = hy - sus;
    float acop = clamp(e / max(FW(e), 1e-3) + .5, 0., 1.) * M.z;
    if (acop <= 0.) continue;
    float spre = clamp((lx - p.x) / (uRes.x * .18), -1., 1.);           // încotro e lumina: stânga (−) ori dreapta (+)
    // panta, netezită pe o fereastră care crește cu adâncimea: sub vârfuri, coastele se despart lin, fără tăieturi drepte
    float fw = e * .9 + 2. * uPx, xa = p.x - S.w;
    float hs = creastaO(xl - fw / S.x + M.y, 0., M.w, 3.).x * valea(xa - fw).x, hd = creastaO(xl + fw / S.x + M.y, 0., M.w, 3.).x * valea(xa + fw).x;
    float panta = (hd - hs) * S.y / (2. * fw);
    float latura = clamp(-panta * spre * 1.5, -1., 1.);                  // coasta întoarsă spre lumină
    float adanc = clamp(e / (S.y * .7 + 1.), 0., 1.);                    // cât de jos sub creastă
    vec3 col = mix(uMunti0, uMunti1, M.x);
    col *= (1. + .2 * latura * (1. - adanc * .55)) * (1.06 - .2 * adanc);
    col *= 1. + .07 * (fbm(vec2(xl * 11., sus / S.x * 11.) + M.y, 3.) - .5); // piatra: o granulație abia văzută
    // zăpada: căciuli pe vârfurile înalte și ascuțite, cu marginea de jos ruptă
    float alt = sus / (S.y * v.x + 1.);
    float zap = (1. - M.w) * smoothstep(.56, .66, alt + .09 * (vn2(vec2(xl * 27., sus / S.x * 27.)) - .5)) * smoothstep(.45, .12, e / (S.y * v.x + 1.)) * smoothstep(.15, .35, M.x);
    col = mix(col, mix(vec3(.62, .66, .9), lumC * 1.1 + .1, .45) * (.62 + .38 * max(latura, 0.)) * (1. - .5 * uNoapte), zap * .55);
    // aerul: departe, munții iau culoarea orizontului; jos, la poale, ceața
    col = mix(col, uCeataM.rgb, .1 + .62 * M.x * M.x);
    col = mix(col, uCeataM.rgb, exp(-sus / (S.y * .2 + 1.)) * (.22 + .4 * M.x));
    // lumina de contur: numai pe coastele dinspre lumină, subțire
    float muchie = exp(-e * e / (uPx * uPx * .9)) * max(latura, 0.) * (1. - M.x * .6);
    col += mix(lumC, uLinii, .3) * muchie * .45;
    mc += (1. - ma) * acop * col; ma += (1. - ma) * acop;
    if (ma > .996) break;
  }
  c = mc + (1. - ma) * c;
  // linia orizontului, aprinsă, numai unde nu sunt munți
  float dh = p.y - uMarg;
  c += mix(uLinii, vec3(1.), .55) * (exp(-dh * dh / (1.4 * uPx * uPx)) * .75 + exp(-abs(dh) / (10. * uPx)) * .2) * exp(-pow(p.x / (uRes.x * .52), 2.)) * (1. - ma) * uGrila.z;
  // granulația fină: degradeurile fără trepte
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  gl_FragColor = vec4(c + (g - .5) / 255., 1.);
}
`;

// ---------- motorul ----------

/** Scena, în canvasul dat; aceleași comenzi ca orizontul vechi, plus `verb`, `raspuns`, `lumina`. Fără WebGL, orizontul vechi. */
export function faScena(canvas, opt = {}) {
  const { liniste = false, orizont = (h) => h * 0.74, soare: marimeSoare = 0.4, tema = "apus" } = opt;
  let gl = null;
  try { gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false }); } catch { gl = null; }
  const deRezerva = () => {
    const nou = canvas.cloneNode(false); canvas.replaceWith(nou);
    const o = faOrizontul(nou, opt);
    return Object.assign(o, {
      verb: ({ aur, x }) => { o.tema(aur ? "aur" : "apus"); o.ritm(1 + 0.7 * (x - 1)); o.mergi(3.6, 300); },
      raspuns: ({ g }) => { o.tema(lumeaTimpului(g)); o.mergi(g >= 2 && g <= 5 ? -2.2 : g === 6 || g === 7 ? 2.8 : 0.7, 1500); },
      lumina: (cheie) => luminaLumii(cheie || "apus"),
      final: () => Promise.resolve(),
    });
  };
  if (!gl) return deRezerva();
  const deriv = !!gl.getExtension("OES_standard_derivatives");
  let prog = null;
  const compileaza = (fel, sursa) => { const s = gl.createShader(fel); gl.shaderSource(s, sursa); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = (corp) => {
    const p = gl.createProgram();
    gl.attachShader(p, compileaza(gl.VERTEX_SHADER, VARF));
    gl.attachShader(p, compileaza(gl.FRAGMENT_SHADER, (deriv ? "#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n" : "") + COMUN + corp));
    gl.bindAttribLocation(p, 0, "aP"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i); u[x.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, x.name); }
    return { p, u };
  };
  let tampon = null, tinte = null;
  const pregateste = () => {
    prog = { moale: program(MOALE), nori: program(NORI), mare: program(MARE) };
    tampon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tinte = null;
  };
  try { pregateste(); } catch (e) { console.warn("scena:", e.message); gl.getExtension("WEBGL_lose_context")?.loseContext(); return deRezerva(); }

  /* Țintele cerului moale (nebuloase și raze; nori), la jumătate de rezoluție. */
  const tinta = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, w, h };
  };

  // ---------- starea ----------
  const LENT = 0.16;
  let sem = (Math.random() * 1e9) | 0;
  const S = {
    Z: 0, v: LENT, tinta: LENT, pana: 0, repaus: LENT,
    P: 0, Pt: 0, n: 20, T: 0, Tt: 0,
    A: 0, At: 0, B: 0, Bt: 0, cotPana: 0, yaw: 0, roll: 0, x: 1, sir: 0,
    lume: { de: tema, la: tema, t: 1 }, aurora: 0, auroraT: 0, raze: 0,
    stele: [], urmStea: 4, timp: 0, sem: 0, dLuna: 0, dPlan: 0,
  };
  const lume = (k) => { if (!TEME[k] || k === S.lume.la) return; S.lume = { de: S.lume.la, la: k, t: liniste ? 1 : 0 }; };
  const resemanare = (x) => { sem = x | 0; const r = noroc(sem); S.sem = r() * 100; S.Z = r() * 40; };
  resemanare(sem);

  // ---------- mărimea ----------
  let W = 0, H = 0, cssW = 0, cssH = 0, px = 1, moale = null, nori = null, raf = 0, ultim = 0, pierdut = false;
  const masoara = () => {
    cssW = canvas.clientWidth; cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    px = Math.min(2, calitate.dpr) * calitate.cer;
    const arie = cssW * cssH * px * px, max = 2.6e6;
    if (arie > max) px *= Math.sqrt(max / arie);
    W = Math.max(1, Math.round(cssW * px)); H = Math.max(1, Math.round(cssH * px));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const k = calitate.treapta === 0 ? 0.36 : 0.5, mw = Math.max(1, Math.round(W * k)), mh = Math.max(1, Math.round(H * k));
    if (!moale || moale.w !== mw || moale.h !== mh) {
      for (const x of [moale, nori]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
      moale = tinta(mw, mh); nori = tinta(mw, mh);
    }
    deseneaza(0);
  };

  /** Ce e pe cer, din pagină (în puncte, față de punctul de fugă, cu y în sus): verbul (în spatele lui, cerul e mai liniștit),
      marginea de jos a barei de sus (luna și planeta nu urcă sub ea) și ce trebuie ocolit (mascota, eticheta, verbul). */
  let linisteaza = [0, 0, 1, 1], zona = { sus: 1e9, ocol: [] }, masurat = -9;
  const masoaraCerul = (vp) => {
    masurat = S.timp;
    const c = canvas.getBoundingClientRect(), par = canvas.parentElement;
    if (!c.width || !par) return;
    const dr = (r, m = 0) => [(r.left - c.left) * px - vp[0] - m, (c.bottom - r.bottom) * px - vp[1] - m, (r.right - c.left) * px - vp[0] + m, (c.bottom - r.top) * px - vp[1] + m];
    const v = par.querySelector(opt.verb || ".vrb-verb, .vrb-descriere, .vrb-titlu, h1");
    if (v) { const r = v.getBoundingClientRect(); linisteaza = [(r.left + r.width / 2 - c.left) * px - vp[0], (c.bottom - r.top - r.height / 2) * px - vp[1], Math.max(20, r.width * 0.62 * px), Math.max(14, r.height * 0.8 * px)]; }
    else linisteaza = [0, H * 0.3, W * 0.25, H * 0.12];
    const sus = opt.sus && par.querySelector(opt.sus);
    zona = { sus: sus ? dr(sus.getBoundingClientRect())[1] : 1e9, ocol: [] };
    for (const e of par.querySelectorAll(opt.ocoleste || ".msc, .vrb-cerinta, .vrb-verb, .vrb-titlu, .vrb-sub")) {
      const r = e.getBoundingClientRect();
      if (r.width && r.height) zona.ocol.push(dr(r, 10 * px));
    }
  };
  /** Cât trebuie mutat în lături un astru (centrul x, y; jumătățile hx, hy), ca să nu stea în spatele mascotei ori al scrisului. */
  const ocoleste = (x, y, hx, hy) => {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8]) {
      const xx = x + k * 0.04 * W;
      if (xx - hx < -W / 2 + 4 * px || xx + hx > W / 2 - 4 * px) continue;
      if (!zona.ocol.some((o) => xx + hx > o[0] && xx - hx < o[2] && y + hy > o[1] && y - hy < o[3])) return k * 0.04 * W;
    }
    return 0;
  };

  // ---------- un cadru ----------
  const SUS = (x) => x * x * (3 - 2 * x);
  function avanseaza(dt) {
    S.timp += dt;
    const acum = performance.now();
    if (acum > S.pana) S.tinta = S.repaus;
    S.v += (S.tinta - S.v) * Math.min(1, dt * 5);
    S.Z += S.v * dt;
    // verbul și ora nopții
    S.P += (S.Pt - S.P) * Math.min(1, dt * 2.4);
    S.T += (S.Tt - S.T) * Math.min(1, dt * 0.9);
    // cotitura și dealul: vin la salt, pleacă după el (cât răspunde, drumul e drept)
    if (acum > S.cotPana) { S.At = 0; S.Bt = 0; }
    S.A += (S.At - S.A) * Math.min(1, dt * 1.6);
    S.B += (S.Bt - S.B) * Math.min(1, dt * 1.4);
    S.yaw += (S.A * 0.1 - S.yaw) * Math.min(1, dt * 1.2);                        // camera se întoarce după drum, cu întârziere
    S.roll += (-S.A * 0.028 * prins(Math.abs(S.v) / 1.2) - S.roll) * Math.min(1, dt * 3); // în viraje, camera se înclină puțin
    // lumea timpului vine și pleacă lin
    S.lume.t = Math.min(1, S.lume.t + dt * 1.6);
    S.aurora += (S.auroraT - S.aurora) * Math.min(1, dt * 0.8);
    // stelele căzătoare: mai dese cu cât sunt mai multe răspunsuri bune la rând
    S.urmStea -= dt * (S.x >= 3 ? 2.6 : 1) * (S.T > 0.2 && S.T < 0.9 ? 1 : 0.15);
    if (S.urmStea <= 0) {
      S.urmStea = 6 + Math.random() * 9;
      const u = Math.random() * 6.283, l = 0.25 + Math.random() * 0.2;
      S.stele.push({ x: (Math.random() - 0.5) * 1.6, y: 0.45 + Math.random() * 0.5, dx: Math.cos(u) * l * (Math.random() < 0.5 ? 1 : -1), dy: -0.12 - Math.random() * 0.25, v: 0.9 + Math.random() * 0.8, t: 0 });
    }
    S.stele = S.stele.filter((s) => (s.t += dt * s.v) < 1).slice(-3);
  }

  function deseneaza(dt) {
    if (!W || !H || pierdut) return;
    if (dt) avanseaza(dt);
    const yH = Math.round(orizont(cssH) * px), skyH = yH; // de sus până la orizont
    const vp = [W / 2, H - yH], F = (H - yH) / 0.445;
    const latCarou = prins(0.3 * W, 70 * px, 330 * px), Hc = (H - yH) / latCarou * (1 - 0.16 * prins((S.x - 2) / 2)); // la ×4, camera coboară spre drum
    const Zfar = 90, T = S.T, Ash = S.A * 0.006, Bsh = S.B * 0.00035; // cotitura și dealul, în unitățile drumului
    // paleta: noaptea de acum, colorată după lume
    const pal = amestecaPaleta(paleta(S.lume.de, T), paleta(S.lume.la, T), SUS(S.lume.t));
    const noapte = neted(0.08, 0.3, T) * (1 - neted(0.86, 0.98, T));
    // soarele: apune la primele verbe, răsare la ultimul
    const r = Math.min(skyH, 0.6 * W) * marimeSoare;
    const hs = 0.42 - 1.62 * neted(0, 0.11, T) + 1.36 * neted(0.9, 1, T);
    const panCer = -S.yaw * F; // cât se întoarce camera spre dreapta, atât alunecă cerul și munții spre stânga
    const soare = [panCer, hs * r, r, 1 - neted(0.1, 0.16, T) * (1 - neted(0.86, 0.93, T))];
    // luna (în stânga) și planeta cu inele (în dreapta), care răsar și apun peste noapte
    const mic = prins(cssW / 860, 0.6, 1), rL = 0.06 * skyH * mic, rP = 0.085 * skyH * mic;
    const susL = Math.min(0.62 * skyH, zona.sus - 1.3 * rL - 4 * px), susP = Math.min(0.58 * skyH, zona.sus - 1.15 * rP - 4 * px);
    const lunaU = prins((T - 0.16) / 0.72), planU = prins((T - 0.28) / 0.6);
    const luna = [-0.31 * W + lunaU * 0.12 * W, -0.05 * skyH + Math.sin(Math.PI * Math.min(1, lunaU * 1.35)) * (susL + 0.05 * skyH), rL, neted(0.16, 0.24, T) * (1 - 0.6 * neted(0.9, 1, T))];
    const plan = [0.29 * W - planU * 0.06 * W, -0.06 * skyH + Math.sin(Math.PI * Math.min(1, planU * 1.25)) * (susP + 0.06 * skyH), rP, neted(0.28, 0.36, T) * (1 - 0.7 * neted(0.88, 1, T))];
    // se mută lin în lături dacă ar sta în spatele mascotei ori al scrisului
    const dl = ocoleste(luna[0] + panCer, luna[1], rL * 1.2, rL * 1.2), dp = ocoleste(plan[0] + panCer, plan[1], rP * 2.35, rP * 1.1);
    const lin = dt ? Math.min(1, dt * 1.4) : 1;
    S.dLuna += (dl - S.dLuna) * lin; S.dPlan += (dp - S.dPlan) * lin;
    luna[0] += panCer + S.dLuna; plan[0] += panCer + S.dPlan;
    S.lunaPoz = [luna, plan].map((x) => x.map(Math.round));
    const ung = -Math.PI / 2 + (T - 0.4375) * 9; // luna planetei: la verbul 10 trece prin fața ei
    const tilt = 0.32, ox = Math.cos(ung) * 2.6 * plan[2], oy = Math.sin(ung) * 0.27 * 2.6 * plan[2];
    const planLuna = [plan[0] + Math.cos(tilt) * ox - Math.sin(tilt) * oy, plan[1] + Math.sin(tilt) * ox + Math.cos(tilt) * oy, 0.17 * plan[2]];
    // eclipsa: la verbul al zecelea, umbra Pământului trece peste lună (o ține roșie cât se răspunde)
    const ec = (T - 0.4375) / 0.03, eclipsa = [prins(ec, -1.45, 1.45) * 1.85, neted(1.6, 1.2, Math.abs(ec))];
    const rosu = eclipsa[1] * neted(1.6, 0.5, Math.abs(eclipsa[0]));
    const aurS = (S.lume.de === "aur" ? 1 - SUS(S.lume.t) : 0) + (S.lume.la === "aur" ? SUS(S.lume.t) : 0);
    // munții: cinci straturi care se apropie odată cu drumul și renasc departe
    const drum = S.Z * 0.026 + S.sem * 0.37, muntiH = Math.min(skyH, 0.5 * W); // pe ecranele înguste și înalte, munții nu se fac ace
    const straturi = [0, 1, 2, 3, 4].map((i) => {
      const q = (i + 0.5) / 5 - drum, k = Math.floor(q), d = q - k;
      return { d, s: amesteca32(k * 5 + i, sem) * 900, a: neted(1, 0.86, d) * neted(0.025, 0.12, d), fel: amesteca32(k * 5 + i, sem ^ 0x5bd1) < 0.3 ? 1 : 0 };
    }).sort((a, b) => a.d - b.d);
    const ml = [], ms = [];
    for (const x of straturi) {
      const d = x.d, D = 28 * (700 / 28) ** d, sol = Bsh * Math.min(D, Zfar) ** 2;
      ml.push(d, x.s, x.a, x.fel);
      ms.push(W * (0.1 + 0.42 * (1 - d) ** 2), muntiH * (0.09 + 0.36 * (1 - d) ** 1.8), -F * (Hc - sol) / D, panCer * (0.8 + 0.55 * (1 - d)));
    }
    // marginea podelei, unde se aprinde linia orizontului
    const hp = Hc - Bsh * Zfar * Zfar, marg = hp > 0 ? 0 : -F * hp / Zfar; // unde se termină podeaua: orizontul ori, la urcuș, muchia dealului
    if (!dt || S.timp - masurat > 1 || S.timp - (S.verbLa || 0) < 0.05) masoaraCerul(vp);

    gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const pune = (u, nume, ...v) => { const l = u[nume]; if (l == null) return; if (v.length === 1 && typeof v[0] === "number") gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, ...v); else if (v.length === 3) gl.uniform3f(l, ...v); else if (v.length === 4) gl.uniform4f(l, ...v); };
    const comune = (u, mx, my) => {
      pune(u, "uVp", vp[0], vp[1]); pune(u, "uF", F); pune(u, "uRoll", S.roll); pune(u, "uSkyH", skyH);
      pune(u, "uPxFw", 1); pune(u, "uVale", W * 0.21); pune(u, "uPanCer", panCer); pune(u, "uTimp", S.timp); pune(u, "uSem", S.sem);
      if (u.uMl) { gl.uniform4fv(u.uMl, ml); gl.uniform4fv(u.uMs, ms); }
      pune(u, "uMare", mx, my); // cât de mare e un punct al țintei, față de ecran (cerul moale e la jumătate)
    };
    // 1. cerul moale
    let u = prog.moale.u; gl.useProgram(prog.moale.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, moale.f); gl.viewport(0, 0, moale.w, moale.h);
    comune(u, W / moale.w, H / moale.h);
    pune(u, "uNoapte", noapte); pune(u, "uAur", S.aurora * noapte); pune(u, "uRaze", calitate.treapta >= 1 ? soare[3] * (1 - neted(0.05, 0.13, T) * (1 - neted(0.9, 0.97, T))) : 0);
    pune(u, "uRotCer", (T - 0.5) * 0.35);
    const neb = NEBULOASE[S.lume.la] || NEBULOASE.apus;
    pune(u, "uNeb0", ...neb[0]); pune(u, "uNeb1", ...neb[1]); pune(u, "uNeb2", ...neb[2]); pune(u, "uAerLum", 0.35, 1, 0.55);
    pune(u, "uSoare", ...soare); pune(u, "uLinis", ...linisteaza);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 2. norii
    u = prog.nori.u; gl.useProgram(prog.nori.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, nori.f); gl.viewport(0, 0, nori.w, nori.h);
    comune(u, W / moale.w, H / moale.h);
    pune(u, "uZ", S.Z);
    const zi = 1 - noapte;
    pune(u, "uNori", 0.36 + 0.06 * zi, 0.9, 0.004, 0.65 + 0.35 * zi);
    pune(u, "uNorJos", ...amesteca(pal.cer[4], pal.munti[1], 0.55).map((x) => x * 0.8));
    pune(u, "uNorSus", ...amesteca(pal.cer[2], pal.munti[1], 0.6).map((x) => x * 0.75));
    pune(u, "uNorLum", ...amesteca(pal.soare[1], [0.75, 0.8, 1], noapte * 0.7).map((x) => x * (0.55 + 0.45 * zi)));
    pune(u, "uSoare", ...soare);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 3. totul
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    u = prog.mare.u; gl.useProgram(prog.mare.p);
    comune(u, 1, 1);
    pune(u, "uRes", W, H); pune(u, "uHc", Hc); pune(u, "uA", Ash); pune(u, "uB", Bsh); pune(u, "uYaw", S.yaw); pune(u, "uZ", S.Z);
    pune(u, "uZfar", Zfar); pune(u, "uZceata", 26); pune(u, "uPodH", H - yH); pune(u, "uMarg", marg); pune(u, "uPx", px);
    gl.uniform3fv(u.uCer, pal.cer.flat());
    pune(u, "uMunti0", ...pal.munti[0]); pune(u, "uMunti1", ...pal.munti[1]); pune(u, "uJos0", ...pal.jos[0]); pune(u, "uJos1", ...pal.jos[1]);
    pune(u, "uLinii", ...pal.linii); pune(u, "uSoare0", ...pal.soare[0]); pune(u, "uSoare1", ...pal.soare[1]);
    pune(u, "uLunaC", 0.94, 0.92, 1);
    pune(u, "uSoare", ...soare); pune(u, "uLuna", ...luna); pune(u, "uPlan", ...plan); pune(u, "uPlanLuna", ...planLuna); pune(u, "uPlanLunaF", Math.sin(ung) < 0 ? 1 : 0);
    pune(u, "uEclipsa", ...eclipsa); pune(u, "uLunaH", ...amesteca([0.94, 0.92, 1], [0.9, 0.28, 0.16], rosu)); pune(u, "uAurS", aurS);
    pune(u, "uPlanC0", 1, 0.78, 0.62); pune(u, "uPlanC1", 0.95, 0.82, 0.78);
    pune(u, "uLinis", ...linisteaza);
    pune(u, "uNoapte", noapte); pune(u, "uRotCer", (T - 0.5) * 0.35); pune(u, "uReflex", 0.3 * soare[3]); pune(u, "uUmbraNori", 0.18 * (1 - noapte));
    const st = [], sv = [];
    for (let i = 0; i < 3; i++) {
      const s = S.stele[i];
      if (!s) { st.push(0, 0, 0, 0); sv.push(0, 0); continue; }
      const cap = [s.x * W * 0.5 + s.dx * W * 0.5 * s.t, s.y * skyH + s.dy * skyH * s.t];
      st.push(cap[0], cap[1], -s.dx * W * 0.5 * 0.35, -s.dy * skyH * 0.35);
      sv.push(Math.sin(Math.PI * s.t) * 0.9 * noapte, 1);
    }
    gl.uniform4fv(u.uStea, st); gl.uniform2fv(u.uSteaV, sv);
    pune(u, "uGrila", 1.25 * px, 0.32, 1, 2.6 * px);
    pune(u, "uCeataM", ...pal.cer[4], 28);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, moale.t); gl.uniform1i(u.uMoale, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nori.t); gl.uniform1i(u.uNoriT, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
    S.pal = pal; S.soareV = soare[3]; S.noapte = noapte;
  }

  const pas = (t) => {
    raf = requestAnimationFrame(pas);
    const dt = Math.min(0.05, (t - (ultim || t)) / 1000) * ceas.k;
    ultim = t;
    deseneaza(dt || 1e-4);
  };
  const ro = new ResizeObserver(masoara);
  ro.observe(canvas);
  const nuMaiAsculta = calitate.asculta(masoara);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); pierdut = true; });
  canvas.addEventListener("webglcontextrestored", () => { pierdut = false; moale = nori = null; try { pregateste(); masoara(); } catch (e) { console.warn("scena:", e.message); } });
  masoara();
  if (!liniste) raf = requestAnimationFrame(pas);
  const oData = () => { if (!raf) deseneaza(0); };

  return {
    /** O vreme, cu altă viteză: 3 = saltul dintre verbe, negativ = înapoi în timp. */
    mergi(v, ms) { if (raf) { S.tinta = v; S.pana = performance.now() + ms; } },
    /** Mersul obișnuit: crește cu șirul de răspunsuri bune. */
    ritm(x) { S.repaus = LENT * x; },
    /** Altă lume: „apus”, „aur”, „trecut”, „acum”, „viitor”, „poate”, „ordin”, „fara”. */
    tema(cheie) { lume(cheie); oData(); },
    /** Un verb nou: al `k`-lea din `n`; saltul, cu o cotitură ori un deal; noaptea înaintează. */
    verb({ k = 0, n = 20, aur = false, x = 1 } = {}) {
      if (k === 0 && S.Pt > 0) { resemanare(Math.random() * 1e9); S.T = S.Tt = 0; S.P = 0; }
      S.n = n; S.Pt = k; S.Tt = (k / n) * 0.95 + 0.01; S.x = x; S.verbLa = S.timp;
      lume(aur ? "aur" : "apus");
      S.repaus = LENT * (1 + 0.7 * (x - 1));
      if (raf && k > 0) {
        S.tinta = 3.6; S.pana = performance.now() + 300;
        const r = Math.random(), sens = Math.random() < 0.5 ? -1 : 1;
        S.At = r < 0.75 ? sens * (0.55 + 0.45 * Math.random()) : 0;
        S.Bt = r > 0.35 ? (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * Math.random()) : 0;
        S.cotPana = performance.now() + 1100;
      }
      if (liniste) { S.P = S.Pt; S.T = S.Tt; }
      oData();
    },
    /** După răspuns: lumea timpului `g`, drumul înainte (viitor) ori înapoi (trecut); aurora de la 10 la rând. */
    raspuns({ g, x = 1, sir = 0 } = {}) {
      lume(lumeaTimpului(g));
      S.x = x; S.sir = sir; S.auroraT = sir >= 10 ? 1 : 0;
      if (raf) { S.tinta = g >= 2 && g <= 5 ? -2.2 : g === 6 || g === 7 ? 2.8 : 0.7; S.pana = performance.now() + 1500; }
      oData();
    },
    /** Lumina pentru astronaut, în lumea `cheie` (ori în cea de acum), la ora la care ajunge noaptea:
        cerul de sus, orizontul, podeaua și cele două lumini de contur (soarele ori, noaptea, luna; liniile). */
    lumina(cheie = S.lume.la) {
      const T = S.Tt, p = paleta(cheie, T), hex = (c) => `#${c.map((x) => Math.round(prins(x) * 255).toString(16).padStart(2, "0")).join("")}`;
      const soare = 1 - neted(0.1, 0.16, T) * (1 - neted(0.86, 0.93, T));
      return { sus: hex(p.cer[1]), orizont: hex(p.cer[4]), jos: hex(p.jos[0]), rim1: hex(amesteca([0.75, 0.8, 1], p.soare[1], soare)), rim2: hex(p.linii) };
    },
    final: () => Promise.resolve(),
    /** Se oprește cât nu se vede și pornește la loc. */
    doarme(da) {
      if (liniste || da === !raf) return;
      if (da) { cancelAnimationFrame(raf); raf = 0; } else { ultim = 0; raf = requestAnimationFrame(pas); }
    },
    opreste() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); nuMaiAsculta(); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    /** Pentru probe: o stare bătută în cuie și cadre deterministe. */
    proba: {
      stare(o) { cancelAnimationFrame(raf); raf = 0; Object.assign(S, o); if (o.lume) S.lume = { de: o.lume, la: o.lume, t: 1 }; if (o.sem != null) resemanare(o.sem); if (o.Z != null) S.Z = o.Z; deseneaza(0); },
      pas(ms) { const n = Math.max(1, Math.round(ms / 16.7)); for (let i = 0; i < n; i++) deseneaza(1 / 60); },
      bench(n = 30) {
        const r = gl.getExtension("WEBGL_debug_renderer_info"), px4 = new Uint8Array(4);
        deseneaza(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
        const t0 = performance.now();
        for (let i = 0; i < n; i++) { deseneaza(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4); }
        return { ms: (performance.now() - t0) / n, placa: r ? gl.getParameter(r.UNMASKED_RENDERER_WEBGL) : "?" };
      },
      info: () => ({ W, H, px, treapta: calitate.treapta, deriv, T: S.T, P: S.P, Z: S.Z, A: S.A, B: S.B, yaw: S.yaw, zona, luna: S.lunaPoz }),
    },
  };
}

/* Culorile nebuloaselor, după lume. */
const NEBULOASE = Object.fromEntries(Object.entries({
  apus: ["#7a3cff", "#ff4fa8", "#5ff2ff"], aur: ["#ffb02e", "#ff6a3d", "#fff1a8"], trecut: ["#ff8a4a", "#c2406a", "#ffd9a0"],
  acum: ["#3a7bff", "#3fd4ff", "#c8f2ff"], viitor: ["#20d0a0", "#3a8cff", "#b8ffe8"], poate: ["#b07aff", "#ff8ad8", "#f0d8ff"],
  ordin: ["#ff3a4a", "#ff8a3a", "#ffd0a0"], fara: ["#3a4aff", "#7a5cff", "#bcd0ff"],
}).map(([k, v]) => [k, v.map(rgb)]));
