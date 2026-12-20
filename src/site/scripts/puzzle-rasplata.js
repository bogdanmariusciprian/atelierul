// =========================================================
// PUZZLE: răsplata. După o rundă fără nicio greșeală, piesa câștigată vine din adânc, învârtindu-se
// cu spatele de carton la vedere, și se întoarce cu fața. Se lasă rotită, cu degetul ori cu mouse-ul.
//
// CE PIESĂ E hotărăște serverul, în clipa în care încheie runda (migrarea 0148). Aici se întreabă
// care a fost și se arată. Dacă netul pică tocmai atunci, piesa e oricum în cont.
//
// Jocurile cheamă rasplateste(), din joc-comun.js; modulul acesta se aduce abia la prima rundă
// perfectă. Stilurile: puzzle-rasplata.css.
// =========================================================
import { piesaDinRunda, puzzleleMele, aduImaginea } from "../../shared/scripts/puzzle-repo.js";
import { isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { countNoun } from "../../shared/scripts/format.js";
import { calm, puneStilul, puneLitera } from "./joc-comun.js";
import { efect, sunetPornit } from "./joc-sunet.js";
import { taie, corpuri, drum } from "./puzzle-piese.js";
import { faPictorul, faScantei, faConfeti } from "./puzzle-3d.js";
import { scena } from "./puzzle-scena.js";

const LUMINA = [-0.46, -0.62, 0.92];
const TUR = Math.PI * 2;
const INTRARE = 1.15; // cât ține drumul piesei până în fața ta, în secunde
const prinde = (v, min, max) => Math.min(max, Math.max(min, v));
const somn = (ms) => new Promise((gata) => setTimeout(gata, ms));

const SEMN = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 10h6.2a3.6 3.6 0 1 1 6.6 0H24v6.2a3.6 3.6 0 1 1 0 6.6V29H5z" fill="currentColor"/></svg>`;

/** Rândul de pe ecranul de la sfârșit și, pentru elev, piesa în mijlocul ecranului.
 *  `loc`: cutia goală de pe ecran; `runda`: runda salvată în cont, ori null. */
export async function rasplateste(loc, runda) {
  await puneStilul("puzzle-rasplata.css");
  const scrie = (html) => { if (loc.isConnected) { loc.className = "pzr-rand"; loc.innerHTML = `${SEMN}<p>${html}</p>`; } };

  if (isAdmin()) {
    scrie(`Fără nicio greșeală: un elev ar fi primit acum o piesă de puzzle. <button type="button">Arată-mi</button>`);
    loc.querySelector("button")?.addEventListener("click", async () => {
      const taiere = taie({ coloane: 5, randuri: 4, raport: 0.8, samanta: 0 });
      arataPiesa({ poza: await scena(), taiere, piesa: 6 + Math.floor(Math.random() * 3), are: 7, din: 20, al: 1 });
    });
    return;
  }
  if (!isLoggedIn()) {
    scrie(`Fără nicio greșeală! Cu un cont, primeai acum o piesă de puzzle. <a href="/comunitate/login/">Intră în cont</a> <a href="#puzzle">Vezi cum e</a>`);
    loc.querySelector("a")?.addEventListener("click", intoarceAiciDupaConectare);
    return;
  }
  if (!runda) return;

  const dela = performance.now(), r = await piesaDinRunda(runda);
  if (!r) return;
  if (r.necunoscut) return scrie(`Ai câștigat o piesă de puzzle. <a href="#puzzle">Te așteaptă în tavă</a>`);
  if (r.toate) { // le are pe toate, ori încă nu e niciun puzzle în joc: atunci nu se spune nimic
    const are = (await puzzleleMele())?.lista.some((p) => p.piese.length);
    return are ? scrie(`Fără nicio greșeală! Ai deja toate piesele, din toate puzzle-urile. <a href="#puzzle">Vezi-le</a>`) : undefined;
  }
  const { puzzle, piesa, are, din, al } = r;
  scrie(`Ai câștigat o piesă de puzzle: ai ${are} din ${din}. <a href="#puzzle">Așaz-o la locul ei</a>`);
  const poza = await aduImaginea(puzzle.fisier);
  // Întâi se vede punctajul; piesa vine după el.
  await somn(Math.max(0, 1300 - (performance.now() - dela)));
  if (!poza || !loc.isConnected || document.querySelector("dialog[open]")) return;
  arataPiesa({ poza, taiere: taie({ coloane: puzzle.coloane, randuri: puzzle.randuri, raport: puzzle.raport, samanta: puzzle.id }), piesa, are, din, al });
}

const litere = (t) => [...t].map((l, i) => (l === " " ? " " : `<span style="--i:${i}">${l}</span>`)).join("");

function spune(are, din, al) {
  if (are === din) return `E ultima: acum le ai pe toate ${din}. Așaz-o și vezi imaginea întreagă.`;
  if (are === 1) return al > 1 ? `E prima din puzzle-ul cu numărul ${al}.` : `E prima. Strânge-le pe toate ${din} și afli ce se ascunde în imagine.`;
  return `Ai ${are} din ${countNoun(din, "piesă", "piese")}.`;
}

/** Fereastra cu piesa, pe tot ecranul. */
export function arataPiesa({ poza, taiere, piesa, are, din, al = 1 }) {
  puneLitera("Grandstander:wght@600;700;800");
  const d = document.createElement("dialog");
  d.className = "pzr";
  d.setAttribute("aria-labelledby", "pzr-titlu");
  d.innerHTML = `<div class="pzr-raze" aria-hidden="true"></div>
    <header class="pzr-sus"><h2 id="pzr-titlu" aria-label="Rundă perfectă!"><span aria-hidden="true">${litere("Rundă perfectă!")}</span></h2><p>Ai câștigat o piesă de puzzle.</p></header>
    <div class="pzr-loc"></div>
    <footer class="pzr-jos">
      <div class="pzr-pline" aria-hidden="true">${Array.from({ length: din }, (_, i) => `<i class="${i < are - 1 ? "da" : i === are - 1 ? "nou" : ""}"></i>`).join("")}</div>
      <p>${spune(are, din, al)}</p>
      <div class="pzr-acte"><a class="pzr-btn pzr-btn--da" href="#puzzle">Așaz-o în puzzle</a><button type="button" class="pzr-btn">Mai târziu</button></div>
    </footer>
    <canvas class="pzr-panza" aria-hidden="true"></canvas>`;
  document.body.appendChild(d);
  const inchide = () => d.close();
  d.addEventListener("click", (e) => { if (e.target.closest(".pzr-btn")) inchide(); });
  window.addEventListener("hashchange", inchide, { once: true });
  d.showModal();
  d.querySelector(".pzr-btn--da").focus({ preventScroll: true });

  const opreste = invarte(d, { poza, taiere, piesa }) || simpla(d, { poza, taiere, piesa });
  d.addEventListener("close", () => { window.removeEventListener("hashchange", inchide); opreste(); d.remove(); });
}

/* Fără WebGL2: piesa, desenată plat. */
function simpla(d, { poza, taiere, piesa }) {
  const p = taiere.piese[piesa], l = taiere.latura * 1650, h = taiere.raport * 1000;
  d.querySelector(".pzr-loc").innerHTML = `<svg viewBox="${p.cx * 1000 - l / 2} ${p.cy * 1000 - l / 2} ${l} ${l}" aria-hidden="true">
    <defs><pattern id="pzr-p" patternUnits="userSpaceOnUse" width="1000" height="${h}"><image href="${poza.url}" width="1000" height="${h}" preserveAspectRatio="none"/></pattern></defs>
    <path d="${drum(p.contur, true)}" fill="url(#pzr-p)" stroke="rgb(0 0 0 / .4)" stroke-width="3"/></svg>`;
  d.classList.add("e-aici");
  efect("piesa");
  return () => {};
}

/* Piesa adevărată. Întoarce cum se oprește, ori null fără WebGL2. */
function invarte(d, { poza, taiere, piesa }) {
  const canvas = d.querySelector(".pzr-panza"), loc = d.querySelector(".pzr-loc"), liniste = calm();
  const pictor = faPictorul(canvas, corpuri(taiere), { latura: taiere.latura });
  if (!pictor) return null;
  pictor.poza(poza.harta);
  const scantei = faScantei(), confeti = faConfeti();
  const b = { i: piesa, x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, folie: 1 };
  const rot = { x: 0, y: 0, vx: 0, vy: 0 };   // cât a învârtit-o elevul
  let W = 1, H = 1, cx = 0, cy = 0, lat = 1, fin = 2, lente = 0;
  let t = liniste ? INTRARE : -0.12, inainte = performance.now(), cadru = 0, ajunsa = false, sunat = false;
  let spre = [0, 0], tras = null;

  function masoara() {
    W = innerWidth; H = innerHeight;
    pictor.marime(W, H, fin);
    const r = loc.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    lat = Math.min(r.width * 0.5, r.height * 0.6, 230) / taiere.latura;
  }

  function aAjuns() {
    ajunsa = true;
    d.classList.add("e-aici");
    if (sunetPornit()) navigator.vibrate?.([18, 40, 30]);
    if (liniste) return;
    const r = lat * taiere.latura;
    scantei.arunca(cx, cy, 20, 150, { viteza: r * 4.6, marime: 26, viata: 0.95, sus: 160 });
    for (const [x, unde] of [[-20, -0.95], [W + 20, -2.19]]) confeti.arunca(x, H * 0.82, 110, { viteza: Math.hypot(W, H) * 1.05, spre: unde, deschis: 0.4 });
  }

  function bucla(acum) {
    cadru = requestAnimationFrame(bucla);
    const brut = (acum - inainte) / 1000, dt = prinde(brut, 0.001, 0.034);
    inainte = acum; t += dt;
    if (brut < 0.2) { lente = brut > 0.026 ? lente + 1 : Math.max(0, lente - 0.5); if (lente > 24 && fin > 1) { fin = fin > 1.5 ? 1.5 : 1; lente = 0; pictor.marime(W, H, fin); } }
    const u = prinde(t / INTRARE, 0, 1), e = 1 - (1 - u) ** 3, ramas = 1 - e, D = pictor.departe;
    if (!sunat && u > 0.72) { sunat = true; efect("piesa"); }
    if (!ajunsa && u === 1) aAjuns();

    // Cât o ții, se învârte după deget; lăsată, se întoarce singură cu fața.
    if (!tras) {
      for (const k of ["x", "y"]) {
        const tinta = Math.round(rot[k] / TUR) * TUR;
        rot[`v${k}`] += ((tinta - rot[k]) * 26 - rot[`v${k}`] * 3.4) * dt;
        rot[k] += rot[`v${k}`] * dt;
      }
    }
    const dupa = Math.max(0, t - INTRARE), salt = liniste ? 0 : Math.exp(-5.5 * dupa) * Math.sin(dupa * 17) * (ajunsa ? 1 : 0);
    const a = -0.6 + e * 3.4, raza = Math.min(W, H) * 0.34 * ramas;
    b.x = cx + Math.cos(a) * raza; b.y = cy + Math.sin(a) * raza + (liniste ? 0 : Math.sin(t * 1.7) * 5);
    b.z = -D * 7 * ramas ** 1.6 + 30;
    b.s = lat * (1 + salt * 0.16);
    b.rx = ramas * 2.2 + rot.x - spre[1] * 0.55; b.ry = ramas * Math.PI * 5 + rot.y + spre[0] * 0.7 + (liniste ? 0 : Math.sin(t * 0.9) * 0.12);
    b.rz = ramas * 1.4 + (liniste ? -0.06 : Math.sin(t * 1.1) * 0.05 - 0.05);
    b.folie = 0.45 + 0.55 * Math.exp(-dupa * 0.9);
    if (!liniste && u > 0.05 && u < 1) scantei.arunca(b.x, b.y, b.z, 3, { viteza: 90, marime: 20, viata: 0.7 });
    if (!liniste && ajunsa && Math.random() < dt * 5) { const g = Math.random() * TUR, r = lat * taiere.latura * 0.7; scantei.arunca(b.x + Math.cos(g) * r, b.y + Math.sin(g) * r, 40, 1, { viteza: 24, marime: 20, viata: 0.9 }); }
    scantei.pas(dt); confeti.pas(dt, H);
    pictor.deseneaza({ timp: t, lum: [LUMINA[0] + spre[0] * 0.8, LUMINA[1] + spre[1] * 0.8, LUMINA[2]], sus: [b], umbraSus: ajunsa ? 22 : 0, scantei: scantei.date, confeti: confeti.date });
  }

  const peMouse = (e) => { if (e.pointerType === "mouse" && !liniste) spre = [prinde((e.clientX - cx) / W, -0.5, 0.5), prinde((e.clientY - cy) / H, -0.5, 0.5)]; };
  const apuca = (e) => { tras = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; loc.setPointerCapture?.(e.pointerId); loc.classList.add("trage"); };
  const trage = (e) => {
    if (tras?.id !== e.pointerId) return;
    const acum = performance.now(), dt = Math.max(8, acum - tras.t) / 1000, dx = (e.clientX - tras.x) * 0.013, dy = -(e.clientY - tras.y) * 0.013;
    rot.y += dx; rot.x += dy; rot.vy = prinde(dx / dt, -16, 16); rot.vx = prinde(dy / dt, -16, 16);
    Object.assign(tras, { x: e.clientX, y: e.clientY, t: acum });
  };
  const lasa = () => { tras = null; loc.classList.remove("trage"); };
  d.addEventListener("pointermove", peMouse);
  loc.addEventListener("pointerdown", apuca); loc.addEventListener("pointermove", trage);
  loc.addEventListener("pointerup", lasa); loc.addEventListener("pointercancel", lasa);
  const ochi = new ResizeObserver(masoara);
  ochi.observe(d); ochi.observe(loc);
  masoara();
  cadru = requestAnimationFrame(bucla);
  return () => { cancelAnimationFrame(cadru); ochi.disconnect(); pictor.opreste(); };
}
