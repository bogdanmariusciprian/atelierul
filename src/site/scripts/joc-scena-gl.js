// =========================================================
// SCENA din VerbGame: desenul, pe placa grafică (GLSL). Motorul e în joc-scena.js.
//
// Trei treceri: CERUL MOALE (nebuloase, Calea Lactee, aurora, razele soarelui) și NORII, la jumătate de
// rezoluție, apoi totul la rezoluția întreagă (MARE): cerul cu stelele și aștrii, podeaua după ținut,
// drumul cu pista lui, munții după ținut, lumea timpului (numai după răspuns), farul, pereții canionului.
// Obiectele de pe margine și reperele se desenează la urmă, ca imagini (OBIECT).
//
// Zgomotul e făcut din fracții (fără sinus): iese la fel pe orice placă. Orice margine se netezește după
// cât de mare e un punct (fwidth), orice model mărunt se stinge înainte să ajungă mai des decât punctele.
// =========================================================

export const VARF = `attribute vec2 aP; void main() { gl_Position = vec4(aP, 0., 1.); }`;

/* Ce folosesc toate trecerile: zgomotul și formele munților. */
export const COMUN = `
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
   uMl: adâncimea (0 aproape … 1 departe), sămânța, cât se văd (0…1), felul.
   uMs: lățimea unei unități de creastă (puncte), înălțimea cea mai mare (puncte), poalele față de punctul de fugă (puncte), alunecarea în lături (puncte).
   Felurile: 0 creste ascuțite, 1 dealuri rotunde, 2 cristale, 3 orașul în ruine, 4 insule care plutesc, 5 stânci în mare, 6 dune. */
uniform vec4 uMl[5];
uniform vec4 uMs[5];
uniform float uVale; // jumătatea văii din fața drumului, în puncte: acolo munții se dau la o parte (soarele, verbul)
/* Insulele: în fiecare celulă, poate o insulă: vârful (iarbă și stânci), fundul (un con de piatră), mijlocul ei. Fără insulă: y < 0. */
vec4 insula(float x, float s) {
  float fr = 1.5, c = floor(x * fr), f = fract(x * fr), cs = c + s;
  float r1 = h11(cs * 1.37), r2 = h11(cs * 2.17 + 3.), r3 = h11(cs * .91 + 7.), r4 = h11(cs * 3.7 + 1.);
  float cx = .5 + .24 * (r2 - .5), hw = .2 + .17 * r3, t = (f - cx) / hw;
  if (r1 < .2 || abs(t) >= 1.) return vec4(-1.);
  float q = 1. - t * t, b = .4 + .42 * r4;
  float sus = b + .1 * sqrt(q) + .04 * gn1(x * 26. + c).x * q;
  float jos = b - (.28 + .24 * r2) * pow(q, .8) * (1. + .22 * gn1(x * 13. + c * 7.).x);
  return vec4(sus, jos, (c + cx) / fr, r1);
}
/* Valea din fața drumului: munții se fac mici spre mijloc. */
vec2 valea(float x) {
  float v = abs(x) / uVale, t = clamp((v - .06) / .9, 0., 1.), u = t * t * (3. - 2. * t);
  return vec2(.14 + .86 * u, .86 * 6. * t * (1. - t) / .9 / uVale * sign(x) * step(.06, v) * step(v, .96));
}
/* Liniile de înălțimi ale munților (trecerea MUNTI), câte două rânduri pe strat:
   A: creasta (0…1, cu valea pusă) și, la cristale, unde e muchia din mijloc; B: panta crestei, pe ferestre de 2, 20 și 64 de puncte. */
uniform sampler2D uMuntiT;
uniform vec2 uMuntiX;             // x-ul marginii din stânga (față de punctul de fugă), 1 / lățimea
float dec16(vec2 t) { return t.x + t.y / 255.; }
vec4 muntiA(float x, float i) { return texture2D(uMuntiT, vec2((x - uMuntiX.x) * uMuntiX.y, (i * 2. + .5) / 10.)); }
vec4 muntiB(float x, float i) { return texture2D(uMuntiT, vec2((x - uMuntiX.x) * uMuntiX.y, (i * 2. + 1.5) / 10.)); }
/* Insulele se țin altfel: vârful (xy) și fundul (zw), de la −0,5 la 1 (fundul poate coborî sub poale). */
float insDec(vec2 t) { return dec16(t) * 1.5 - .5; }
/* Creasta unui strat, 0…1 (la insule: vârful). */
float creasta(float x, float i, float fel) { vec4 t = muntiA(x, i); return abs(fel - 4.) < .5 ? insDec(t.xy) : dec16(t.xy); }
`;

/* Formele munților, pentru trecerea MUNTI. Felurile: 0 creste ascuțite, 1 dealuri rotunde, 2 cristale, 3 orașul în ruine,
   4 insule (se desenează direct, nu aici), 5 stânci în mare, 6 dune. */
const FORME = `
/* Creste ascuțite (0) ori dealuri rotunde (1); \`oct\`: câte straturi. */
float creastaO(float x, float s, float fel, float oct) {
  float h = 0., a = .5, f = 1., t = 0.;
  for (int o = 0; o < 5; o++) {
    if (float(o) >= oct) break;
    vec2 n = gn1(x * f + s);
    float hh = n.x * .5 + .5;
    if (fel < .5) { float r = 1. - abs(n.x); hh = r * r; }
    h += a * hh; t += a; a *= .48; f *= 2.07; s += 13.7;
  }
  return h / t;
}
/* Cristale: prisme înalte, cu laturile drepte și vârful ascuțit (nu neapărat la mijloc), în ciorchini, pe două mărimi.
   .x: înălțimea; .y: cât de departe e muchia din mijlocul prismei (negativ: fața din stânga). */
vec2 cristale(float x, float s, float oct) {
  vec2 r = vec2(0., 1.);
  for (int o = 0; o < 2; o++) {
    float fo = float(o);
    if (fo >= oct) break;
    float fr = 3.1 + fo * 4.3, am = 1. - fo * .42, c = floor(x * fr);
    for (int i = -1; i <= 1; i++) {
      float ci = c + float(i), cs = ci + fo * 101. + s;
      float r1 = h11(cs * 1.37), r2 = h11(cs * 2.91 + 4.1), r3 = h11(cs * .73 + 9.7);
      if (r3 < .22) continue;                                          // goluri între ciorchini
      float cx = (ci + .2 + .6 * r1) / fr, w = (.08 + .1 * r2) / fr;
      float H = am * (.25 + .75 * r3 * r3), t = min(w * 4.3 * (.8 + .6 * r1), H * .7);
      float ap = cx + (r2 - .5) * w * .9, a0 = cx - w, a1 = cx + w;
      if (x <= a0 || x >= a1) continue;
      float h = H - t + t * (x < ap ? (x - a0) / (ap - a0) : (a1 - x) / (a1 - ap));
      if (h > r.x) r = vec2(h, x - ap);
    }
  }
  return r;
}
/* Orașul în ruine: clădiri de lățimi și înălțimi diferite, cu acoperișurile rupte, dărâmături între ele. */
float orasul(float x, float s) {
  float fr = 3.4, c = floor(x * fr), f = fract(x * fr), cs = c + s;
  float r1 = h11(cs * 1.37), r2 = h11(cs * 2.17 + 3.), r3 = h11(cs * .91 + 7.);
  float lat = .6 + .32 * r1, x0 = (1. - lat) * r3;
  float in_ = step(x0, f) * step(f, x0 + lat);
  float h = .2 + .8 * r2 * r2;
  float u = clamp((f - x0) / lat, 0., 1.);
  float rupt = step(.45, r3) * (r3 > .72 ? u : 1. - u) * .3 * h + .035 * abs(gn1(x * 70. + c).x);
  return mix(.05 + .07 * h11(cs * 3.3) + .02 * gn1(x * 40.).x, h - rupt, in_);
}
/* Stânci în mare: aproape plat, cu insulițe rare. */
float stanci(float x, float s) {
  return max(0., creastaO(x * 1.6, s, 0., 4.) - .52) * 1.7 + .012;
}
/* Dune: urcă încet dinspre vânt și cad repede pe partea cealaltă. */
float duna(float k) { return k < .78 ? pow(k / .78, 1.35) : 1. - pow((k - .78) / .22, .7); }
float dune(float x, float s, float oct) {
  float h = 0., a = .62, f = 1.15, t = 0.;
  for (int o = 0; o < 3; o++) {
    if (float(o) >= oct) break;
    float ph = x * f + s + .45 * gn1(x * f * .37 + s).x;
    h += a * (.5 + .5 * h11(floor(ph) + s * 3.)) * duna(fract(ph)); t += a;
    a *= .42; f *= 2.3; s += 7.1;
  }
  return h / t * .85;
}
/* Înălțimea unui strat (0…1) la x, după fel, și, la cristale, cât de departe e muchia din mijloc. */
vec2 muntele(float x, float fel, float oct) {
  if (fel < 1.5) return vec2(creastaO(x, 0., fel, oct), 0.);
  if (fel < 2.5) return cristale(x, 0., oct);
  if (fel < 3.5) return vec2(orasul(x, 0.), 0.);
  if (fel < 5.5) return vec2(stanci(x, 0.), 0.);
  return vec2(dune(x, 0., oct), 0.);
}
`;
const cod16 = `vec2 cod16(float v) { v = clamp(v, 0., .99998) * 255.; return vec2(floor(v) / 255., fract(v)); }`;

/* MUNȚII, ca linii de înălțimi: pentru fiecare strat, șapte rânduri: creasta, apoi, pentru pante, creasta mutată
   cu −2, +2, −20, +20, −64, +64 de puncte (mai netedă, din primele trei straturi ale zgomotului). */
