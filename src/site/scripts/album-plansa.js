// =========================================================
// ALBUMUL: planșa imaginii. Piesele noi vin din adânc, învârtindu-se, se arată o clipă, apoi
// zboară SINGURE la locul lor și cad în el cu o undă care trece prin toată imaginea. Când cade
// ultima, piesele se răstoarnă în val, iar muchiile se topesc: rămâne imaginea întreagă.
//
// Desenul îl face puzzle-3d.js, forma pieselor vine din puzzle-piese.js, iar ce se scrie și ce se
// salvează hotărăște album.js. Pânza acoperă primul ecran al ferestrei, ca piesele să zboare pe
// deasupra; planșa e HTML obișnuit, dedesubt, și se înclină puțin după mouse, odată cu ele.
//
// Cât nu se mișcă nimic, nu se desenează nimic.
// =========================================================
import { corpuri, drum } from "./puzzle-piese.js";
import { faPictorul, faScantei, faConfeti } from "./puzzle-3d.js";

const LUMINA = [-0.46, -0.62, 0.92], TUR = Math.PI * 2;
const INTRARE = 1.05, SE_ARATA = 1.1, ZBOR = 0.95, CADERE = 0.62; // secunde
const IN_FATA = 3; // atâtea piese noi se arată de aproape; celelalte cad direct la locul lor
const prinde = (v, min, max) => Math.min(max, Math.max(min, v));
const lin = (a, b, v) => { const t = prinde((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Pornește planșa. `plan`: ce se înclină, cu `plansa` (locul imaginii) în el; `canvas`: pânza de peste
 *  toate; `poza`: desenul pieselor; `taiere`: ce a făcut taie(). Anunță prin `la`:
 *    apare(aCâta), pleaca(), asezare(i), serbare(), gata().
 *  null = browserul n-are WebGL2. */
export function faPlansa({ canvas, plan, plansa, taiere, poza, litera, liniste = false, la = {} }) {
  const { piese, latura, raport } = taiere, corp = corpuri(taiere);
  const pictor = faPictorul(canvas, corp, { latura, litera });
  if (!pictor) return null;
  pictor.poza(poza);
  const scantei = faScantei(), confeti = faConfeti();
  const spune = (ce, ...x) => la[ce]?.(...x);

  const B = new Map(); // i → corpul piesei: { i, unde: "loc" | "vine" | "cade" | "zbor", x, y, z, s, … }
  let W = 1, H = 1, X0 = 0, Y0 = 0, lat = 1, pas = 1; // pas = latura unei piese, în pixeli
  let mouse = null, rx = 0, ry = 0, topit = 0, dunga = -9, serbare = null, ritm = 1, plecate = false, asteapta = null;
  let seVad = 1; // cât se văd piesele deja așezate: cât se arată cele noi, se sting odată cu planșa
  let viu = true, cadru = 0, inainte = 0, timp = 0, treaz = 0, fin = 2, lente = 0;

  const locul = (i) => [X0 + piese[i].cx * lat, Y0 + piese[i].cy * lat];
  const pornite = () => [...B.values()].filter((b) => b.unde !== "loc");

  // ---------- așezarea pe pagină ----------

  function masoara() {
    const pana = canvas.offsetParent, din = (el) => { let x = 0, y = 0; for (let e = el; e && e !== pana; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x - canvas.offsetLeft, y - canvas.offsetTop]; };
    W = canvas.offsetWidth; H = canvas.offsetHeight;
    if (!W || !H) return;
    pictor.marime(W, H, fin);
    [X0, Y0] = din(plansa);
    X0 += plansa.clientLeft; Y0 += plansa.clientTop;
    lat = plansa.clientWidth; pas = latura * lat;
    const [x, y] = din(plan);
    plan.style.transformOrigin = `${W / 2 - x}px ${H / 2 - y}px`; // se înclină în jurul mijlocului pânzei
    for (const b of B.values()) if (b.unde === "loc") { [b.x, b.y] = locul(b.i); b.s = lat; }
    const fata = [...B.values()].filter((b) => b.unde === "vine");
    fata.forEach((b, k) => { b.spre = inFata(k, fata.length); });
    trezeste();
  }
  /* Unde stă, în fața ta, a câta piesă din câte. */
  function inFata(k, n) {
    const l = Math.min(W / (n + 0.7) / 1.2, H * 0.3, 215);
    return { x: W / 2 + (k - (n - 1) / 2) * l * 1.36, y: H * 0.5, s: l / latura };
  }

  const corpNou = (i, unde) => { const [x, y] = locul(i); return { i, unde, x, y, z: 0, s: lat, rx: 0, ry: 0, rz: 0, folie: 0, aprins: 0, alfa: 1, faza: i * 1.7 }; };

  /** Ce are deja elevul, la locul lui. `toata`: imaginea e gata, fără muchii. */
  function incepe({ asezate = [], toata = false }) {
    B.clear();
    asezate.forEach((i) => B.set(i, corpNou(i, "loc")));
    topit = toata ? 1 : 0; dunga = -9; serbare = null;
    trezeste();
  }

  /** Vin piese noi și se așază singure. Se împlinește când toate sunt la locul lor (iar dacă imaginea e
   *  gata, după sărbătoare). */
  function vin(noi) {
    return new Promise((gata) => {
      asteapta = gata; plecate = false; ritm = 1;
      if (liniste) { // apar la locul lor, luminate
        noi.forEach((i) => { B.set(i, Object.assign(corpNou(i, "loc"), { aprins: 1.2, stinge: true })); spune("asezare", i); });
        return incheie();
      }
      const n = Math.min(IN_FATA, noi.length);
      noi.forEach((i, k) => {
        const b = corpNou(i, k < n ? "vine" : "cade");
        if (k < n) Object.assign(b, { t: -0.08 - k * 0.2, a_cata: k, pleaca: INTRARE + SE_ARATA + (n - 1 - k) * 0.2 + k * 0.62, spre: inFata(k, n), folie: 1 });
        else Object.assign(b, { t: -(INTRARE + SE_ARATA + n * 0.62 + 0.35 + (k - n) * 0.15), alfa: 0 });
        B.set(i, b);
      });
      trezeste();
    });
  }
  /** Elevul nu mai așteaptă: totul de trei ori mai repede. */
  function grabeste() { if (pornite().length) ritm = 3; }

  function incheie() {
    if (pornite().length || serbare) return;
    if (B.size === piese.length && !topit) { serbare = { t: liniste ? 99 : -0.5 }; spune("serbare"); trezeste(); return; }
    const gata = asteapta;
    asteapta = null; ritm = 1;
    gata?.();
  }

  // ---------- un pas de timp ----------

  /* Din adânc, în spirală, până în fața ta. */
  function vine(b, dt) {
    b.t += dt;
    const { x, y, s } = b.spre, u = prinde(b.t / INTRARE, 0, 1), e = 1 - (1 - u) ** 3, ramas = 1 - e;
    const unghi = -0.6 + b.a_cata * 2.1 + e * 3.4, raza = Math.min(W, H) * 0.34 * ramas, dupa = Math.max(0, b.t - INTRARE);
    b.x = x + Math.cos(unghi) * raza; b.y = y + Math.sin(unghi) * raza + Math.sin(timp * 1.7 + b.faza) * 5 * e;
    b.z = -pictor.departe * 7 * ramas ** 1.6 + 30;
    b.s = s * (1 + Math.exp(-5.5 * dupa) * Math.sin(dupa * 17) * 0.16);
    b.rx = ramas * 2.2; b.ry = ramas * Math.PI * 5 + Math.sin(timp * 1.3 + b.faza) * 0.24; b.rz = ramas * 1.4 + Math.sin(timp * 1.1 + b.faza) * 0.06;
    b.folie = 0.5 + 0.5 * Math.exp(-dupa * 0.9);
    if (u > 0.05 && u < 1) scantei.arunca(b.x, b.y, b.z, 2, { viteza: 90, marime: 20, viata: 0.7 });
    if (!b.ajunsa && u > 0.74) { b.ajunsa = true; spune("apare", b.a_cata); }
    if (!b.scanteiat && u === 1) { b.scanteiat = true; scantei.arunca(x, y, 20, 60, { viteza: s * latura * 4, marime: 24, viata: 0.9, sus: 160 }); }
    if (b.t < b.pleaca) return;
    b.unde = "zbor";
    b.zbor = { t: 0, de: { x: b.x, y: b.y, z: b.z, s: b.s, rx: b.rx, ry: b.ry, rz: b.rz } };
    if (!plecate) { plecate = true; spune("pleaca"); }
  }

  function zboara(b, dt) {
    const { de } = b.zbor, t = Math.min(1, (b.zbor.t += dt / ZBOR)), e = t * t * (3 - 2 * t), j = 1 - (1 - Math.min(1, t * 1.15)) ** 3, [x, y] = locul(b.i);
    b.x = de.x + (x - de.x) * e; b.y = de.y + (y - de.y) * e; b.s = de.s + (lat - de.s) * j;
    b.z = de.z * (1 - t * t) + Math.sin(Math.PI * t) * pas * 1.7;
    b.rx = de.rx * (1 - e) - TUR * e; b.ry = de.ry * (1 - e); b.rz = de.rz * (1 - e);
    if (t === 1) aterizata(b);
  }

  /* De la ochiul tău, drept la locul ei. */
  function cade(b, dt) {
    b.t += dt;
    if (b.t < 0) return;
    if (!plecate) { plecate = true; spune("pleaca"); }
    const u = Math.min(1, b.t / CADERE), k = 1 - u * u;
    b.alfa = Math.min(1, u * 5);
    b.z = pictor.departe * 0.62 * k; b.rx = k * 2.4; b.ry = k * (b.i % 2 ? 2 : -2); b.rz = k;
    if (u === 1) aterizata(b);
  }

  function aterizata(b) {
    Object.assign(b, { unde: "loc", z: 0, rx: 0, ry: 0, rz: 0, s: lat, folie: 0, alfa: 1, aprins: 0.5, stinge: true, zbor: null });
    [b.x, b.y] = locul(b.i);
    const c = piese[b.i].contur;
    for (let k = 0; k < c.length; k += 3) {
      const [x, y] = [X0 + c[k][0] * lat, Y0 + c[k][1] * lat];
      scantei.arunca(x, y, corp.gros * lat, 1, { viteza: pas * 1.5, marime: 15 + pas * 0.06, viata: 0.6, unghi: Math.atan2(y - b.y, x - b.x) + (Math.random() - 0.5) });
    }
    unda(b);
    spune("asezare", b.i);
    incheie();
  }

  /* Unda care pleacă din piesa pusă: fiecare piesă tresare după cât de departe e. */
  function unda(b) {
    for (const p of B.values()) {
      if (p.unde !== "loc" || p === b) continue;
      const dx = (p.x - b.x) / pas, dy = (p.y - b.y) / pas, d = Math.hypot(dx, dy) || 1;
      p.val = { t: -d * 0.045, tare: Math.exp(-d * 0.42), x: dx / d, y: dy / d };
    }
    b.val = { t: 0, tare: 0.35, x: 0, y: 0 };
    serbareDe = b.i;
  }
  let serbareDe = 0; // de la ce piesă pornește valul de la sfârșit

  function misca(dt) {
    let zbateri = false;
    for (const b of B.values()) {
      if (b.unde !== "loc") {
        (b.unde === "vine" ? vine : b.unde === "zbor" ? zboara : cade)(b, dt * ritm);
        zbateri = true;
        continue;
      }
      if (b.stinge) { b.aprins -= dt * (liniste ? 0.35 : 1.1); if (b.aprins <= 0) { b.aprins = 0; b.stinge = false; } zbateri = true; }
      if (b.val) {
        const v = b.val, u = (v.t += dt) / 0.42;
        if (u >= 1) { b.val = null; b.z = b.rx = b.ry = 0; } else if (u > 0) {
          const f = Math.sin(Math.PI * u) * v.tare, g = Math.cos(Math.PI * u) * v.tare * 0.2 * (1 - u);
          b.z = f * pas * 0.26; b.rx = -v.y * g; b.ry = v.x * g;
        }
        zbateri = true;
      }
    }
    if (serbare) { sarbatoreste(dt); zbateri = true; }
    const s = scantei.pas(dt), c = confeti.pas(dt, H);
    return zbateri || s || c;
  }

  /* Imaginea e gata: valul de răsturnări, apoi muchiile se topesc și trece o dungă de lumină. */
  function sarbatoreste(dt) {
    const s = serbare, de = piese[serbareDe];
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
        b.z = Math.sin(Math.PI * u) * pas * 1.25; b[r.ax] = r.semn * TUR * u * u * (3 - 2 * u);
      }
    }
    const dupa = s.t - (s.pana ?? 9);
    if (dupa <= 0) return;
    if (!s.confeti) {
      s.confeti = true;
      if (!liniste) for (const [x, spre] of [[-20, -0.95], [W + 20, -2.19]]) confeti.arunca(x, H * 0.82, 125, { viteza: Math.hypot(W, H) * 1.05, spre, deschis: 0.42 });
      spune("gata");
    }
    topit = Math.max(topit, lin(0, 0.9, dupa));
    dunga = -0.5 + (dupa / 1.5) * (2 + raport * 0.6);
    if (dupa > 1.6) { serbare = null; dunga = -9; topit = 1; incheie(); }
  }

  // ---------- cadrele ----------

  function deseneaza(dt) {
    const nx = mouse ? prinde(mouse[0] / W - 0.5, -0.6, 0.6) : 0, ny = mouse ? prinde(mouse[1] / H - 0.5, -0.6, 0.6) : 0;
    const cat = liniste || pornite().length ? 0 : 0.11, k = 1 - Math.exp(-5 * dt), [tx, ty] = [-ny * cat, nx * cat];
    const seInclina = Math.abs(tx - rx) + Math.abs(ty - ry) > 0.0006;
    rx += (tx - rx) * k; ry += (ty - ry) * k;
    plan.style.transform = Math.abs(rx) + Math.abs(ry) < 0.0004 ? "" : `perspective(${pictor.departe}px) rotateY(${ry}rad) rotateX(${rx}rad)`;
    seVad += ((pornite().length && !plecate ? 0 : 1) - seVad) * (1 - Math.exp(-14 * dt));
    const jos = [], sus = [];
    let inalt = 0;
    for (const b of B.values()) {
      if (b.t < 0 && b.unde !== "loc") continue; // încă n-a pornit
      b.topit = topit; b.dunga = b.unde === "loc" ? dunga : -9;
      if (b.unde === "loc") { b.alfa = seVad; if (seVad < 0.01) continue; }
      if (b.unde !== "loc" || b.z > pas * 0.2) { sus.push(b); if (b.z > 0) inalt = Math.max(inalt, b.z); } else jos.push(b);
    }
    pictor.deseneaza({ timp, lum: [LUMINA[0] + nx * 0.7, LUMINA[1] + ny * 0.7, LUMINA[2]], inclinat: [rx, ry], jos, sus,
      umbraSus: plecate || !pornite().length ? 6 + Math.min(inalt, 260) * 0.13 : 0, scantei: scantei.date, confeti: confeti.date });
    return seInclina;
  }

  function bucla(t) {
    cadru = 0;
    if (!viu) return;
    const brut = (t - inainte) / 1000, dt = prinde(brut, 0.001, 0.034);
    inainte = t; timp += dt;
    // Un telefon care nu ține pasul primește o pânză mai puțin fină.
    if (brut < 0.2) { lente = brut > 0.026 ? lente + 1 : Math.max(0, lente - 0.5); if (lente > 24 && fin > 1) { fin = fin > 1.5 ? 1.5 : 1; lente = 0; pictor.marime(W, H, fin); } }
    let zbateri = misca(dt / 2);
    zbateri = misca(dt / 2) || zbateri;
    if (deseneaza(dt) || zbateri) treaz = t + 350;
    if (t < treaz) cadru = requestAnimationFrame(bucla);
  }
  function trezeste() {
    if (!viu) return;
    const acum = performance.now();
    treaz = Math.max(treaz, acum + 350);
    if (!cadru) { inainte = acum - 16; cadru = requestAnimationFrame(bucla); }
  }

  // ---------- legăturile cu pagina ----------

  const fereastra = canvas.closest("dialog") || document;
  const muta = (e) => { if (e.pointerType !== "mouse") return; const r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; trezeste(); };
  const iese = () => { mouse = null; trezeste(); };
  fereastra.addEventListener("pointermove", muta);
  fereastra.addEventListener("pointerleave", iese);
  // Întors din altă aplicație, telefonul poate să fi golit pânza: se desenează din nou, și dacă dormea.
  const laIntoarcere = () => { if (!document.hidden) trezeste(); };
  canvas.addEventListener("webglcontextrestored", laIntoarcere);
  document.addEventListener("visibilitychange", laIntoarcere);
  const marime = new ResizeObserver(masoara);
  [canvas, plansa].forEach((el) => marime.observe(el));
  masoara();

  return {
    incepe, vin, grabeste,
    poza(p) { pictor.poza(p); trezeste(); },
    get asezate() { return [...B.values()].filter((b) => b.unde === "loc").map((b) => b.i); },
    /** Unde e piesa pe ecran, pentru probe. */
    unde(i) { const b = B.get(i), r = canvas.getBoundingClientRect(); return b && { x: r.left + b.x, y: r.top + b.y, loc: locul(i).map((v, k) => v + [r.left, r.top][k]), z: b.z, stare: b.unde }; },
    opreste() {
      viu = false;
      cancelAnimationFrame(cadru);
      marime.disconnect();
      fereastra.removeEventListener("pointermove", muta);
      fereastra.removeEventListener("pointerleave", iese);
      canvas.removeEventListener("webglcontextrestored", laIntoarcere);
      document.removeEventListener("visibilitychange", laIntoarcere);
      plan.style.transform = "";
      pictor.opreste();
    },
  };
}

/** Planșa pentru browserele fără WebGL2 (calculatoare vechi, plăci video blocate): aceleași piese, desenate
 *  plat; cele noi se aprind la locul lor. Se poartă în afară ca faPlansa. */
export function faPlansaSimpla({ plansa, taiere, poza, la = {} }) {
  const { piese, raport } = taiere, h = raport * 1000, puse = new Set();
  const c = plansa.appendChild(document.createElement("canvas"));
  c.className = "alb-plat"; c.width = 1000; c.height = Math.round(h);
  const g = c.getContext("2d");
  function deseneaza(noua = -1) {
    g.clearRect(0, 0, c.width, c.height);
    for (const i of puse) {
      const contur = new Path2D(drum(piese[i].contur, true));
      g.save(); g.clip(contur); g.drawImage(poza, 0, 0, 1000, h); g.restore();
      g.lineWidth = i === noua ? 12 : 3; g.strokeStyle = i === noua ? "#ffd95e" : "rgb(0 0 0 / 0.4)";
      if (puse.size < piese.length || i === noua) g.stroke(contur);
    }
  }
  return {
    incepe({ asezate = [] }) { puse.clear(); asezate.forEach((i) => puse.add(i)); deseneaza(); },
    async vin(noi) {
      la.pleaca?.();
      for (const i of noi) { puse.add(i); deseneaza(i); la.apare?.(0); la.asezare?.(i); await new Promise((gata) => setTimeout(gata, 420)); }
      if (puse.size === piese.length) { la.serbare?.(); la.gata?.(); }
      deseneaza();
    },
    grabeste() {}, poza(p) { poza = p; deseneaza(); },
    get asezate() { return [...puse]; },
    unde() { return null; },
    opreste() { c.remove(); },
  };
}
