// =========================================================
// #LaTablă, redactare: de la 5 la 18 enunțuri. „Ora cu elevul.”
//
// Tabla aleasă de Marius dintre modelele din Grafica/Machete/tabla-redactare-modele
// (v01-simplu.html, „Ora cu elevul”, varianta simplă) și trecută pe site pe
// 1 decembrie 2026, în locul tablei de dinainte, pe care o găsea greoaie.
//
// CINE CE VEDE
//   · Profesorul (adminul), în afara orei, are două file: „Oră nouă” (alege cu
//     cine lucrează: un elev de la meditații, toată clasa ori doar el, apoi
//     lucrarea, opera și eseul, fișele, și începe ora) și „Lucrări” (ale
//     elevilor de la meditații, ale clasei și modelele lui).
//   · La oră, tabla e LUCRAREA: o scriu profesorul și, dacă îi dă voie, elevul.
//     Lucrarea unui elev stă în contul elevului; a clasei și modelele, în contul
//     profesorului. Se salvează la fiecare literă (tabla-redactare-sync.js).
//   · Elevul de la meditații vede ora lui singur, de îndată ce începe; în
//     rest își scrie lucrările singur, iar profesorul vede că scrie acum și
//     poate intra la el (lucrul lui devine oră).
//   · Elevul fără meditații își scrie lucrările singur; profesorul nu vede
//     nimic din ce face el. La ora cu toată clasa, oricine (și fără cont)
//     poate intra ca Guest și vede tabla, fără nume.
//
// Datele: `redactare-repo.js` (0121). Eseul pe trepte: tabla-redactare-trepte.js.
// Nimic nu se întreabă cu alert/confirm: ștergerile se pot anula câteva secunde.
// =========================================================
import { isAdmin, CURRENT_USER, iaLocal, punLocal } from "../../shared/scripts/session.js";
import * as R from "../../shared/scripts/redactare-repo.js";
import {
  esc, copie, ziFrumoasa, ziDeAzi, oraAcum, deCand, TIPURI, tipul, OPERE, opera, operaLucrarii, tipuriPentru,
  titluLucrare, titluRand, foaia, numara, cheile, urmatoarea, numeTreapta, atinse, deLaElevi, deDeschis,
  fileTrepte, miniTrepte, citesteFoaia, foaieLibera, nuSeSterge, undeE, incapeUnul, paragrafele, roman,
  idNou, lucrareGoala, normalizeaza, deTrimis,
} from "./tabla-redactare-trepte.js";
import { lucrareVie } from "./tabla-redactare-sync.js";
import { deseneazaFisa, fisaBuna } from "./tabla-redactare-fisa.js";

/* ================= cine sunt ================= */
const EU = { id: null, admin: false, meditatii: false, nume: "" };
const PALETA = ["#0891b2", "#7c3aed", "#db2777", "#16a34a", "#ca8a04", "#475569", "#b45309", "#0f766e"];
const culoareDin = (id) => PALETA[[...String(id || "")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETA.length];
const ELEVI = new Map();          // profesorul: elevii de la meditații, userId → { nume, culoare }
let eleviEroare = false;
const prenume = (nume) => String(nume || "").trim().split(/\s+/)[0] || "";
const initiale = (nume) => String(nume || "?").trim().split(/\s+/).map((x) => x[0] || "").join("").slice(0, 2).toUpperCase() || "?";
/** Elevul unei lucrări (id-ul lui) ori null: a clasei ori un model al profesorului. */
const elevul = (l) => (!l || l.clasa ? null : EU.admin ? (l.user_id === EU.id ? null : l.user_id) : l.user_id);
function cineE(uid) {
  if (!uid) return null;
  if (EU.admin) { const e = ELEVI.get(uid); return { nume: e?.nume || "Elev", culoare: e?.culoare || culoareDin(uid) }; }
  return uid === EU.id ? { nume: EU.nume || "Tu", culoare: culoareDin(uid) } : null;
}
const av = (uid) => { const c = cineE(uid); return `<i class="av" style="--av:${c?.culoare || "#0891b2"}">${esc(initiale(c?.nume))}</i>`; };
const AV_CLASA = `<i class="av" style="--av:#475569" aria-hidden="true">👥</i>`;
const AV_EU = `<i class="av" style="--av:#ea580c" aria-hidden="true">✎</i>`;

/* ================= starea ================= */
let ora = null;                   // rândul orei (redactare_ora), cât am voie să-l văd
const randuri = new Map();        // id → rândul din bază (cum a venit)
const lucrari = new Map();        // id → lucrarea, gata de lucru (cu pașii nesalvați încă)
const vii = new Map();            // id → lucrarea vie (se salvează singură), pentru cele deschise pe tablă
let vie = null;                   // lucrarea de pe tablă acum
let singuri = [];                 // cine scrie singur acum: [{ e, l, n }] (doar elevii de la meditații)
let scrieAcum = null;             // elevul orei scrie acum aici: { e, n, id, la }
let canal = null;                 // canalul tablei (cine scrie singur, cine scrie la oră)
const sesiune = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* nimic */ } return null; };
let invitat = sesiune("redactare:invitat") === "1";   // a intrat ca Guest la ora cu clasa
let vedere = sesiune("redactare:vedere") === "lucrari" ? "lucrari" : "start";
let solo = iaLocal("redactare:solo");                    // elevul își scrie singur o lucrare: { id, n }
let marime = Number(iaLocal("redactare:marime")) || 1;
const oraActiva = () => !!ora?.lucrare_id;
const lucr = (id) => lucrari.get(id) || null;
const fise = () => (Array.isArray(ora?.fise) ? ora.fise.map(fisaBuna).filter(Boolean) : []);
let anaUrmeaza = true, anaTreapta = null;   // elevul de la oră poate răsfoi singur treptele
let fisaAleasa = null;                      // ce fișă se vede, când sunt mai multe
let pregatire = null;                       // alegerile de pe ecranul de start
let porneste = false;                       // „Începe ora” e pe drum

/* ================= lucrările: din bază și înapoi ================= */
/** Un rând venit din bază (citit, nou, schimbat): îl ține minte și îl dă lucrării vii, dacă e deschisă. */
function primesteRand(r) {
  if (!r?.id) return null;
  const l = normalizeaza(r);
  if (!l) return null;
  randuri.set(r.id, r);
  const v = vii.get(r.id);
  if (v) { v.primeste(r); lucrari.set(r.id, v.l); } else lucrari.set(r.id, l);
  return lucrari.get(r.id);
}
function uitaLucrarea(id) {
  randuri.delete(id);
  lucrari.delete(id);
  vii.get(id)?.opreste();
  vii.delete(id);
  if (solo?.id === id) { solo = null; punLocal("redactare:solo", null); }
}
/** Lucrarea vie de pe tablă (se face o dată și rămâne cât stă pagina deschisă). */
function deschideVie(id) {
  if (vii.has(id)) return vii.get(id);
  const r = randuri.get(id);
  if (!r) return null;
  let v;
  try {
    v = lucrareVie(r, {
      laSchimbare: (l) => { lucrari.set(id, l); if (vie === v) actualizeaza(); refaListe(); },
      laSalvare: (st) => {
        if (vie === v) actualizeaza();
        if (st.fel === "inchis") toast("Lucrarea nu se mai poate salva (poate s-a șters). Ce scrii acum nu mai ajunge în cont.");
      },
    });
  } catch (e) { console.warn("deschideVie:", e?.message); return null; }
  vii.set(id, v);
  lucrari.set(id, v.l);
  return v;
}
async function incarcaLucrarea(id) {
  if (!id) return null;
  const r = await R.citesteLucrarea(id);
  return r ? primesteRand(r) : null;
}
/** O lucrare se vede aici? Profesorul nu vede nimic de la elevii fără meditații. */
function seVede(r) {
  if (EU.admin) return r.user_id === EU.id || ELEVI.has(r.user_id) || r.id === ora?.lucrare_id;
  if (EU.id && r.user_id === EU.id) return true;
  return r.id === ora?.lucrare_id && !!ora?.clasa;
}
function laRand(r) {
  if (r.sters) {
    if (!lucrari.has(r.id)) return;
    uitaLucrarea(r.id);
    deseneaza();
    refaListe();
    if (fe.open && fe.dataset.lucrare === r.id) fe.close();
    return;
  }
  if (!seVede(r)) return;
  primesteRand(r);
  if (vie?.id === r.id) actualizeaza();
  refaListe();
  if (oraActiva() && ora.lucrare_id === r.id && !cheieEcran.includes(":")) deseneaza();
}
async function laOra(r) {
  const inainte = ora;
  ora = r && !r.eroare ? r : null;
  const acum = ora?.lucrare_id || null;
  if (inainte?.lucrare_id !== acum) {
    // altă oră (ori niciuna): Guest-ul iese, elevul o ia de la capăt cu tabla profesorului
    invitat = false; sesiune("redactare:invitat", null);
    anaUrmeaza = true; anaTreapta = null; scrieAcum = null;
    // elevul orei încheiate ajunge pe pagina cu lista lui, nu înapoi în lucrarea pe care o scria singur
    if (inainte?.lucrare_id && !EU.admin && inainte.elev === EU.id) { solo = null; punLocal("redactare:solo", null); }
  }
  if (acum && !lucrari.has(acum)) await incarcaLucrarea(acum);
  if ((ora?.lucrare_id || null) !== acum) return;   // între timp a venit alta
  deseneaza();
  if (cheieEcran === "start") actualizeazaStart();
  refaFisele();
}

/* ================= salvarea ================= */
function undeSeSalveaza(l) {
  if (!l) return "";
  const e = elevul(l);
  if (e) return `la ${prenume(cineE(e)?.nume) || "elev"}`;
  return l.clasa ? "la lucrările clasei" : "la modelele tale";
}
const salvare = () => vie?.salvare || { fel: "ok", la: Date.now() };