export const MUNTI = FORME + cod16 + `
uniform float uX0, uPx;
void main() {
  float r = floor(gl_FragCoord.y), i = floor(r / 7.), j = r - i * 7.;
  vec4 M = vec4(0.), S = vec4(1.);
  for (int k = 0; k < 5; k++) if (float(k) == i) { M = uMl[k]; S = uMs[k]; }
  float o = j < .5 ? 0. : (j < 2.5 ? 2. : j < 4.5 ? 20. : 64.) * (mod(j, 2.) > .5 ? -1. : 1.) * uPx;
  float x = gl_FragCoord.x + uX0 + o, xa = x - S.w;
  if (M.w > 3.5 && M.w < 4.5) {
    // insulele: vârful și fundul (fără insulă: vârful jos de tot, fundul sus de tot, ca să nu acopere nimic)
    vec4 is = insula(xa / S.x + M.y, 0.);
    gl_FragColor = is.x < 0. ? vec4(0., 0., 1., 0.) : vec4(cod16((is.x + .5) / 1.5), cod16((is.y + .5) / 1.5));
    return;
  }
  vec2 h = muntele(xa / S.x + M.y, M.w, j < .5 ? 5. : 3.);
  gl_FragColor = vec4(cod16(h.x * valea(xa).x), cod16(clamp(h.y * S.x / (64. * uPx), -1., 1.) * .5 + .5));
}
`;
/* Rândurile de mai sus, strânse: A (creasta, muchia) și B (pantele). */
export const MUNTI2 = cod16 + `
uniform sampler2D uM1;
uniform vec2 uM1d;                // 1 / lățimea, 1 / 35
uniform float uPx;
float h1(float u, float r) { vec4 t = texture2D(uM1, vec2(u, (r + .5) * uM1d.y)); return t.x + t.y / 255.; }
float h2(float u, float r) { vec4 t = texture2D(uM1, vec2(u, (r + .5) * uM1d.y)); return t.z + t.w / 255.; }
void main() {
  float r = floor(gl_FragCoord.y), i = floor(r / 2.), u = gl_FragCoord.x * uM1d.x;
  vec4 M = vec4(0.), S = vec4(1.);
  for (int k = 0; k < 5; k++) if (float(k) == i) { M = uMl[k]; S = uMs[k]; }
  if (r - i * 2. < .5) { gl_FragColor = texture2D(uM1, vec2(u, (i * 7. + .5) * uM1d.y)); return; }
  float b = i * 7.;
  if (abs(M.w - 4.) < .5) {
    // insulele: panta vârfului și a fundului, de o parte și de alta (lângă capătul insulei, numai dinspre insulă)
    vec2 c0 = vec2(h1(u, b), h2(u, b)), cm = vec2(h1(u, b + 1.), h2(u, b + 1.)), cp = vec2(h1(u, b + 2.), h2(u, b + 2.));
    bool vm = cm.y <= cm.x, vp = cp.y <= cp.x;
    vec2 d = vm && vp ? (cp - cm) / 4. : vm ? (c0 - cm) / 2. : vp ? (cp - c0) / 2. : vec2(0.);
    gl_FragColor = vec4(clamp(d * 1.5 * S.y / uPx / 16., -1., 1.) * .5 + .5, .5, 1.);
    return;
  }
  vec3 p = vec3(h1(u, b + 2.) - h1(u, b + 1.), h1(u, b + 4.) - h1(u, b + 3.), h1(u, b + 6.) - h1(u, b + 5.)) * S.y / (vec3(4., 40., 128.) * uPx);
  gl_FragColor = vec4(clamp(p / vec3(16., 4., 4.), -1., 1.) * .5 + .5, 1.);
}
`;

/* Cerul moale, la jumătate de rezoluție: nebuloase, Calea Lactee, aurora și lumina de pe cer (rgb), razele soarelui (a). */
export const MOALE = `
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
        float hy = creasta(x.x, float(i), M.w) * S.y * (abs(M.w - 4.) < .5 ? step(.4, valea(x.x - S.w).x) : 1.) + S.z;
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
export const NORI = `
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

/* Ce folosesc desenele la rezoluția întreagă (CER, PODEA, MUNTI_DESEN, APROAPE, SIMPLU): fiecare e un program al lui, mic,
   ca să se pregătească repede și în paralel. Cu LITE (aparatele slabe): fără reflexii de stele, fără mărunțișuri pe creste. */
