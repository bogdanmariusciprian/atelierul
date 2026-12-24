// =========================================================
// TRUPURILE mascotelor: scheletul, degetele și piesele din care e făcut fiecare.
//
// SCHELETUL primește poziția ca numere (unde e fiecare mână, cât e aplecat trunchiul) și găsește singur
// coatele și genunchii. Mâna se spune prin loc, încotro arată degetele și încotro e palma; fiecare deget
// se strânge separat. De aceea un gest înseamnă câteva numere, nu un desen.
//
// UNITĂȚI: mascota are 2 înălțime, tălpile la 0, privește spre +z. 0 = în stânga ecranului, 1 = în dreapta.
// =========================================================
import { F, plasa, sfera, inelar, suvite, fire, grila, rot3, cuAdancituri, culoare, muta, scara, rotX, rotY, rotZ, axe, inmulteste, punct, directie, aduna, intre, ori, cruce, unu } from "./joc-mascota-corp.js";

const prins = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

export const MASURI = {
  verb: { mij: 1.0, bazin: [0, 0.625, 0], gat: [0, 0.555, -0.012], cap: 0.335, capScara: 1.13, umar: [[-0.186, 0.478, -0.005], [0.186, 0.478, -0.005]], brat: [0.262, 0.245], raza: [0.053, 0.043], cute: [0.03, 30],
    sold: [[-0.088, -0.03, 0.005], [0.088, -0.03, 0.005]], picior: [0.262, 0.258], razaP: [0.078, 0.05], talpa: 0.095, palma: 0.066, deget: [0.098, 0.0235], privire: 1.53 },
  flash: { mij: 1.08, bazin: [0, 0.74, 0], gat: [0, 0.34, 0], cap: 0.42, capScara: 1, umar: [[-0.5, 0.3, 0.02], [0.5, 0.52, 0.02]], brat: [0.31, 0.3], raza: [0.052, 0.05], cute: [0, 0],
    sold: [[-0.15, -0.06, 0.07], [0.15, 0.0, 0.07]], picior: [0.33, 0.32], razaP: [0.056, 0.054], talpa: 0.11, palma: 0.125, deget: [0.165, 0.053], privire: 1.56 },
};

// ---------- scheletul ----------

/** Articulația dinaintea capătului: de la A la B, cu două oase, îndoită spre `spre`. */
function cot(A, B, [l1, l2], spre) {
  const d = aduna(B, A, -1), lung = Math.hypot(...d) || 1e-4, u = [d[0] / lung, d[1] / lung, d[2] / lung];
  // Aproape de capăt, brațul nu se îndreaptă dintr-odată, ca o pocnitură: în ultimele cinci sutimi ale lungimii, oasele se
  // îndreaptă tot mai încet (ca în Spine), iar ce lipsește până la țintă se ia întinzându-le pe amândouă, la fel.
  const L = l1 + l2, m = L * 0.05, moale = lung > L - m ? L - m + m * (1 - Math.exp(-(lung - (L - m)) / m)) : lung, k = lung / moale;
  const a = (moale * moale + l1 * l1 - l2 * l2) / (2 * moale), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = aduna(spre, u, -ori(spre, u));
  p = Math.hypot(...p) < 1e-3 ? [0, 0, 1] : unu(p);
  return { C: aduna(aduna(A, u, a * k), p, h * k), n: unu(cruce(u, p)) };
}
const tub = (A, C, B, n, raze, k = 1) => [A, intre(A, C, k), intre(B, C, k), B, n, raze];

export function schelet(cine, p) {
  const m = MASURI[cine], sq = 1 + p.sq, lat = 1 / Math.sqrt(sq);
  // Pivotul mobil: `pv` mută punctul în jurul căruia se apleacă ori cade tot trupul, de la mijloc (0) până în tălpi (1),
  // ca să se clatine sprijinit pe glezne, ca un om, nu în jurul buricului. Întoarcerea pe loc (ry) nu se schimbă.
  const piv = m.mij * (1 - prins(p.pv || 0)), R = inmulteste(muta(p.x, p.y, p.z), muta(0, piv, 0), rotY(p.ry), rotX(p.rx), rotZ(p.rz), muta(0, -piv, 0), scara(lat, sq, lat));
  const B = inmulteste(R, muta(...m.bazin), rotZ(p.bz), rotY(p.ty * 0.35));
  const T = inmulteste(B, rotY(p.ty * 0.65), rotX(p.tx), rotZ(p.tz));
  const K = inmulteste(T, muta(m.gat[0], m.gat[1], m.gat[2] + p.cz), rotY(p.cy), rotX(p.cp), rotZ(p.cr));
  const s = { m, R, B, T, K, H: inmulteste(K, muta(0, m.cap, 0), scara(m.capScara)), cap: punct(K, [0, m.cap, 0]), brate: [], picioare: [], maini: [] };
  const sol = inmulteste(muta(p.x, 0, p.z), rotY(p.ry));
  for (let i = 0; i < 2; i++) {
    const sg = i ? 1 : -1, U = m.umar[i], q = (n) => p[n + i];
    const S = punct(T, [U[0] - sg * Math.max(0, q("us")) * 0.02, U[1] + q("us") * 0.075, U[2] + q("uf") * 0.06]);
    const H = punct(T, [q("mx"), q("my"), q("mz")]), Y = unu(directie(T, [q("dx"), q("dy"), q("dz")]));
    let Z = directie(T, [q("nx"), q("ny"), q("nz")]); Z = aduna(Z, Y, -ori(Z, Y)); Z = Math.hypot(...Z) < 1e-3 ? [0, 0, 1] : unu(Z);
    const X = cruce(Y, Z), deget = [X[0] * -sg, X[1] * -sg, X[2] * -sg], pa = m.palma, W = aduna(H, Y, -pa * 0.95);
    const c = q("co"), E = cot(S, W, m.brat, directie(T, [sg * (0.6 + 0.8 * c), -0.75 + 1.1 * c, -0.35 - 0.2 * c]));
    s.brate.push({ t: tub(S, E.C, W, E.n, [m.raza[0], m.raza[1], m.cute[0], m.cute[1]], 1.02), cot: E.C });
    s.maini.push(mana(m, H, X, Y, Z, deget, W, [q("g0"), q("g1"), q("g2"), q("gp"), q("gs")]));
    // piciorul: pe podea, ori atârnat când zboară
    const a = prins(p.aer), L = punct(B, m.sold[i]), lung = m.picior[0] + m.picior[1];
    const jos = punct(sol, [q("px"), m.talpa + q("py"), q("pz")]), aerian = punct(B, [m.sold[i][0] * 1.1 + q("px") * 0.35, m.sold[i][1] - lung * 0.94 + q("py"), m.sold[i][2] + q("pz")]);
    let G = intre(jos, aerian, a), b = a;
    // Foot locking cât sare o mascotă care stă pe podea (`lipit`, cât de liberă e talpa să plece din locul ei de pe podea): talpa
    // nu coboară sub locul ei de pe podea (la un salt mic, piciorul de sub șoldul mai jos ar atârna până dedesubt), iar cât e încă
    // lângă el nu alunecă și nu se întoarce: spre locul și întoarcerea din aer pornește abia după jumătate de centimetru și e
    // liberă de la 3,5 cm. Așa se desprinde și aterizează pe loc.
    if (p.lipit != null && a > 0) {
      const e = Math.max(0, G[1] - jos[1]);
      b = a * Math.min(p.lipit, prins((e - 0.005) / 0.03)); G = [jos[0] + (aerian[0] - jos[0]) * b, jos[1] + e, jos[2] + (aerian[2] - jos[2]) * b];
    }
    const K2 = cot(L, G, m.picior, directie(B, [sg * 0.35, 0.1, 1]));
    const Oj = inmulteste(sol, rotY(sg * q("pe")), rotX(q("pt"))), Oa = inmulteste(B, rotY(sg * q("pe")), rotX(q("pt")));
    const oy = unu(intre([Oj[4], Oj[5], Oj[6]], [Oa[4], Oa[5], Oa[6]], b)), oz0 = intre([Oj[8], Oj[9], Oj[10]], [Oa[8], Oa[9], Oa[10]], b), ox = unu(cruce(oy, oz0));
    s.picioare.push({ t: tub(L, K2.C, G, K2.n, [m.razaP[0], m.razaP[1], m.cute[0], m.cute[1] * 0.7], 1), M: axe(ox, oy, cruce(ox, oy), G) });
  }
  return s;
}

