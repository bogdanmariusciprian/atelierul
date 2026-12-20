// =========================================================
// PUZZLE: masa de lucru. Cum se poartă piesele: se iau din tavă cu degetul ori cu mouse-ul, se
// înclină după cum le miști, sunt trase spre locul lor când ajung aproape și cad în el cu o undă
// care trece prin toată imaginea. Când e pusă ultima, piesele se răstoarnă în val, iar muchiile
// se topesc.
//
// Desenul îl face puzzle-3d.js, forma pieselor vine din puzzle-piese.js, iar ce se salvează
// hotărăște joc-puzzle.js. Planșa și tava sunt HTML, sub pânză; masa se înclină puțin după
// mouse, iar planșa se înclină odată cu ea (aceeași perspectivă, în CSS).
//
// Cât nu se mișcă nimic, nu se desenează nimic.
// =========================================================
import { corpuri, inauntru } from "./puzzle-piese.js";
import { faPictorul, faScantei, faConfeti } from "./puzzle-3d.js";

const LUMINA = [-0.46, -0.62, 0.92];
const prinde = (v, min, max) => Math.min(max, Math.max(min, v));
const lin = (a, b, v) => { const t = prinde((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* Un arc cu amortizor, spre `tinta`: `iute` cât de repede, `stins` 1 = fără să treacă de ea. */
function arc(b, k, tinta, iute, stins, dt) {
  const v = `_${k}`;
  b[v] = (b[v] || 0) + (iute * iute * (tinta - b[k]) - 2 * stins * iute * (b[v] || 0)) * dt;
  b[k] += b[v] * dt;
}

/** Pornește masa. `masa`: cutia în care se trage; în ea, `plan` (se înclină, cu `plansa` și `tava` în el)
 *  și `canvas`, peste toate. `poza`: imaginea; `taiere`: ce a făcut taie(). Anunță jocul prin `la`:
 *    apucare(i), aproape(i | null), asezare(i), gresit(i, aCâtaOară), tava({ ascunse }), gata().
 *  null = browserul n-are WebGL2. */
export function faMasa({ masa, plan, canvas, plansa, tava, taiere, poza, liniste = false, la = {} }) {
  const { piese, latura, raport } = taiere, corp = corpuri(taiere);
  const pictor = faPictorul(canvas, corp, { latura });
  if (!pictor) return null;
  pictor.poza(poza);
  const scantei = faScantei(), confeti = faConfeti();
  const spune = (ce, ...x) => la[ce]?.(...x);

  const B = new Map();          // i → corpul piesei: { i, unde: "loc" | "tava" | "mana" | "zbor", x, y, z, s, … }
  const greseli = new Map();
  let ordine = [];              // piesele din tavă, în ordinea în care stau
  let W = 1, H = 1, X0 = 0, Y0 = 0, lat = 1, pas = 1, T = null; // pas = latura unei piese, în pixeli
  let mana = null, mouse = null, peste = null, aproape = null;
  let rx = 0, ry = 0, topit = 0, dunga = -9, serbare = null;
  let viu = true, cadru = 0, inainte = 0, timp = 0, treaz = 0, seVede = true, fin = 2, lente = 0;

  const locul = (i) => [X0 + piese[i].cx * lat, Y0 + piese[i].cy * lat];

  // ---------- așezarea pe pagină ----------

  function masoara() {
    const o = [canvas.offsetLeft, canvas.offsetTop], din = (el) => { let x = 0, y = 0; for (let e = el; e && e !== masa; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x - o[0], y - o[1]]; };
    W = canvas.offsetWidth; H = canvas.offsetHeight;
    if (!W || !H) return;
    pictor.marime(W, H, fin);
    [X0, Y0] = din(plansa);
    X0 += plansa.clientLeft; Y0 += plansa.clientTop;
    lat = plansa.clientWidth; pas = latura * lat;
    const [x, y] = din(tava);
    T = { x, y, l: tava.offsetWidth, h: tava.offsetHeight };
    for (const b of B.values()) if (b.unde === "loc") { [b.x, b.y] = locul(b.i); b.s = lat; }
    asazaTava();
    trezeste();
  }

  /* Piesele din tavă: cât de mari încap toate, iar dacă sunt prea multe, primele. */
  function asazaTava() {
    if (!T) return;
    const n = ordine.length, loc = 1.66 * pas, de = (k) => [Math.max(1, Math.floor(T.l / (loc * k))), Math.max(1, Math.floor(T.h / (loc * k)))];
    let k = Math.min(1, T.h / loc, T.l / loc);
    while (k > 0.5 && de(k)[0] * de(k)[1] < n) k -= 0.03;
    const [col, rand] = de(k), incap = Math.min(n, col * rand), randuri = Math.ceil(incap / col) || 1;
    ordine.forEach((i, j) => {
      const b = B.get(i), r = Math.floor(j / col), peRand = Math.min(col, incap - r * col), zar = Math.sin(i * 91.7) * 0.5;
      b.ascunsa = j >= incap;
      b.acasa = { x: T.x + T.l / 2 + ((j % col) - (peRand - 1) / 2) * Math.min(loc * k, T.l / peRand), y: T.y + T.h / 2 + (r - (randuri - 1) / 2) * loc * k, s: lat * k, rz: zar * 0.3 };
    });
    spune("tava", { ascunse: n - incap });
  }

  const corpNou = (i, unde, x, y) => ({ i, unde, x, y, z: 0, s: lat, rx: 0, ry: 0, rz: 0, folie: 0, aprins: 0, faza: i * 1.7 });

  /** Pune pe masă ce are elevul: `asezate` la locul lor, `inTava` în tavă. `toata`: puzzle-ul e gata. */
  function incepe({ asezate = [], inTava = [], toata = false }) {
    B.clear();
    asezate.forEach((i) => B.set(i, corpNou(i, "loc", ...locul(i))));
    inTava.forEach((i) => B.set(i, corpNou(i, "tava", 0, 0)));
    ordine = [...inTava];
    topit = toata ? 1 : 0; dunga = -9; serbare = null;
    asazaTava();
    for (const i of ordine) { const b = B.get(i); Object.assign(b, b.acasa, { folie: 0.3 }); }
    trezeste();
  }

  /** O piesă nouă cade în tavă, învârtindu-se. */
  function soseste(i, { dinX, dinY } = {}) {
    const b = corpNou(i, "tava", 0, 0);
    B.set(i, b);
    ordine = [i, ...ordine.filter((x) => x !== i)];
    asazaTava();
    Object.assign(b, b.acasa, { folie: 1 });
    if (!liniste) Object.assign(b, { x: dinX ?? b.acasa.x, y: dinY ?? -pas, z: pas * 3, ry: Math.PI * 4, rx: 1.2, s: lat * 0.6 });
    trezeste();
  }

  // ---------- de la ecran la masă: raza ochiului, tăiată cu planul de la înălțimea z ----------

  function peMasa(px, py, z = 0) {
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), D = pictor.departe;
    // M = Ry · Rx; inversa e transpusa
    const inv = (x, y, w) => [c * x - d * w, b * d * x + a * y + b * c * w, a * d * x - b * y + a * c * w];
    const e = inv(0, 0, D), s = inv(px - W / 2, py - H / 2, 0), t = (z - e[2]) / (s[2] - e[2]);
    return [e[0] + t * (s[0] - e[0]) + W / 2, e[1] + t * (s[1] - e[1]) + H / 2];
  }
  const dinEveniment = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; };

  /* Ce piesă din tavă e sub deget. Cu degetul se prinde și puțin pe lângă. */
  function subDeget(px, py, larg) {
    const [x, y] = peMasa(px, py);
    let ales = null, dmin = larg ? 0.95 : 0.5;
    for (const i of ordine) {
      const b = B.get(i);
      if (b.ascunsa || b.unde !== "tava") continue;
      const c = Math.cos(-b.rz), s = Math.sin(-b.rz), u = ((x - b.x) * c - (y - b.y) * s) / b.s, v = ((x - b.x) * s + (y - b.y) * c) / b.s;
      const d = inauntru(piese[i].contur, piese[i].cx + u, piese[i].cy + v) ? Math.hypot(u, v) / latura / 4 : Math.hypot(u, v) / latura;
      if (d < dmin) { dmin = d; ales = i; }
    }
    return ales;
  }

  // ---------- apucat, dus, lăsat ----------

  function apuca(e) {
    if (mana || serbare || (e.pointerType === "mouse" && e.button !== 0)) return;
    const [px, py] = dinEveniment(e), i = subDeget(px, py, e.pointerType !== "mouse");
    if (i == null) return;
    e.preventDefault();
    const b = B.get(i), [x, y] = peMasa(px, py);
    masa.setPointerCapture?.(e.pointerId);
    b.unde = "mana";
    // Cu degetul, piesa urcă deasupra lui: altfel ar sta ascunsă sub el.
    mana = { i, id: e.pointerId, px, py, dx: b.x - x, dy: b.y - y, sus: e.pointerType === "mouse" ? 0 : pas * 0.62 + 10, vx: 0, vy: 0 };
    masa.classList.add("trage");
    spune("apucare", i);
    trezeste();
  }
  function muta(e) {
    const [px, py] = dinEveniment(e);
    if (e.pointerType === "mouse") { mouse = [px, py]; if (!mana) { peste = subDeget(px, py, false); masa.classList.toggle("peste-piesa", peste != null); } }
    if (mana && e.pointerId === mana.id) { mana.px = px; mana.py = py; e.preventDefault(); }
    trezeste();
  }
  /* Unde ține degetul piesa, pe masă. */
  const cumSeTine = () => pas * 0.55 + 18;
  function tinta() {
    const [x, y] = peMasa(mana.px, mana.py - (mana.urcat || 0), cumSeTine());
    return [x + mana.dx, y + mana.dy];
  }
  function lasa(e) {
    if (!mana || e.pointerId !== mana.id) return;
    if (e.type !== "pointercancel") [mana.px, mana.py] = dinEveniment(e); // unde s-a ridicat degetul, nu unde era la ultimul cadru
    const { i } = mana, unde = tinta(), b = B.get(i), [lx, ly] = locul(i), d = Math.hypot(unde[0] - lx, unde[1] - ly) / pas;
    mana = null;
    masa.classList.remove("trage");
    anuntaAproape(null);
    if (e.type !== "pointercancel" && d < 0.46) return cazi(b);
    b.unde = "tava";
    const pePlansa = unde[0] > X0 && unde[0] < X0 + lat && unde[1] > Y0 && unde[1] < Y0 + lat * raport;
    if (e.type !== "pointercancel" && pePlansa) {
      const n = (greseli.get(i) || 0) + 1;
      greseli.set(i, n);
      spune("gresit", i, n);
    }
    trezeste();
  }
  function anuntaAproape(i) { if (i !== aproape) { aproape = i; spune("aproape", i); } }

  /* Din aer, în locul ei. */
  function cazi(b, din = 0.17) {
    ordine = ordine.filter((x) => x !== b.i);
    asazaTava();
    b.unde = "zbor";
    b.zbor = { t: 0, din, de: { x: b.x, y: b.y, z: b.z, s: b.s, rx: b.rx, ry: b.ry, rz: b.rz }, sus: 0 };
    trezeste();
  }

  /** Așaz-o tu în locul meu: piesa zboară singură la locul ei. */
  function pune(i = ordine[0]) {
    const b = B.get(i);
    if (!b || b.unde !== "tava" || serbare) return false;
    cazi(b, liniste ? 0.01 : 0.95);
    if (!liniste) Object.assign(b.zbor, { sus: pas * 1.9, rasucit: true });
    return true;
  }

  function aterizata(b) {
    b.unde = "loc"; b.z = 0; b.rx = b.ry = b.rz = 0; b.s = lat; b.folie = 0; b.aprins = 0; b.zbor = null;
    [b.x, b.y] = locul(b.i);
    for (const k of Object.keys(b)) if (k[0] === "_") b[k] = 0;
    greseli.delete(b.i);
    const ultima = [...B.values()].filter((x) => x.unde === "loc").length === piese.length;
    if (!liniste) {
      const c = piese[b.i].contur;
      for (let k = 0; k < c.length; k += 3) {
        const [x, y] = [X0 + c[k][0] * lat, Y0 + c[k][1] * lat];
        scantei.arunca(x, y, corp.gros * lat, 1, { viteza: pas * 1.5, marime: 15 + pas * 0.06, viata: 0.6, unghi: Math.atan2(y - b.y, x - b.x) + (Math.random() - 0.5) });
      }
      unda(b, ultima ? 1.6 : 1);
    }
    spune("asezare", b.i);
    if (ultima) serbare = { t: liniste ? 99 : -0.55, de: b.i };
  }

  /* Unda care pleacă din piesa pusă: fiecare piesă tresare după cât de departe e. */
  function unda(b, tare) {
    for (const p of B.values()) {
      if (p.unde !== "loc" || p === b) continue;
      const dx = (p.x - b.x) / pas, dy = (p.y - b.y) / pas, d = Math.hypot(dx, dy) || 1;
      p.val = { t: -d * 0.045, tare: tare * Math.exp(-d * 0.42), x: dx / d, y: dy / d };
    }
    b.val = { t: 0, tare: 0.35 * tare, x: 0, y: 0 };
  }

  // ---------- un pas de timp ----------

  function misca(dt) {
    let zbateri = false;
    if (mana) {
      const b = B.get(mana.i), stins = Math.exp(-9 * dt), sus = cumSeTine();
      mana.dx *= stins; mana.dy = mana.dy * stins;
      mana.urcat = (mana.urcat || 0) + (mana.sus - (mana.urcat || 0)) * (1 - Math.exp(-11 * dt));
      const p = tinta(), [lx, ly] = locul(mana.i);
      const d = Math.hypot(p[0] - lx, p[1] - ly) / pas, m = liniste ? 0 : lin(0.55, 0.12, d);
      anuntaAproape(d < 0.46 ? mana.i : null);
      const [vx, vy] = [b._x || 0, b._y || 0];
      arc(b, "x", p[0] + (lx - p[0]) * m * 0.9, liniste ? 60 : 30, 0.9, dt);
      arc(b, "y", p[1] + (ly - p[1]) * m * 0.9, liniste ? 60 : 30, 0.9, dt);
      arc(b, "z", sus * (1 - m * 0.72), 20, 0.8, dt);
      arc(b, "s", lat, 18, 0.9, dt);
      arc(b, "rz", 0, 14, 0.8, dt);
      arc(b, "ry", liniste ? 0 : prinde(vx / 1900, -0.62, 0.62) * (1 - m), 16, 0.7, dt);
      arc(b, "rx", liniste ? 0 : prinde(-vy / 1900, -0.62, 0.62) * (1 - m), 16, 0.7, dt);
      b.folie += (0.5 - b.folie) * Math.min(1, dt * 4);
      b.aprins += (m * 0.35 - b.aprins) * Math.min(1, dt * 10);
      zbateri = true;
    }
    for (const b of B.values()) {
      if (b.unde === "tava") {
        const a = b.acasa, plutit = liniste ? 0 : Math.sin(timp * 1.5 + b.faza) * 0.5 + 0.5, ales = peste === b.i && !mana;
        arc(b, "x", a.x, 11, 0.78, dt); arc(b, "y", a.y, 11, 0.78, dt); arc(b, "s", a.s, 12, 0.85, dt);
        arc(b, "z", plutit * 5 + (ales ? pas * 0.16 : 0), 9, 0.55, dt);
        if (b.z < 0) { b.z = 0; b._z = Math.abs(b._z) * 0.35; }
        arc(b, "rz", a.rz + (liniste ? 0 : Math.sin(timp * 0.9 + b.faza) * 0.03), 10, 0.7, dt);
        arc(b, "rx", 0, 8, 0.8, dt); arc(b, "ry", 0, 8, 0.8, dt);
        b.folie += (0.34 - b.folie) * Math.min(1, dt * 0.6);
        b.aprins += ((ales ? 0.22 : 0) - b.aprins) * Math.min(1, dt * 9);
        zbateri ||= Math.abs(b._x) + Math.abs(b._y) + Math.abs(b._ry) * 40 > 2;
      } else if (b.unde === "zbor") {
        const f = b.zbor, [lx, ly] = locul(b.i);
        f.t += dt / f.din;
        const t = Math.min(1, f.t), e = f.rasucit ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 2, j = f.rasucit ? 1 - (1 - Math.min(1, t * 1.15)) ** 3 : e;
        b.x = f.de.x + (lx - f.de.x) * e; b.y = f.de.y + (ly - f.de.y) * e; b.s = f.de.s + (lat - f.de.s) * j;
        b.z = f.de.z * (1 - t * t) + Math.sin(Math.PI * t) * f.sus;
        b.rx = f.de.rx * (1 - e) - (f.rasucit ? Math.PI * 2 * e : 0); b.ry = f.de.ry * (1 - e); b.rz = f.de.rz * (1 - e);
        if (t === 1) aterizata(b);
        zbateri = true;
      } else if (b.val) {
        const v = b.val, u = (v.t += dt) / 0.42;
        if (u >= 1) { b.val = null; b.z = b.rx = b.ry = 0; } else if (u > 0) {
          const f = Math.sin(Math.PI * u) * v.tare, g = Math.cos(Math.PI * u) * v.tare * 0.2 * (1 - u);
          b.z = f * pas * 0.26; b.rx = -v.y * g; b.ry = v.x * g;
        }
        zbateri = true;
      }
    }
    if (serbare) zbateri = sarbatoreste(dt) || zbateri;
    const s = scantei.pas(dt), c = confeti.pas(dt, H);
    return zbateri || s || c;
  }

  /* Puzzle-ul e gata: valul de răsturnări, apoi muchiile se topesc și trece o dungă de lumină. */
  function sarbatoreste(dt) {
    const s = serbare, de = piese[s.de];
    s.t += dt;
    if (s.t > 0 && !s.val) {
      s.val = true;
      for (const b of B.values()) {
        const p = piese[b.i], dx = p.cx - de.cx, dy = p.cy - de.cy, d = Math.hypot(dx, dy) / latura;
        b.val = null;
        b.rasturnat = { t: -d * 0.085, ax: Math.abs(dx) >= Math.abs(dy) ? "ry" : "rx", semn: Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) || 1 : -Math.sign(dy) };
        s.pana = Math.max(s.pana || 0, d * 0.085 + 0.72);
      }
      if (liniste) { for (const b of B.values()) b.rasturnat = null; s.pana = 0; topit = 1; }
    }
    for (const b of B.values()) {
      const r = b.rasturnat;
      if (!r) continue;
      const u = (r.t += dt) / 0.72;
      if (u >= 1) { b.rasturnat = null; b.z = b.rx = b.ry = 0; scantei.arunca(b.x, b.y, 6, 3, { viteza: pas, marime: 14 }); } else if (u > 0) {
        const e = u * u * (3 - 2 * u);
        b.z = Math.sin(Math.PI * u) * pas * 1.25; b[r.ax] = r.semn * Math.PI * 2 * e;
      }
    }
    const dupa = s.t - (s.pana ?? 9);
    if (dupa > 0) {
      if (!s.confeti) {
        s.confeti = true;
        if (!liniste) { for (const [x, spre] of [[X0, -1.2], [X0 + lat, -1.94]]) confeti.arunca(x, Y0 + lat * raport, 125, { viteza: H * 2.1, spre, deschis: 0.42 }); }
        spune("gata");
      }
      topit = Math.max(topit, lin(0, 0.9, dupa));
      dunga = -0.5 + (dupa / 1.5) * (2 + raport * 0.6);
      if (dupa > 1.6) { serbare = null; dunga = -9; topit = 1; }
    }
    return true;
  }

  // ---------- cadrele ----------

  function deseneaza(dt) {
    const nx = mouse ? prinde(mouse[0] / W - 0.5, -0.6, 0.6) : 0, ny = mouse ? prinde(mouse[1] / H - 0.5, -0.6, 0.6) : 0;
    const cat = liniste ? 0 : mana ? 0.03 : 0.085, k = 1 - Math.exp(-5 * dt);
    const [tx, ty] = [-ny * cat, nx * cat], seInclina = Math.abs(tx - rx) + Math.abs(ty - ry) > 0.0006;
    rx += (tx - rx) * k; ry += (ty - ry) * k;
    plan.style.transform = Math.abs(rx) + Math.abs(ry) < 0.0004 ? "" : `perspective(${pictor.departe}px) rotateY(${ry}rad) rotateX(${rx}rad)`;
    const lum = [LUMINA[0] + nx * 0.7, LUMINA[1] + ny * 0.7, LUMINA[2]];
    const jos = [], sus = [];
    let inalt = 0;
    for (const b of B.values()) {
      if (b.ascunsa && b.unde === "tava") continue;
      b.topit = topit; b.dunga = b.unde === "loc" ? dunga : -9;
      if (b.z > pas * 0.2) { sus.push(b); inalt = Math.max(inalt, b.z); } else jos.push(b);
    }
    pictor.deseneaza({ timp, lum, inclinat: [rx, ry], jos, sus, umbraSus: 6 + inalt * 0.13, scantei: scantei.date, confeti: confeti.date });
    return seInclina;
  }

  function bucla(t) {
    cadru = 0;
    if (!viu) return;
    const brut = (t - inainte) / 1000, dt = prinde(brut, 0.001, 0.034);
    /* Numai piesele din tavă, care plutesc? Atunci ajung 30 de cadre pe secundă. */
    const alene = t > treaz && !mana;
    if (alene && brut < 0.03) { cadru = requestAnimationFrame(bucla); return; }
    inainte = t; timp += dt;
    // Un telefon care nu ține pasul primește o pânză mai puțin fină.
    if (!alene && brut < 0.2) { lente = brut > 0.026 ? lente + 1 : Math.max(0, lente - 0.5); if (lente > 24 && fin > 1) { fin = fin > 1.5 ? 1.5 : 1; lente = 0; pictor.marime(W, H, fin); } }
    let zbateri = misca(dt / 2);
    zbateri = misca(dt / 2) || zbateri;
    zbateri = deseneaza(dt) || zbateri;
    if (zbateri) treaz = t + 350;
    if (seVede && (t < treaz || (!liniste && ordine.length))) cadru = requestAnimationFrame(bucla);
  }
  function trezeste() {
    if (!viu) return;
    const acum = performance.now();
    treaz = Math.max(treaz, acum + 350);
    if (!cadru && seVede) { inainte = acum - 16; cadru = requestAnimationFrame(bucla); }
  }

  // ---------- legăturile cu pagina ----------

  /* Un deget pus pe o piesă n-are voie să deruleze pagina; pus pe lângă, are. De obicei „pointerdown”
     vine înaintea lui „touchstart”, deci piesa e deja în mână; unde nu, se caută acum. */
  const laAtingere = (e) => { if (mana || (!serbare && subDeget(...dinEveniment(e.touches[0]), true) != null)) e.preventDefault(); };
  const iese = () => { mouse = null; peste = null; masa.classList.remove("peste-piesa"); trezeste(); };
  const legaturi = [["pointerdown", apuca], ["pointermove", muta], ["pointerup", lasa], ["pointercancel", lasa], ["pointerleave", iese]];
  legaturi.forEach(([ce, f]) => masa.addEventListener(ce, f));
  masa.addEventListener("touchstart", laAtingere, { passive: false });
  // Întors din altă aplicație, telefonul poate să fi golit pânza: se desenează din nou, și dacă masa dormea.
  const laIntoarcere = () => { if (!document.hidden) trezeste(); };
  canvas.addEventListener("webglcontextrestored", laIntoarcere);
  document.addEventListener("visibilitychange", laIntoarcere);
  const marime = new ResizeObserver(masoara);
  [masa, plansa, tava].forEach((el) => marime.observe(el));
  const vedere = new IntersectionObserver(([x]) => { seVede = x.isIntersecting; if (seVede) trezeste(); });
  vedere.observe(canvas);
  masoara();

  return {
    incepe, soseste, pune, masoara,
    get inTava() { return [...ordine]; },
    get asezate() { return [...B.values()].filter((b) => b.unde === "loc").map((b) => b.i); },
    /** Unde e piesa pe pagină, pentru probe și pentru săgeata de ajutor. */
    unde(i) { const b = B.get(i), r = canvas.getBoundingClientRect(); return b && { x: r.left + b.x, y: r.top + b.y, loc: locul(i).map((v, k) => v + [r.left, r.top][k]), z: b.z, stare: b.unde }; },
    opreste() {
      viu = false;
      cancelAnimationFrame(cadru);
      marime.disconnect(); vedere.disconnect();
      legaturi.forEach(([ce, f]) => masa.removeEventListener(ce, f));
      masa.removeEventListener("touchstart", laAtingere);
      canvas.removeEventListener("webglcontextrestored", laIntoarcere);
      document.removeEventListener("visibilitychange", laIntoarcere);
      pictor.opreste();
    },
  };
}