export const MARE = `
uniform vec2 uRes, uVp;
uniform float uF, uRoll, uHc, uA, uB, uZ, uZfar, uZceata, uSkyH, uPodH, uMarg, uPx, uYaw;
uniform vec3 uCer[5];
uniform vec3 uMunti0, uMunti1, uJos0, uJos1, uLinii, uSoare0, uSoare1, uLunaC;
uniform vec4 uSoare, uLuna, uPlan, uLinis;
uniform vec3 uPlanLuna;           // luna planetei: x, y (față de punctul de fugă), raza
uniform float uPlanLunaF;         // 1: trece prin fața planetei, 0: prin spate
uniform vec3 uPlanC0, uPlanC1;    // planeta: dungile, inelul
uniform float uNoapte, uTimp, uPanCer, uRotCer, uReflex, uUmbraNori;
uniform vec2 uEclipsa;            // umbra de pe lună: unde e (în raze), cât de tare
uniform vec3 uLunaH;              // lumina din jurul lunii (se înroșește la eclipsă)
uniform float uAurS;              // cât e lumea de aur: stelele se fac aurii
uniform vec4 uStea[3];            // stelele căzătoare: x, y (cap), dx, dy (coada)
uniform vec2 uSteaV[3];           // cât de aprinse, câtă coadă
uniform vec4 uGrila;              // grosimea liniei (puncte), cât strălucesc, cât se văd, lățimea luminii
uniform sampler2D uMoale, uNoriT;
uniform vec4 uCeataM;             // ceața pe munți: culoarea de la orizont se amestecă după adâncime; w: cel mai apropiat strat
uniform vec4 uMt[5];              // munții: nuanța ținutului (rgb), ceața frontului care trece (a)
uniform vec4 uPod;                // podeaua: materialul vechi, cel nou, unde e frontul (Z), cât de deasă e ceața frontului
uniform vec4 uPista;              // jumătatea drumului (unități), becurile de pe margini, semnele de pe drum, craterele
uniform vec3 uPistaC;             // culoarea becurilor de pe margini
uniform vec4 uMom;                // momentul de drum: felul (1 pod, 2 canion), de unde, până unde (în lungul drumului), cât se vede
uniform vec4 uLumeT;              // lumea timpului: felul (1 trecut … 6 fără persoană), cât a răsărit, sămânța, cât strălucește
uniform vec4 uLumeS;              // lumea timpului: înălțimea cea mai mare (puncte), poalele (y), alunecarea (puncte), cât de departe (D)
uniform vec3 uLumeC, uLumeE;      // lumea timpului: culoarea ei, a luminilor ei
uniform vec4 uFar;                // farul: piciorul (x, y), câte puncte are o unitate, cât se vede
uniform vec4 uFarB;               // farul: unghiul fasciculului (0 = spre noi), cât de tare se vede fasciculul, sclipirea, felinarul
uniform vec3 uAmb;                // lumina de jur împrejur, pentru far și pentru pereți
uniform float uFarD;              // farul: cât de departe e (între munți)
uniform vec4 uArc;                // poarta de piatră: unde e (în lungul drumului), cât se vede

/* Degradeul cerului: cinci culori, de la orizont (0) până sus (1), amestecate lin. */
vec3 cerul(float t) {
  float w0 = exp(-pow(t / .17, 2.)), w1 = exp(-pow((t - .25) / .17, 2.)), w2 = exp(-pow((t - .5) / .17, 2.)), w3 = exp(-pow((t - .75) / .17, 2.)), w4 = exp(-pow((t - 1.) / .17, 2.));
  return (uCer[4] * w0 + uCer[3] * w1 + uCer[2] * w2 + uCer[1] * w3 + uCer[0] * w4) / (w0 + w1 + w2 + w3 + w4);
}
/* O linie a grilei, filtrată: miezul (grosimea dată, în puncte) și lumina din jur; când liniile se îndesesc, rămâne media lor. */
vec2 linia(float x, float fx) {
  float d = max(fx, 1e-5), dp = abs(fract(x + .5) - .5) / d;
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
/* Unde ajunge pe cer un punct al ecranului, după cum se rotește cerul (pentru stele). */
vec2 boltaCerului(vec2 p) {
  vec2 q = vec2(p.x + uPanCer, p.y); float cq = cos(uRotCer), sq = sin(uRotCer);
  return vec2(cq * q.x - sq * (q.y + uSkyH * 1.6), sq * q.x + cq * (q.y + uSkyH * 1.6));
}
/* Soarele cu dungi și lumina lui. Întoarce culoarea (înmulțită cu acoperirea) și acoperirea. */
vec4 soarele(vec2 p) {
  vec2 d = p - uSoare.xy; float r = uSoare.z, l = length(d), aa = 1.2;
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
  vec2 d = (p - uLuna.xy) / uLuna.z; float l = length(d), aa = 1.2 / uLuna.z;
  float acop = clamp((1. - l) / aa + .5, 0., 1.);
  if (acop <= 0.) return vec4(0.);
  vec3 n = vec3(d, sqrt(max(0., 1. - dot(d, d))));
  float lum = smoothstep(-.08, .16, dot(n, normalize(vec3(-.62, .22, .75))));
  float mare = smoothstep(.5, .68, fbm(d * 2.4 + 11.3, 4.)) * .32;
  vec2 cr = d * 7.; vec2 ci = floor(cr); float crat = 0.;
  for (int k = 0; k < 4; k++) { vec2 o = vec2(mod(float(k), 2.), floor(float(k) / 2.)); vec2 c = ci + o; vec2 cc = c + h22(c + 4.); float rr = .18 + .25 * h21(c + 1.); float dd = length(cr - cc); crat += smoothstep(rr, rr * .7, dd) * .14 - smoothstep(rr * 1.25, rr, dd) * smoothstep(rr * .9, rr * 1.2, dd) * .05; }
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
  float a = clamp((1. - ll) / (1.2 / uPlanLuna.z) + .5, 0., 1.);
  vec3 n = vec3(lm, sqrt(max(0., 1. - ll * ll)));
  return vec4(vec3(.82, .8, .9) * (.1 + .9 * smoothstep(-.1, .2, dot(n, normalize(vec3(-.55, .3, .78))))), 1.) * a;
}
/* Planeta cu inele (în spate jumătatea de sus a inelului, în față cea de jos) și luna ei, care trece prin față ori prin spate. */
vec4 planeta(vec2 p) {
  vec2 d = p - uPlan.xy; float r = uPlan.z, ti = .32, ct = cos(ti), st = sin(ti);
  vec2 e = vec2(ct * d.x + st * d.y, -st * d.x + ct * d.y) / r;
  float l = length(e), aa = 1.2 / r;
  float disc = clamp((1. - l) / aa + .5, 0., 1.);
  vec2 ie = vec2(e.x, e.y / .27); float ri = length(ie), fr = max(1.2 * length(vec2(e.x, e.y / .0729)) / (max(ri, 1e-3) * r), 1e-4);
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

/* Cerul oglindit (pentru apă și sticlă): degradeul, stelele, luna și soarele, la punctul pr (oglinda lui p). */
vec3 cerulOglindit(vec2 pr, float intindere) {
  vec3 c = cerul(clamp(pr.y / uSkyH, 0., 1.)) * .62;
#ifndef LITE
  c += stelele(boltaCerului(pr)) * uNoapte * .75;
#endif
  // luna și soarele se lungesc în jos în oglindă (valurile le rup în fâșii)
  vec2 dl = (pr - uLuna.xy) / vec2(uLuna.z * 1.15, uLuna.z * intindere);
  c += uLunaH * (exp(-dot(dl, dl) * .9) * .9 + exp(-length(dl) * .7) * .18) * uLuna.w;
  vec2 ds = (pr - uSoare.xy) / vec2(uSoare.z * .9, uSoare.z * intindere * .8);
  c += uSoare1 * (exp(-dot(ds, ds) * .8) * .8 + exp(-length(ds) * .6) * .25) * uSoare.w;
  return c;
}

/* Sticla drumului: umbrele norilor și soarele (ori luna) în ea. */
vec3 drumul(vec2 p, vec2 uw, float ceata, float jos) {
  vec3 c = mix(uJos1, uJos0, smoothstep(0., 1., ceata));
  c *= 1. - uUmbraNori * smoothstep(.5, .72, fbm(uw * .07 + uTimp * .01, 3.));
  float rx = (p.x - uSoare.x) / (uSoare.z * (.28 + .55 * jos));
  c += uSoare1 * exp(-rx * rx) * exp(-jos * 3.2) * uReflex * (1. - ceata * .5);
  float lx = (p.x - uLuna.x) / (uLuna.z * (.6 + 2. * jos));
  return c + uLunaC * exp(-lx * lx) * exp(-jos * 3.) * uLuna.w * .1;
}

/* Lumina care cade pe podeaua din afara drumului: cerul de jos, soarele (cât se vede), luna. */
vec3 luminaPod() { return mix(uCer[4], uCer[3], .5) * .55 + uSoare1 * uSoare.w * .22 + uLunaC * uLuna.w * .08; }

/* PODEAUA din afara drumului, după material: 0 sticla întunecată, 1 nisip, 2 sticlă cu stele, 3 dale, 4 apă, 5 nori.
   Întoarce culoarea, fără grilă și fără ceața depărtării. */
vec3 podeaua(float mat, vec2 p, vec2 uw, float ceata, float jos, vec4 J) {
  vec2 fuw = vec2(abs(J.x) + abs(J.z), abs(J.y) + abs(J.w));             // cât se schimbă u și w de la un punct la altul
  vec3 baza = mix(uJos1, uJos0, smoothstep(0., 1., ceata));
  if (mat < .5) return drumul(p, uw, ceata, jos);
  if (mat < 1.5) {
    // nisipul: cald, cu valuri oblice și ondulate (se sting când s-ar îndesi), pete de umbră, sclipiri de cuarț aproape
    float ph = uw.x * .55 + uw.y * 1.7 + 1.3 * fbm(uw * .3, 3.), fph = abs(dot(vec2(.55, 1.7), J.xy)) + abs(dot(vec2(.55, 1.7), J.zw));
    vec3 c = vec3(.95, .72, .5) * luminaPod() * (1. + .32 * sin(ph * 6.283) * smoothstep(.45, .12, fph));
    c = mix(c * (.8 + .36 * fbm(uw * .11 + 3., 3.)), baza, .2);
    vec2 gc = floor(uw * 7.); float gh = h21(gc);
    float sc = step(.988, gh) * smoothstep(.25, .06, 7. * fuw.x) * (.5 + .5 * sin(uTimp * 2.6 + gh * 60.));
    return c + mix(uSoare1, uLunaC, uNoapte) * sc * .35;
  }
  if (mat > 4.5) {
    // norii, de sus: vârfurile luminate (de soare la apus, de lună noaptea), văile lor întunecate
    vec2 g = uw * .2 + vec2(uTimp * .012, uTimp * .005);
    float d = fbm(g, 4.), d2 = fbm(g + vec2(.035, .05), 3.);
    float lit = clamp((d - d2) * 9. + .5, 0., 1.);
    vec3 jos_ = mix(uJos1, uCer[2], .3) * .6, sus_ = mix(mix(uCer[3], uSoare1, .25), uLunaC * .55, uNoapte * .6);
    return mix(jos_, sus_, smoothstep(.32, .78, d)) * (.8 + .4 * lit);
  }
  // sticla, dalele și apa: în ele se vede cerul (socotit o singură dată, pentru toate trei)
  vec3 c, plus = vec3(0.); vec2 pr = vec2(p.x, -p.y); float intinde = 2., refl, umbra = 0.;
  if (mat < 2.5) {
    // sticla cu stele: cerul în ea, mai tare spre orizont (unghi mic), și fisurile cristalului, care lucesc slab
    refl = .2 + .6 * pow(1. - clamp(jos, 0., 1.), 4.); intinde = 2.6;
    c = baza * .5;
#ifndef LITE
    vec2 g = uw * .8, gi = floor(g), gf = fract(g), v1 = vec2(0.), v2 = vec2(0.); float d1 = 8., d2 = 8.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 n = vec2(float(i), float(j)), r = n + h22(gi + n) - gf;
      float d = length(r);
      if (d < d1) { d2 = d1; v2 = v1; d1 = d; v1 = r; } else if (d < d2) { d2 = d; v2 = r; }
    }
    // cât se schimbă m de la un punct la altul: panta lui între celule, prin cât trece un punct din celule
    vec2 gm = v1 / max(d1, 1e-4) - v2 / max(d2, 1e-4);
    float m = d2 - d1, fm = max(.8 * (abs(dot(gm, J.xy)) + abs(dot(gm, J.zw))), 1e-4);
    plus = uPistaC * clamp(1. - m / (fm * 1.3), 0., 1.) * .3 * smoothstep(.5, .1, fm * 4.);
#endif
  } else if (mat < 3.5) {
    // dalele orașului: patru într-un carou, cu rosturi, crăpături, câteva lipsă, bălți în care se vede cerul
    vec2 t = uw * 2., fw = max(2. * fuw, vec2(1e-4)), id = floor(t);
    vec2 dr = abs(fract(t + .5) - .5);
    float ros = max(clamp((.03 - dr.x) / fw.x + .5, 0., 1.), clamp((.03 - dr.y) / fw.y + .5, 0., 1.));
    ros = mix(ros, .12, smoothstep(.12, .35, max(fw.x, fw.y)));
    c = mix(vec3(.5, .52, .6) * luminaPod(), baza, .35) * (1. + .2 * (h21(id) - .5));
    c *= mix(1., .45, step(.93, h21(id + 7.)));                              // dale lipsă
    float cr = abs(fbm(t * 1.3 + id * .37, 3.) - .5);
    c *= 1. - .35 * step(.6, h21(id + 3.)) * clamp(1. - cr / max(3.6 * max(fw.x, fw.y), 1e-4), 0., 1.) * smoothstep(.3, .1, fw.x);
    c *= 1. - .45 * ros;
    refl = smoothstep(.66, .72, fbm(uw * .16 + 5., 3.)) * .65;
  } else {
    // apa: valuri în trei mărimi, care se mișcă; cerul în ea, rupt de valuri; departe, valurile se netezesc
    vec2 g = vec2(uw.x * .8, uw.y * 1.6), t = vec2(uTimp);
    vec2 n = (vec2(vn2(g + vec2(t.x * .25, t.y * .4)), vn2(g + vec2(5.2 - t.x * .2, 1.3 + t.y * .35))) - .5);
    n += (vec2(vn2(g * 2.3 + vec2(-t.x * .4, t.y * .6)), vn2(g * 2.3 + vec2(2.7, -t.y * .5))) - .5) * .5;
    n += (vec2(vn2(g * 5.1 + vec2(t.x * .7, -t.y * .3)), vn2(g * 5.1 + vec2(-t.x * .6, 8.1))) - .5) * .25;
    n *= smoothstep(.9, .15, fuw.y * 5.);
    pr = vec2(p.x + n.x * uPodH * .9 * (jos + .04), -p.y + n.y * uPodH * .55 * (jos + .03)); intinde = 4.5;
    // munții se văd și ei în apă: în oglindă, sub orizont, silueta stratului din mijloc, întunecată
    float hm = max(creasta(pr.x, 2., uMl[2].w), 0.) * uMs[2].y;
    umbra = clamp((hm - uMs[2].z - pr.y) / (2. * uPx) + .5, 0., 1.) * uMl[2].z * .85;
    refl = .25 + .65 * pow(1. - clamp(jos, 0., 1.), 5.);
    c = baza * vec3(.55, .85, 1.1) * .7;
    plus = uLunaC * .04 * (n.x + n.y) * uNoapte;
  }
  vec3 r = mix(cerulOglindit(pr, intinde), mix(uMunti0, uMunti1, .5) * .45, umbra);
  return mix(c, r, refl) + plus;
}
/* Cât din grilă se vede pe material, în afara drumului (pe drum, toată). */
float grilaAfara(float mat) { return mat < .5 ? 1. : mat < 1.5 ? .32 : mat < 2.5 ? .45 : mat < 3.5 ? .16 : mat < 4.5 ? .28 : 0.; }

/* Distanța până la un triunghi isoscel cu vârful în origine, care se lărgește în jos până la (±q.x, q.y). */
float triunghi(vec2 p, vec2 q) {
  p.x = abs(p.x);
  vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0., 1.), b = p - q * vec2(clamp(p.x / q.x, 0., 1.), 1.);
  vec2 d = min(vec2(dot(a, a), -(p.x * q.y - p.y * q.x)), vec2(dot(b, b), -(p.y - q.y)));
  return -sqrt(d.x) * sign(d.y);
}

/* LUMEA TIMPULUI, după răspuns: o arătare de lumină, în culoarea timpului, care răsare din orizont și se retrage
   la verbul următor. Formele: 1 coloane antice, 2 orașul viu, 3 turnuri de cristal, 4 insule care plutesc, 5 vulcani,
   6 colți de gheață și apă. Întoarce culoarea (înmulțită) și acoperirea; strălucirea din jur se adună cu acoperire 0. */
vec4 lumeaT(vec2 p) {
  float sus = p.y - uLumeS.y;
  if (sus < -2. * uPx) return vec4(0.);
  float xa = p.x - uLumeS.z;
  vec2 v = valea(xa);
  float H = uLumeS.x * (.3 + .7 * v.x);                       // în vale, mai joasă: soarele și verbul rămân libere
  float r = uLumeT.y, coboara = (1. - r) * (1. - r) * uLumeS.x * 1.2;   // răsare din pământ
  vec2 q = vec2(xa, sus + coboara) / uLumeS.x;                 // în înălțimi, la fel pe ambele axe
  float hq = H / uLumeS.x;                                     // cât de înaltă poate fi aici
  if (q.y > hq * 1.45 + .08) return vec4(0.);
  float fel = uLumeT.x, sem = uLumeT.z, pu = uPx / uLumeS.x;   // un punct, în înălțimi
  float d = 1e3, det = 0., halou = 1.;                        // distanța până la formă (negativ = înăuntru), ce luminează în ea, cât strălucește în jur
  if (fel < 1.5) {
    // temple risipite: coloane cu caneluri, baza, capitelul; arhitrava peste două coloane întregi; unele rupte
    float cel = .2, k = floor(q.x / cel + .5), x = q.x - k * cel;
    float tg = floor(k / 7.), tk = k - tg * 7., tm = h11(tg * 3.7 + sem), tl = 3. + floor(h11(tg * 5.1 + sem) * 4.);
    float rk = h11(k * 1.7 + sem) * step(.3, tm) * step(tk, tl - 1.), intreaga = step(.28, rk), inalt = mix(.28 + .32 * h11(k * 3.1 + sem), .72, intreaga) * hq / .9;
    inalt *= step(.01, rk);
    float rupt = (1. - intreaga) * .05 * gn1(x * 80. + k).x;
    if (rk > .001) {
      d = max(abs(x) - .032, abs(q.y - (inalt + rupt) * .5) - (inalt + rupt) * .5);
      d = min(d, max(abs(x) - .05, abs(q.y - .016) - .016));
      if (intreaga > .5) d = min(d, max(abs(x) - .057, abs(q.y - inalt + .022) - .022));
    }
    float kk = x > 0. ? k : k - 1., kt = kk - tg * 7.;
    if (h11(kk * 1.7 + sem) >= .28 && h11((kk + 1.) * 1.7 + sem) >= .28 && step(.3, tm) > .5 && kt >= 0. && kt + 1. <= tl - 1.) {
      float ia = .72 * hq / .9;
      d = min(d, max(abs(q.x - (kk + .5) * cel) - cel * .5 - .057, abs(q.y - ia - .02) - .022));
    }
    det = (.5 + .5 * sin(x * 230.)) * step(abs(x), .03) * smoothstep(2., .8, pu * 230.) * .35;
    halou = smoothstep(.5 * cel, .3 * cel, abs(x));
  } else if (fel < 2.5) {
    // orașul viu: clădiri cu ferestre aprinse, câteva antene cu bec
    float cel = .11, k = floor(q.x / cel), f = fract(q.x / cel), cs = k + sem;
    float r1 = h11(cs * 1.37), r2 = h11(cs * 2.17 + 3.);
    float h = (.2 + .72 * r2 * r2) * hq * step(.12, h11(cs * 4.9 + 2.)) * (.45 + .55 * h11(floor(k / 9.) + sem));
    float lat = .4 - .06 * r1;
    d = max(abs(f - .5) * cel - lat * cel, q.y - h);
    if (r1 > .62) d = min(d, max(abs(f - .5) * cel - lat * cel * .55, q.y - h * 1.14));
    if (r1 > .84) d = min(d, max(abs(f - .5) * cel - pu * .6, q.y - h * 1.14 - .07));
    vec2 fc = vec2(f * 4., q.y * 40.), fi = floor(fc), ff = fract(fc);
    float on = step(.45, h21(fi + cs * 13.)) * step(.25, ff.x) * step(ff.x, .75) * step(.28, ff.y) * step(ff.y, .72);
    det = on * (.65 + .35 * sin(uTimp * .6 + h21(fi) * 30.)) * smoothstep(.5, .2, pu * 40.) * step(q.y, h - .012);
    det += exp(-pow((q.y - h * 1.14 - .07) / (pu * 1.5), 2.) - pow((f - .5) * cel / (pu * 1.5), 2.)) * step(.84, r1) * (.5 + .5 * step(.5, fract(uTimp * .8 + r1 * 7.))) * 2.;
    halou = smoothstep(.5, .3, abs(f - .5));
  } else if (fel < 3.5) {
    // turnuri de cristal: înalte, subțiri, cu vârf ascuțit și muchii aprinse; între ele, cupole joase de sticlă
    float cel = .15, k = floor(q.x / cel + .5), x = q.x - k * cel, cs = k + sem;
    float hw = .016 + .022 * h11(cs * 1.37), h = (.5 + .8 * pow(h11(cs * 2.9 + 1.), 1.5)) * hq * step(.45, h11(cs * 5.3 + 7.));
    x -= .035 * (h11(cs * 4.1) - .5);
    if (h > 0.) d = min(max(abs(x) - hw, q.y - (h - hw * 3.)), triunghi(vec2(x, h - q.y), vec2(hw, hw * 3.)));
    if (h11(cs * 8.3) > .55) d = min(d, length(vec2(q.x - k * cel, q.y * 1.6)) - .04);
    det = exp(-pow(x / (pu * 1.2), 2.)) * .6 + exp(-pow((abs(x) - hw) / (pu * 1.1), 2.)) * .5;
    halou = smoothstep(.5 * cel, .3 * cel, abs(q.x - k * cel));
  } else if (fel < 4.5) {
    // insule care plutesc, cu cascade de lumină
    float cel = .5, k = floor(q.x / cel), f = fract(q.x / cel), cs = k + sem;
    float r1 = h11(cs * 1.37), cx = .5 + .1 * (h11(cs * 2.2) - .5), hw = .3 + .12 * h11(cs * .9);
    float t = (f - cx) / hw;
    if (r1 > .18 && abs(t) < 1.) {
      float qq = 1. - t * t, b = (.35 + .35 * h11(cs * 3.7)) * hq;
      float top = b + .06 * sqrt(qq) + .02 * gn1(q.x * 60.).x * qq, bot = b - (.17 + .12 * r1) * pow(qq, .8) * (1. + .2 * gn1(q.x * 30. + k).x);
      d = max(q.y - top, bot - q.y) * .7;
      halou = smoothstep(1., .55, abs(t));                     // marginile insulei: distanța de mai sus nu mai e bună
      float xc = (f - cx - .1 * hw) * cel;
      det = step(.55, r1) * step(q.y, bot) * exp(-pow(xc / (pu * 1.6), 2.)) * (.6 + .4 * vn2(vec2(xc * 40., q.y * 30. + uTimp * 3.)));
      d = min(d, step(.55, r1) * step(q.y, bot) * (abs(xc) - pu * .8) + (1. - step(.55, r1) * step(q.y, bot)) * 1e3);
    }
  } else if (fel < 5.5) {
    // vulcani: conuri cu craterul aprins, lavă care curge, scântei
    float cel = .95, k = floor(q.x / cel + .5), x = q.x - k * cel, cs = k + sem;
    float hv = (.5 + .35 * h11(cs * 1.3)) * hq, w = .37 + .09 * h11(cs * 2.3);
    halou = smoothstep(.5 * cel, .38 * cel, abs(x));
    float ys = hv * (1. - abs(x) / w) + .015 * gn1(q.x * 50.).x;
    ys = min(ys, hv * .86 + .04 * smoothstep(.0, .08, abs(x)));
    d = (q.y - ys) / sqrt(1. + hv * hv / (w * w));
    float lava = exp(-abs(x) / .03) * exp(-max(ys - q.y, 0.) / .06);
    float firx = x - .04 * sin(q.y * 20. + k) - .05 * (h11(cs * 5.) - .5);
    lava += exp(-pow(firx / (pu * 1.4 + .004), 2.)) * step(q.y, ys) * smoothstep(.0, .4, q.y / hv) * .7;
    det = lava;
    for (int j = 0; j < 5; j++) {
      float fj = float(j), tj = fract(uTimp * .35 + h11(fj + cs * 7.)), sx = (h11(fj * 3. + cs) - .5) * .12 * tj;
      vec2 sp = vec2(k * cel + sx, hv * .86 + tj * .35 * hq) - q;
      det += exp(-dot(sp, sp) / (pu * pu * 2.2)) * (1. - tj) * 1.6;
    }
  } else {
    // colți de gheață peste o apă înghețată
    float cel = .11, k = floor(q.x / cel + .5), x = q.x - k * cel, cs = k + sem;
    float h = (.1 + .5 * pow(h11(cs * 1.9), 2.)) * hq * step(.3, h11(cs * 6.1 + 3.)), hw = .026 + .024 * h11(cs * 3.3);
    halou = smoothstep(.5 * cel, .3 * cel, abs(x));
    x -= (h11(cs * 7.7) - .5) * clamp(q.y / max(h, .01), 0., 1.) * hw;              // colții, cu vârful puțin într-o parte
    if (h > 0.) d = triunghi(vec2(x, h - q.y), vec2(hw, h));
    det = exp(-pow(x / (pu * 1.1), 2.)) * .45 * step(q.y, h) + exp(-pow(q.y / (pu * 2.), 2.)) * (.4 + .3 * sin(q.x * 90. + uTimp * 1.5));
  }
  float dp = d / pu;                                                 // în puncte
  float a = clamp(.5 - dp, 0., 1.) * clamp(sus / uPx + .5, 0., 1.);
  float muchie = exp(-dp * dp / 1.3);
  float aura = exp(-max(dp, 0.) / 5.5) * .2 * (1. - a) * step(0., sus) * halou;
  vec3 umplut = uLumeC * (.32 + .45 * clamp(q.y / max(hq, .01), 0., 1.));
  vec3 c = (umplut + uLumeE * (muchie * .75 + det * 1.1)) * a + uLumeE * aura;
  vec2 L = (p - uLinis.xy) / uLinis.zw;
  float f = r * uLumeT.w * (1. - .55 * exp(-dot(L, L)));             // în spatele verbului, mai stinsă
  return vec4(c * f, a * .84 * f);
}

/* FARUL de la capătul drumului (ținta rundei): trunchiul cu dungi, galeria, felinarul aprins, cupola.
   Întoarce culoarea (înmulțită) și acoperirea; în \`lum\`, lumina lui (fasciculul, strălucirea), de adunat peste tot. */
vec4 farul(vec2 p, out vec3 lum) {
  lum = vec3(0.);
  if (uFar.w < .002) return vec4(0.);
  vec2 q = (p - uFar.xy) / uFar.z, dl = q - vec2(0., 9.72);
  float pu = 1. / uFar.z;
  // strălucirea felinarului (cel puțin câteva puncte, cât e departe) și sclipirea, când fasciculul se uită spre noi
  float dpx = length(dl) * uFar.z;
  lum += vec3(1., .87, .62) * (exp(-dpx / max(.8 * uFar.z, 2.2 * uPx)) * .5 + exp(-dpx / max((1.5 + 5. * uFarB.z) * uFar.z, 6. * uPx)) * 1.3 * uFarB.z) * uFarB.w;
  // fasciculul: o rază lungă, care se lărgește; farul are două lămpi, spate în spate
  for (int k = 0; k < 2; k++) {
    float phi = uFarB.x + float(k) * 3.14159, sp = sin(phi);
    vec2 dir = normalize(vec2(sp < 0. ? -1. : 1., .045));
    float al = dot(dl, dir), pe = abs(dl.x * dir.y - dl.y * dir.x);
    if (al > 0.) {
      float lat = max(.22 + al * .075, 1.2 * pu);
      lum += vec3(1., .91, .72) * exp(-pe * pe / (lat * lat)) * exp(-al / (60. * abs(sp) + 1.5)) * abs(sp) * .42 * uFarB.y * min(1., .3 + .7 * (.22 + al * .075) / lat);
    }
  }
  float y = q.y, w = mix(.55, .33, clamp(y / 9., 0., 1.));
  float d = max(abs(q.x) - w, max(-y, y - 9.));
  d = min(d, max(abs(q.x) - .52, abs(y - 9.1) - .1));
  d = min(d, max(abs(q.x) - .3, abs(y - 9.7) - .5));
  d = min(d, max(length(vec2(q.x, (y - 10.2) * 1.15)) - .34, 10.2 - y));
  d = min(d, max(abs(q.x) - .035, max(10.5 - y, y - 11.1)));
  float a = clamp(.5 - d / pu, 0., 1.) * uFar.w;
  if (a <= 0.) return vec4(0.);
  // dungile, netezite; când farul e mic, se amestecă într-un roz
  float aa = .7 * pu / 1.6;
  float banda = clamp((abs(fract(y / 1.6) - .5) - .25) / aa + .5, 0., 1.);
  banda = mix(.5, banda, smoothstep(.9, 2.2, uFar.z * .8)) * step(y, 9.);
  float sx = clamp(q.x / w, -1., 1.), spre = mix(uSoare.x, uLuna.x, uNoapte) < uFar.x ? -1. : 1.;
  vec3 c = mix(vec3(.88, .88, .92), vec3(.75, .17, .19), banda) * uAmb * (.5 + .75 * clamp(.5 + .5 * sx * spre, 0., 1.));
  c += mix(uSoare1, uLunaC * .6, uNoapte) * exp(-pow((sx * spre - 1.) / .18, 2.)) * .35 * step(y, 9.2);   // muchia dinspre lumină
  float fel = step(abs(y - 9.7), .5) * step(abs(q.x), .3);
  c = mix(c, vec3(1., .9, .66) * (1.15 + uFarB.z), fel * uFarB.w);
  float ferest = step(abs(q.x), .09) * (step(abs(y - 3.2), .22) + step(abs(y - 5.6), .22) + step(abs(y - 7.6), .2)) * smoothstep(.6, .25, pu * 4.);
  c = mix(c, vec3(1., .78, .45) * .9, ferest * .85 * uFarB.w);
  return vec4(c * a, a);
}

/* Unde se vede, pe ecran, mijlocul drumului la depărtarea Zr: x, y-ul podelei, câte puncte are o unitate. */
vec3 laDrum(float Zr) {
  return vec3(uF * (-uYaw + uA * Zr / (1. + Zr / 22.)), uF * (-uHc + uB * Zr * Zr) / Zr, uF / Zr);
}
/* Pe ecranele înguste (telefonul ținut drept), camera stă mai sus față de drum: poarta, pereții și arcele cresc în înălțime
   cât să treacă pe deasupra ei ca pe ecranul lat. */
float inaltMom() { return max(1., uHc / .78); }

/* POARTA de piatră peste drum (la granița dintre ținuturi): doi stâlpi și un arc din bolțari, cu cheia de boltă aprinsă. */
vec4 poarta(vec2 p, float Zpod) {
  float Zr = uArc.x - uZ;
  if (uArc.y < .002 || Zr < .25 || Zr > Zpod + .3) return vec4(0.);
  vec3 L = laDrum(Zr);
  vec2 q = (p - L.xy) / L.z;                                    // în unități, față de mijlocul drumului, de la podea în sus
  if (q.y < -.05) return vec4(0.);
  float Ri = uPista.x + .45, Ro = uPista.x + 1., hs = .95 * inaltMom(); // deschiderea, grosimea, unde începe arcul
  vec2 a = vec2(q.x, max(q.y - hs, 0.)); float r = length(a);
  float d = max(r - Ro, Ri - r);
  d = max(d, -q.y);
  float pu = 1. / L.z;
  float ac = clamp(.5 - d / pu, 0., 1.) * uArc.y;
  if (ac <= 0.) return vec4(0.);
  // bolțarii (pe arc) și asizele (pe stâlpi), cu rosturile netezite; cheia de boltă
  float ung = atan(a.y, a.x), rost;
  if (q.y > hs) { float s = ung / (3.14159 / 11.); rost = abs(fract(s) - .5) * 3.14159 / 11. * r; }
  else rost = abs(fract(q.y / .5) - .5) * .5;
  float ros = clamp(1. - rost / max(.03, pu * .8), 0., 1.) * smoothstep(.6, .2, pu * 6.);
  float cheie = step(hs, q.y) * step(abs(ung - 1.5708), .143);
  float sx = sign(q.x) * clamp(abs(abs(q.x) - (Ri + Ro) * .5) / ((Ro - Ri) * .5), 0., 1.);
  float spre = mix(uSoare.x, uLuna.x, uNoapte) < L.x ? -1. : 1.;
  vec3 c = mix(uMunti1, vec3(.62, .58, .55), .5) * uAmb * 1.5 * (.75 + .3 * fbm(q * 4., 3.)) * (.8 + .3 * sx * spre);
  c *= 1. - .45 * ros;
  c = mix(c, uPistaC * 1.2, cheie * (.55 + .45 * sin(uTimp * 2.)));
  c = mix(c, cerul(0.), 1. - exp(-Zr / 26.));
  return vec4(c * ac, ac);
}

/* PEREȚII CANIONULUI (momentul de drum 2): doi pereți de stâncă de-a lungul drumului, cu marginea de sus zimțată,
   cu straturi, luminați de sus. Întoarce culoarea (înmulțită) și acoperirea. */
vec4 peretii(vec2 p, float Zpod) {
  vec4 c = vec4(0.);
  for (int k = 0; k < 2; k++) {
    float sg = k == 0 ? -1. : 1., U = sg * (uPista.x + 1.7), kx = p.x / uF + uYaw;
    if (kx * sg <= 1e-4) continue;
    float Zw = U / kx;
    for (int it = 0; it < 3; it++) {
      float q = 1. + Zw / 22., g = kx * Zw - uA * Zw * Zw / q - U, dg = kx - uA * (2. * Zw * q - Zw * Zw / 22.) / (q * q);
      Zw -= g / dg;
    }
    if (Zw <= .25 || Zw > Zpod + .5 || Zw > 60.) continue;
    float ww = Zw + uZ;
    float inS = smoothstep(uMom.y, uMom.y + 1.2, ww) * (1. - smoothstep(uMom.z - 1.2, uMom.z, ww));
    if (inS <= 0.) continue;
    float sol = -uHc + uB * Zw * Zw, sus = p.y / uF * Zw - sol;
    float Hw = (.75 + .9 * fbm(vec2(ww * .32, sg * 3.1), 4.) + .12 * gn1(ww * 3.1 + sg).x) * inS * uMom.w * inaltMom();
    float pxu = Zw / uF;                                               // cât e un punct, în unități
    float e = (Hw - sus) / pxu;                                        // sub buză, în puncte
    float a = clamp(e / uPx + .5, 0., 1.) * clamp(sus / pxu / uPx + 1.5, 0., 1.) * smoothstep(60., 40., Zw);
    if (a <= 0.) continue;
    vec2 t = vec2(ww * 1.3, sus * 1.9);
    float strat = .75 + .25 * sin(sus * 7. + 2. * fbm(t * .5, 3.)) * smoothstep(.5, .1, 7. * pxu);
    vec3 col = mix(uMunti1, uMunti0, .4) * uAmb * 1.6 * strat * (.75 + .5 * fbm(t, 4.));
    col *= .55 + .45 * smoothstep(0., Hw, sus);                                  // jos, mai întunecat
    col += mix(uSoare1, uLunaC * .6, uNoapte) * exp(-max(e, 0.) / 2.5) * .35;    // buza luminată
    col = mix(col, cerul(0.), 1. - exp(-Zw / 22.));
    c += (1. - c.a) * vec4(col * a, a);
  }
  return c;
}

/* TUNELUL DE LUMINĂ (momentul de drum 3): arce de lumină peste drum, la fiecare două unități, prin care trece un val. */
vec3 inelele(vec2 p, float Zpod) {
  vec3 c = vec3(0.);
  float k0 = ceil(max(uMom.y, uZ + .3) / 2.), kk = inaltMom() / 1.04;
  for (int i = 0; i < 18; i++) {
    float w = (k0 + float(i)) * 2.;
    if (w > uMom.z) break;
    float Zr = w - uZ;
    if (Zr > Zpod + .2) continue;
    vec3 L = laDrum(Zr);
    vec2 d = p - L.xy;
    float R = (uPista.x + .55) * L.z, gros = max(.05 * L.z, .75 * uPx);
    // arcul, o elipsă (mai înaltă pe ecranele înguste); depărtarea de ea, în puncte: f împărțit la cât de repede crește f
    vec2 e = vec2(d.x, d.y / kk);
    float le = max(length(e), 1e-3), dd = abs(le - R) * le / max(length(vec2(e.x, e.y / kk)), 1e-3) / gros;
    float tub = exp(-dd * dd) + .22 * exp(-dd * .45);
    float puls = .35 + .65 * pow(.5 + .5 * cos(6.283 * (w / 16. - uTimp * .55)), 4.);
    c += uPistaC * tub * step(0., d.y) * puls * exp(-Zr / 30.) * smoothstep(uMom.y, uMom.y + 2., w) * (1. - smoothstep(uMom.z - 2., uMom.z, w));
  }
  vec2 L0 = (p - uLinis.xy) / uLinis.zw;
  return c * uMom.w * (1. - .7 * exp(-dot(L0, L0)));                      // în spatele verbului, mai stinse
}

/* Unde e punctul acesta, față de punctul de fugă (camera se înclină în viraje). */
vec2 punctul() { vec2 r = gl_FragCoord.xy - uVp; float cr = cos(uRoll), sr = sin(uRoll); return vec2(cr * r.x - sr * r.y, sr * r.x + cr * r.y); }
/* Unde atinge raza podeaua: drumul urcă ori coboară (uB), apoi, dincolo de uZfar, câmpia dreaptă. Pe cer: 1e6. */
float podeaZ(vec2 p) {
  float s = -p.y / uF, disc = s * s + 4. * uB * uHc, Z = 1e6;
  if (disc > 0.) { float num = s + sqrt(disc); if (num > 1e-6) Z = 2. * uHc / num; }
  if (Z > uZfar) { float hp = uHc - uB * uZfar * uZfar; Z = s > 0. && hp > 0. && hp / s >= uZfar ? hp / s : 1e6; }
  return Z;
}
/* Granulația fină: degradeurile fără trepte. */
float granule() { return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }
`;