/** Mâna: palma și patru degete. Fiecare se îndoaie din trei încheieturi; `g`: arătător, mijlociu, inelar, degetul mare, răsfirate. */
function mana(m, H, X, Y, Z, spreMare, W, [g0, g1, g2, gp, gs]) {
  const a = m.palma, [lf, rf] = m.deget, degete = [];
  const un = (baza, lung, strans, rasf) => {
    const Ys = unu(aduna(Y, spreMare, rasf)), dir = (u) => aduna([Ys[0] * Math.cos(u), Ys[1] * Math.cos(u), Ys[2] * Math.cos(u)], Z, Math.sin(u)), n = cruce(Ys, Z);
    const P1 = aduna(baza, dir(strans * 1.35), lung * 0.42), P2 = aduna(P1, dir(strans * 2.9), lung * 0.36), P3 = aduna(P2, dir(strans * 4.1), lung * 0.24);
    degete.push([baza, P1, P2, P3, n, [rf * 1.06, rf * 0.92, 0, 0]]);
  };
  const b = (x, y, z) => aduna(aduna(aduna(H, spreMare, x * a), Y, y * a), Z, z * a);
  un(b(0.6, 0.55, 0.05), lf, g0, 0.1 + gs * 0.36); un(b(0.02, 0.72, 0), lf * 1.08, g1, 0.0); un(b(-0.55, 0.55, 0.05), lf * 0.94, g2, -0.1 - gs * 0.36);
  // degetul mare: strâns peste palmă (−1), lângă ea (0), întins (1)
  const inch = prins(-gp), des = prins(gp), d = unu(aduna(aduna(aduna([0, 0, 0], spreMare, 0.82 * (1 - inch) + 0.5 * des - 0.5 * inch), Y, 0.72 * (1 - des) * (1 - inch * 0.6) + 0.06), Z, 0.16 + 0.95 * inch - 0.1 * des));
  const A = b(0.72, -0.28, 0.12), P1 = aduna(A, d, lf * 0.42), d2 = unu(aduna(d, Y, 0.35 * (1 - des) - 0.35 * des * 0)), P2 = aduna(P1, d2, lf * 0.3), P3 = aduna(P2, d2, lf * 0.22);
  degete.push([A, P1, P2, P3, unu(cruce(d, aduna(Z, X, 0.1))), [rf * 1.2, rf * 1.02, 0, 0]]);
  return { H, W, X, Y, Z, M: axe(X, Y, Z, H), Mi: axe(X, Y, Z, W), degete, varf: degete[0][3] };
}

// ---------- formele, făcute o singură dată ----------

const facute = {};
const forma = (nume) => (facute[nume] ||= FORME[nume]());
/** Formele venite gata făcute de la ajutor (joc-mascota-forme.js). */
export const primeste = (nume, f) => void (facute[nume] ||= f);
export const areForma = (nume) => !!facute[nume];
const CASCA = [0.372, 0.395, 0.368], LOC = [0, 0.015, -0.012]; // casca: jumătățile și mijlocul
const GAURA = [0.292, 0.292, 0.0, 2.5]; // deschiderea ei: jumătățile, centrul, cât e de pătrată
const CRANIU = [0.222, 0.222, 0.24], LOCC = [0, 0.062, -0.012];
const craniu = (x, y, z, g = 0) => F.elipsoid(x, y - LOCC[1], z - LOCC[2], CRANIU[0] + g, CRANIU[1] + g, CRANIU[2] + g);
/** Un loc pe cap: `a` cât spre dreapta, `s` cât în sus (0 fruntea, 1,57 creștetul), `l` cât deasupra pielii. */
const peCap = (a, s, l = 0) => [Math.sin(a) * Math.cos(s) * (CRANIU[0] + l), LOCC[1] + Math.sin(s) * (CRANIU[1] + l), LOCC[2] + Math.cos(a) * Math.cos(s) * (CRANIU[2] + l)];
const suv = (a, b, c, d, lat, gros) => [peCap(...a), peCap(...b), peCap(...c), peCap(...d), lat, gros];
const afara = (p) => unu(aduna(p, LOCC, -1));
// Cărarea e în stânga ecranului: bretonul trece peste frunte spre dreapta, cu vârfurile inegale.
const SUVITE = [
  suv([-0.9, 1.15, 0.0], [-0.95, 0.9, 0.04], [-1.05, 0.55, 0.035], [-1.14, 0.05, 0.012], 0.05), suv([-0.6, 1.25, 0.0], [-0.66, 0.95, 0.05], [-0.86, 0.7, 0.05], [-0.99, 0.2, 0.016], 0.052), suv([-0.4, 1.3, 0.01], [-0.42, 1.0, 0.06], [-0.6, 0.74, 0.055], [-0.8, 0.31, 0.02], 0.05),
  suv([0.9, 1.2, 0.0], [1.0, 0.95, 0.05], [1.2, 0.6, 0.04], [1.24, 0.0, 0.012], 0.052), suv([0.5, 1.28, 0.01], [0.62, 1.05, 0.065], [0.95, 0.74, 0.055], [1.1, 0.17, 0.018], 0.054), suv([0.2, 1.32, 0.01], [0.3, 1.08, 0.075], [0.7, 0.8, 0.065], [0.93, 0.27, 0.02], 0.056),
  suv([0.0, 1.33, 0.01], [0.0, 1.08, 0.08], [0.42, 0.8, 0.07], [0.71, 0.31, 0.022], 0.057), suv([-0.2, 1.33, 0.01], [-0.26, 1.05, 0.08], [0.12, 0.78, 0.075], [0.46, 0.28, 0.024], 0.057), suv([-0.35, 1.3, 0.01], [-0.46, 1.0, 0.075], [-0.14, 0.74, 0.075], [0.2, 0.33, 0.026], 0.054),
  suv([-0.42, 1.25, 0.01], [-0.6, 0.95, 0.065], [-0.42, 0.68, 0.065], [-0.08, 0.36, 0.026], 0.046),
  suv([1.35, 0.8, 0.0], [1.42, 0.5, 0.022], [1.4, 0.1, 0.016], [1.28, -0.22, 0.004], 0.03, 0.45), suv([-1.35, 0.8, 0.0], [-1.42, 0.5, 0.022], [-1.4, 0.1, 0.016], [-1.28, -0.22, 0.004], 0.03, 0.45), // perciunii
];
const SUVITE_ROZ = [suv([-0.12, 1.33, 0.02], [-0.16, 1.06, 0.098], [0.26, 0.8, 0.09], [0.6, 0.23, 0.028], 0.03, 0.6), suv([0.34, 1.3, 0.02], [0.46, 1.06, 0.084], [0.84, 0.77, 0.072], [1.02, 0.22, 0.022], 0.022, 0.6)];
/* Între două șuvițe vecine ale bretonului, încă una, mai subțire, puțin deasupra lor, cu vârful mutat: părul nu mai pare făcut din câteva bucăți. */
function printre(lista) {
  const s = [...lista].sort((p, q) => p[0][0] - q[0][0]), r = [];
  for (let k = 1; k < s.length; k++) {
    const [p, q] = [s[k - 1], s[k]], pt = (i, sus) => { const m = intre(p[i], q[i], 0.5); return aduna(m, afara(m), sus); };
    const D = aduna(pt(3, 0.004), unu(aduna(pt(3, 0), pt(2, 0), -1)), ((k % 3) - 1) * 0.014);
    r.push([pt(0, 0.003), pt(1, 0.008), pt(2, 0.009), D, (p[4] + q[4]) * 0.3, 0.6]);
  }
  return r;
}
const PRINTRE = printre(SUVITE.slice(0, 10));
/* Două șuvițe care se clatină după cap: una peste frunte, una spre stânga. Punctele, apoi grosimea. */
const SUVITE_VII = [[[peCap(-0.34, 1.02, 0.05), peCap(-0.56, 0.86, 0.062), peCap(-0.5, 0.5, 0.05), peCap(-0.17, 0.19, 0.03)], 0.031], [[peCap(-0.42, 1.05, 0.045), peCap(-0.62, 0.9, 0.058), peCap(-0.76, 0.55, 0.045), peCap(-0.6, 0.24, 0.026)], 0.028]];
const FRUNTEA = [0.208, 0.37, -0.16, 2.6]; // unde nu e păr: deschiderea feței
const supra = (u, a, b, p) => 1 / (Math.abs(Math.cos(u) / a) ** p + Math.abs(Math.sin(u) / b) ** p) ** (1 / p);