/* ================= scrisul ================= */
let ultimaScriere = 0, ultimulSemn = 0;
function poateScrie(fel) {
  if (fel === "ora" || fel === "solo") return true;
  return fel === "elev-ora" && !!ora?.scrie && !ora.clasa && ora.elev === EU.id;
}
function laScris(n, id, text) {
  const [fel] = cheieEcran.split(":");
  if (!vie || !poateScrie(fel)) return;
  ultimaScriere = Date.now();
  vie.fa({ f: "scrie", n, id, t: text, a: EU.admin ? null : EU.id });
  // la oră, elevul spune pe canal în ce câmp scrie (profesorul vede „Ana scrie…”)
  if (fel === "elev-ora" && canal && Date.now() - ultimulSemn > 500) { ultimulSemn = Date.now(); canal.scrie({ e: EU.id, n, id }); }
}
/* Câmpurile: adaugă, șterge, încuie (oricine poate scrie acum). */
function schimbaCampuri(fel, { n, id, p, c }) {
  const [felEcran] = cheieEcran.split(":");
  if (!vie || !poateScrie(felEcran)) return;
  const l0 = vie.l;
  if (fel === "adauga") {
    if (!incapeUnul(l0, n, p, c)) { toast(c != null ? "O căsuță are cel mult 12 enunțuri." : "O parte are cel mult 12 enunțuri."); return; }
    const nou = idNou();
    if (!vie.fa({ f: "adauga", n, p, c, id: nou })) return;
    const t = F?.camp(nou);
    if (t) { t.focus({ preventScroll: true }); t.closest(".fx-rand").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    return;
  }
  if (fel === "sterge") {
    const motiv = nuSeSterge(l0, n, id);
    if (motiv) { toast(motiv); return; }
    const g = undeE(l0, n, id);
    if (!g) return;
    const parte = foaia(l0, n)[g.p];
    const vecin = parte[g.j - 1] || parte[g.j + 1];
    const aveaText = !!String(g.e.t || "").trim();
    const e = copie(g.e);
    if (!vie.fa({ f: "sterge", n, id })) return;
    if (vecin) F?.camp(vecin.id)?.focus({ preventScroll: true });
    // fără „Ești sigur?”: ștergerea se poate anula câteva secunde
    const v = vie;
    if (aveaText) toast("Enunțul s-a șters.", ["Anulează", () => { v.fa({ f: "reinsera", n, p: g.p, j: g.j, e }); }], 6000);
    return;
  }
  if (fel === "lacat") {
    const e = foaia(l0, n).flat().find((y) => y.id === id);
    if (!e) return;
    if (!e.lac && !String(e.t || "").trim()) { toast("Scrie enunțul întâi; abia apoi îl poți încuia."); return; }
    vie.fa({ f: "lacat", n, id, da: !e.lac });
    [...app.querySelectorAll('[data-fl="lacat"]')].find((b) => b.dataset.id === id)?.focus({ preventScroll: true });
    if (!e.lac) toast(urmatoarea(l0, n) ? "Încuiat: enunțul rămâne la fel pe treptele de sus." : "Încuiat.");
  }
}

/* ================= desenul ================= */
const app = document.getElementById("app");
const plutitor = document.getElementById("plutitor");
const fe = document.getElementById("fe");
const alegeFisa = document.getElementById("alege-fisa");
let F = null;             // foaia de acum
let cheieEcran = "";

function ecran() {
  const oc = oraActiva() && lucrari.has(ora.lucrare_id) ? ora.lucrare_id : null;
  if (EU.admin) return oc ? `ora:${oc}` : vedere;
  // ora cu clasa e deschisă oricui (Guest): intră doar cine apasă „Intră ca Guest”
  if (oc && ora.clasa && invitat) return `elev-ora:${oc}`;
  if (!EU.id) return "vizitator";
  if (oc && !ora.clasa && ora.elev === EU.id) return `elev-ora:${oc}`;
  if (solo && lucrari.has(solo.id) && lucr(solo.id).user_id === EU.id) return `solo:${solo.id}`;
  return "elev-liber";
}
/* Ora cu clasa a început și nu ești la ea: un buton „Intră ca Guest”, pe care îl poți ignora. */
function arataInvitatia() {
  const el = document.getElementById("invitatie");
  const oc = oraActiva() && ora.clasa ? lucr(ora.lucrare_id) : null;
  const vede = !!oc && !EU.admin && !invitat;
  el.hidden = !vede;
  el.innerHTML = vede ? `<span><span class="cip cip--live">acum</span> Oră cu toată clasa: ${esc(titluLucrare(oc))}</span>
    <button type="button" class="b b--plin" data-act="intra-guest" data-bula="Vezi tabla orei, fără nume. Ieși când vrei.">Intră ca Guest →</button>` : "";
}
document.getElementById("invitatie").addEventListener("click", (e) => { if (e.target.closest("[data-act=intra-guest]")) fapta("intra-guest"); });
function deseneaza() {
  arataInvitatia();
  const e = ecran();
  if (e !== cheieEcran) {
    cheieEcran = e;
    inchidePlutitor();
    F?.opreste();
    F = null;
    vie = e.includes(":") ? deschideVie(e.split(":")[1]) : null;
    if (e.includes(":") && !vie) { cheieEcran = ""; app.innerHTML = `<main class="liniste"><h1>Lucrarea nu se poate deschide</h1><p>Încearcă din nou peste câteva clipe.</p></main>`; return; }
    if (e === "vizitator") { app.innerHTML = vizitator(); puneIntrarea(); }
    else if (e === "start") app.innerHTML = start();
    else if (e === "lucrari") { app.innerHTML = lucrariProfesor(); app.querySelector("[data-lista]").innerHTML = listaLucrari(); }
    else if (e === "elev-liber") { app.innerHTML = elevLiber(); actualizeazaElevNou(); }
    else app.innerHTML = tabla(e);
    const el = app.querySelector("[data-foaie]");
    if (el) F = foaieLibera(el, { laScris, laFapta: schimbaCampuri });
    if (app.querySelector("[data-fisa-jos]")) pagineFise();
  }
  actualizeaza();
  arataPrezenta();
}
/* Ce se schimbă des (foaia, starea, treptele), fără să refacă pagina. */
function actualizeaza() {
  const e = cheieEcran;
  if (e === "start") { actualizeazaStart(); return; }
  if (!e.includes(":") || !vie) return;
  const [fel] = e.split(":");
  const l = vie.l;
  const prof = fel === "ora";
  const elevOra = fel === "elev-ora";
  // elevul a trecut singur pe altă treaptă și profesorul a venit după el: de acum tabla lui îl urmează din nou
  if (elevOra && !anaUrmeaza && anaTreapta === ora?.treapta) anaUrmeaza = true;
  const peTreapta = (n) => (cheile(l).includes(n) ? n : deDeschis(l));
  let n;
  if (prof) n = peTreapta(ora.treapta);
  else if (elevOra) n = anaUrmeaza || !cheile(l).includes(anaTreapta) ? peTreapta(ora.treapta) : anaTreapta;
  else n = peTreapta(solo?.n);
  const scrie = poateScrie(fel);
  const tl = app.querySelector("[data-titlu-l]");
  if (tl) tl.textContent = titluCuTema(l);
  const cs = prof && scrieAcum && scrieAcum.e === ora.elev && scrieAcum.n === n && Date.now() - scrieAcum.la < 2600
    ? { id: scrieAcum.id, ...cineE(scrieAcum.e) } : null;
  const autori = prof || (fel === "solo" && EU.meditatii) || (elevOra && !ora.clasa && EU.meditatii);
  F?.pune({ l, n, scrie, cineScrie: cs, autorul: autori ? cineE : null, marime });
  arataGata(l, n, fel);
  const pdf = app.querySelector(".cap [data-pdf]");
  if (pdf) {
    const deScris = paragrafele(l, n).length > 0;
    pdf.dataset.pdf = n;
    if (deScris) pdf.removeAttribute("aria-disabled"); else pdf.setAttribute("aria-disabled", "true");
    pdf.dataset.bula = deScris ? `Descarcă eseul de pe ${numeTreapta(l, n)}, pe paragrafe, ca PDF.` : `Pe ${numeTreapta(l, n)} nu e încă nimic scris.`;
  }
  const tr = app.querySelector("[data-trepte]");
  if (tr) tr.innerHTML = fileTrepte(l, n);
  const p = app.querySelector("[data-stare]");
  if (p) {
    const s = salvare();
    // un cuvânt pe ecran; unde se salvează și când, în explicație
    const txt = s.fel === "merge" ? "Se salvează…" : s.fel === "net" ? "Fără net" : s.fel === "inchis" ? "Nesalvat" : "Salvat";
    const unde = prof ? `Se salvează ${undeSeSalveaza(l)}, la fiecare literă.`
      : `Se salvează în contul tău, la fiecare literă. ${EU.meditatii ? "Profesorul o vede în lucrările tale." : "Lucrarea o vezi doar tu."}`;
    p.dataset.fel = s.fel === "inchis" ? "net" : s.fel;
    p.innerHTML = `<span>${esc(txt)}</span>`;
    p.dataset.bula = s.fel === "net" ? "Acum nu e net. Ce scrii rămâne aici și pleacă singur când revine."
      : s.fel === "inchis" ? "Lucrarea nu se mai poate salva: poate s-a șters ori nu mai e a ta."
        : `${unde} Ultima salvare: ${deCand(s.la)}.${prof ? " Apasă ca să vezi cine scrie și cine vede tabla." : ""}`;
    if (s.fel === "net") p.setAttribute("aria-label", "Fără net: ce scrii se salvează când revine"); else p.removeAttribute("aria-label");
  }
  const sc = app.querySelector("[data-scrie]");
  if (sc && prof) {
    sc.classList.toggle("is-on", !!ora.scrie);
    sc.setAttribute("aria-pressed", String(!!ora.scrie));
  }
  const u = app.querySelector("[data-urmeaza]");
  if (u) {
    u.hidden = anaUrmeaza;
    u.textContent = "↩ La profesor";
    u.dataset.bula = `Profesorul e pe ${numeTreapta(l, peTreapta(ora?.treapta))}. Apasă ca să vii și tu acolo.`;
  }
  const ce = app.querySelector("[data-ce-scrii]");
  if (ce && elevOra) {
    ce.classList.toggle("is-da", scrie);
    ce.textContent = scrie ? "Poți scrie" : "Doar citești";
    ce.dataset.bula = scrie ? "Ce scrii se salvează în contul tău, la fiecare literă."
      : !ora.clasa && ora.elev === EU.id ? "Profesorul îți dă voie să scrii când e cazul." : "La ora cu toată clasa, scrie doar profesorul.";
  }
}
/* Elevul de la meditații care scrie singur se arată pe canal (profesorul îl vede). */
function arataPrezenta() {
  if (!canal || EU.admin || !EU.meditatii) return;
  const [fel, lid] = cheieEcran.split(":");
  canal.arata(fel === "solo" ? { e: EU.id, l: lid, n: solo?.n ?? null } : null);
}

/* ---------- listele, după o schimbare venită din bază ---------- */
let ceasListe = null, semnStart = "";
function refaListe() {
  clearTimeout(ceasListe);
  ceasListe = setTimeout(() => {
    if (cheieEcran === "lucrari") { const d = app.querySelector("[data-lista]"); if (d) d.innerHTML = listaLucrari(); }
    else if (cheieEcran === "elev-liber") refaTabelElev();
    else if (cheieEcran === "start") {
      // lista „Lucrarea” se reface doar când s-a schimbat ceva în ea (nu la fiecare literă a unui elev)
      const semn = JSON.stringify([...lucrari.values()].map((l) => [l.id, l.stare, elevul(l), !!l.clasa]));
      const peSelect = document.activeElement?.closest?.("[data-pregatire] select");
      if (semn !== semnStart && !peSelect) actualizeazaStart();
      else { const viu = app.querySelector("[data-acum-singur]"); if (viu) viu.innerHTML = randViu(); }
    }
    if (fe.open && fe.dataset.lucrare && lucrari.has(fe.dataset.lucrare) && fe.querySelector(".cit")) {
      citeste(fe.dataset.lucrare, Number(fe.dataset.treapta) || null);
    }
  }, 350);
}

/* ---------- ecranul de start (profesorul) ---------- */
const eleviOrdonati = () => [...ELEVI.entries()].map(([id, e]) => ({ id, ...e }))
  .sort((a, b) => a.nume.localeCompare(b.nume, "ro", { sensitivity: "base" }));
function pregatireImplicita() {
  // elevul cu cea mai nouă lucrare (probabil cel cu care lucrezi acum); altfel primul din listă
  const ale = [...lucrari.values()].filter((l) => elevul(l) && ELEVI.has(elevul(l)))
    .sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
  const cine = elevul(ale[0]) || eleviOrdonati()[0]?.id || "eu";
  const l = [...lucrari.values()].find((y) => elevul(y) === cine && y.stare === "in-lucru");
  return { cine, continua: l ? l.id : "nou", opera: "luceafarul", tip: "liric", scrie: true };
}
function start() {
  pregatire = pregatire || pregatireImplicita();
  return `${capSimplu(fileProfesor("start"))}
  <main class="start">
    <h1>Cu cine lucrezi acum?</h1>
    <div data-acum-singur></div>
    <div class="carte" data-pregatire></div>
  </main>`;
}
/* Operele, pe genuri, pentru o listă de alegere (profesorul la start, elevul la o lucrare nouă). */
function optiuniOpere(ales) {
  const genuri = [["liric", "Poezie"], ["epic", "Proză"], ["dramatic", "Teatru"]];
  return genuri.map(([g, t]) => `<optgroup label="${t}">${OPERE.filter((o) => o.gen === g).map((o) =>
    `<option value="${o.id}"${o.id === ales ? " selected" : ""}>${esc(o.nume)} (${esc(o.autor)})</option>`).join("")}</optgroup>`).join("");
}
const titluCuTema = (l) => `${titluLucrare(l)}${l.tema ? " · Temă" : ""}`;
const cipTema = (l) => (l.tema ? `<span class="cip cip--tema">Temă</span>` : "");
const estePupil = (c) => typeof c === "string" && c !== "clasa" && c !== "eu";
/* Elevul de la meditații care scrie acum pe cont propriu, fără oră: profesorul îl vede pe ecranul de start
   și poate intra la el (lucrul lui devine oră). Pe elevul fără meditații nu-l vede deloc. */
function randViu() {
  const vazuti = new Set();
  return singuri.map((so) => {
    if (!ELEVI.has(so.e) || vazuti.has(so.e)) return "";
    const l = lucr(so.l);
    if (!l) { if (!randuri.has(so.l)) incarcaDupa(so.l); return ""; }
    if (elevul(l) !== so.e) return "";
    vazuti.add(so.e);
    const nume = prenume(cineE(so.e).nume);
    const n = cheile(l).includes(so.n) ? so.n : deDeschis(l);
    const { scrise, total } = numara(l, n);
    return `<div class="viu">
    ${av(so.e)}
    <span class="viu__t"><b><span class="cip cip--live">acum</span> ${esc(nume)} scrie pe cont propriu ${cipTema(l)}</b>
      <span class="mic" data-bula="${esc(`${numeTreapta(l, n, true)}: ${scrise} din ${total} scrise.`)}">${esc(titluLucrare(l))}</span></span>
    <button type="button" class="b b--plin" data-act="intra-la-elev" data-v="${esc(so.e)}" data-bula="Ora începe chiar din lucrarea la care scrie acum: vezi tot ce a scris și scrieți mai departe împreună.">Intră la ${esc(nume)} →</button>
  </div>`;
  }).join("");
}
const seIncarca = new Set();
function incarcaDupa(id) {
  if (seIncarca.has(id)) return;
  seIncarca.add(id);
  incarcaLucrarea(id).then((l) => { if (l) refaListe(); }).finally(() => setTimeout(() => seIncarca.delete(id), 5000));
}
function actualizeazaStart() {
  const c = app.querySelector("[data-pregatire]");
  if (!c) return;
  pregatire = pregatire || pregatireImplicita();
  const p = pregatire;
  semnStart = JSON.stringify([...lucrari.values()].map((l) => [l.id, l.stare, elevul(l), !!l.clasa]));
  const viu = app.querySelector("[data-acum-singur]");
  if (viu) viu.innerHTML = randViu();
  const toate = [...lucrari.values()];
  const aCui = (l) => (estePupil(p.cine) ? elevul(l) === p.cine : p.cine === "clasa" ? !!l.clasa : !elevul(l) && !l.clasa);
  const inLucru = toate.filter((l) => aCui(l) && (l.stare === "in-lucru" || l.id === p.continua))
    .sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
  if (p.continua !== "nou" && !inLucru.some((l) => l.id === p.continua)) p.continua = inLucru[0]?.id || "nou";
  const nou = p.continua === "nou";
  const permise = tipuriPentru(p.opera);
  if (!permise.includes(p.tip)) p.tip = permise[0];
  const numeElev = estePupil(p.cine) ? prenume(cineE(p.cine).nume) : "";
  // sub butonul de început, o singură propoziție; restul, în explicația butonului
  const urmare = numeElev ? `Se salvează la ${esc(numeElev)}.` : p.cine === "clasa" ? "Oricine intră ca Guest vede tabla, fără nume." : "Doar tu vezi tabla.";
  const bulaIncepe = numeElev ? `Se salvează la ${numeElev}, la fiecare literă. Ceilalți elevi nu văd ora asta.`
    : p.cine === "clasa" ? "Oricine poate intra ca Guest, logat ori nu, și vede tabla, fără nume. Se păstrează la lucrările clasei."
      : "Lucrezi singur, de exemplu la un model pentru oră. Se păstrează la modelele tale.";
  const f0 = fise();
  c.innerHTML = `
    <div class="felie felie--cine">
      <div class="tigle">${eleviOrdonati().map((e) => {
        const ale = toate.filter((l) => elevul(l) === e.id);
        const nr = ale.filter((l) => l.stare === "in-lucru").length;
        const sub = nr ? `${nr} în lucru` : ale.length ? `${ale.length} ${ale.length === 1 ? "încheiată" : "încheiate"}` : "nicio lucrare";
        const pe = p.cine === e.id;
        return `<button type="button" class="tigla${pe ? " is-on" : ""}" data-elev="${esc(e.id)}" aria-pressed="${pe}"
          data-bula="${esc(`${e.nume}, de la meditații: ${nr ? `${nr} ${nr === 1 ? "lucrare" : "lucrări"} în lucru` : ale.length ? "toate lucrările încheiate" : "încă nicio lucrare"}.`)}">
          ${av(e.id)}<span><b>${esc(prenume(e.nume))}</b><small>${sub}</small></span></button>`;
      }).join("")}
        <button type="button" class="tigla${p.cine === "clasa" ? " is-on" : ""}" data-cine="clasa" aria-pressed="${p.cine === "clasa"}"
          data-bula="Pe proiector. Oricine intră ca Guest vede tabla, fără nume."><em aria-hidden="true">👥</em><span><b>Toată clasa</b><small>pe proiector</small></span></button>
        <button type="button" class="tigla${p.cine === "eu" ? " is-on" : ""}" data-cine="eu" aria-pressed="${p.cine === "eu"}"
          data-bula="Doar tu scrii și vezi tabla: de exemplu, un model înainte de oră."><em aria-hidden="true">✎</em><span><b>Doar eu</b><small>un model</small></span></button>
      </div>
      ${eleviEroare ? `<p class="mic eroare-mica">Lista elevilor de la meditații nu s-a putut citi acum.</p>` : ""}
    </div>
    ${inLucru.length ? `<div class="alege alege--continua felie felie--ce">
      <span class="alege__et">Lucrarea</span>
      <div class="continua">${inLucru.map((l) => {
        const n = deDeschis(l);
        const { scrise, total } = numara(l, n);
        return `<button type="button" class="continua__opt${p.continua === l.id ? " is-on" : ""}" data-continua="${esc(l.id)}"
          data-bula="${esc(`${l.stare === "incheiata" ? "Încheiată" : "Începută"} ${l.zi === ziDeAzi() ? "azi" : ziFrumoasa(l.zi)}${l.ora ? `, la ${l.ora}` : ""}.`)}">
          <i class="bulina"></i><span><b>${esc(titluLucrare(l))} ${cipTema(l)}</b><span class="mic">${numeTreapta(l, n, true)}: ${scrise} din ${total} scrise</span></span>
          ${miniTrepte(l)}</button>`;
      }).join("")}
        <button type="button" class="continua__opt continua__nou${nou ? " is-on" : ""}" data-continua="nou" data-bula="Altă operă ori alt eseu."><i class="bulina"></i><span><b>+ Lucrare nouă</b></span></button>
      </div></div>` : ""}
    ${nou ? `<div class="rand-2 rand-2--nou felie felie--ce">
      <label class="alege"><span class="alege__et">Opera</span>
        <select class="sel" data-opera>${optiuniOpere(p.opera)}</select></label>
      <div class="alege"><span class="alege__et">Eseul</span>
        <div class="alege__lista">${TIPURI.filter((t) => permise.includes(t.cheie)).map((t) => `<button type="button" class="optiune${t.cheie === p.tip ? " is-on" : ""}" data-tip="${t.cheie}" aria-pressed="${t.cheie === p.tip}">${esc(t.nume)}</button>`).join("")}</div>
      </div>
    </div>` : ""}
    <div class="urmare felie felie--urmare">
      <div class="urmare__set">
        <div class="fisa-scurt"><span aria-hidden="true">📄</span> <span${f0.length === 1 ? ` title="${esc(f0[0].nume)}"` : ""}>${f0.length > 1 ? `${f0.length} fișe` : f0.length ? esc(f0[0].nume) : "Nicio fișă"}</span>
          ${f0.length ? `<button type="button" class="b b--gol b--mic" data-act="fise-meniu" data-bula="Adaugă, înlocuiește ori scoate fișele lecției (Word ori PDF). Elevii le văd sub tablă, doar de citit.">Schimbă</button>`
            : `<button type="button" class="b b--gol b--mic" data-act="fisa-adauga" data-bula="Adaugă fișa lecției (Word ori PDF). Elevii o văd sub tablă, doar de citit.">+ Adaugă</button>`}</div>
        ${numeElev ? `<label class="bifa" data-bula="Bifat: ${esc(numeElev)} poate scrie pe tablă, ca și tine. Se poate schimba și la oră."><input type="checkbox" data-poate${p.scrie ? " checked" : ""}> ${esc(numeElev)} poate scrie</label>` : ""}
      </div>
      <div class="urmare__go">
        <button type="button" class="b b--plin b--mare" data-act="incepe"${porneste ? ' aria-busy="true"' : ""} data-bula="${esc(bulaIncepe)}">${porneste ? "Se pornește…" : `${nou ? "Începe ora" : "Continuă ora"} →`}</button>
        <p class="mic">${urmare}</p>
      </div>
    </div>`;
}
/* Profesorul, în afara orei: două file sus, „Oră nouă” și „Lucrări”. */
function fileProfesor(activ) {
  const fila = (cheie, act, nume, bula) => `<button type="button" class="file-prof__f${activ === cheie ? " is-on" : ""}" data-act="${act}"${activ === cheie ? ' aria-current="page"' : ""} data-bula="${bula}">${nume}</button>`;
  return `<nav class="file-prof" aria-label="Ce faci acum">
    ${fila("start", "la-start", "Oră nouă", "Alegi cu cine lucrezi, opera și eseul, și începi ora.")}
    ${fila("lucrari", "lucrari", "Lucrări", "Toate lucrările: ale elevilor, ale clasei și modelele tale. Le citești ori le continui la oră.")}
  </nav>`;
}
const INAPOI = `<a class="inapoi" href="../" data-bula="Înapoi la lecție" aria-label="Înapoi la lecție"><span aria-hidden="true">←</span></a>`;
function capSimplu(dreapta = "", titlu = "Redactare: de la 5 la 18 enunțuri") {
  return `<header class="cap"><div class="cap__in">
    ${INAPOI}
    <span class="marca">#LaTablă</span>
    <span class="cap__titlu"><span>${esc(titlu)}</span></span>
    <div class="cap__dreapta">${dreapta}</div>
  </div></header>`;
}

/* ---------- tabla: ora profesorului, ora văzută de elev, elevul singur ---------- */
const PDF_TABLA = `<button type="button" class="b b--pdf" data-pdf aria-label="Descarcă PDF"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg><span class="b--pdf__t">Descarcă PDF</span></button>`;
function tabla(e) {
  const [fel] = e.split(":");
  const l = vie.l;
  const prof = fel === "ora";
  const elev = elevul(l);
  const cine = elev ? av(elev) : l.clasa ? AV_CLASA : AV_EU;
  // în cap, doar prenumele; numele întreg și lucrarea, în explicația de la trecerea cu mausul
  const numeCine = elev ? prenume(cineE(elev).nume) : l.clasa ? "Toată clasa" : "Modelul tău";
  const tl = `<span data-titlu-l>${esc(titluCuTema(l))}</span>`;
  const despre = esc(`${elev ? cineE(elev).nume : numeCine} · ${titluCuTema(l)}`);
  const stare = prof ? `<button type="button" class="stare" data-stare data-act="explica"></button>` : fel === "solo" ? `<span class="stare" data-stare></span>` : "";
  const titlu = prof ? `${cine}<b data-bula="${despre}">${esc(numeCine)}</b>${tl}${stare}`
    : fel === "solo" ? `<b>Pe cont propriu</b>${tl}${stare}`
      : `<b>${ora.clasa ? "Ora cu toată clasa" : "Ora cu profesorul"}</b>${tl}<span class="ce-scrii" data-ce-scrii></span>`;
  const temaSolo = fel === "solo" && EU.meditatii
    ? `<label class="cip-tema" data-bula="Bifat: profesorul vede lucrarea marcată „Temă”."><input type="checkbox" data-tema-solo${l.tema ? " checked" : ""}> Temă</label>` : "";
  const dreapta = prof ? `
      <div class="fx-trepte" data-trepte aria-label="Treptele"></div>
      ${elev ? `<button type="button" class="scrie-cip" data-scrie data-act="comuta-scrie" data-bula="Pornit: ${esc(numeCine)} poate scrie pe tablă, ca și tine. Oprit: doar citește."><i class="sw"></i>${esc(numeCine)} scrie</button>` : ""}
      ${cerintaSus(l)}
      ${PDF_TABLA}
      <button type="button" class="b b--aa" data-act="meniu" aria-label="Mărimea scrisului" data-bula="Mărimea scrisului">Aa</button>
      <button type="button" class="b b--negru" data-act="incheie">Încheie ora</button>`
    : fel === "solo" ? `
      <div class="fx-trepte" data-trepte aria-label="Treptele"></div>
      ${temaSolo}
      ${cerintaSus(l)}
      ${PDF_TABLA}
      <button type="button" class="b b--aa" data-act="meniu" aria-label="Mărimea scrisului" data-bula="Mărimea scrisului">Aa</button>
      <button type="button" class="b b--negru" data-act="iesi-solo" data-bula="Închide lucrarea. Ce ai scris rămâne în contul tău.">Închide</button>`
      : `
      <div class="fx-trepte" data-trepte aria-label="Treptele"></div>
      <button type="button" class="urmeaza" data-act="urmeaza" data-urmeaza hidden></button>
      ${cerintaSus(l)}
      ${PDF_TABLA}
      <button type="button" class="b b--aa" data-act="meniu" aria-label="Mărimea scrisului" data-bula="Mărimea scrisului">Aa</button>
      ${ora.clasa ? `<button type="button" class="b b--negru" data-act="iesi-guest" data-bula="Ieși de la oră. Poți intra din nou cât ține ora.">Ieși</button>` : ""}`;
  return `<header class="cap"><div class="cap__in">
      ${INAPOI}
      <span class="cap__titlu">${titlu}</span>
      <div class="cap__ora"><span class="rupe"></span>${dreapta}</div>
    </div></header>
    <div class="ora" data-ora>
      <div>
        <div class="foaia" data-foaie></div>
        <div class="gata" data-gata role="status" hidden></div>
        ${fel !== "solo" ? fisaJos(prof) : ""}
      </div>
    </div>`;
}

/* ---------- la oră: cerința sus, fișele jos ---------- */
let zoomJos = null;   // mărimea paginilor de jos; la început, cât să încapă două alături
function cerinta(l) {
  // textul cerinței de la Subiectul al III-lea, întocmai: din fișierele „Cerință - Subiectul 3 - ….txt” și din subiectele de Bac
  const o = operaLucrarii(l);
  const al = o?.autor ? `, aparținând lui ${o.autor}` : "";
  const exemple = "acțiune, conflict, modalități de caracterizare, relații temporale și spațiale, incipit, final, tehnici narative, instanțe ale comunicării narative, perspectivă narativă, registre stilistice, limbaj etc.";
  return {
    liric: [`particularități ale unui text poetic studiat${al}`, [
      "evidențierea a două trăsături care fac posibilă încadrarea textului poetic într-o perioadă, într-un curent cultural/literar sau într-o orientare tematică;",
      "comentarea a două imagini/idei poetice semnificative pentru tema textului poetic;",
      "analiza a două elemente de compoziție și/sau de limbaj, relevante pentru textul poetic (de exemplu: titlu, incipit, relații de opoziție și de simetrie, motive poetice, figuri semantice, elemente de prozodie etc.)."]],
    // textul dramatic: întocmai ca la BAC 2024, sesiunea specială, profil real (Varianta 9); acolo nu se numește autorul
    incadrare: o?.gen === "dramatic" ? ["particularități ale unui text dramatic studiat", [
      "evidențierea a două trăsături care fac posibilă încadrarea textului dramatic studiat într-o perioadă, într-un curent cultural/literar sau într-o orientare tematică;",
      "comentarea a două scene/secvențe relevante pentru tema textului dramatic studiat;",
      "analiza a două componente de structură și/sau de limbaj, semnificative pentru textul dramatic studiat (de exemplu: acțiune, personaj, notațiile autorului, conflict dramatic, registre stilistice, limbaj, act, scenă etc.)."]]
    : [`particularități ale unui text narativ studiat${al}`, [
      "evidențierea a două trăsături care fac posibilă încadrarea textului narativ studiat într-o perioadă, într-un curent cultural/literar sau într-o orientare tematică;",
      "comentarea a două episoade/secvențe semnificative pentru tema textului narativ studiat;",
      "analiza a două elemente de structură, de compoziție și/sau de limbaj, relevante pentru textul narativ studiat (de exemplu: acțiune, conflict, relații temporale și spațiale, incipit, final, tehnici narative, instanțe ale comunicării narative, perspectivă narativă, registre stilistice, limbaj etc.)."]],
    // personajul: întocmai ca la BAC 2024 specială, uman (dramatic) și BAC 2025 vară, real (narativ)
    personaj: o?.gen === "dramatic" ? ["particularități de construcție a unui personaj dintr-un text dramatic studiat", [
      "prezentarea statutului social, psihologic, moral etc. al personajului ales;",
      "evidențierea unei trăsături a personajului ales, prin două scene/secvențe comentate;",
      "analiza a două componente de structură și/sau de limbaj ale textului dramatic studiat, semnificative pentru construcția personajului ales (de exemplu: acțiune, modalități de caracterizare, notațiile autorului, conflict dramatic, registre stilistice, limbaj, act, scenă etc.)."]]
    : [`particularități de construcție a unui personaj într-un text narativ studiat${al}`, [
      "prezentarea statutului social, psihologic, moral etc. al personajului ales;",
      "evidențierea unei trăsături a personajului ales, prin două episoade/secvențe comentate;",
      "analiza a două elemente de structură, de compoziție și/sau de limbaj ale textului narativ studiat, relevante pentru construcția personajului ales (de exemplu: acțiune, conflict, modalități de caracterizare, relații temporale și spațiale, incipit, final, tehnici narative, instanțe ale comunicării narative, registre stilistice, limbaj etc.)."]],
    // relația: la narativ, întocmai ca la BAC 2025 vară, uman; la dramatic nu s-a dat la Bac, așa că rămâne fișierul profesorului
    relatie: o?.gen === "dramatic" ? ["relația dintre două personaje dintr-un text epic/dramatic studiat", [
      "prezentarea statutului social, psihologic, moral etc. al fiecăruia dintre personajele alese;",
      "evidențierea evoluției relației dintre cele două personaje, prin două episoade/secvențe comentate;",
      `analiza a două elemente de structură, de compoziție și/sau de limbaj ale textului epic/dramatic studiat, semnificative pentru relația dintre cele două personaje (de exemplu: ${exemple}).`]]
    : [`relația dintre două personaje într-un text narativ studiat${al}`, [
      "prezentarea statutului social, psihologic, moral etc. al fiecăruia dintre cele două personaje;",
      "evidențierea relației dintre cele două personaje, prin două episoade/secvențe comentate;",
      "analiza a două elemente de structură, de compoziție și/sau de limbaj, relevante pentru relația dintre cele două personaje (de exemplu: acțiune, conflict, modalități de caracterizare, relații temporale și spațiale, incipit, final, tehnici narative, instanțe ale comunicării narative, perspectivă narativă, registre stilistice, limbaj etc.)."]],
  }[l.tip] || null;
}
function cerintaSus(l) {
  const c = cerinta(l);
  if (!c) return "";
  const [ce, repere] = c;
  return `<div class="cerinta" data-cerinta>
    <button type="button" class="cerinta__b" data-act="cerinta" aria-expanded="false" aria-controls="cerinta-pop" aria-label="Cerința"><i aria-hidden="true">i</i><span class="cerinta__t">Cerința</span></button>
    <div class="cerinta__pop" id="cerinta-pop"><div class="cerinta__in">
      <span class="cerinta__et">Cerința</span>
      <p>Redactează un eseu de minimum 400 de cuvinte, în care să prezinți <b>${esc(ce)}</b>.</p>
      <p>În elaborarea eseului, vei avea în vedere următoarele repere:</p>
      <ul>${repere.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    </div></div>
  </div>`;
}
/* ---------- fișele lecției ----------
   Le încarcă, le înlocuiește și le scoate doar profesorul (la start ori la oră).
   Elevii le văd, doar de citit; când sunt mai multe, aleg pe care o citesc. */
const fisaVazuta = () => fise().find((f) => f.fisier === fisaAleasa) || fise()[0] || null;
function alegeFisaHtml() {
  const v = fisaVazuta();
  if (fise().length < 2) return "";
  return `<div class="fise-alege" role="tablist" aria-label="Fișele lecției">${fise().map((f) =>
    `<button type="button" class="fise-alege__f${f.fisier === v?.fisier ? " is-on" : ""}" role="tab" aria-selected="${f.fisier === v?.fisier}" data-fisa-alege="${esc(f.fisier)}" title="${esc(f.nume)}">📄 ${esc(f.nume)}</button>`).join("")}</div>`;
}
/* După o schimbare de fișe: se reface doar ce le arată (start, fișele de sub tablă), cu tabla neatinsă. */
function refaFisele() {
  if (cheieEcran === "start") { actualizeazaStart(); return; }
  const j = app.querySelector("[data-fisa-jos]");
  const acum = fisaJos(cheieEcran.startsWith("ora:"));
  if (j) j.outerHTML = acum;
  else if (acum && cheieEcran.includes(":") && !cheieEcran.startsWith("solo:")) app.querySelector("[data-ora] > div")?.insertAdjacentHTML("beforeend", acum);
  pagineFise();
}
// la început, cât să încapă două pagini alături (ori una, pe telefon); se potrivește din nou la rotirea ecranului
const zoomPornire = () => Math.max(.3, Math.min(.58, (Math.min(window.innerWidth, 980) - 60) / 794));
addEventListener("resize", () => {
  if (zoomJos == null) app.querySelector(".fisa-jos__pagini")?.style.setProperty("--z", zoomPornire());
});
/* Fișele, sub tablă, la oră. Profesorul: „Adaugă”, „Schimbă”. Elevii: doar le citesc. */
function fisaJos(prof = false) {
  const f = fisaVazuta();
  if (!f && !prof) return "";
  if (!f) return `<section class="fisa-jos" data-fisa-jos aria-label="Fișele lecției"><div class="fisa__gol"><p>Nicio fișă la ora asta.</p>
      <button type="button" class="b" data-act="fisa-adauga" data-bula="Word ori PDF. Elevii o văd îndată, sub tablă, doar de citit.">+ Adaugă fișa</button></div></section>`;
  const z = zoomJos ?? zoomPornire();
  // un singur rând: numele fișei (ori fișele, de ales), mărimea și, la profesor, „Schimbă”
  const nume = fise().length > 1 ? alegeFisaHtml() : `<span aria-hidden="true">📄</span><b title="${esc(f.nume)}">${esc(f.nume)}</b>`;
  return `<section class="fisa-jos" data-fisa-jos data-fisier="${esc(f.fisier)}" aria-label="${fise().length > 1 ? "Fișele lecției" : "Fișa lecției"}">
    <div class="fisa-jos__cap">${nume}
      <span class="mic" data-pagini></span>
      <button type="button" class="b b--mic" data-zoom="-1" data-bula="Fișa mai mică" aria-label="Fișa mai mică">−</button>
      <button type="button" class="b b--mic" data-zoom="1" data-bula="Fișa mai mare" aria-label="Fișa mai mare">+</button>
      ${prof ? `<button type="button" class="b b--gol b--mic" data-act="fise-meniu" data-bula="Adaugă încă o fișă, pune alta în locul ei ori scoate-o de la oră.">Schimbă</button>` : ""}</div>
    <div class="fisa-jos__pagini" style="--z:${z}"></div>
  </section>`;
}
/* Paginile fișei de sub tablă (se aduc și se desenează o singură dată pe fișier). */
function pagineFise() {
  const j = app.querySelector("[data-fisa-jos][data-fisier]");
  if (!j) return;
  const fisier = j.dataset.fisier;
  const unde = j.querySelector(".fisa-jos__pagini");
  deseneazaFisa(fisier, unde, () => unde.isConnected).then((cate) => {
    const s = j.querySelector("[data-pagini]");
    if (s && cate) s.textContent = `${cate} ${cate === 1 ? "pagină" : "pagini"}`;
  });
}
function inchideCerinta() {
  app.querySelectorAll("[data-cerinta].is-open").forEach((c) => {
    c.classList.remove("is-open");
    c.querySelector(".cerinta__b")?.setAttribute("aria-expanded", "false");
  });
}

/* ---------- treapta scrisă toată: pasul următor, sub ultimul enunț ---------- */
let ceasGata = null;
function arataGata(l, n, fel) {
  const g = app.querySelector("[data-gata]");
  if (!g) return;
  const { scrise, total } = numara(l, n);
  // elevul care răsfoiește singur altă treaptă decât a profesorului nu primește îndemnul
  const vede = fel !== "elev-ora" || anaUrmeaza;
  if (!vede || !total || scrise < total) { clearTimeout(ceasGata); g.hidden = true; g.dataset.k = ""; return; }
  const urm = urmatoarea(l, n);
  const cheie = `${fel}:${l.id}:${n}:${total}:${urm ?? ""}`;
  if (g.dataset.k !== cheie) {
    g.dataset.k = cheie;
    g.hidden = true;
    const dedesubt = fel === "elev-ora" && urm ? "Profesorul alege când treceți la următoarea." : `Toate cele ${total} enunțuri sunt scrise.`;
    // la ultima treaptă, fără buton: „Încheie ora” ori „Închide” sunt deja sus, în dreapta
    const buton = fel !== "elev-ora" && urm ? `<button type="button" class="b b--plin" data-act="treapta-urm" data-spre="${urm}">Treci la ${numeTreapta(l, urm)} →</button>` : "";
    g.innerHTML = `<i class="gata__bifa" aria-hidden="true">✓</i><p><b>${numeTreapta(l, n, true)} e gata.${urm ? "" : " Eseul e întreg."}</b><span>${dedesubt}</span></p>${buton}`;
  }
  if (!g.hidden) return;
  // nu cât încă scrii ultimul enunț: abia după o mică pauză de la ultima literă
  const rest = 1200 - (Date.now() - ultimaScriere);
  clearTimeout(ceasGata);
  if (rest <= 0) g.hidden = false;
  else ceasGata = setTimeout(actualizeaza, rest + 30);
}

/* ---------- după o schimbare de treaptă: la primul enunț nescris, cu cursorul în el ---------- */
function laPrimulGol() {
  requestAnimationFrame(() => {
    const el = app.querySelector("[data-foaie]");
    if (!el) return;
    const campuri = [...el.querySelectorAll("textarea.fx-camp")];
    const gol = campuri.find((t) => !t.readOnly && !t.value.trim()) || campuri.find((t) => !t.value.trim());
    if (gol) {
      if (!gol.readOnly) gol.focus({ preventScroll: true });
      gol.closest(".fx-rand").scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    // totul e scris: de la începutul treptei, dacă a rămas mai sus
    const sus = el.getBoundingClientRect().top - (app.querySelector(".cap")?.offsetHeight || 0) - 14;
    if (sus < 0) window.scrollBy({ top: sus, behavior: "smooth" });
  });
}
function schimbaTreapta(n) {
  if (cheieEcran.startsWith("ora:")) {
    if (ora.treapta === n) { laPrimulGol(); return; }
    ora = { ...ora, treapta: n };
    R.puneOra({ treapta: n }).then((ok) => { if (!ok) toast("Treapta nu s-a schimbat și la elev. Mai încearcă."); });
    vie?.fa({ f: "meta", k: "treapta", v: n });
    actualizeaza();
  } else if (cheieEcran.startsWith("solo:")) {
    solo = { ...solo, n };
    punLocal("redactare:solo", solo);
    actualizeaza();
    arataPrezenta();
  } else if (cheieEcran.startsWith("elev-ora:")) { anaTreapta = n; anaUrmeaza = n === ora?.treapta; actualizeaza(); }
  else return;
  laPrimulGol();
}

/* ---------- lucrările (profesorul) ---------- */
let filtru = "toti";
function lucrariProfesor() {
  return `${capSimplu(fileProfesor("lucrari"))}
  <main class="lista-pagina lista-pagina--lat lucrari">
    <h1>Lucrările elevilor</h1>
    <div data-lista></div>
  </main>`;
}
function listaLucrari() {
  const toate = [...lucrari.values()];
  const grupe = [
    ...eleviOrdonati().map((e) => ({ cheie: e.id, titlu: e.nume, scurt: prenume(e.nume), l: toate.filter((l) => elevul(l) === e.id) })),
    { cheie: "clasa", titlu: "Lucrări de clasă", l: toate.filter((l) => l.clasa) },
    { cheie: "eu", titlu: "Modelele tale", l: toate.filter((l) => !elevul(l) && !l.clasa) },
  ].filter((g) => g.l.length);
  if (filtru !== "toti" && !grupe.some((g) => g.cheie === filtru)) filtru = "toti";
  const vizibile = (filtru === "toti" ? grupe : grupe.filter((g) => g.cheie === filtru)).flatMap((g) => g.l);
  return `<div class="filtre"><button type="button" data-filtru="toti" class="${filtru === "toti" ? "is-on" : ""}" aria-pressed="${filtru === "toti"}">Toți</button>${grupe.map((g) =>
      `<button type="button" data-filtru="${esc(g.cheie)}" class="${filtru === g.cheie ? "is-on" : ""}" aria-pressed="${filtru === g.cheie}">${esc(g.scurt || g.titlu)} <small>${g.l.length}</small></button>`).join("")}</div>
    ${eleviEroare ? `<p class="mic eroare-mica">Lista elevilor de la meditații nu s-a putut citi acum, deci nici lucrările lor.</p>` : ""}
    ${vizibile.length ? tabelLucrari(vizibile, true) : `<div class="gol-lista">Încă nu e nicio lucrare.</div>`}`;
}

/* ---------- elevul fără oră, vizitatorul ---------- */
const aleMele = () => [...lucrari.values()].filter((l) => l.user_id === EU.id);
function elevLiber() {
  const ale = aleMele();
  // elevul de la meditații așteaptă ora lui; cel fără meditații vede tabla doar la ora cu toată clasa
  const cand = EU.meditatii ? "Când începe ora cu profesorul, tabla apare aici singură."
    : "Când profesorul ține o oră cu toată clasa, sus apare „Intră ca Guest”.";
  return `${capSimplu("")}
  <main class="lista-pagina lista-pagina--lat">
    <div class="lista-cap"><h1>Lucrările tale</h1>
      <button type="button" class="b b--plin" data-act="elev-nou" data-bula="Începe o lucrare, fără oră: alegi opera și eseul.">+ Lucrare nouă</button></div>
    <p class="lista-nota">${cand}</p>
    <div class="elev-nou" data-elev-nou></div>
    <div data-tabel-loc>${ale.length ? tabelLucrari(ale) : `<div class="gol-lista">Încă nu ai nicio lucrare.</div>`}</div>
  </main>`;
}
function refaTabelElev() {
  const loc = app.querySelector("[data-tabel-loc]");
  if (!loc) return;
  const ale = aleMele();
  loc.innerHTML = ale.length ? tabelLucrari(ale) : `<div class="gol-lista">Încă nu ai nicio lucrare.</div>`;
}
/* Lucrările, într-un tabel (la elev și la profesor). Capul unei coloane ordonează: primul click crescător,
   al doilea descrescător; „Data”, invers. Fără nicio alegere, cea mai nouă e sus. */
function cuCine(l) {
  const e = elevul(l);
  if (e) return { nume: prenume(cineE(e).nume), av: av(e) };
  return l.clasa ? { nume: "Toată clasa", av: AV_CLASA } : { nume: "Doar eu", av: AV_EU };
}
const dataLucrarii = (l) => { const [an, luna, zi] = String(l.zi || "").split("-"); return zi ? `${zi}.${luna}.${an}${l.ora ? ` (${l.ora})` : ""}` : ""; };
// cât de departe a ajuns: treapta cea mai de sus scrisă chiar acolo, plus cât din ea e scris
function progres(l) {
  const a = atinse(l);
  if (!a.length) return 0;
  const n = a.at(-1);
  const { scrise, total } = numara(l, n);
  return cheile(l).indexOf(n) + 1 + (total ? (scrise / total) * .99 : 0);
}
const COLOANE = {
  opera: { nume: "Opera", cheie: (l) => operaLucrarii(l)?.nume || "",
    bula: "Ordonează după operă, de la A la Z. Încă un click: de la Z la A." },
  eseu: { nume: "Eseul", cheie: (l) => tipul(l.tip).nume,
    bula: "Ordonează după eseu, de la A la Z. Încă un click: de la Z la A." },
  data: { nume: "Data", cheie: (l) => `${l.zi || ""} ${String(l.ora || "").padStart(5, "0")} ${l.updated_at || ""}`, primulJos: true,
    bula: "Ordonează de la cea mai nouă la cea mai veche. Încă un click: de la cea mai veche la cea mai nouă." },
  trepte: { nume: "Trepte", cheie: progres,
    bula: "Ordonează de la cea mai puțin scrisă la cea mai scrisă. Încă un click: invers. (Treapta plină: scrisă toată; pală: începută.)" },
  cine: { nume: "Cu cine", cheie: (l) => cuCine(l).nume,
    bula: "Ordonează după cu cine e lucrarea, de la A la Z. Încă un click: de la Z la A." },
  stare: { nume: "Stare", cheie: (l) => (l.stare === "incheiata" ? 1 : 0),
    bula: "Întâi cele în lucru, apoi cele încheiate. Încă un click: invers." },
};
let ordine = null;   // { col, jos } după primul click pe capul unei coloane; jos = descrescător
const colator = new Intl.Collator("ro", { sensitivity: "base", numeric: true });
const compara = (a, b) => (typeof a === "number" ? a - b : colator.compare(a, b));
function ordonate(ale) {
  const noiSus = (a, b) => compara(COLOANE.data.cheie(b), COLOANE.data.cheie(a));
  if (!ordine) return [...ale].sort(noiSus);
  const k = COLOANE[ordine.col].cheie;
  return [...ale].sort((a, b) => (ordine.jos ? -1 : 1) * compara(k(a), k(b)) || noiSus(a, b));
}
function sorteaza(col) {
  ordine = ordine?.col === col ? { col, jos: !ordine.jos } : { col, jos: !!COLOANE[col].primulJos };
  if (cheieEcran === "lucrari") app.querySelector("[data-lista]").innerHTML = listaLucrari();
  else refaTabelElev();
  app.querySelector(`[data-sorteaza="${col}"]`)?.focus();
}
function capColoana(col) {
  const c = COLOANE[col];
  const pe = ordine?.col === col;
  return `<th scope="col"${pe ? ` aria-sort="${ordine.jos ? "descending" : "ascending"}"` : ""}><button type="button" class="tl-sort${pe ? " is-on" : ""}" data-sorteaza="${col}" data-bula="${esc(c.bula)}">${c.nume}<i aria-hidden="true">${pe ? (ordine.jos ? "▼" : "▲") : "↕"}</i></button></th>`;
}
function tabelLucrari(ale, prof = false) {
  const cuStare = prof || EU.meditatii;   // lucrările elevului fără meditații n-au „în lucru”/„încheiată”
  const scriuAcum = prof ? new Set(singuri.filter((so) => ELEVI.has(so.e)).map((so) => so.l)) : new Set();
  // toate bulele din tabel: apar după 2 s și se sting singure după 3 s (cerut de el)
  return `<div class="tabel-l${prof ? " tabel-l--prof" : ""}" data-tabel-lucrari data-bula-dupa="2000" data-bula-cat="3000"><table>
    <thead><tr><th scope="col" class="tl-nr">Nr. crt.</th>${capColoana("opera")}${prof ? capColoana("cine") : ""}${capColoana("eseu")}${capColoana("data")}${capColoana("trepte")}${cuStare ? capColoana("stare") : ""}
      <th scope="col" class="tl-fara"><span class="vizual-ascuns">Ce faci</span></th></tr></thead>
    <tbody>${ordonate(ale).map((l, i) => {
      const o = operaLucrarii(l);
      const c = prof ? cuCine(l) : null;
      const deLaElev = prof ? deLaElevi(l) : 0;
      // la profesor, pe „Cu cine”: cine a început-o și cât a scris elevul
      const despre = prof ? [l.singur ? "Începută de elev, fără tine." : "",
        deLaElev ? `${deLaElev === 1 ? "Un enunț scris" : `${deLaElev} enunțuri scrise`} de elev.` : ""].filter(Boolean).join(" ") : "";
      const acum = scriuAcum.has(l.id) ? `<span class="cip cip--live" data-bula="${esc(c.nume)} scrie acum la ea, fără oră.">scrie acum</span>` : "";
      const stare = l.stare === "incheiata" ? `<span class="cip cip--ok">✓ încheiată</span>` : acum ? "" : `<span class="tl-lucru">în lucru</span>`;
      return `<tr>
        <td class="tl-nr">${i + 1}</td>
        <th scope="row" class="tl-opera"><button type="button" class="tl-titlu" data-citeste="${esc(l.id)}" data-bula="Citește lucrarea, fără să schimbi nimic.">${esc(o?.nume || "Operă nealeasă")}</button>${o?.autor ? `<small>${esc(o.autor)}</small>` : ""}</th>
        ${prof ? `<td class="tl-cine"${despre ? ` data-bula="${esc(despre)}"` : ""}>${c.av}${esc(c.nume)}</td>` : ""}
        <td class="tl-eseu">${esc(tipul(l.tip).nume)}</td>
        <td class="tl-zi">${dataLucrarii(l)}</td>
        <td class="tl-trepte">${miniTrepte(l)}</td>
        ${cuStare ? `<td class="tl-stare">${acum}${stare}${cipTema(l)}</td>` : ""}
        <td class="tl-b">${prof
          ? `<button type="button" class="b b--mic" data-continua-ora="${esc(l.id)}" data-bula="Pornește o oră cu lucrarea asta, de unde a rămas.">Continuă</button>`
          : `<button type="button" class="b b--mic" data-solo="${esc(l.id)}" data-bula="Scrie mai departe, fără oră.">Scrie</button>`}</td>
      </tr>`;
    }).join("")}</tbody></table></div>`;
}
/* Elevul își începe singur o lucrare: opera, eseul și, dacă vrea, „E temă”. */
let nouaElev = null;   // { opera, tip, tema } cât e deschisă alegerea
let seFaceNoua = false;
function actualizeazaElevNou() {
  const c = app.querySelector("[data-elev-nou]");
  if (!c) return;
  const p = nouaElev;
  const buton = app.querySelector("[data-act=elev-nou]");
  if (buton) buton.hidden = !!p;
  if (!p) { c.innerHTML = ""; return; }
  const permise = tipuriPentru(p.opera);
  if (!permise.includes(p.tip)) p.tip = permise[0];
  c.innerHTML = `<div class="carte carte--elev">
    <h2>O lucrare nouă</h2>
    <label class="alege"><span class="alege__et">Opera</span><select class="sel" data-elev-opera>${optiuniOpere(p.opera)}</select></label>
    <div class="alege"><span class="alege__et">Eseul</span>
      <div class="alege__lista">${TIPURI.filter((t) => permise.includes(t.cheie)).map((t) =>
        `<button type="button" class="optiune${t.cheie === p.tip ? " is-on" : ""}" data-act="elev-tip" data-v="${t.cheie}" aria-pressed="${t.cheie === p.tip}">${esc(t.nume)}</button>`).join("")}</div></div>
    ${EU.meditatii ? `<label class="bifa" data-bula="Bifat: profesorul o vede marcată „Temă”."><input type="checkbox" data-elev-tema${p.tema ? " checked" : ""}> <span>E temă</span></label>
    <div class="urmare"><p>Se salvează singură. Profesorul o vede.</p>`
      : `<div class="urmare"><p>Se salvează singură. O vezi doar tu.</p>`}
      <button type="button" class="b" data-act="elev-nou-renunta">Renunță</button>
      <button type="button" class="b b--plin" data-act="elev-nou-incepe"${seFaceNoua ? ' aria-busy="true"' : ""}>${seFaceNoua ? "Se face…" : "Începe →"}</button></div>
  </div>`;
}
async function incepeSingur() {
  const p = nouaElev;
  if (!p || seFaceNoua) return;
  seFaceNoua = true;
  actualizeazaElevNou();
  const d = lucrareGoala({ opera: opera(p.opera), tip: p.tip, tema: !!(p.tema && EU.meditatii), singur: true });
  const r = await R.lucrareNoua({ titlu: titluRand(d), data: d });
  seFaceNoua = false;
  if (r.eroare) { actualizeazaElevNou(); toast(`Lucrarea nu s-a putut face: ${r.eroare}. Mai încearcă.`); return; }
  const l = primesteRand(r);
  nouaElev = null;
  solo = { id: r.id, n: cheile(l)[0] };
  punLocal("redactare:solo", solo);
  deseneaza();
  laPrimulGol();
}
/* Profesorul intră la elevul care scrie pe cont propriu: lucrul lui devine o oră. */
async function intraLaElev(uid) {
  const so = singuri.find((x) => x.e === uid);
  if (!so || !ELEVI.has(uid)) return;
  if (oraActiva()) { toast("Ești la oră: încheie-o întâi, ca să treci la alta."); return; }
  const l = lucr(so.l) || await incarcaLucrarea(so.l);
  if (!l || elevul(l) !== uid) { toast("Lucrarea elevului nu s-a putut deschide."); return; }
  pregatire = { cine: uid, continua: l.id, opera: l.opera?.id || "luceafarul", tip: l.tip, scrie: true };
  if (await incepeOra()) toast(`Acum e oră cu ${prenume(cineE(uid).nume)}: vede tabla, cu tot ce a scris, și poate scrie mai departe.`);
}
function vizitator() {
  return `${capSimplu()}
  <main class="liniste">
    <span class="emblema" aria-hidden="true">🔒</span>
    <h1>Tabla e a elevilor Atelierului</h1>
    <p>Fără cont, o vezi doar la orele cu toată clasa: atunci sus apare „Intră ca Guest”.</p>
    <div class="intrare" data-google></div>
  </main>`;
}
function puneIntrarea() {
  import("../../shared/scripts/google-onetap.js")
    .then(({ mountGoogleSignIn }) => mountGoogleSignIn(app.querySelector("[data-google]"), { oneTap: true }))
    .catch(() => { /* scriptul Google n-a venit: rămâne doar textul */ });
}

/* ================= ferestre ================= */
function deschide(html, { lat = false } = {}) {
  fe.className = `fe${lat ? " fe--lat" : ""}`;
  fe.innerHTML = html;
  delete fe.dataset.lucrare;
  delete fe.dataset.treapta;
  if (!fe.open) fe.showModal();
}
fe.addEventListener("click", (e) => { if (e.target === fe || e.target.closest("[data-inchide]")) fe.close(); });

function incheie() {
  const l = lucr(ora.lucrare_id);
  if (!l) return;
  const scrise = atinse(l);
  const deLaElev = deLaElevi(l);
  const e = elevul(l);
  const cine = e ? prenume(cineE(e).nume) : "";
  const inceput = ora.inceput ? oraAcum(new Date(ora.inceput)) : "";
  const cat = scrise.length ? `scris pe ${scrise.length > 1 ? "treptele" : "treapta"} ${scrise.map((n) => roman(l, n)).join(", ")}` : "nimic scris";
  deschide(`<div class="fe__cap"><h2>Închei ora${cine ? ` cu ${esc(cine)}` : ""}?</h2><button type="button" class="fe__x" data-inchide aria-label="Închide">×</button></div>
    <div class="fe__corp">
      <p class="fe__rezumat"><b>${esc(titluLucrare(l))}</b><span class="mic">${inceput ? `${esc(inceput)} – ${oraAcum()} · ` : ""}${cat}${e && deLaElev ? ` · ${deLaElev === 1 ? "un enunț" : `${deLaElev} enunțuri`} de la ${esc(cine)}` : ""}</span></p>
      <div class="alegere">
        <label><input type="radio" name="cum" value="in-lucru" checked><span><b>O continuăm data viitoare</b><small>Rămâne „în lucru”.</small></span></label>
        <label><input type="radio" name="cum" value="incheiata"><span><b>E gata</b><small>Se trece „încheiată”; se poate redeschide oricând.</small></span></label>
        <label class="alegere__rau"><input type="radio" name="cum" value="fara-salvare"><span><b>Închidere fără salvare</b><small>${ora.noua
          ? "Lucrarea începută acum dispare."
          : `Lucrarea rămâne cum era${inceput ? ` la ${esc(inceput)}` : " la începutul orei"}.`}</small></span></label>
      </div>
      <p class="mic"><span data-nota="pastreaza">Se păstrează ${esc(undeSeSalveaza(l))}.</span><span data-nota="pierde" hidden>${ora.noua ? "Nu se păstrează nimic." : "Se păstrează doar ce era scris înainte de oră."}</span>
        ${e ? `${esc(cine)} iese de la oră; lucrarea o poate scrie și după, din lista sa. ` : ""}Tabla se închide pentru toți.</p>
    </div>
    <div class="fe__jos"><button type="button" class="b" data-inchide>Mai lucrăm</button><button type="button" class="b b--negru" data-act="incheie-acum">Încheie ora</button></div>`);
}
// „Închidere fără salvare”: nota de jos și butonul spun ce se va întâmpla
fe.addEventListener("change", (e) => {
  if (e.target.name !== "cum") return;
  const fara = e.target.value === "fara-salvare";
  fe.querySelector('[data-nota="pastreaza"]').hidden = fara;
  fe.querySelector('[data-nota="pierde"]').hidden = !fara;
  const b = fe.querySelector('[data-act="incheie-acum"]');
  b.textContent = fara ? "Închide fără salvare" : "Încheie ora";
  b.classList.toggle("b--pierde", fara);
});
/** Pune lucrarea cu totul, peste ce e în bază (la „Închidere fără salvare” și la anularea ei). */
async function puneToata(id, data) {
  let rev = vii.get(id)?.baza.rev ?? (Number.isInteger(randuri.get(id)?.data?.rev) ? randuri.get(id).data.rev : 0);
  for (let k = 0; k < 5; k++) {
    const r = await R.scrieLucrarea(id, rev, data);
    if (r.stare === "gata") return true;
    if (r.stare !== "conflict") return false;
    rev = Number(r.rev) || 0;
  }
  return false;
}
let seIncheie = false;
async function incheieAcum() {
  if (seIncheie || !oraActiva()) return;
  const cum = fe.querySelector("input[name=cum]:checked")?.value || "in-lucru";
  const l = lucr(ora.lucrare_id);
  if (!l) return;
  seIncheie = true;
  const b = fe.querySelector('[data-act="incheie-acum"]');
  if (b) { b.setAttribute("aria-busy", "true"); b.textContent = "Se încheie…"; }
  const id = l.id;
  const v = vii.get(id);
  const elev = elevul(l);
  const unde = undeSeSalveaza(l);
  const { noua, inainte } = ora;
  const sfarsit = { lucrare_id: null, scrie: false, noua: false, inainte: null };
  try {
    if (cum !== "fara-salvare") {
      v?.fa({ f: "meta", k: "stare", v: cum });
      await v?.gata();
      if (!(await R.puneOra(sfarsit))) { toast("Ora nu s-a putut încheia. Mai încearcă."); return; }
      ora = { ...ora, ...sfarsit };
      pregatire = null; scrieAcum = null;
      fe.close();
      deseneaza();
      toast(`Ora s-a încheiat. Lucrarea s-a păstrat ${unde}.`, ["Vezi lucrările", () => fapta("lucrari")]);
      return;
    }
    // fără „Ești sigur?”: închiderea fără salvare se poate anula câteva secunde
    const dupa = { ...deTrimis(v ? v.l : l), stare: "in-lucru" };
    v?.uita();
    await v?.gata(3000);
    if (!(await R.puneOra(sfarsit))) { toast("Ora nu s-a putut încheia. Mai încearcă."); return; }
    ora = { ...ora, ...sfarsit };
    pregatire = null; scrieAcum = null;
    let ok = true;
    if (noua) {
      ok = await R.stergeLucrarea(id, { aUnuiElev: !!elev });
      if (ok) uitaLucrarea(id);
    } else if (inainte) {
      ok = await puneToata(id, inainte);
    }
    fe.close();
    deseneaza();
    refaListe();
    if (!ok) { toast("Ora s-a încheiat, dar lucrarea n-a putut fi adusă înapoi: a rămas cum s-a scris la oră."); return; }
    toast(noua ? "Ora s-a încheiat. Lucrarea nu s-a păstrat." : "Ora s-a încheiat. Ce s-a scris la ora asta nu s-a păstrat.", ["Anulează", async () => {
      let bine;
      if (noua) {
        const r = await R.lucrareNoua({ titlu: titluRand(dupa), data: dupa, elev });
        bine = !r.eroare;
        if (bine) primesteRand(r);
      } else bine = await puneToata(id, dupa);
      refaListe();
      toast(bine ? `Am păstrat totuși ce s-a scris ${unde}. Lucrarea e „în lucru”.` : "Nu s-a putut păstra. Ce s-a scris la oră s-a pierdut.");
    }], 8000);
  } finally {
    seIncheie = false;
    if (b?.isConnected) { b.removeAttribute("aria-busy"); }
  }
}
const SVG_PLIN = (plin) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${plin
  ? "M6 2.5V6H2.5M10 2.5V6h3.5M10 13.5V10h3.5M6 13.5V10H2.5"
  : "M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"}"/></svg>`;
const SVG_DESCARCA = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg>`;
/* Cititorul lucrării: treptele, enunțurile; sus „Pe toată fereastra” și ×, jos „Descarcă PDF”.
   Totul stă într-un „.cit”; la schimbarea treptei se reface doar el, iar fereastra rămâne cât era. */
function citeste(lid, n = null) {
  const l = lucr(lid);
  if (!l) return;
  const t = n != null && cheile(l).includes(n) ? n : deDeschis(l);
  const cit = fe.open && fe.dataset.lucrare === lid ? fe.querySelector(".cit") : null;
  const plin = !!cit && fe.classList.contains("fe--plin");
  const deScris = paragrafele(l, t).length > 0;
  const e = elevul(l);
  const cine = e ? (EU.admin ? cineE(e).nume : EU.nume || "Tu") : l.clasa ? "Lucrare de clasă" : "Modelul tău";
  const cuStare = EU.admin || EU.meditatii;
  const autori = EU.admin || EU.meditatii ? cineE : null;
  const html = `<div class="fe__cap"><h2>${esc(titluLucrare(l))}</h2>${butonPlin(plin)}<button type="button" class="fe__x" data-inchide aria-label="Închide">×</button></div>
    <div class="fe__corp">
      <p class="mic">${esc(cine)} · ${l.zi === ziDeAzi() ? "azi" : esc(ziFrumoasa(l.zi))}${l.ora ? `, ${esc(l.ora)}` : ""}${cuStare ? ` · ${l.stare === "incheiata" ? "încheiată" : "în lucru"}` : ""}</p>
      <div class="file-trepte fx-trepte">${fileTrepte(l, t, (k) => `data-cit-treapta="${k}"`)}</div>
      <div class="cit-corp">${citesteFoaia(l, t, { autorul: autori })}</div>
    </div>
    <div class="fe__jos"><button type="button" class="b fe__pdf" data-pdf="${t}"${deScris ? "" : ' aria-disabled="true"'}
        data-bula="${deScris ? `Eseul de pe ${numeTreapta(l, t)}, pe paragrafe, ca PDF.` : `Pe ${numeTreapta(l, t)} nu e încă nimic scris.`}">${SVG_DESCARCA}<span>Descarcă PDF</span></button>${EU.admin ? `<button type="button" class="b" data-continua-ora="${esc(l.id)}">Continuă la oră</button>` : ""}<button type="button" class="b b--negru" data-inchide>Închide</button></div>`;
  if (cit) {
    const peTreapta = document.activeElement?.closest?.("[data-cit-treapta]");
    const sus = fe.querySelector(".cit-corp")?.scrollTop || 0;
    const ocupat = fe.querySelector('[data-pdf][aria-busy="true"]');
    if (ocupat) return;   // PDF-ul se pregătește: cititorul se reface după
    cit.innerHTML = html;
    if (n === Number(fe.dataset.treapta)) { const c = fe.querySelector(".cit-corp"); if (c) c.scrollTop = sus; }
    if (peTreapta) fe.querySelector(`[data-cit-treapta="${t}"]`)?.focus({ preventScroll: true });
  } else {
    deschide(`<div class="cit">${html}</div>`, { lat: true });
  }
  fe.dataset.lucrare = lid;
  fe.dataset.treapta = String(t);
}
function butonPlin(plin) {
  return `<button type="button" class="fe__x fe__plin" data-plin aria-pressed="${plin}" aria-label="${plin ? "Înapoi la fereastra mică" : "Pe toată fereastra"}"
    data-bula="${plin ? "Înapoi la fereastra mică (ori Esc)." : "Pe toată fereastra browserului."}">${SVG_PLIN(plin)}</button>`;
}
/* „Pe toată fereastra”: fereastra de citire ocupă toată fereastra browserului (nu ecranul întreg).
   Butonul ori Esc o aduc înapoi la mărimea ei; încă un Esc o închide. */
function toataFereastra(plin = !fe.classList.contains("fe--plin")) {
  ascundeBula();
  fe.classList.toggle("fe--plin", plin);
  const b = fe.querySelector("[data-plin]");
  if (b) { b.outerHTML = butonPlin(plin); fe.querySelector("[data-plin]").focus({ preventScroll: true }); }
}
fe.addEventListener("cancel", (e) => {
  if (!fe.classList.contains("fe--plin")) return;
  e.preventDefault();
  toataFereastra(false);
});
fe.addEventListener("close", () => { if (!fe.open) { fe.classList.remove("fe--plin"); delete fe.dataset.lucrare; } });
/* „Descarcă PDF”: eseul treptei, pe paragrafe, făcut în browser (tabla-redactare-pdf.js).
   Butonul spune singur ce se întâmplă (un mesaj jos nu s-ar vedea peste fereastră). */
async function descarcaPdf(lid, n, b) {
  const l = lucr(lid);
  if (!l || b.getAttribute("aria-busy") === "true") return;
  if (b.getAttribute("aria-disabled") === "true") { arataBula(b); return; }
  const o = operaLucrarii(l);
  const text = b.querySelector("span");
  b.setAttribute("aria-busy", "true");
  text.textContent = "Se pregătește…";
  let gata = false;
  try {
    const { eseuPdf, descarca, cateCuvinte, cuvinte } = await import("./tabla-redactare-pdf.js");
    const e = elevul(l);
    const cine = e ? (EU.admin ? cineE(e).nume : EU.nume) : l.clasa ? "Lucrare de clasă" : "";
    const paragrafe = paragrafele(l, n);
    const pdf = await eseuPdf({
      titlu: o?.nume || "Eseu",
      sub: [o?.autor, tipul(l.tip).nume].filter(Boolean).join(" · "),
      // „Ana Popescu · 30.11.2026 (14:17) · Treapta a III-a → 202 cuvinte” (cerut de el)
      despre: `${[cine, dataLucrarii(l), numeTreapta(l, n, true)].filter(Boolean).join(" · ")} → ${cuvinte(cateCuvinte(paragrafe))}`,
      paragrafe,
    });
    descarca(pdf, `${o?.nume || "Eseu"} - ${tipul(l.tip).nume} - treapta ${roman(l, n)}.pdf`);
    gata = true;
  } catch (err) {
    console.error("PDF:", err);
  }
  text.textContent = gata ? "✓ Descărcat" : "Nu s-a putut. Mai încearcă.";
  setTimeout(() => { b.removeAttribute("aria-busy"); if (text.isConnected) text.textContent = "Descarcă PDF"; }, gata ? 1800 : 3500);
}

/* ================= plutitoare (meniul Aa, explicația stării, fișele) ================= */
let plutitorDe = null;
function arataPlutitor(langa, html) {
  plutitorDe = langa.dataset.act || null;
  plutitor.innerHTML = html;
  plutitor.hidden = false;
  const r = langa.getBoundingClientRect();
  const w = plutitor.offsetWidth;
  plutitor.style.top = `${r.bottom + window.scrollY + 8}px`;
  plutitor.style.left = `${Math.max(10, Math.min(window.innerWidth - w - 10, r.right - w))}px`;
}
function inchidePlutitor() { plutitor.hidden = true; plutitorDe = null; }
const comutaPlutitor = (el, deschideEl) => { if (!plutitor.hidden && plutitorDe === el.dataset.act) inchidePlutitor(); else deschideEl(el); };
document.addEventListener("click", (e) => {
  if (!plutitor.hidden && !e.composedPath().includes(plutitor) && !e.target.closest?.("[data-act=meniu],[data-act=explica],[data-act=fise-meniu]")) inchidePlutitor();
  if (!e.target.closest?.("[data-cerinta]")) inchideCerinta();
});
function explica(langa) {
  const l = lucr(ora.lucrare_id);
  if (!l) return;
  const e = elevul(l);
  const cine = e ? prenume(cineE(e).nume) : "";
  const s = salvare();
  arataPlutitor(langa, `<h4>Ce se întâmplă cu ce scrii</h4>
    <div class="fapt"><i aria-hidden="true">💾</i><b>Se salvează ${esc(undeSeSalveaza(l))}</b><span>${s.fel === "net" ? "Acum nu e net: ce scrii rămâne aici și pleacă singur când revine." : `La fiecare literă. Ultima salvare: ${deCand(s.la)}.`}</span></div>
    <div class="fapt"><i aria-hidden="true">✎</i><b>Scriu: ${e && ora.scrie ? `tu și ${esc(cine)}` : "doar tu"}</b><span>${e ? `La oră, ${esc(cine)} scrie doar cât e pornit „${esc(cine)} scrie”. După oră, lucrarea o poate scrie mai departe din lista sa, cu „Scrie”.` : "Elevii nu pot scrie la ora asta."}</span></div>
    <div class="fapt"><i aria-hidden="true">👁</i><b>Văd tabla: ${e ? esc(cine) : l.clasa ? "oricine intră ca Guest" : "doar tu"}</b><span>${l.clasa ? "Fără numele nimănui." : "Ceilalți elevi nu văd ora asta."}</span></div>`);
}
function meniu(langa) {
  arataPlutitor(langa, `
    <div class="meniu__rand">Mărimea scrisului<span class="marimi"><button type="button" class="b b--mic" data-marime="-1">A−</button><b style="min-width:42px;text-align:center">${Math.round(marime * 100)}%</b><button type="button" class="b b--mic" data-marime="1">A+</button></span></div>`);
}
/* Fișele lecției, într-un singur meniu („Schimbă”): fiecare cu „Înlocuiește” și „Scoate”, plus „Adaugă o fișă”. Doar profesorul. */
function meniuFise(langa) {
  arataPlutitor(langa, `<h4>${fise().length > 1 ? "Fișele lecției" : "Fișa lecției"}</h4>
    ${fise().map((f) => `<div class="meniu__fisa"><span title="${esc(f.nume)}">📄 ${esc(f.nume)}</span>
      <button type="button" class="b b--gol b--mic" data-act="fisa-inlocuieste" data-id="${esc(f.fisier)}">Înlocuiește</button>
      <button type="button" class="b b--gol b--mic" data-act="fisa-scoate" data-id="${esc(f.fisier)}">Scoate</button></div>`).join("")}
    <div class="meniu__sep"></div>
    <button type="button" class="meniu__rand" data-act="fisa-adauga">+ Adaugă o fișă<small>Word ori PDF</small></button>`);
}

/* ================= fișele: urcarea ================= */
let fisaDeInlocuit = null;     // fișierul pe care îl înlocuiește fișa aleasă acum
async function puneFise(lista) {
  const inainte = ora?.fise;
  ora = { ...ora, fise: lista };
  refaFisele();
  if (await R.puneOra({ fise: lista })) return true;
  ora = { ...ora, fise: inainte };
  refaFisele();
  toast("Fișele nu s-au schimbat. Mai încearcă.");
  return false;
}
/* Un fișier scos rămâne câteva secunde în găleată, cât se poate anula scoaterea. */
function stergeMaiTarziu(fisier) {
  setTimeout(() => { if (!fise().some((f) => f.fisier === fisier)) R.stergeFisierFisa(fisier); }, 9000);
}
alegeFisa.addEventListener("change", async () => {
  const file = alegeFisa.files?.[0];
  alegeFisa.value = "";
  if (!file || !EU.admin) return;
  const veche = fisaDeInlocuit;
  fisaDeInlocuit = null;
  toast(`Se urcă „${file.name}”…`, null, 30000);
  const r = await R.urcaFisa(R.SLUG, file);
  if (r.eroare) { toast(r.eroare); return; }
  const lista = fise();
  const inainte = copie(lista);
  const noua = veche ? lista.map((f) => (f.fisier === veche ? r.fisa : f)) : [...lista, r.fisa];
  if (!(await puneFise(noua))) { R.stergeFisierFisa(r.fisa.fisier); return; }
  fisaAleasa = r.fisa.fisier;
  refaFisele();
  if (veche) {
    const v = inainte.find((f) => f.fisier === veche);
    stergeMaiTarziu(veche);
    toast(`Am pus „${r.fisa.nume}” în locul lui „${v?.nume || "fișei"}”.`, ["Anulează", async () => {
      if (await puneFise(inainte)) { fisaAleasa = veche; refaFisele(); stergeMaiTarziu(r.fisa.fisier); }
    }], 6000);
  } else {
    toast(`Am adăugat „${r.fisa.nume}”. Elevii o văd, doar de citit.`);
  }
});

/* ================= bula: explicația scurtă a unui buton ================= */
/* La trecerea cu mausul (după o clipă) ori la Tab. Citește „data-bula” ori, dacă nu e, „title”
   (pe care îl mută în „data-bula”, ca browserul să nu-și mai arate și el bulina lui). */
const bula = document.createElement("div");
bula.className = "bula"; bula.id = "bula"; bula.setAttribute("role", "tooltip"); bula.hidden = true;
document.body.append(bula);
let bulaPe = null, ceasBula = null, ceasStinge = null;
const cuBula = (t) => t?.closest?.("[data-bula],[title]");
function textBula(el) {
  if (el.hasAttribute("title")) { if (el.title) el.dataset.bula = el.title; el.removeAttribute("title"); }
  return el.dataset.bula || "";
}
function arataBula(el) {
  const t = textBula(el);
  if (!t || !el.isConnected) return;
  const gazda = el.closest("dialog[open]") || document.body;
  if (bula.parentElement !== gazda) gazda.append(bula);
  bula.textContent = t;
  bula.hidden = false;
  el.setAttribute("aria-describedby", "bula");
  clearTimeout(ceasStinge);
  const cat = Number(el.closest("[data-bula-cat]")?.dataset.bulaCat);
  if (cat) ceasStinge = setTimeout(ascundeBula, cat);
  const r = el.getBoundingClientRect();
  const w = bula.offsetWidth, h = bula.offsetHeight;
  const sus = r.bottom + 8 + h > innerHeight - 8;
  bula.style.top = `${sus ? r.top - h - 8 : r.bottom + 8}px`;
  bula.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
}
function ascundeBula() {
  clearTimeout(ceasBula); clearTimeout(ceasStinge);
  bulaPe?.removeAttribute("aria-describedby");
  bulaPe = null;
  bula.hidden = true;
}
document.addEventListener("pointerover", (e) => {
  if (e.pointerType === "touch") return;
  const el = cuBula(e.target);
  if (el === bulaPe) return;
  ascundeBula();
  if (!el) return;
  bulaPe = el;
  textBula(el);
  ceasBula = setTimeout(() => arataBula(el), Number(el.closest("[data-bula-dupa]")?.dataset.bulaDupa) || 380);
});
document.addEventListener("pointerout", (e) => { if (bulaPe && !bulaPe.contains(e.relatedTarget)) ascundeBula(); });
document.addEventListener("focusin", (e) => {
  const el = cuBula(e.target);
  if (!el || e.target.matches("textarea, select") || !e.target.matches(":focus-visible")) return;
  ascundeBula(); bulaPe = el; arataBula(el);
});
document.addEventListener("focusout", ascundeBula);
document.addEventListener("pointerdown", ascundeBula);
addEventListener("scroll", ascundeBula, { passive: true, capture: true });
addEventListener("keydown", (e) => { if (e.key === "Escape") ascundeBula(); });

/* ================= un mesaj scurt, jos ================= */
function toast(text, fapt = null, ms = 4200) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.innerHTML = `<span>${esc(text)}</span>${fapt ? `<button type="button">${esc(fapt[0])}</button>` : ""}`;
  if (fapt) t.querySelector("button").onclick = () => { t.classList.remove("is-on"); fapt[1](); };
  t.classList.add("is-on");
  clearTimeout(t._ceas);
  t._ceas = setTimeout(() => t.classList.remove("is-on"), ms);
}

/* ================= faptele ================= */
app.addEventListener("click", (e) => {
  const el = e.target.closest("[data-elev],[data-cine],[data-continua],[data-tip],[data-act],[data-treapta],[data-filtru],[data-citeste],[data-continua-ora],[data-solo],[data-zoom],[data-fisa-alege],[data-sorteaza],[data-pdf]");
  if (!el) return;
  if (el.hasAttribute("data-pdf")) { if (vie) descarcaPdf(vie.id, Number(el.dataset.pdf), el); return; }
  if (el.dataset.sorteaza) { sorteaza(el.dataset.sorteaza); return; }
  if (el.dataset.elev) { pregatire.cine = el.dataset.elev; actualizeazaStart(); app.querySelector(`[data-elev="${el.dataset.elev}"]`)?.focus({ preventScroll: true }); return; }
  if (el.dataset.cine) { pregatire.cine = el.dataset.cine; actualizeazaStart(); app.querySelector(`[data-cine="${el.dataset.cine}"]`)?.focus({ preventScroll: true }); return; }
  if (el.dataset.continua) { pregatire.continua = el.dataset.continua; actualizeazaStart(); app.querySelector(`[data-continua="${el.dataset.continua}"]`)?.focus({ preventScroll: true }); return; }
  if (el.dataset.tip && cheieEcran === "start") { pregatire.tip = el.dataset.tip; actualizeazaStart(); app.querySelector(`[data-tip="${el.dataset.tip}"]`)?.focus({ preventScroll: true }); return; }
  if (el.dataset.treapta) { schimbaTreapta(Number(el.dataset.treapta)); return; }
  if (el.dataset.filtru) { filtru = el.dataset.filtru; app.querySelector("[data-lista]").innerHTML = listaLucrari(); app.querySelector(`[data-filtru="${filtru}"]`)?.focus(); return; }
  if (el.dataset.citeste) { citeste(el.dataset.citeste); return; }
  if (el.dataset.continuaOra) { pregatesteDin(el.dataset.continuaOra); return; }
  if (el.dataset.solo) {
    const l = lucr(el.dataset.solo);
    if (!l) return;
    solo = { id: l.id, n: deDeschis(l) };
    punLocal("redactare:solo", solo);
    deseneaza();
    laPrimulGol();
    return;
  }
  if (el.dataset.fisaAlege) { fisaAleasa = el.dataset.fisaAlege; refaFisele(); app.querySelector(`[data-fisa-alege="${fisaAleasa}"]`)?.focus({ preventScroll: true }); return; }
  if (el.dataset.zoom) {
    const jos = el.closest("[data-fisa-jos]")?.querySelector(".fisa-jos__pagini");
    if (jos) {
      const z = zoomJos ?? (Number(jos.style.getPropertyValue("--z")) || .58);
      zoomJos = Math.round(Math.min(1.2, Math.max(.3, z + Number(el.dataset.zoom) * .1)) * 100) / 100;
      jos.style.setProperty("--z", zoomJos);
    }
    return;
  }
  if (el.dataset.act) { e.preventDefault(); fapta(el.dataset.act, el); }
});
app.addEventListener("change", (e) => {
  if (e.target.matches("[data-opera]")) { pregatire.opera = e.target.value; actualizeazaStart(); app.querySelector("[data-opera]")?.focus(); }
  if (e.target.matches("[data-poate]")) { pregatire.scrie = e.target.checked; }
  if (e.target.matches("[data-elev-opera]") && nouaElev) { nouaElev.opera = e.target.value; actualizeazaElevNou(); app.querySelector("[data-elev-opera]")?.focus(); }
  if (e.target.matches("[data-elev-tema]") && nouaElev) nouaElev.tema = e.target.checked;
  if (e.target.matches("[data-tema-solo]") && vie) {
    const da = e.target.checked;
    vie.fa({ f: "meta", k: "tema", v: da || null });
    toast(da ? "E temă: profesorul o vede marcată așa." : "Nu mai e marcată ca temă.");
  }
});
plutitor.addEventListener("click", (e) => {
  const m = e.target.closest("[data-marime]");
  if (m) {
    marime = Math.min(1.6, Math.max(.8, Math.round((marime + Number(m.dataset.marime) * .1) * 10) / 10));
    punLocal("redactare:marime", marime);
    actualizeaza();
    meniu(app.querySelector("[data-act=meniu]"));
    return;
  }
  const a = e.target.closest("[data-act]");
  if (a) { inchidePlutitor(); fapta(a.dataset.act, a); }
});
fe.addEventListener("click", (e) => {
  const pd = e.target.closest("[data-pdf]");
  if (pd) { descarcaPdf(fe.dataset.lucrare, Number(pd.dataset.pdf), pd); return; }
  if (e.target.closest("[data-plin]")) { toataFereastra(); return; }
  const ct = e.target.closest("[data-cit-treapta]");
  if (ct) { citeste(fe.dataset.lucrare, Number(ct.dataset.citTreapta)); return; }
  const co = e.target.closest("[data-continua-ora]");
  if (co) { fe.close(); pregatesteDin(co.dataset.continuaOra); return; }
  const a = e.target.closest("[data-act]");
  if (a) fapta(a.dataset.act, a);
});

function pregatesteDin(lid) {
  const l = lucr(lid);
  if (!l || !EU.admin) return;
  if (oraActiva()) { toast("Ești la oră: încheie-o întâi, ca să treci la alta."); return; }
  const e = elevul(l);
  pregatire = { cine: e || (l.clasa ? "clasa" : "eu"), continua: lid, opera: l.opera?.id || "luceafarul", tip: l.tip, scrie: true };
  vedere = "start";
  sesiune("redactare:vedere", null);
  deseneaza();
  actualizeazaStart();
  window.scrollTo({ top: 0 });
}

function fapta(act, el) {
  switch (act) {
    case "lucrari":
      vedere = "lucrari"; sesiune("redactare:vedere", "lucrari");
      deseneaza();
      app.querySelector(".file-prof__f.is-on")?.focus({ preventScroll: true });
      break;
    case "la-start":
      vedere = "start"; sesiune("redactare:vedere", null);
      deseneaza();
      app.querySelector(".file-prof__f.is-on")?.focus({ preventScroll: true });
      break;
    case "treapta-urm": schimbaTreapta(Number(el.dataset.spre)); break;
    /* fișele: doar profesorul, la start ori la oră, le adaugă, le înlocuiește și le scoate */
    case "fisa-adauga": if (EU.admin) { fisaDeInlocuit = null; alegeFisa.click(); } break;
    case "fisa-inlocuieste": if (EU.admin) { fisaDeInlocuit = el.dataset.id; alegeFisa.click(); } break;
    case "fisa-scoate": {
      if (!EU.admin) break;
      // fără „Ești sigur?”: scoaterea se poate anula câteva secunde
      const inainte = copie(fise());
      const i = inainte.findIndex((f) => f.fisier === el.dataset.id);
      if (i < 0) break;
      const veche = inainte[i];
      puneFise(inainte.filter((_, k) => k !== i)).then((ok) => {
        if (!ok) return;
        fisaAleasa = fise()[Math.min(i, fise().length - 1)]?.fisier || null;
        refaFisele();
        stergeMaiTarziu(veche.fisier);
        toast(`„${veche.nume}” s-a scos.`, ["Anulează", async () => { if (await puneFise(inainte)) { fisaAleasa = veche.fisier; refaFisele(); } }], 6000);
      });
      break;
    }
    case "incepe": incepeOra(); break;
    case "intra-la-elev": intraLaElev(el.dataset.v); break;
    case "elev-nou":
      nouaElev = { opera: "luceafarul", tip: "liric", tema: false };
      actualizeazaElevNou();
      app.querySelector("[data-elev-opera]")?.focus();
      break;
    case "elev-nou-renunta": nouaElev = null; actualizeazaElevNou(); app.querySelector("[data-act=elev-nou]")?.focus(); break;
    case "elev-tip":
      if (!nouaElev) break;
      nouaElev.tip = el.dataset.v;
      actualizeazaElevNou();
      app.querySelector(`[data-act=elev-tip][data-v="${el.dataset.v}"]`)?.focus();
      break;
    case "elev-nou-incepe": incepeSingur(); break;
    case "comuta-scrie": {
      if (!oraActiva()) break;
      const da = !ora.scrie;
      ora = { ...ora, scrie: da };
      actualizeaza();
      const nume = prenume(cineE(ora.elev)?.nume) || "Elevul";
      R.puneOra({ scrie: da }).then((ok) => {
        if (ok) { toast(da ? `${nume} poate scrie acum, la oră.` : `${nume} doar citește acum.`); return; }
        ora = { ...ora, scrie: !da };
        actualizeaza();
        toast("Nu s-a schimbat. Mai încearcă.");
      });
      break;
    }
    case "explica": comutaPlutitor(el, explica); break;
    case "meniu": comutaPlutitor(el, meniu); break;
    case "fise-meniu": comutaPlutitor(el, meniuFise); break;
    case "incheie": incheie(); break;
    case "incheie-acum": incheieAcum(); break;
    case "intra-guest": invitat = true; sesiune("redactare:invitat", "1"); deseneaza(); break;
    case "iesi-guest":
      invitat = false; sesiune("redactare:invitat", null);
      deseneaza();
      toast(cheieEcran.startsWith("solo:") ? "Ai ieșit de la oră. Ești înapoi la lucrarea ta." : "Ai ieșit de la oră.");
      break;
    case "iesi-solo":
      solo = null; punLocal("redactare:solo", null);
      deseneaza();
      toast("Gata. Ce ai scris e în contul tău.");
      break;
    case "cerinta": {
      // la atingere (pe telefon nu e „hover”): deschide ori închide; pe calculator rămâne deschisă până dai clic alături
      const c = el.closest("[data-cerinta]");
      const deschisa = !c.classList.contains("is-open");
      c.classList.toggle("is-open", deschisa);
      el.setAttribute("aria-expanded", String(deschisa));
      if (!deschisa) el.blur();
      break;
    }
    case "urmeaza": anaUrmeaza = true; actualizeaza(); laPrimulGol(); break;
    default: break;
  }
}

/** Începe ora, după alegerile de pe ecranul de start. `true` dacă a pornit. */
async function incepeOra() {
  const p = pregatire;
  if (!p || porneste || !EU.admin) return false;
  if (oraActiva()) { toast("Ești deja la oră."); return false; }
  porneste = true;
  if (cheieEcran === "start") actualizeazaStart();
  try {
    const elev = estePupil(p.cine) ? p.cine : null;
    let id = p.continua !== "nou" ? p.continua : null;
    const noua = !id;
    let inainte = null;
    if (noua) {
      const d = lucrareGoala({ opera: opera(p.opera), tip: p.tip, clasa: p.cine === "clasa" });
      const r = await R.lucrareNoua({ titlu: titluRand(d), data: d, elev });
      if (r.eroare) { toast(`Ora n-a pornit: ${r.eroare}. Mai încearcă.`); return false; }
      primesteRand(r);
      id = r.id;
    } else {
      const v = vii.get(id);
      if (v) await v.gata(3000);
      const l = lucr(id);
      if (!l) { toast("Lucrarea nu mai e. Alege alta."); return false; }
      // cum era lucrarea la începutul orei: „Închidere fără salvare” o aduce înapoi
      inainte = deTrimis(l);
    }
    const l = lucr(id);
    const n = deDeschis(l);
    const schimbari = { lucrare_id: id, elev, clasa: p.cine === "clasa", treapta: n, scrie: !!(elev && p.scrie),
      inceput: new Date().toISOString(), noua, inainte };
    if (!(await R.puneOra(schimbari))) {
      toast("Ora n-a pornit. Mai încearcă.");
      if (noua) { await R.stergeLucrarea(id, { aUnuiElev: !!elev }); uitaLucrarea(id); }
      return false;
    }
    ora = { ...ora, ...schimbari };
    anaUrmeaza = true;
    scrieAcum = null;
    deseneaza();
    // lucrarea redevine „în lucru”, pe treapta de pornire
    vie?.fa({ f: "meta", k: "stare", v: "in-lucru" });
    vie?.fa({ f: "meta", k: "treapta", v: n });
    laPrimulGol();
    return true;
  } finally {
    porneste = false;
    if (cheieEcran === "start") actualizeazaStart();
  }
}

/* ================= tastatura ================= */
setInterval(() => { if (salvare().fel === "ok" && cheieEcran.includes(":")) actualizeaza(); }, 5000);
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!plutitor.hidden) { inchidePlutitor(); return; }
  const c = app.querySelector("[data-cerinta].is-open, [data-cerinta]:focus-within");
  if (c) { inchideCerinta(); c.querySelector(".cerinta__b")?.blur(); }
});
/* Enter în ultimul enunț al treptei: la primul nescris, ori (dacă totul e scris) la pasul următor. */
app.addEventListener("keydown", (e) => {
  const t = e.target.closest?.("[data-foaie] textarea.fx-camp");
  if (!t || e.key !== "Enter" || e.shiftKey || e.isComposing) return;
  const toate = [...app.querySelectorAll("[data-foaie] textarea.fx-camp:not([readonly])")];
  if (toate.indexOf(t) !== toate.length - 1) return;   // foaia trece singură la enunțul următor
  const gol = toate.find((y) => !y.value.trim());
  if (gol) { gol.focus({ preventScroll: true }); gol.closest(".fx-rand").scrollIntoView({ block: "center", behavior: "smooth" }); return; }
  ultimaScriere = 0;
  actualizeaza();
  const b = app.querySelector("[data-gata]:not([hidden]) button");
  if (b) { b.focus({ preventScroll: true }); b.closest("[data-gata]").scrollIntoView({ block: "center", behavior: "smooth" }); }
});

/* ================= pornirea ================= */
async function pornire() {
  EU.id = await R.eu();
  EU.admin = !!EU.id && isAdmin();
  EU.nume = EU.id && !EU.admin ? CURRENT_USER.name : "";
  if (!EU.id && solo) solo = null;
  const [meditatii, elevi, o] = await Promise.all([
    EU.id && !EU.admin ? R.laMeditatii() : Promise.resolve(false),
    EU.admin ? R.eleviiMeditatii().catch((e) => { console.warn("eleviiMeditatii:", e?.message); eleviEroare = true; return []; }) : Promise.resolve([]),
    R.citesteOra(),
  ]);
  EU.meditatii = meditatii;
  for (const e of elevi) ELEVI.set(e.userId, { nume: e.name, culoare: culoareDin(e.userId) });
  if (o?.eroare) toast("Ora nu s-a putut citi acum.");
  ora = o && !o.eroare ? o : null;
  if (EU.id) {
    try {
      const toate = await R.listeazaLucrari(EU.admin ? { aleTuturor: true } : { al: EU.id });
      toate.filter(seVede).forEach(primesteRand);
    } catch (e) {
      console.warn("listeazaLucrari:", e?.message);
      toast("Lucrările nu s-au putut citi acum. Încearcă din nou peste câteva clipe.");
    }
  }
  if (oraActiva() && !lucrari.has(ora.lucrare_id)) await incarcaLucrarea(ora.lucrare_id);
  if (solo && !lucrari.has(solo.id)) { solo = null; punLocal("redactare:solo", null); }

  R.urmaresteOra((r) => { laOra(r); });
  R.urmaresteLucrarile(laRand);
  if (EU.admin || EU.meditatii) {
    canal = R.canalTabla({
      cheie: EU.id,
      laSinguri: (lista) => {
        singuri = EU.admin ? lista.filter((x) => ELEVI.has(x.e)) : [];
        if (cheieEcran === "start") { const viu = app.querySelector("[data-acum-singur]"); if (viu) viu.innerHTML = randViu(); }
        if (cheieEcran === "lucrari") refaListe();
      },
      laScrie: (ev) => {
        if (!EU.admin || !oraActiva() || ev.e !== ora.elev) return;
        scrieAcum = { e: ev.e, n: Number(ev.n), id: String(ev.id || ""), la: Date.now() };
        actualizeaza();
        setTimeout(() => { if (scrieAcum && Date.now() - scrieAcum.la >= 2600) { scrieAcum = null; actualizeaza(); } }, 2700);
      },
    });
  }
  R.laSchimbareaContului((id) => { if (id !== EU.id) location.reload(); });
  deseneaza();
  if (cheieEcran.includes(":") && !cheieEcran.startsWith("elev-ora")) laPrimulGol();
}
await pornire();