/* CERUL: degradeul, stelele, stelele căzătoare, cerul moale, planeta, luna, soarele, norii. Unde e podea, nimic (o desenează PODEA). */
export const CER = `
void main() {
  vec2 p = punctul();
  if (podeaZ(p) < 1e5) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c;
  float t = clamp(p.y / uSkyH, 0., 1.);
  c = cerul(t);
  vec2 L = (p - uLinis.xy) / uLinis.zw; float linis = 1. - .55 * exp(-dot(L, L));
  // stelele, cât e noapte, mai stinse jos (aerul gros) și în spatele verbului
  c += stelele(boltaCerului(p)) * uNoapte * smoothstep(0., .35, t) * linis;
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
  gl_FragColor = vec4(c + granule(), 1.);
}
`;

/* PODEAUA: materialul ținutului, drumul cu grila și pista, podul, craterele, frontul, ceața depărtării. Pe cer, nimic. */
export const PODEA = `
void main() {
  vec2 p = punctul();
  float Z = podeaZ(p);
  vec3 orz = cerul(0.), c;
  // cotitura: drumul se îndoaie, apoi o ia drept în noua direcție; camera e întoarsă puțin (uYaw).
  // Coordonatele podelei și cât de repede se schimbă de la un punct la altul, socotite înainte de orice ramură.
  float Zc = min(Z, 1e4), u = p.x / uF * Zc + uYaw * Zc - uA * Zc * Zc / (1. + Zc / 22.), w = Zc + uZ;
#ifdef DERIV
  vec4 J = vec4(dFdx(u), dFdx(w), dFdy(u), dFdy(w));
#else
  vec4 J = vec4(uPxFw, 0., 0., uPxFw);
#endif
  float fu = max(abs(J.x) + abs(J.z), 1e-4), fw = max(abs(J.y) + abs(J.w), 1e-4);
  if (Z > 1e5) discard;
  vec2 uw = vec2(u, w);
  float ceata = 1. - exp(-Z / uZceata), jos = -p.y / uPodH;
  float au = abs(u);
  float peDrum = clamp((uPista.x - au) / fu + .5, 0., 1.);
  // în afara drumului, materialul ținutului: cel vechi până la front, cel nou dincolo de el (schimbarea, sub ceața frontului)
  float mat = Z < uPod.z ? uPod.x : uPod.y;
  vec3 afara = peDrum < .999 ? podeaua(mat, p, uw, ceata, jos, J) : vec3(0.);
  // podul peste prăpastie (momentul de drum 1): în afara drumului, adâncul, cu ceață și câteva stele dedesubt
  float hau = 0.;
  if (uMom.x > .5 && uMom.x < 1.5) {
    hau = smoothstep(uMom.y, uMom.y + .3, w) * (1. - smoothstep(uMom.z - .3, uMom.z, w)) * clamp((au - uPista.x - .3) / fu + .5, 0., 1.) * uMom.w;
    vec3 gol = mix(uJos1 * .12, orz * .3, ceata);
#ifndef LITE
    gol += stelele(p * 1.1 + vec2(37., 91.)) * .4 * uNoapte;
#endif
    float marg = clamp((au - uPista.x) / fu + .5, 0., 1.) * (1. - hau / max(uMom.w, 1e-3));          // marginea podului
    afara = mix(mix(afara, uJos1 * .55 + uPistaC * .05, marg * uMom.w), gol, hau);
    // balustrada: o linie aprinsă pe marginea podului
    float bal = abs(au - uPista.x - .27) / fu;
    afara += uPistaC * clamp(1.2 - bal / max(uPx * 1.1, .02 / fu), 0., 1.) * .45 * uMom.w * smoothstep(uMom.y, uMom.y + .3, w) * (1. - smoothstep(uMom.z - .3, uMom.z, w)) * (1. - ceata * .8);
  }
  c = peDrum > .001 ? mix(afara, drumul(p, uw, ceata, jos), peDrum) : afara;
  // grila: liniile în lungul drumului și de-a curmezișul lui; în afara drumului, cât lasă materialul
  vec2 a = linia(u, fu), b = linia(w, fw);
  float miez = 1. - (1. - a.x) * (1. - b.x), lum = 1. - (1. - a.y) * (1. - b.y);
  float stinge = (1. - ceata * .92) * uGrila.z * mix(grilaAfara(mat) * (1. - hau), 1., peDrum);
  c += uLinii * (miez * .95 + lum * uGrila.y) * stinge;
  // marginea drumului: o bordură subțire, aprinsă
  float dm = abs(au - uPista.x) / fu;
  c += uLinii * clamp(1.1 - dm / (uPx * .9), 0., 1.) * .5 * (1. - ceata * .9) * smoothstep(.5, .15, fu) * uGrila.z;
  // becurile de pe margini, la fiecare carou, cu un val de lumină care fuge spre orizont
  float fw_ = fw, ux = (au - uPista.x - .14) / fu, wy = (fract(w + .5) - .5) / fw_;
  float rb = max(.07 / fu, .85 * uPx);
  float bec = exp(-(ux * ux + wy * wy) / (rb * rb)) * smoothstep(.45, .15, fw_);
  float kb = floor(w + .5), puls = .3 + .7 * pow(.5 + .5 * cos(6.283 * (kb / 8. - uTimp * .5)), 6.);
  c += uPistaC * bec * puls * uPista.y * (1. - ceata * .75);
  // semnele de pe drum: linia din mijloc, întreruptă, și dungile de aterizare
  float lm = clamp((.045 - au) / fu + .5, 0., 1.) * step(fract(w * .5), .55);
  float zz = mod(w, 36.), clape = step(zz, 2.2) * step(.7, au) * step(au, uPista.x - .35) * clamp((.22 - abs(fract(au * 2.2) - .5)) / (fu * 2.2) + .5, 0., 1.);
  c += vec3(.9, .92, 1.) * (lm + clape) * .16 * uPista.z * peDrum * (1. - ceata) * smoothstep(.4, .1, fu);
#ifndef LITE
  // craterele, în afara drumului
  float crat = mat < .5 ? 0. : mat < 1.5 ? .8 : mat < 2.5 ? .3 : mat < 3.5 ? .2 : 0.;
  if (crat > 0. && hau < .5) {
    vec2 cc = uw / 5., ci = floor(cc), o = h22(ci * 3.7 + 1.);
    float rc = .07 + .13 * h21(ci + 2.);
    vec2 dc = (fract(cc) - .22 - .56 * o) / rc;
    float lc = length(dc), ex = step(1. - .58 * crat, h21(ci + 5.)) * step(uPista.x + 1.2, au) * uPista.w * smoothstep(.6, .15, fu / rc * .2);
    float bol = smoothstep(1., .85, lc) * ex, buza = exp(-pow((lc - 1.) / .12, 2.)) * ex;
    c *= 1. - bol * (.25 + .3 * smoothstep(-.6, .6, -dc.y));
    c += mix(uSoare1, uLunaC * .5, uNoapte) * buza * .12 * smoothstep(-.2, .8, dc.y);
  }
#endif
  // frontul ținutului nou: o ceață care vine dinspre orizont (la mijlocul ei, deasă de tot)
  c = mix(c, mix(orz, uLinii, .15) * 1.1, exp(-pow((Z - uPod.z) / (uPod.z * .14 + .4), 2.)) * uPod.w);
  c = mix(c, orz, ceata * .94);
  gl_FragColor = vec4(c + granule(), 1.);
}
`;