/* Capul, prin distanță: craniul, falca, bărbia, pomeții, urechile, ochii bombați sub arcade, nasul, gâtul. */
function capul(x, y, z) {
  let d = F.topit(craniu(x, y, z), F.elipsoid(x, y + 0.09, z - 0.042, 0.172, 0.166, 0.164), 0.13); // craniul și falca
  d = F.topit(d, Math.hypot(x * 0.86, y + 0.212, z - 0.12) - 0.05, 0.08); // bărbia
  for (const q of [-1, 1]) d = F.topit(F.topit(d, Math.hypot(x - q * 0.122, y + 0.045, z - 0.122) - 0.082, 0.07), F.elipsoid(x - q * 0.222, y + 0.012, z + 0.005, 0.024, 0.056, 0.04), 0.02); // pomeții, urechile
  for (const q of [-1, 1]) {
    const ex = x - q * OCHI.x, ey = y - OCHI.y, ez = z - OCHI.z;
    if (ex * ex + ey * ey + ez * ez > 0.053) continue; // mai departe de 23 de sutimi, ochiul nu schimbă nimic (și capul se face mai repede)
    d = F.topit(d, F.elipsoid(x - q * 0.098, y - 0.074, z - OCHI.arcada, 0.074, 0.021, 0.032), 0.03); // arcada de deasupra ochiului
    d = F.scos(d, F.elipsoid(ex, ey, ez, OCHI.r[0] * 1.06, OCHI.r[1] * 1.06, OCHI.r[2] * 1.06), 0.03); // orbita, rotunjită: pleoapele îi acoperă marginea
    // Sub ochi, obrazul urcă până la pleoapa de jos: din ea se vede doar marginea, ca la un ochi adevărat, nu o pungă.
    d = F.topit(d, -F.topit(-F.elipsoid(ex, ey, ez, OCHI.r[0] * 1.075, OCHI.r[1] * 1.075, OCHI.r[2] * 1.075), -(ey * OBRAZ[0] + (ez / OCHI.r[2]) * OBRAZ[1] * OCHI.r[1]), 0.008), 0.012); // marginea lui, rotunjită
  }
  if (x * x + (y + 0.02) ** 2 + (z - 0.23) ** 2 < 0.017) { // nasul, numai lângă el
    d = F.topit(d, F.bob(x, y, z, [0, 0.036, 0.207], [0, -0.058, 0.252], 0.013, 0.021), 0.024); // de la rădăcină, dintre ochi
    d = F.topit(d, Math.hypot(x, y + 0.066, z - 0.246) - 0.024, 0.014); // vârful
    for (const q of [-1, 1]) d = F.topit(d, Math.hypot(x - q * 0.028, y + 0.08, z - 0.226) - 0.017, 0.013); // aripile
  }
  return F.topit(d, F.bob(x, y, z, [0, -0.14, -0.03], [0, -0.36, -0.035], 0.088), 0.05); // gâtul
}
/* Ochii: mijlocul globului (x, y, z) și razele lui; pleoapele, cât de departe de glob sunt (înăuntru, afară), în raze de glob; arcada. */
const OCHI = { x: 0.101, y: 0.0114, z: 0.158, r: [0.084, 0.072, 0.048], sus: [1.06, 1.14], jos: [1.04, 1.06], arcada: 0.199, obraz: 50 };
const RAD = Math.PI / 180;
const OBRAZ = [Math.cos(OCHI.obraz * RAD), Math.sin(OCHI.obraz * RAD)]; // unde se oprește obrazul sub ochi
/* Pentru umbrirea adânciturilor: capul cu ochii în orbite, ca orbita să nu pară o groapă goală în jurul lor. */
/* Șuvițele, ca niște tuburi, numai pentru umbra lor moale pe frunte și pe tâmple (vezi umbraParului). */
const BRETON = [...SUVITE.map((s) => [...s.slice(0, 4), s[4] * 0.84]), ...PRINTRE, ...SUVITE_ROZ].map(([A, B, C, D, lat]) => {
  const la = (t) => { const u = 1 - t; return [0, 1, 2].map((k) => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };
  const p = Array.from({ length: 7 }, (_, i) => la(i / 6)), r = p.map((_, i) => lat * 0.5 * (1 - (0.55 * i) / 6)), s = new Float64Array(54);
  for (let i = 0; i < 6; i++) { // fiecare bucată: începutul, drumul până la capăt, lungimea lui la pătrat, cele două raze
    const [a, b] = [p[i], p[i + 1]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    s.set([...a, ...u, u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1, r[i], r[i + 1]], i * 9);
  }
  return { s, min: [0, 1, 2].map((k) => Math.min(...p.map((q) => q[k])) - lat * 0.5), max: [0, 1, 2].map((k) => Math.max(...p.map((q) => q[k])) + lat * 0.5) };
});
/** Cât de departe e cea mai apropiată șuviță (cel mult `lim`). */
function langaPar(x, y, z, lim = 1) {
  let d = lim;
  for (const { s, min, max } of BRETON) {
    if (x < min[0] - d || y < min[1] - d || z < min[2] - d || x > max[0] + d || y > max[1] + d || z > max[2] + d) continue;
    for (let i = 0; i < 54; i += 9) {
      const vx = x - s[i], vy = y - s[i + 1], vz = z - s[i + 2], t = Math.max(0, Math.min(1, (vx * s[i + 3] + vy * s[i + 4] + vz * s[i + 5]) / s[i + 6]));
      const ex = vx - s[i + 3] * t, ey = vy - s[i + 4] * t, ez = vz - s[i + 5] * t, q = Math.sqrt(ex * ex + ey * ey + ez * ez) - (s[i + 7] * (1 - t) + s[i + 8] * t);
      if (q < d) d = q;
    }
  }
  return d;
}
/** Umbra moale a părului pe piele: din fiecare punct, privind în afară, cât de aproape sunt șuvițele. Se păstrează, ca adânciturile, în lungimea normalei. */
function umbraParului(m) {
  const { P, N } = m, lo = [0, 1, 2].map((k) => Math.min(...BRETON.map((s) => s.min[k])) - 0.02), hi = [0, 1, 2].map((k) => Math.max(...BRETON.map((s) => s.max[k])) + 0.02);
  for (let i = 0; i < P.length; i += 3) {
    if ([0, 1, 2].some((k) => P[i + k] < lo[k] || P[i + k] > hi[k])) continue; // departe de păr
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1, n = [N[i] / l, N[i + 1] / l, N[i + 2] / l];
    let ocl = 0, w = 1, s = 0;
    for (let k = 1; k <= 6; k++) { const h = 0.016 * k, d = langaPar(P[i] + n[0] * h, P[i + 1] + n[1] * h, P[i + 2] + n[2] * h, h); ocl += (w * Math.max(0, h - d)) / h; s += w; w *= 0.8; }
    const a = 1 - 0.45 * Math.min(1, (ocl / s) * 1.6);
    N[i] *= a; N[i + 1] *= a; N[i + 2] *= a;
  }
  return m;
}
const capulCuOchi = (x, y, z) => Math.min(capul(x, y, z), ...[-1, 1].map((q) => F.elipsoid(x - q * OCHI.x, y - OCHI.y, z - OCHI.z, OCHI.r[0], OCHI.r[1], OCHI.r[2])));
/** Un arc de cerc pe marginea unei pleoape (raza r, de la unghiul a la b, în planul ei), ca patru puncte de curbă. */
const arcul = (r, a, b) => { const h = (4 / 3) * Math.tan((b - a) / 4) * r, p = (l) => [r * Math.sin(l), 0, r * Math.cos(l)], d = (l) => [Math.cos(l), 0, -Math.sin(l)]; return [p(a), aduna(p(a), d(a), h), aduna(p(b), d(b), -h), p(b)]; };

/** O pleoapă: o coajă groasă în jurul globului (raza 1), de la margine (β = 0) peste ochi, până adânc în orbită; `semn` 1 = sus, −1 = jos.
 *  Secțiunea ei: fața dinafară, marginea rotunjită, fața dinăuntru (lipită de glob). */
function pleoapa([ri, re], semn) {
  const B = 150 * RAD, rm = (ri + re) / 2, g = (re - ri) / 2, L = 86 * RAD;
  const m = grila((s, v) => {
    const l = (v - 0.5) * 2 * L;
    let r, b;
    if (s < 0.4) { r = re; b = B * (1 - s / 0.4); }
    else if (s < 0.6) { const t = ((s - 0.4) / 0.2) * Math.PI; r = rm + g * Math.cos(t); b = -(g / rm) * 0.9 * Math.sin(t); }
    else { r = ri; b = (B * (s - 0.6)) / 0.4; }
    return [r * Math.sin(l), semn * r * Math.cos(l) * Math.sin(b), r * Math.cos(l) * Math.cos(b)];
  }, 40, 36);
  // umbrirea adânciturilor: departe de margine, pleoapa intră în orbită, ca pielea din jur
  for (let k = 0; k < m.P.length; k += 3) { const a = 1 - 0.06 * Math.min(1, Math.max(0, (Math.atan2(Math.abs(m.P[k + 1]), m.P[k + 2]) - 0.3) / 0.7)); m.N[k] *= a; m.N[k + 1] *= a; m.N[k + 2] *= a; }
  return m;
}
/* Unde e marginea fiecărei pleoape, în radiani deasupra mijlocului ochiului: [sus, jos]. Pleoapa de sus vine după privire. */
function marginile(f, i) {
  const ps = f[`ps${i}`], gy = prins(f.gy, -1, 1), jos = -40 + 28 * prins(f[`pi${i}`], 0, 1.1) + 6 * gy;
  let sus = ps <= 1 ? jos - 3 + (47 - jos + 3) * prins(ps) : 47 + (ps - 1) * 40;
  sus = Math.max(jos - 3, sus + 12 * gy * prins(ps));
  return [sus * RAD, jos * RAD];
}

const FORME = {
  pleoapaSus: () => pleoapa(OCHI.sus, 1),
  pleoapaJos: () => pleoapa(OCHI.jos, -1),
  capul: () => umbraParului(cuAdancituri(plasa(capul, [-0.27, -0.42, -0.28], [0.27, 0.31, 0.3], 64), capulCuOchi, 0.011, 9)),
  scalp: () => sfera(CRANIU[0] + 0.014, CRANIU[1] + 0.014, CRANIU[2] + 0.014, 48, LOCC),
  parul: () => suvite([...SUVITE.map(([a, b, c, d, lat, gros]) => [a, b, c, d, lat * 0.84, gros]), ...PRINTRE], afara),
  parulRoz: () => suvite(SUVITE_ROZ, afara),
  fire: () => fire([...SUVITE, ...PRINTRE], afara, 7, 11),
  fireRoz: () => fire(SUVITE_ROZ, afara, 6, 3),
  casca: () => sfera(...CASCA, 72, LOC),
  rama: () => inelar((u) => { // pe marginea deschiderii
    const q = supra(u, GAURA[0] + 0.006, GAURA[1] + 0.006, GAURA[3]), x = Math.cos(u) * q, y = GAURA[2] + Math.sin(u) * q;
    return [x, y, LOC[2] + (CASCA[2] + 0.001) * Math.sqrt(Math.max(0, 1 - (x / CASCA[0]) ** 2 - ((y - LOC[1]) / CASCA[1]) ** 2))];
  }, [0, 0, 1], 0.021, 0.024, 128, 16),
  sticla: () => sfera(CASCA[0] - 0.012, CASCA[1] - 0.013, CASCA[2] - 0.01, 64, LOC),
  ureche: () => plasa((x, y, z) => F.cutie(x, y, z, 0.03, 0.075, 0.07, 0.026), [-0.07, -0.11, -0.11], [0.07, 0.11, 0.11], 28),
  bila: () => sfera(1, 1, 1, 30),
  trunchi: () => plasa((x, y, z) => {
    let d = F.topit(F.elipsoid(x, y - 0.37, z + 0.005, 0.176, 0.17, 0.126), F.elipsoid(x, y - 0.17, z, 0.142, 0.2, 0.112), 0.1); // pieptul, talia
    d = F.topit(d, F.elipsoid(x, y + 0.012, z, 0.154, 0.105, 0.124), 0.08); // bazinul
    return F.topit(d, F.bob(x, y, z, [-0.145, 0.482, -0.005], [0.145, 0.482, -0.005], 0.05), 0.05); // umerii
  }, [-0.27, -0.16, -0.2], [0.27, 0.62, 0.2], 48),
  guler: () => inelar((u) => [Math.sin(u) * 0.166, 0, Math.cos(u) * 0.166], [0, 1, 0], 0.034),
  centura: () => inelar((u) => [Math.sin(u) * 0.15, 0, Math.cos(u) * 0.12], [0, 1, 0], 0.015, 0.028),
  catarama: () => plasa((x, y, z) => F.cutie(x, y, z, 0.042, 0.03, 0.016, 0.012), [-0.06, -0.05, -0.04], [0.06, 0.05, 0.04], 24),
  platosa: () => plasa((x, y, z) => { // placa de pe piept, cu umerii tăiați
    const c = F.contur(x, y, [[-0.122, 0.07], [-0.08, 0.095], [0.08, 0.095], [0.122, 0.07], [0.1, -0.045], [0.04, -0.09], [-0.04, -0.09], [-0.1, -0.045]]) - 0.014, f = Math.abs(F.elipsoid(x, y, z + 0.14, 0.19, 0.205, 0.163)) - 0.013;
    return F.topit(c, f, 0.001) < 0 ? -F.topit(-c, -f, 0.014) : -F.topit(-c, -f, 0.014);
  }, [-0.2, -0.15, -0.06], [0.2, 0.15, 0.08], 44),
  reactor: () => inelar((u) => [Math.cos(u) * 0.034, Math.sin(u) * 0.034, 0], [0, 0, 1], 0.0085, 0.0085, 48, 10),
  umarar: () => plasa((x, y, z) => Math.max(F.elipsoid(x, y, z, 0.07, 0.068, 0.074), -(y + 0.016)), [-0.12, -0.06, -0.12], [0.12, 0.12, 0.12], 30),
  rucsac: () => plasa((x, y, z) => F.topit(F.cutie(x, y, z, 0.155, 0.185, 0.06, 0.05), F.cutie(x, y + 0.01, z + 0.05, 0.11, 0.13, 0.05, 0.04), 0.03), [-0.21, -0.25, -0.16], [0.21, 0.25, 0.12], 44),
  duza: () => plasa((x, y, z) => Math.max(F.bob(x, y, z, [0, 0.045, 0], [0, -0.05, 0], 0.036, 0.058), -0.06 - y), [-0.09, -0.09, -0.09], [0.09, 0.1, 0.09], 26),
  palma: () => plasa((x, y, z) => F.topit(F.elipsoid(x, y, z, 0.92, 0.9, 0.56), F.elipsoid(x, y + 0.5, z, 0.62, 0.5, 0.5), 0.3), [-1.1, -1.3, -0.8], [1.1, 1.1, 0.8], 24),
  manseta: () => inelar((u) => [Math.sin(u) * 0.72, 0, Math.cos(u) * 0.72], [0, 1, 0], 0.34, 0.34, 36, 14),
  gheata: () => plasa((x, y, z) => Math.max(F.topit(F.bob(x, y, z, [0, 0.02, -0.02], [0, 0.13, -0.02], 0.12, 0.124), F.elipsoid(x, y + 0.025, z - 0.05, 0.125, 0.088, 0.18), 0.07), -0.082 - y), [-0.2, -0.14, -0.2], [0.2, 0.28, 0.28], 34),
  talpa: () => plasa((x, y, z) => F.topit(Math.max(F.elipsoid(x, y + 0.085, z - 0.045, 0.142, 0.07, 0.196), Math.abs(y + 0.086) - 0.028), 9, 0.01), [-0.2, -0.16, -0.2], [0.2, 0.0, 0.3], 34),
  adidas: () => plasa((x, y, z) => { // gheata astronautului: carâmb, limbă, vârf rotunjit
    let d = F.topit(F.bob(x, y, z, [0, -0.005, -0.012], [0, 0.12, -0.014], 0.064, 0.077), F.elipsoid(x, y + 0.03, z - 0.05, 0.066, 0.05, 0.128), 0.06);
    d = F.topit(d, F.bob(x, y, z, [0, 0.03, 0.045], [0, 0.11, 0.046], 0.03, 0.026), 0.02);
    return Math.max(d, -0.062 - y);
  }, [-0.11, -0.1, -0.13], [0.11, 0.24, 0.22], 34),
  branturi: () => plasa((x, y, z) => Math.max(F.elipsoid(x, y + 0.072, z - 0.045, 0.079, 0.075, 0.145), Math.abs(y + 0.074) - 0.02), [-0.11, -0.12, -0.13], [0.11, -0.02, 0.22], 36),
  fulger: () => { const c = [[-0.43, 2.0], [0.5, 2.0], [0.3, 1.37], [0.68, 1.37], [-0.22, 0.2], [0.02, 0.9], [-0.64, 0.9]].map(([x, y]) => [x * 0.93, 1.1 + (y - 1.1) * 0.955]);
    return plasa((x, y, z) => { const d = F.contur(x, y, c) - 0.05, t = 0.135, r = 0.12, a = Math.max(d + r, 0), b = Math.max(Math.abs(z) - t + r - 0.05 * Math.min(1, Math.max(0, -d) * 3), 0); return Math.min(Math.max(d + r, Math.abs(z) - t + r), 0) + Math.hypot(a, b) - r; }, [-0.8, 0.05, -0.28], [0.82, 2.15, 0.28], 84); },
};

/** Numele formelor unei mascote, ca să fie făcute din timp, câte una. */
export const FORMELE = {
  verb: ["capul", "pleoapaSus", "pleoapaJos", "scalp", "parul", "parulRoz", "fire", "fireRoz", "casca", "rama", "sticla", "ureche", "bila", "trunchi", "guler", "centura", "catarama", "platosa", "reactor", "umarar", "rucsac", "duza", "palma", "manseta", "adidas", "branturi"],
  flash: ["fulger", "bila", "palma", "manseta", "gheata", "talpa"],
};
export const pregateste = (nume) => forma(nume);

// ---------- astronautul ----------

const C = Object.fromEntries(Object.entries({
  alb: "#fbf8ff", albU: "#a893e2", roz: "#ff5c9e", rozU: "#a92a78", cyan: "#57e9ff", cyanU: "#2587c4", aur: "#ffd95a", aurU: "#d9822b", noapte: "#2a1158", noapteU: "#150733",
  piele: "#ffcfae", pieleU: "#cf7a6c", par: "#4a2a6b", parU: "#1b0c33", varfuri: "#ff4fa0", parFir: "#58327f", varfuriFir: "#ff6cb2", mov: "#6f4bdb", movU: "#352089",
  ochiAlb: "#fdfbff", ochiAlbU: "#bba8de", gene: "#2a1030", geneJos: "#b4606c", lacrima: "#c4eeff",
  galben: "#ffe14a", galbenU: "#f08a1d", crem: "#fff6bd", cerneala: "#1a1033", foc: "#ff3d7f", focU: "#a3124e", hartie: "#ffffff", hartieU: "#b9b0dd", violet: "#7a3fe0",
}).map(([k, v]) => [k, culoare(v)]));

/* Ecusoanele de pe brațe, pictate o singură dată (numai pe firul paginii: ajutorul care face formele n-are pânze). */
let ECUSOANE = null;
function ecusoane() {
  if (ECUSOANE) return ECUSOANE;
  const fa = (picteaza) => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.translate(64, 64); picteaza(g); return { canvas: c, loc: [0, 0, 1, 1], noua: true }; };
  const rama = (g, cul) => { g.lineWidth = 9; g.strokeStyle = cul; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.stroke(); };
  ECUSOANE = [
    fa((g) => { // steagul
      g.save(); g.beginPath(); g.arc(0, 0, 60, 0, 7); g.clip();
      [["#002b7f", -64], ["#fcd116", -21], ["#ce1126", 22]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x, -64, 43, 128); });
      g.restore(); rama(g, "#ffd95a");
    }),
    fa((g) => { // semnul misiunii: o planetă cu inel și o stea
      g.fillStyle = "#3a1d8a"; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fill();
      g.fillStyle = "#ffd95a"; g.beginPath(); g.arc(-4, 8, 22, 0, 7); g.fill();
      g.strokeStyle = "#ff5c9e"; g.lineWidth = 7; g.beginPath(); g.ellipse(-4, 8, 40, 11, -0.35, 0, 7); g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); for (let k = 0; k < 10; k++) { const u = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 6 : 15; g[k ? "lineTo" : "moveTo"](30 + Math.cos(u) * r, -30 + Math.sin(u) * r); } g.fill();
      rama(g, "#ff5c9e");
    }),
  ];
  return ECUSOANE;
}

/** Rucsacul cu motoare: prins sus, de umeri, ca să se legene puțin după trunchi (`r`: [înainte-înapoi, în lături]). */
export const rucsacul = (k, r = [0, 0]) => inmulteste(k.T, muta(0, 0.5, -0.155), rotX(r[0]), rotZ(r[1]), muta(0, -0.17, 0));
/** Gura unui motor (`q`: −1 stânga ecranului, 1 dreapta) și încotro ies flăcările. */
export const duza = (spate, q) => [punct(spate, [q * 0.21, -0.19, 0.01]), unu(directie(spate, [q * 0.1, -1, 0]))];

/** Desenează astronautul, un pilot de vreo 14 ani. `k`: scheletul, `f`: fața, `x`: {poza, antena, flacara, inima, t, rucsac}. */
export function astronaut(M, k, f, x) {
  const pune = (o) => M.deseneaza(o), H = k.H, moale = [26, 0.14, 0.5], luciu = [60, 0.45, 0.55];
  // spatele: rucsacul cu motoare
  const spate = rucsacul(k, x.rucsac);
  pune({ m: forma("rucsac"), M: spate, c: [C.mov, C.movU], luciu, det: [4, 0, 0, 0] });
  for (const q of [-1, 1]) { // motoarele, de-o parte și de alta, ca să se vadă flăcările
    pune({ m: forma("bila"), M: inmulteste(spate, muta(q * 0.2, -0.02, 0.01), rotZ(q * 0.08)), s: [0.052, 0.13, 0.056], c: [C.alb, C.albU], luciu });
    pune({ m: forma("duza"), M: inmulteste(spate, muta(q * 0.205, -0.14, 0.01), rotZ(q * 0.08)), c: [C.mov, C.movU], luciu });
  }
  // trunchiul
  pune({ m: forma("trunchi"), M: k.B, M1: k.T, W: [0.0, 0.3], c: [C.alb, C.albU], luciu: moale, umbrit: 0.35, det: [2, 0, 0, 0] });
  pune({ m: forma("centura"), M: inmulteste(k.B, muta(0, 0.075, 0)), c: [C.mov, C.movU], luciu, contur: 0 });
  pune({ m: forma("catarama"), M: inmulteste(k.B, muta(0, 0.075, 0.13)), c: [C.cyan, C.cyanU], luciu, contur: 0.5 });
  pune({ m: forma("platosa"), M: inmulteste(k.T, muta(0, 0.385, 0.1)), c: [C.mov, C.movU], luciu, contur: 0.6, umbrit: 0.2 });
  const puls = inmulteste(k.T, muta(0, 0.39, 0.136), rotX(-0.08)), bataie = intre(C.cyan, C.roz, x.emotie);
  pune({ m: forma("reactor"), M: puls, c: [bataie, bataie], lumina: 0.75, contur: 0 });
  pune({ m: forma("bila"), M: puls, s: [0.021 * x.inima, 0.021 * x.inima, 0.01], c: [C.hartie, bataie], lumina: 0.55, contur: 0 });
  // picioarele
  k.picioare.forEach((p, i) => {
    pune({ t: p.t, c: [C.alb, C.albU], luciu: moale, det: [1, 0.5, 0, 0] });
    const [A, G1, , B] = p.t, g = aduna(G1, unu(aduna(aduna(G1, A, -0.5), B, -0.5)), 0.035 - k.m.razaP[0] * 0.2), fata = unu(cruce(p.t[4], unu(aduna(B, A, -1)))), jos = unu(aduna(A, B, -1));
    const z = ori(fata, directie(k.B, [0, 0, 1])) < 0 ? [-fata[0], -fata[1], -fata[2]] : fata;
    pune({ m: forma("bila"), M: axe(unu(cruce(jos, z)), jos, z, aduna(g, z, 0.026)), s: [0.048, 0.06, 0.03], c: [C.mov, C.movU], luciu, contur: 0.5 });
    pune({ m: forma("branturi"), M: p.M, c: [C.roz, C.rozU], luciu: moale });
    pune({ m: forma("adidas"), M: p.M, c: [C.alb, C.albU, C.mov], grad: [0.07, 0.085, 1, 0], luciu });
  });
  // capul, în cască
  const fs = [0.016 * prins((f.pi0 - 0.1) * 1.1), 0.016 * prins((f.pi1 - 0.1) * 1.1), 0.032 * prins(f.desc), 0]; fs.loc = [0.118, -0.07, 0.18, 130];
  pune({ m: forma("casca"), M: H, s: [0.96, 0.96, 0.96], c: [C.noapte, C.noapteU], luciu: [10, 0, 0], dosul: true });
  pune({ m: forma("casca"), M: H, c: [C.alb, C.albU], gaura: GAURA, luciu, det: [3, 0, 0, 0] });
  pune({ m: forma("capul"), M: H, c: [C.mov, C.pieleU, C.piele], grad: [-0.248, -0.238, 1, 0], luciu: [26, 0.12, 0.3], poza: x.poza, fata: fs, contur: 0.35, tus: C.pieleU, det: [6, 0, 0, 0], arunca: true, primeste: 0.9 });
  ochii(pune, H, f, x);
  pune({ m: forma("scalp"), M: H, c: [C.parU, C.parU], gaura: FRUNTEA, luciu: [24, 0.1, 0.3], contur: 0, primeste: 0.5 });
  const par = [22, 0.4, 0.7];
  pune({ m: forma("parul"), M: H, c: [C.par, C.parU], luciu: par, contur: 0.3, tus: C.parU, det: [5, 0, 0, 0], arunca: true, primeste: 0.55 });
  pune({ m: forma("fire"), M: H, c: [C.parFir, C.parU], luciu: par, contur: 0, det: [5, 0, 0, 0], primeste: 0.55 });
  pune({ m: forma("parulRoz"), M: H, c: [C.varfuri, C.rozU], luciu: par, contur: 0.25, tus: C.parU, det: [5, 0, 0, 0], arunca: true, primeste: 0.55 });
  pune({ m: forma("fireRoz"), M: H, c: [C.varfuriFir, C.rozU], luciu: par, contur: 0, det: [5, 0, 0, 0], primeste: 0.55 });
  // două șuvițe căzute pe frunte: se clatină după cap
  for (const [a, l] of SUVITE_VII) { const v = [a[3][0] - x.antena[0] * 0.28, a[3][1], a[3][2] + x.antena[1] * 0.12]; pune({ t: [a[0], a[1], a[2], v, [0, 0, 1], [l, 0.002, 0, 0]].map((q, i) => (i < 4 ? punct(H, q) : i === 4 ? directie(H, unu(cruce(aduna(v, a[0], -1), [0, 0, 1]))) : q)), c: [C.par, C.parU], luciu: par, contur: 0.5, tus: C.parU, det: [5, 0, 0, 0], arunca: true, primeste: 0.55 }); }
  pune({ m: forma("rama"), M: H, c: [C.roz, C.rozU], luciu, contur: 0.5, arunca: true });
  for (const q of [-1, 1]) {
    pune({ m: forma("ureche"), M: inmulteste(H, muta(q * 0.37, -0.005, -0.01)), c: [C.mov, C.movU], luciu });
    pune({ m: forma("bila"), M: inmulteste(H, muta(q * 0.4, -0.005, -0.01)), s: [0.01, 0.034, 0.034], c: [bataie, bataie], lumina: 0.7, contur: 0 });
  }
  const a0 = punct(H, [0.375, 0.05, -0.03]), a1 = punct(H, [0.4 + x.antena[0] * 0.4, 0.2, -0.06 + x.antena[1] * 0.4]), a2 = punct(H, [0.415 + x.antena[0], 0.36, -0.085 + x.antena[1]]);
  pune({ t: [a0, intre(a0, a1, 0.7), a1, a2, directie(H, [0, 0, 1]), [0.012, 0.007, 0, 0]], c: [C.mov, C.movU], contur: 0.6 });
  pune({ m: forma("bila"), M: muta(...a2), s: [0.02, 0.02, 0.02], c: [C.aur, C.aurU], lumina: x.bec, luciu, contur: 0.6 });
  pune({ m: forma("guler"), M: inmulteste(k.T, muta(0, 0.532, -0.008)), c: [C.alb, C.albU], luciu, contur: 0.6 });
  // furtunul de aer: din colțul plăcii de pe piept, într-o mufă de sub deschiderea căștii; se clatină după cap
  const fA = punct(k.T, [-0.104, 0.462, 0.163]), fD = punct(H, [-0.186, -0.281, 0.146]), lag = [x.antena[0] * 0.07, 0, x.antena[1] * 0.07];
  const fB = aduna(aduna(fA, directie(k.T, [-0.07, 0.06, 0.05])), lag), fC = aduna(aduna(fD, directie(H, [-0.06, -0.07, 0.05])), lag);
  pune({ t: [fA, fB, fC, fD, directie(k.T, [1, 0, 0]), [0.0135, 0.0135, 0.16, 100]], c: [C.mov, C.movU], luciu, contur: 0.45 });
  for (const P of [fA, fD]) pune({ m: forma("bila"), M: muta(...P), s: [0.019, 0.019, 0.019], c: [C.cyan, C.cyanU], luciu, contur: 0.45 });
  // brațele și mănușile
  let ceas = null;
  k.brate.forEach((b, i) => {
    pune({ t: b.t, c: [C.alb, C.albU], luciu: moale, umbrit: 0.3, det: [1, 0.5, 0.17, 0] });
    const S = b.t[0], d = unu(aduna(b.cot, S, -1)), sus = unu(aduna([-d[0], -d[1], -d[2]], directie(k.T, [i ? 0.75 : -0.75, 0.35, 0]), 0.9)), z = unu(cruce(sus, [0, 0, 1]).map((v) => v + 1e-4)), zz = cruce(z, sus);
    pune({ m: forma("umarar"), M: axe(z, sus, zz, aduna(S, sus, 0.004)), c: [C.mov, C.movU], luciu, contur: 0.6 });
    // ecusonul, pe partea din față a brațului: steagul în stânga ecranului, semnul misiunii în dreapta
    const P = intre(S, b.cot, 0.4), o = aduna(P, punct(k.T, [0, 0.36, 0]), -1);
    let fata = aduna(unu(aduna(o, d, -ori(o, d))), directie(k.T, [0, 0, 1]), 1.1); fata = unu(aduna(fata, d, -ori(fata, d)));
    const sus2 = [-d[0], -d[1], -d[2]];
    pune({ m: forma("bila"), M: axe(cruce(sus2, fata), sus2, fata, aduna(P, fata, 0.043)), s: [0.034, 0.034, 0.012], c: [C.mov, C.movU], poza: ecusoane()[i], luciu: [40, 0.3, 0.4], contur: 0.45 });
    manusa(pune, k, i, [C.roz, C.rozU], [C.mov, C.movU], luciu);
    if (i === 1) { // ceasul de la mâna stângă: o cutiuță cu ecran, pe dosul încheieturii, chiar deasupra manșetei
      const h = k.maini[1], W = b.t[3], d = unu(aduna(W, b.cot, -1)), sus = unu(aduna([-h.Z[0], -h.Z[1], -h.Z[2]], d, ori(h.Z, d))), lat = cruce(sus, d);
      const P = aduna(aduna(W, d, -0.05), sus, k.m.raza[1] * 0.92);
      pune({ m: forma("bila"), M: axe(lat, d, sus, P), s: [0.03, 0.037, 0.013], c: [C.mov, C.movU], luciu, contur: 0.5 });
      pune({ m: forma("bila"), M: axe(lat, d, sus, aduna(P, sus, 0.0085)), s: [0.023, 0.029, 0.005], c: [C.cyan, C.cyanU], lumina: 0.8, contur: 0 });
      ceas = aduna(P, sus, 0.014);
    }
  });
  // flăcările, apoi sticla
  if (x.flacara > 0.02) for (const q of [-1, 1]) {
    const [o, j] = duza(spate, q), l = 0.5 * x.flacara * (1 + 0.14 * Math.sin(x.t * 47 + q)), d = [x.vant[0] * 0.3 + Math.sin(x.t * 31 + q * 2) * 0.015, 0, 0];
    for (const [r, lu, c, c3, op] of [[0.055, 1, C.roz, C.mov, 0.55], [0.04, 0.78, C.aur, C.roz, 0.85], [0.023, 0.5, C.hartie, C.aur, 1]]) pune({ t: [o, aduna(o, j, l * lu * 0.35), aduna(aduna(o, j, l * lu * 0.7), d, 0.5), aduna(aduna(o, j, l * lu), d), [0, 0, 1], [r * 0.8, 0.003, 0.75, 3.14]], c: [c, c, c3], grad: [0.1, 0.9, 1, 1], lumina: 0.9, contur: 0, transp: op });
  }
  pune({ m: forma("sticla"), M: H, c: [C.hartie], sticla: true });
  // strălucirile: reactorul, luminile de la urechi, becul antenei, flăcările
  const spre = Math.max(0, directie(k.T, [0, 0, 1])[2]);
  pune({ spr: punct(puls, [0, 0, 0.012]), raza: 0.085, c: [bataie], lumina: 0.7 * spre });
  for (const q of [-1, 1]) pune({ spr: punct(H, [q * 0.41, -0.005, -0.01]), raza: 0.055, c: [bataie], lumina: 0.4 });
  pune({ spr: a2, raza: 0.05, c: [C.aur], lumina: 0.55 * x.bec });
  if (ceas) pune({ spr: ceas, raza: 0.035, c: [C.cyan], lumina: 0.35 });
  if (x.flacara > 0.02) for (const q of [-1, 1]) pune({ spr: punct(spate, [q * 0.21, -0.2 - 0.14 * x.flacara, 0.01]), raza: 0.08 + 0.14 * x.flacara, c: [intre(C.roz, C.aur, 0.45)], lumina: 0.75 * Math.min(1, x.flacara * 1.6) });
}