/* MUNȚII, cu lumea timpului printre ei și farul în fața lor; linia orizontului și lumina farului. Se pune peste cer și podea
   (culoarea e înmulțită cu acoperirea). */
export const MUNTI_DESEN = `
void main() {
  vec2 p = punctul();
  float Z = podeaZ(p);
  bool podea = Z < 1e5;
  // ce stă printre munți, la depărtarea lui: lumea timpului și farul
  vec4 lw = vec4(0.); bool lumea = true;
  if (uLumeT.x > .5 && uLumeT.y > .002) { lw = lumeaT(p); lumea = lw.a <= 0. && dot(lw.rgb, lw.rgb) <= 0. || (podea && Z < uLumeS.w); }
  vec3 farL; vec4 fa = farul(p, farL);
  // farul e ținta: stă în fața munților (numai un deal din drum îl poate ascunde)
  vec3 mc = vec3(0.), aprins = vec3(0.); float ma = 0., maF = 0.;
  if (fa.a > 0. && !(podea && Z < uFarD)) { mc = fa.rgb; ma = fa.a; }
  // MUNȚII, de aproape spre departe: fiecare acoperă ce e în spatele lui
  float lx = mix(uSoare.x, uLuna.x, uNoapte);                             // de unde vine lumina: soarele, noaptea luna
  vec3 lumC = mix(uSoare1, uLunaC * .55, uNoapte);
  for (int i = 0; i < 5; i++) {
    vec4 M = uMl[i], S = uMs[i], Tn = uMt[i];
    float D = uCeataM.w * pow(700. / uCeataM.w, M.x), fi = float(i);
    if (!lumea && D > uLumeS.w) { mc += (1. - ma) * lw.rgb; ma += (1. - ma) * lw.a; lumea = true; }
    if (M.z < .003) continue;
    if (podea && Z < D) continue;
    float fel = M.w;
    vec2 v = valea(p.x - S.w);
    float sus = p.y - S.z, hmax = S.y * v.x;                               // cât deasupra poalelor; cât de înalt poate fi aici
    float maruntis = 0.;
#ifndef LITE
    maruntis = step(.5, M.x) * (1. - step(3.5, fel) * step(fel, 4.5));
#endif
    if (sus > hmax * 1.02 + 2. + maruntis * 24. * uPx) continue;
    float xa = p.x - S.w, xl = xa / S.x;
    float acop = 0., e = 0., latura = 0.;
    vec3 col = mix(uMunti0, uMunti1, M.x) * Tn.rgb, lumi = vec3(0.);
    float spre = clamp((lx - p.x) / (uRes.x * .18), -1., 1.);
    if (abs(fel - 4.) < .5) {
      // insulele: între fund și vârf; vârful înverzit și luminat, dedesubt piatra întunecată; câte un felinar
      if (v.x < .4) continue;
      vec4 tI = muntiA(p.x, fi);
      float sV = insDec(tI.xy), sF = insDec(tI.zw);
      if (sF > sV) continue;                                                // aici nu e insulă
      vec2 pI = (muntiB(p.x, fi).xy * 2. - 1.) * 16.;                       // panta vârfului și a fundului
      hmax = S.y;                                                          // în vale, insulele nu se turtesc: se răresc
      float eS = sV * hmax - sus, eJ = sus - sF * hmax;
      e = min(eS, eJ);
      acop = clamp(eS / (abs(pI.x) + 1.) + .5, 0., 1.) * clamp(eJ / (abs(pI.y) + 1.) + .5, 0., 1.) * M.z * smoothstep(.4, .7, v.x);
      float rel = clamp((sus - sF * hmax) / max((sV - sF) * hmax, 1.), 0., 1.);
      col *= mix(.5, 1.12, smoothstep(.55, .95, rel)) * (1. + .1 * (fbm(vec2(xl * 14., sus / S.x * 14.), 3.) - .5));
      col = mix(col, col * vec3(.85, 1.3, .9) * 1.15, smoothstep(.84, .97, rel) * .65);
      // mijlocul insulei și felinarul, din celula ei (ca în insula())
      float xx = xl + M.y, cI = floor(xx * 1.5), r1 = h11(cI * 1.37), mI = (cI + .5 + .24 * (h11(cI * 2.17 + 3.) - .5)) / 1.5;
      latura = clamp((xx - mI) * spre * 6., -1., 1.) * .3;
      float fx = (xx - mI) * S.x, fy = sus - sV * hmax - 3. * uPx;
      lumi += vec3(1., .82, .5) * exp(-(fx * fx + fy * fy) / (uPx * uPx * 1.4)) * step(.62, r1) * (.75 + .25 * sin(uTimp * 3. + r1 * 50.));
    } else {
      // creasta, din linia de înălțimi a stratului
      bool cr_ = abs(fel - 2.) < .5, or_ = abs(fel - 3.) < .5;
      vec4 tA = muntiA(p.x, fi);
      vec3 pante = (muntiB(p.x, fi).xyz * 2. - 1.) * vec3(16., 4., 4.);
      e = dec16(tA.xy) * S.y - sus;
      acop = clamp(e / (abs(pante.x) + 1.) + .5, 0., 1.) * M.z;
#ifndef LITE
      // mărunțișuri pe crestele depărtate: catarge cu bec roșu, cupole cu fanta luminată, vapoare cu luminile aprinse
      if (maruntis > .5) {
        float gc = floor(xl * 5. + M.y * 5.), gh = h11(gc * 7.13 + 1.);
        if (gh > (abs(fel - 5.) < .5 ? .8 : .9)) {
          float gx = (gc + .5) / 5. - M.y;
          float dx = xa - gx * S.x, hM = (7. + 9. * h11(gc + 3.)) * uPx * (1.5 - M.x);
          if (abs(fel - 5.) < .5) {
            float mers = gx * S.x + sin(uTimp * .03 + gh * 9.) * S.x * .06, dv = xa - mers, up = sus;
            float cor = clamp(.5 - max(abs(dv) - 6. * uPx + up * .6, max(-up, up - 2.4 * uPx)) / uPx, 0., 1.);
            cor = max(cor, clamp(.5 - max(abs(dv + uPx) - 2.2 * uPx, max(-up, up - 4. * uPx)) / uPx, 0., 1.));
            acop = max(acop, cor * M.z);
            for (int j = 0; j < 3; j++) { float lxj = (float(j) - 1.) * 2.6 * uPx; lumi += vec3(1., .85, .55) * exp(-((dv - lxj) * (dv - lxj) + (up - 3. * uPx) * (up - 3. * uPx)) / (uPx * uPx * .7)) * .7; }
          } else {
            float up = sus - dec16(muntiA(gx * S.x + S.w, fi).xy) * S.y;
            if (cr_) {
              float rd = hM * .42, dd = length(vec2(dx, up)) - rd;
              acop = max(acop, clamp(.5 - dd / uPx, 0., 1.) * step(-uPx, up) * M.z);
              lumi += vec3(1., .85, .5) * exp(-(dx * dx + (up - rd * .55) * (up - rd * .55)) / (uPx * uPx * .9)) * .9;
            } else {
              acop = max(acop, clamp(uPx * .45 - abs(dx) + .5, 0., 1.) * step(-uPx, up) * step(up, hM) * M.z);
              float bl = step(.4, fract(uTimp * .7 + gh * 9.));
              lumi += vec3(1., .2, .15) * exp(-(dx * dx + (up - hM) * (up - hM)) / (uPx * uPx * 1.1)) * (.3 + .7 * bl) * 1.3;
            }
          }
        }
      }
#endif
      if (acop <= 0. && dot(lumi, lumi) < 1e-6) continue;
      // panta crestei, netezită pe o fereastră care crește cu adâncimea (la cristale și la clădiri, îngustă: fețe drepte)
      float fwp = max(e, 0.) * .9 / uPx;
      float panta = cr_ || or_ ? pante.x : mix(mix(pante.x, pante.y, smoothstep(0., 18., fwp)), pante.z, smoothstep(18., 62., fwp));
      latura = clamp(-panta * spre * 1.5, -1., 1.);
      float adanc = clamp(e / (S.y * .7 + 1.), 0., 1.);
      if (cr_) {
        // cristalele: două fețe, una spre lumină, alta în umbră, despărțite de muchia din mijloc (aprinsă);
        // o lumină slabă, dinăuntru, sub vârfuri, și una mai tare la poale
        float mp = (dec16(tA.zw) * 2. - 1.) * 64. * uPx;              // muchia din mijlocul prismei, în puncte
        float lumF = clamp(.5 + .5 * sign(mp) * sign(lx - p.x + 1e-3) * 1.6, 0., 1.);
        col *= (.78 + .55 * lumF) * (1.1 - .3 * adanc);
        col += Tn.rgb * mix(uLinii, vec3(1.), .4) * (exp(-max(e, 0.) / (S.y * .08 + 1.)) * .2 + exp(-abs(mp) / (1.1 * uPx)) * .22 * smoothstep(0., 6. * uPx, e)) * (1. - M.x * .5);
        col += Tn.rgb * uLinii * exp(-max(sus, 0.) / (S.y * .25 + 1.)) * .1;
      } else if (or_) {
        // orașul în ruine: întunecat, cu ferestre rare, aprinse
        col *= (.92 - .18 * adanc) * (1. + .1 * sign(latura));
        vec2 fc = vec2(xl * 52., sus / S.x * 52.), fi = floor(fc), ff = fract(fc);
        float on = step(.986, h21(fi + floor(M.y * 7.))) * step(.3, ff.x) * step(ff.x, .7) * step(.3, ff.y) * step(ff.y, .7);
        lumi += vec3(1., .78, .45) * on * step(1.5 * uPx, e) * smoothstep(.55, .25, 52. / S.x) * (.55 + .45 * sin(uTimp * 1.7 + h21(fi) * 40.));
      } else {
        col *= (1. + .2 * latura * (1. - adanc * .55)) * (1.06 - .2 * adanc);
        col *= 1. + .07 * (fbm(vec2(xl * 11., sus / S.x * 11.) + M.y, 3.) - .5);   // piatra: o granulație abia văzută
        if (fel > 5.5) col *= 1. + .06 * sin(xl * 90. + sus / S.x * 40. + 3. * fbm(vec2(xl * 6., sus / S.x * 6.), 2.)) * smoothstep(.6, .2, 90. / S.x);
        // zăpada: căciuli pe vârfurile înalte și ascuțite, cu marginea de jos ruptă
        if (fel < .5) {
          float alt = sus / (hmax + 1.);
          float zap = smoothstep(.56, .66, alt + .09 * (vn2(vec2(xl * 27., sus / S.x * 27.)) - .5)) * smoothstep(.45, .12, e / (hmax + 1.)) * smoothstep(.15, .35, M.x);
          col = mix(col, mix(vec3(.62, .66, .9), lumC * 1.1 + .1, .45) * (.62 + .38 * max(latura, 0.)) * (1. - .5 * uNoapte), zap * .55);
        }
      }
    }
    // aerul: departe, munții iau culoarea orizontului; jos, la poale, ceața; frontul ținutului nou, o ceață care trece
    col = mix(col, uCeataM.rgb, .1 + .62 * M.x * M.x);
    col = mix(col, uCeataM.rgb, exp(-max(sus, 0.) / (S.y * .2 + 1.)) * (.22 + .4 * M.x));
    col = mix(col, mix(uCeataM.rgb, uLinii, .2) * 1.15, Tn.a);
    // lumina de contur: numai pe coastele dinspre lumină, subțire
    float muchie = exp(-e * e / (uPx * uPx * .9)) * max(latura, 0.) * (1. - M.x * .6);
    col += mix(lumC, uLinii, .3) * muchie * .45;
    aprins += (1. - ma) * lumi * (1. - Tn.a) * (1. - .5 * M.x * M.x);
    mc += (1. - ma) * acop * col; ma += (1. - ma) * acop;
    if (ma > .996) break;
  }
  if (!lumea) { mc += (1. - ma) * lw.rgb; ma += (1. - ma) * lw.a; }
  vec3 c = mc + aprins;
  // linia orizontului, aprinsă, numai unde nu sunt munți
  float dh = p.y - uMarg;
  c += mix(uLinii, vec3(1.), .55) * (exp(-dh * dh / (1.4 * uPx * uPx)) * .75 + exp(-abs(dh) / (10. * uPx)) * .2) * exp(-pow(p.x / (uRes.x * .52), 2.)) * (1. - ma) * uGrila.z;
  // lumina farului, peste tot (în spatele verbului, mai stinsă)
  vec2 L0 = (p - uLinis.xy) / uLinis.zw;
  c += farL * (1. - maF) * (1. - .6 * exp(-dot(L0, L0)));
  gl_FragColor = vec4(c + granule() * step(1e-5, ma + c.r + c.g + c.b), ma);
}
`;