/** Ochii adevărați: globul cu irisul, pleoapele care alunecă peste el, genele (groase spre tâmplă, cu două vârfuri ridicate). */
function ochii(pune, H, f, x) {
  const [ax, ay, az] = OCHI.r, piele = { c: [C.piele, C.pieleU, C.piele], grad: [-9, -8, 1, 0], luciu: [26, 0.12, 0.3], det: [8, 0, 0, 0], contur: 0, arunca: true, primeste: 0.8 };
  const corneea = { x: unu(directie(H, [1, 0, 0])), y: unu(directie(H, [0, 1, 0])), des: [0, 0, 0, 0] }; // axele capului, ca să se bombeze corneea
  const mari = 1 + 0.12 * prins(f.mari || 0), ox = prins(f.gx, -1, 1) * 0.4, oy = prins(f.gy, -1, 1) * 0.32, ri = (0.0447 * mari) / ax, rj = (0.0447 * mari) / ay; // la mirare și la încântare, irisul crește puțin
  for (let i = 0; i < 2; i++) {
    const sg = i ? 1 : -1, Mo = inmulteste(H, muta(sg * OCHI.x, OCHI.y, OCHI.z));
    if (x.iris) { // irisul se pictează pe glob acolo unde se uită; spre margini se strânge, ca pe o sferă
      const po = x.iris.ochi[i];
      po.loc = [ox, oy, ri * Math.sqrt(1 - ox * ox * 0.8), rj * Math.sqrt(1 - oy * oy * 0.8)];
      pune({ m: forma("bila"), M: Mo, s: OCHI.r, c: [C.ochiAlb, C.ochiAlbU], luciu: [70, 0.35, 0], det: [7, 0, 0, 0], contur: 0, primeste: 0.92, poza: po, ochii: corneea });
    }
    const [us, uj] = marginile(f, i), Rs = rot3(inmulteste(rotZ(sg * f.pu * 0.32), rotX(-us))), Rj = rot3(rotX(-uj));
    pune({ m: forma("pleoapaSus"), M: Mo, s: OCHI.r, ro: Rs, ...piele, ochii: corneea });
    pune({ m: forma("pleoapaJos"), M: Mo, s: OCHI.r, ro: Rj, ...piele, ochii: corneea });
    // genele: pe muchia pleoapei de sus, întoarse odată cu ea
    const ins = (R, p) => punct(Mo, [(R[0] * p[0] + R[3] * p[1] + R[6] * p[2]) * ax, (R[1] * p[0] + R[4] * p[1] + R[7] * p[2]) * ay, (R[2] * p[0] + R[5] * p[1] + R[8] * p[2]) * az]);
    const sus = (R) => unu(aduna(ins(R, [0, 1, 0]), ins(R, [0, 0, 0]), -1)), r = OCHI.sus[1] * 1.005, q = OCHI.jos[1] * 1.004;
    pune({ t: arcul(r, -62 * RAD, 62 * RAD).map((p) => ins(Rs, p)).concat([sus(Rs), sg > 0 ? [0.0034, 0.0088, 0, 0] : [0.0088, 0.0034, 0, 0]]), c: [C.gene, C.gene], luciu: [30, 0.15, 0], contur: 0 });
    for (const [l0, h] of [[30, 1], [39, 0.78]]) {
      const l = l0 * RAD, e = [sg * r * Math.sin(l), 0, r * Math.cos(l)], P = (dx, dy, dz) => ins(Rs, [e[0] + sg * dx, e[1] + dy, e[2] + dz]);
      pune({ t: [P(0, 0, 0), P(0.08 * h, 0.1 * h, 0.05), P(0.2 * h, 0.2 * h, 0.05), P(0.32 * h, 0.26 * h, 0.01), sus(Rs), [0.0042, 0.0009, 0, 0]], c: [C.gene, C.gene], luciu: [30, 0.15, 0], contur: 0 });
    }
    // pe pleoapa de jos, o linie subțire; când plânge, lacrimile se adună pe ea
    pune({ t: arcul(q, -55 * RAD, 55 * RAD).map((p) => ins(Rj, p)).concat([sus(Rj), [0.0021, 0.0021, 0, 0]]), c: [C.geneJos, C.geneJos], luciu: [20, 0.1, 0], contur: 0 });
    if (f.lac > 0.03) pune({ t: arcul(q * 0.99, -40 * RAD, 40 * RAD).map((p) => ins(Rj, aduna(p, [0, 0.03, 0]))).concat([sus(Rj), [0.006 * f.lac, 0.006 * f.lac, 0, 0]]), c: [C.lacrima, C.lacrima], luciu: [120, 1, 0], contur: 0 });
  }
}