/* CE E APROAPE: poarta, pereții canionului, arcele de lumină. Se pune peste tot (culoarea e înmulțită cu acoperirea);
   se desenează numai când e ceva de desenat. */
export const APROAPE = `
void main() {
  vec2 p = punctul();
  float Z = podeaZ(p), Zp = Z < 1e5 ? Z : 1e6;
  vec4 o = vec4(0.);
  if (uArc.y > .002) o = poarta(p, Zp);
  if (uMom.x > 1.5 && uMom.x < 2.5) { vec4 pw = peretii(p, Zp); o = pw + (1. - pw.a) * o; }
  if (uMom.x > 2.5) o.rgb += inelele(p, Zp);
  gl_FragColor = vec4(o.rgb + granule() * step(1e-5, o.a + o.r + o.g + o.b), o.a);
}
`;

/* Cât se pregătește desenul cel mare: cerul în degrade, podeaua în ceață, linia orizontului. Apoi se stinge peste scena întreagă. */
export const SIMPLU = `
uniform float uAlfa;
void main() {
  vec2 p = punctul();
  float Z = podeaZ(p);
  vec3 c = Z < 1e5 ? mix(uJos1 * .55, cerul(0.), 1. - exp(-Z / uZceata)) : cerul(clamp(p.y / uSkyH, 0., 1.));
  float dh = p.y - uMarg;
  c += mix(uLinii, vec3(1.), .55) * (exp(-dh * dh / (1.4 * uPx * uPx)) * .75 + exp(-abs(dh) / (10. * uPx)) * .2) * exp(-pow(p.x / (uRes.x * .52), 2.)) * uGrila.z;
  gl_FragColor = vec4((c + granule()) * uAlfa, uAlfa);
}
`;