function manusa(pune, k, i, c, cm, luciu) {
  const h = k.maini[i], a = k.m.palma, peste = !!h.peste;
  pune({ m: forma("manseta"), M: inmulteste(h.Mi, scara(a)), c: cm, luciu, contur: 0.8, peste });
  pune({ m: forma("palma"), M: inmulteste(h.M, scara(a)), c, luciu, peste });
  for (const d of h.degete) pune({ t: d, c, luciu, contur: 0.85, peste });
}

// ---------- mantia: o pânză adevărată ----------

/** Puncte legate între ele, trase de greutate, de vânt și de umeri. `pas` o mișcă, iar formele sunt gata de desenat. */
export function faMantia() {
  const NX = 9, NY = 9, N = NX * NY, L = 1.02, p = new Float32Array(N * 3), v = new Float32Array(N * 3), leg = [], I = [], B = [];
  const la = (i, j) => j * NX + i, lat = (j) => 0.8 + 0.72 * (j / (NY - 1)) ** 0.8;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const w = lat(j) / (NX - 1), h = L / (NY - 1);
    if (i) leg.push([la(i - 1, j), la(i, j), w]);
    if (j) { leg.push([la(i, j - 1), la(i, j), h]); if (i) leg.push([la(i - 1, j - 1), la(i, j), Math.hypot(w, h)]); if (i < NX - 1) leg.push([la(i + 1, j - 1), la(i, j), Math.hypot(w, h)]); }
    if (i && j) I.push(la(i - 1, j - 1), la(i - 1, j), la(i, j), la(i - 1, j - 1), la(i, j), la(i, j - 1));
  }
  for (let j = 0; j < NY; j++) B.push([la(0, j), la(1, j)]);
  for (let i = 1; i < NX; i++) B.push([la(i, NY - 1), la(i, NY - 2)]);
  // Lesele: fiecare punct e legat și direct de locul lui de prindere, cu o lesă cât pânza de acolo până la el (și 4% în plus).
  // La tumbe ori în zbor, pelerina nu se mai poate lungi ca un elastic.
  const lesa = new Float32Array(N);
  for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) lesa[la(i, j)] = 1.04 * Math.hypot((i / (NX - 1) - 0.5) * (lat(j) - lat(0)), (j / (NY - 1)) * L, 0.02 * j);
  for (let j = NY - 2; j >= 0; j--) B.push([la(NX - 1, j), la(NX - 2, j)]);
  const panza = { P: p, N: new Float32Array(N * 3), I: new Uint16Array(I), viu: true }, tiv = { P: new Float32Array(B.length * 6), N: new Float32Array(B.length * 6).map((_, i) => (i % 3 === 2 ? 1 : 0)), I: new Uint16Array((B.length - 1) * 6), viu: true };
  for (let k = 0; k < B.length - 1; k++) tiv.I.set([k * 2, k * 2 + 1, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 2], k * 6);
  let pornita = false, t = 0;
  return {
    panza, tiv,
    uita() { pornita = false; },
    /** `A`, `D`: capetele prinse la umeri; `vant` 0–1; `T`: trunchiul, în spatele căruia rămâne; `tus`: lățimea tivului. */
    pas(dt, A, D, vant, T, tus) {
      const O = punct(T, [0, 0, 0]), z = directie(T, [0, 0, 1]), fata = unu([z[0], 0, z[2]]);
      const prindere = (i) => { const u = i / (NX - 1); const q = intre(A, D, u); return [q[0], q[1] - 0.06 * Math.sin(u * Math.PI), q[2] - 0.02 * Math.sin(u * Math.PI)]; };
      if (!pornita) {
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const q = prindere(i), u = i / (NX - 1) - 0.5, o = la(i, j) * 3; p[o] = q[0] + u * (lat(j) - lat(0)); p[o + 1] = q[1] - (j / (NY - 1)) * L; p[o + 2] = q[2] - 0.02 * j; }
        v.fill(0); pornita = true;
      }
      const pasi = 2, h = Math.min(dt, 1 / 30) / pasi;
      for (let s = 0; s < pasi && h > 0; s++) {
        t += h;
        const inainte = Float32Array.from(p);
        for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = la(i, j), o = k * 3, val = Math.sin(t * (2.4 + 5 * vant) - j * 0.75 + i * 0.35), rafala = 0.6 + 0.4 * Math.sin(t * 1.7 + j * 0.2);
          v[o] += h * (-9.5 * vant * rafala + val * (0.7 + 3.4 * vant)); v[o + 1] += h * (-8 + 6.2 * vant * rafala + val * 1.6 * vant); v[o + 2] += h * (-1.1 - 3.2 * vant + Math.cos(t * 2.1 + i * 0.9 + j * 0.5) * (0.8 + 3 * vant));
          const fr = Math.exp(-h * 2.6); v[o] *= fr; v[o + 1] *= fr; v[o + 2] *= fr;
          p[o] += v[o] * h; p[o + 1] += v[o + 1] * h; p[o + 2] += v[o + 2] * h;
        }
        for (let r = 0; r < 7; r++) {
          for (let i = 0; i < NX; i++) { const q = prindere(i), o = i * 3; p[o] = q[0]; p[o + 1] = q[1]; p[o + 2] = q[2]; }
          for (const [a, b, l] of leg) {
            const i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-4, fixA = a < NX, fixB = b < NX;
            if (fixA && fixB) continue;
            const c = ((d - l) / d) * (fixA || fixB ? 0.9 : 0.46);
            if (!fixA) { p[i] += dx * c; p[i + 1] += dy * c; p[i + 2] += dz * c; }
            if (!fixB) { p[j] -= dx * c; p[j + 1] -= dy * c; p[j + 2] -= dz * c; }
          }
          for (let k = NX; k < N; k++) {
            const o = k * 3, a = (k % NX) * 3, dx = p[o] - p[a], dy = p[o + 1] - p[a + 1], dz = p[o + 2] - p[a + 2], d = Math.hypot(dx, dy, dz);
            if (d > lesa[k]) { const c = lesa[k] / d; p[o] = p[a] + dx * c; p[o + 1] = p[a + 1] + dy * c; p[o + 2] = p[a + 2] + dz * c; }
          }
          for (let k = NX; k < N; k++) { const o = k * 3, d = (p[o] - O[0]) * fata[0] + (p[o + 2] - O[2]) * fata[2] + 0.15; if (d > 0) { p[o] -= fata[0] * d; p[o + 2] -= fata[2] * d; } if (p[o + 1] < 0.02) p[o + 1] = 0.02; }
        }
        for (let o = NX * 3; o < N * 3; o++) v[o] = prins((p[o] - inainte[o]) / h, -14, 14);
      }
      // normalele și tivul de cerneală
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const g = (a, b) => { const o = la(prins(a, 0, NX - 1), prins(b, 0, NY - 1)) * 3; return [p[o], p[o + 1], p[o + 2]]; };
        panza.N.set(unu(cruce(aduna(g(i + 1, j), g(i - 1, j), -1), aduna(g(i, j - 1), g(i, j + 1), -1))), la(i, j) * 3);
      }
      B.forEach(([a, b], k) => {
        const q = [p[a * 3], p[a * 3 + 1], p[a * 3 + 2]], d = unu(aduna(q, [p[b * 3], p[b * 3 + 1], p[b * 3 + 2]], -1)), colt = k === NY - 1 ? [-0.7, -0.7, 0] : k === NY + NX - 2 ? [0.7, -0.7, 0] : [0, 0, 0];
        tiv.P.set(q, k * 6); tiv.P.set(aduna(q, unu(aduna(d, colt)), tus * (colt[0] ? 1.35 : 1)), k * 6 + 3);
      });
    },
  };
}

// ---------- fulgerul ----------

export function fulger(M, k, f, x) {
  const pune = (o) => M.deseneaza(o), luciu = [34, 0.95, 0.9], m = k.m;
  if (x.mantie) { pune({ m: x.mantie.tiv, c: [C.cerneala, C.cerneala], lumina: 1, contur: 0, doua: true }); pune({ m: x.mantie.panza, c: [C.foc, C.focU, C.foc], contur: 0, doua: true, luciu: [10, 0, 0] }); }
  for (const p of k.picioare) {
    pune({ t: p.t, c: [C.cerneala, C.cerneala], luciu: [20, 0, 0.5], contur: 0.5 });
    pune({ m: forma("talpa"), M: p.M, c: [C.hartie, C.hartieU], luciu: [20, 0, 0] });
    pune({ m: forma("gheata"), M: p.M, c: [C.foc, C.focU], luciu });
  }
  const J = inmulteste(k.T, muta(0, -m.bazin[1], 0)), S = inmulteste(k.K, muta(0, -m.bazin[1] - m.gat[1], 0));
  pune({ m: forma("fulger"), M: J, M1: S, W: [0.82, 1.3], c: [C.galben, C.galbenU, C.crem], grad: [1.1, 2.1, 0.55, 0], luciu: [46, 0.9, 0.8], poza: x.poza });
  k.brate.forEach((b, i) => { pune({ t: b.t, c: [C.cerneala, C.cerneala], luciu: [20, 0, 0.5], contur: 0.5 }); manusa(pune, k, i, [C.hartie, C.hartieU], [C.foc, C.focU], [30, 0, 0]); });
}