/* OBIECTELE de pe margine și reperele (joc-scena-obiecte.js): imagini dintr-un atlas, puse în perspectivă de motor,
   cu ceața depărtării și lumina din jur; peste ele, petele de lumină (felinare, becuri, cristale). Alfa e înmulțit în culoare.
   aP: punctul, în coordonatele scenei (față de punctul de fugă, y în sus, fără înclinarea camerei); aUV: în atlas (la petele
   de lumină: −1…1 față de mijloc); aK: ceața, felul (0 corp, 1 lumină), cât se vede, cât de luminat ori cât arde; aC: culoarea. */
export const OBIECT_V = `
attribute vec2 aP; attribute vec2 aUV; attribute vec4 aK; attribute vec3 aC;
uniform vec2 uRes, uVp; uniform float uRoll;
varying vec2 vUV, vP; varying vec4 vK; varying vec3 vC;
void main() {
  float cr = cos(uRoll), sr = sin(uRoll);
  vec2 r = vec2(cr * aP.x + sr * aP.y, -sr * aP.x + cr * aP.y) + uVp;
  gl_Position = vec4(r / uRes * 2. - 1., 0., 1.);
  vUV = aUV; vP = aP; vK = aK; vC = aC;
}`;
export const OBIECT_F = `
precision mediump float;
uniform sampler2D uAtlas;
uniform vec3 uAmb, uCeata;
uniform vec4 uLinis;                  // în spatele verbului, obiectele se întunecă (scrisul rămâne citeț)
varying vec2 vUV, vP; varying vec4 vK; varying vec3 vC;
void main() {
  vec2 L = (vP - uLinis.xy) / uLinis.zw; float linis = exp(-dot(L, L));
  if (vK.y > 1.5) {
    // desen care strălucește din sine (coada cometei, balena de lumină): se adună peste ce e dedesubt
    vec4 t = texture2D(uAtlas, vUV);
    gl_FragColor = vec4(t.rgb * vC * vK.w * vK.z * (1. - vK.x * .75) * (1. - .6 * linis), 0.);
    return;
  }
  if (vK.y > .5) {
    // pata de lumină: miezul, aura, o strălucire largă și slabă; prin ceață, mai stinsă
    float d = length(vUV) * 3., g = exp(-d * d * 6.) * .85 + exp(-d * d * .9) * .3 + exp(-d * 1.8) * .08;
    gl_FragColor = vec4(vC * g * vK.w * vK.z * (1. - vK.x * .75) * (1. - .6 * linis), 0.);
    return;
  }
  vec4 t = texture2D(uAtlas, vUV);
  vec3 c = t.rgb * uAmb * vC * vK.w;
  c = mix(c, uCeata * t.a, vK.x) * (1. - .5 * linis);
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  gl_FragColor = vec4(c + (g - .5) / 255. * t.a, t.a) * vK.z;
}`;
