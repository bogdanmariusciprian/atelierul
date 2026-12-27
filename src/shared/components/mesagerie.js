// =========================================================
// Chatul site-ului. Lucrat întâi ca probă locală (Ateliere/Pagini/mesagerie/), pus pe site
// pe 1 dec. 2026, cu aspectul ales: „Masa de lucru” (lista alături, pe ecran lat).
// Fără buton plutitor și fără „Mesaje” sus, în antet:
//   • oricine îl deschide din buzunarul din subsol („mă găsești aici”);
//   • cine e în cont, și din clopoțel (cipul cu numele): mesajele necitite stau primele;
//   • un mesaj venit cu fereastra închisă aduce un bilet la marginea ecranului.
// Mesajele vin pe loc, pe un singur canal (mesagerie-repo.js), și se adaugă câte unul,
// fără să se redeseneze fereastra, așa că ce scrii nu se pierde. Ce se pierde cât fila
// stă în spate ori netul cade se recuperează la revenire. Cu fila în spate: anunț pe
// ecran (prin sw.js); cu site-ul închis: anunțurile Web Push (funcția chat-push).
// Detaliile, la fiecare funcție.
// =========================================================
import * as repo from "../scripts/mesagerie-repo.js";
import { showToast } from "../scripts/toast.js";
import { findProfanity } from "../scripts/moderation.js";
import { suggestReplies, intentOfTemplate, MESSAGE_TEMPLATES } from "../scripts/messages.js";
import { levelInfo } from "../scripts/xp-bar.js";

const MIN = 60000;
const PAGINA = 30;                  // câte mesaje se încarcă odată (sugestia 29)
const GRUP_MS = 5 * MIN;            // mesajele aceluiași om, la mai puțin de 5 minute, stau împreună
const ANULARE_MS = 5000;            // cât poți anula retragerea unui mesaj
const ETICHETE = { curent: "Curent", amanat: "Amânat", incheiat: "Încheiat" };
const MOTIVE = ["M-a jignit", "Reclamă ori link", "Mă deranjează", "Altceva"];

/* ---------- mărunțișuri ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const iso = (t = Date.now()) => new Date(t).toISOString();
const ms = (x) => (typeof x === "number" ? x : Date.parse(x));
const pad = (n) => String(n).padStart(2, "0");
const ora = (t) => { const d = new Date(ms(t)); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const LUNI = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
const LUNI_SCURT = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sept.", "oct.", "nov.", "dec."];
const ZILE = ["duminică", "luni", "marți", "miercuri", "joi", "vineri", "sâmbătă"];
const aceeasiZi = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const eAzi = (t) => aceeasiZi(ms(t), Date.now());
const eIeri = (t) => aceeasiZi(ms(t), Date.now() - 864e5);
function ziua(t) {
  const d = new Date(ms(t));
  if (eAzi(t)) return "Azi";
  if (eIeri(t)) return "Ieri";
  const an = d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : "";
  return `${ZILE[d.getDay()]}, ${d.getDate()} ${LUNI[d.getMonth()]}${an}`;
}
function scurt(t) {
  const d = new Date(ms(t));
  if (eAzi(t)) return ora(t);
  if (eIeri(t)) return "ieri";
  if (Date.now() - d < 6 * 864e5) return ZILE[d.getDay()];
  return `${d.getDate()} ${LUNI_SCURT[d.getMonth()]}`;
}
function vazutText(t) {
  if (eAzi(t)) return `Văzut la ${ora(t)}`;
  if (eIeri(t)) return `Văzut ieri, la ${ora(t)}`;
  const d = new Date(ms(t));
  return `Văzut pe ${d.getDate()} ${LUNI_SCURT[d.getMonth()]}, la ${ora(t)}`;
}

/* ---------- bifele, ca la WhatsApp ----------
   ceas: se trimite · o bifă gri: trimis, dar încă nu i-a ajuns (n-are site-ul deschis) ·
   două bife gri: i-a ajuns, încă nu l-a văzut · două bife albastre: l-a văzut */
const BIFA_1 = `<path d="M1.3 6.5l3 3L10.9 2.3"/>`;
const BIFA_2 = `<path d="M6.9 8l1.5 1.5L15 2.3"/>`;
const BIFE_SVG = {
  ceas: `<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.4V6l1.7 1.1"/></svg>`,
  trimis: `<svg viewBox="0 0 16 12" aria-hidden="true">${BIFA_1}</svg>`,
  primit: `<svg viewBox="0 0 16 12" aria-hidden="true">${BIFA_1}${BIFA_2}</svg>`,
};
BIFE_SVG.vazut = BIFE_SVG.primit;
/** În ce stare e un mesaj al meu: ceas, trimis, primit, vazut (ori nimic: retras, eșuat, ori răspuns pe e-mail). */
function felBife(m, c) {
  if (!m?.mine || m.retras || m.retragere || m.stare === "eroare" || c?.tip === "vizitator" || m.vizitator) return null;
  if (m.stare === "trimite" || !m.id) return "ceas";
  if (m.citit) return "vazut";
  if (m.primit) return "primit";
  return "trimis";
}
function textBife(fel, m) {
  if (fel === "ceas") return "Se trimite…";
  if (fel === "vazut") return vazutText(m.citit);
  if (fel === "primit") return `I-a ajuns${eAzi(m.primit) ? ` la ${ora(m.primit)}` : ""}; încă nu l-a văzut`;
  return "Trimis. Încă nu i-a ajuns: n-are site-ul deschis";
}
/** Bifele unui mesaj al meu: în bulă (mare) ori în listă, înaintea textului (mic). */
export function bifeHtml(m, c, mic = false) {
  const fel = felBife(m, c);
  if (!fel) return "";
  const t = textBife(fel, m);
  return `<span class="msj-bife msj-bife--${fel}${mic ? " msj-bife--mic" : ""}" role="img" aria-label="${esc(t)}" title="${esc(t)}">${BIFE_SVG[fel]}</span>`;
}
/** „un minut”, „5 minute”, „20 de minute” (de la 20 încolo, cu „de”, ca în română). */
const cateMinute = (n) => (n === 1 ? "un minut" : n % 100 === 0 || n % 100 >= 20 ? `${n} de minute` : `${n} minute`);
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/** Textul unui mesaj, cu rândurile și linkurile lui (totul scăpat de HTML înainte). */
function textHtml(t) {
  return esc(t).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)"'»”]/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`).replace(/\n/g, "<br>");
}
function evidentiaza(text, q) {
  const n = norm(text), k = norm(q);
  const i = n.indexOf(k);
  if (!k || i < 0) return esc(text.slice(0, 90));
  const de = Math.max(0, i - 30);
  const sf = i + k.length + 60;
  return `${de ? "…" : ""}${esc(text.slice(de, i))}<mark>${esc(text.slice(i, i + k.length))}</mark>${esc(text.slice(i + k.length, sf))}${sf < text.length ? "…" : ""}`;
}

/* ---------- iconițele (SVG, nu emoji: design 8) ---------- */
const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const IC = {
  plic: svg(`<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>`),
  x: svg(`<path d="M6 6l12 12M18 6 6 18"/>`),
  inapoi: svg(`<path d="M15 5l-7 7 7 7"/>`),
  maiMult: svg(`<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>`),
  setari: svg(`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>`),
  nou: svg(`<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>`),
  agrafa: svg(`<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>`),
  rapide: svg(`<path d="M4 5h16M4 10h10M4 15h7"/><path d="m15 14 2 5 1.2-2.3L20.5 16z"/>`),
  cauta: svg(`<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>`),
  jos: svg(`<path d="M12 5v14M6 13l6 6 6-6"/>`),
  link: svg(`<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>`),
  fara: svg(`<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5"/><circle cx="12" cy="20" r=".6" fill="currentColor"/>`),
};

/* ---------- starea ---------- */
const S = {
  eu: null,
  deschis: false,
  vedere: "lista",          // lista | conv | nou | setari | vizitator
  cheie: null,
  convs: [],
  convsGata: false,
  filtru: "toate",
  cautare: "",
  rezultate: null,
  fire: new Map(),          // cheie → { lista, maiSunt, gata, primulNecitit }
  necitite: new Map(),      // id mesaj → cheie (de aici vine numărul de sus)
  stiute: new Set(),        // ce mesaje au fost deja anunțate (să nu sune de două ori)
  sync: iso(),
  vazut: new Map(),         // cine → când a fost văzut
  timpRaspuns: null,
  rapide: [],
  oprire: null,
  incarcare: null,          // prima încărcare a listei (recuperarea o așteaptă)
  lider: false,             // fila care sună când toate filele site-ului stau în spate
  sunate: new Set(),        // mesajele pentru care a sunat deja o filă din față
  deschizator: null,
  ascunsLa: 0,
  retrageri: new Map(),     // id → { ceas, mesaj }
  poze: new Map(),          // cheie → poza pregătită, încă netrimisă
  proaspete: new Map(),     // mesajele abia venite ori abia retrase → când (ca bula să intre o singură dată)
  semn: null,               // biletul de la margine: { cheie, ids }
};
const PROASPAT_MS = 900;
let el = null, semn = null, optiuni = {};
// filele site-ului deschise deodată își spun una alteia „am sunat deja”
const fileSitului = "BroadcastChannel" in window ? new BroadcastChannel("atelier:chat") : null;
const CHEIE_BUNA = /^(prof|u:[0-9a-f-]{36}|v:[^\s]{3,200})$/i;
const fir = (cheie) => { if (!S.fire.has(cheie)) S.fire.set(cheie, { lista: [], maiSunt: false, gata: false, primulNecitit: null }); return S.fire.get(cheie); };
const conv = (cheie) => S.convs.find((c) => c.cheie === cheie) || null;
const peNet = () => navigator.onLine;
const eAdmin = () => !!S.eu?.admin;
const necititeIn = (cheie) => [...S.necitite.values()].filter((k) => k === cheie).length;
const numarNecitite = () => S.necitite.size;

/* ---------- setările omului (în browserul lui) ---------- */
const cheieSetari = () => `msj:setari:${S.eu?.id || "vizitator"}`;
function setari() {
  const implicit = { sunet: eAdmin(), desktop: false };
  try { return { ...implicit, ...JSON.parse(localStorage.getItem(cheieSetari()) || "{}") }; } catch { return implicit; }
}
function puneSetare(k, v) {
  try { localStorage.setItem(cheieSetari(), JSON.stringify({ ...setari(), [k]: v })); } catch { /* fără localStorage: rămâne doar acum */ }
}

/* ---------- ciornele, pe fiecare conversație (sugestia 10) ---------- */
const cheieCiorna = (cheie) => `msj:ciorna:${S.eu?.id || "vizitator"}:${cheie}`;
const ciorna = (cheie) => { try { return localStorage.getItem(cheieCiorna(cheie)) || ""; } catch { return ""; } };
function puneCiorna(cheie, text) {
  try { if (text.trim()) localStorage.setItem(cheieCiorna(cheie), text); else localStorage.removeItem(cheieCiorna(cheie)); } catch { /* nimic */ }
}

/* =========================================================
   Pornirea, oprirea (un singur canal, oprit la ieșirea din cont: sugestia 30)
   ========================================================= */
export function initMesagerie(o = {}) {
  if (el) return;
  optiuni = o;
  ceraStilurile();
  el = document.createElement("section");
  el.className = "msj";
  el.id = "msj";
  el.dataset.v = "9";        // „Masa de lucru”: regulile ei, în mesagerie.css
  el.hidden = true;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "false");
  el.setAttribute("aria-labelledby", "msj-titlu");
  el.innerHTML = `<div class="msj__cap"></div><div class="msj__corp"></div><div class="msj__jos"></div>
    <div class="msj__bara" hidden></div><div class="msj-meniu" hidden></div>
    <p class="msj__anunt" aria-live="polite"></p>`;
  document.body.appendChild(el);
  // poza mărită: un <dialog> adevărat (Esc și focusul le face browserul)
  document.body.insertAdjacentHTML("beforeend", `<dialog class="msj-poza" id="msj-poza" aria-label="Poza, mărită">
    <img alt=""><form method="dialog"><button class="msj-poza__x" aria-label="Închide">${IC.x}</button></form></dialog>`);
  document.querySelector("#msj-poza").addEventListener("click", (e) => { if (e.target.id === "msj-poza") e.target.close(); });
  // biletul de la margine: când vine un mesaj și fereastra e închisă (nu mai e niciun buton „Mesaje” sus)
  semn = document.createElement("div");
  semn.className = "msj-semn";
  semn.dataset.v = el.dataset.v;
  semn.hidden = true;
  document.body.appendChild(semn);
  semn.addEventListener("click", (e) => {
    if (e.target.closest("[data-semn='x']")) return ascundeSemnul(true);
    const b = e.target.closest("[data-semn='deschide']");
    if (b) deschide({ cheie: S.semn?.cheie, de: "semn" });
  });

  el.addEventListener("click", laClic);
  el.addEventListener("input", laScris);
  el.addEventListener("keydown", laTasta);
  el.addEventListener("submit", laTrimitere);
  el.addEventListener("change", laSchimbareCamp);
  el.addEventListener("paste", laLipire);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !S.deschis) return;
    if (!el.querySelector(".msj-meniu").hidden) { inchideMeniu(true); e.preventDefault(); return; }
    if (document.querySelector("#msj-poza")?.open) return;
    // Esc închide doar fereastra, și doar când ești în ea (design 10)
    if (el.contains(document.activeElement) || document.activeElement === document.body) { inchide(); e.preventDefault(); }
  });
  document.addEventListener("pointerdown", (e) => {
    const m = el.querySelector(".msj-meniu");
    if (!m.hidden && !m.contains(e.target) && !e.target.closest("[data-meniu]")) inchideMeniu();
  });
  document.addEventListener("visibilitychange", laVizibilitate);
  window.addEventListener("online", () => { arataNet(); repo.verificaCanalul(); recupereaza(); });
  window.addEventListener("offline", arataNet);
  // pagina adusă înapoi din memoria browserului (Înapoi/Înainte): canalul poate fi mort
  window.addEventListener("pageshow", (e) => { if (e.persisted) { repo.verificaCanalul(); recupereaza(); } });
  window.addEventListener("atelier:role", schimbareDeCont);
  // un anunț apăsat: sw.js aduce fila în față și cere conversația
  navigator.serviceWorker?.addEventListener("message", (e) => {
    if (e.data?.tip === "msj:deschide") deschideCheia(e.data.cheie);
  });
  navigator.serviceWorker?.startMessages?.();
  // mai multe file ale site-ului: una singură sună când toate stau în spate (Web Locks)
  if (navigator.locks?.request) navigator.locks.request("atelier-chat-lider", () => { S.lider = true; return new Promise(() => {}); }).catch(() => {});
  else S.lider = true;
  if (fileSitului) fileSitului.onmessage = ({ data }) => { if (data?.tip === "sunat" && data.id) S.sunate.add(data.id); };
  window.visualViewport?.addEventListener("resize", potrivesteTelefon);
  window.visualViewport?.addEventListener("scroll", potrivesteTelefon);

  if (o.buzunar) o.buzunar.addEventListener("click", (e) => { e.preventDefault(); deschide({ de: "buzunar", catreProf: true, deschizator: o.buzunar }); });
  porneste();
  masaDeLucru();
  if (deschidereAsteptata) {
    const d = deschidereAsteptata;
    deschidereAsteptata = null;
    (S.incarcare || Promise.resolve()).then(() => deschide(d));
  }
  // #chat=<cheie>: venit dintr-un anunț apăsat cu site-ul închis (sw.js deschide pagina așa;
  // după #, cheia nu pleacă la server: a vizitatorului are e-mailul în ea)
  const ceChat = /^#chat=(.+)$/.exec(location.hash);
  if (ceChat) {
    history.replaceState(history.state, "", location.pathname + location.search);
    let k = "";
    try { k = decodeURIComponent(ceChat[1]); } catch { /* cheie stricată: lista */ }
    (S.incarcare || Promise.resolve()).then(() => deschideCheia(k));
  }
}

/** Stilurile chatului se cer o dată, la pornire (fereastra stă ascunsă până o deschizi). */
function ceraStilurile() {
  const href = new URL("../styles/mesagerie.css", import.meta.url).href;
  if (!document.querySelector(`link[href="${href}"]`)) document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="${href}">`);
  if (!document.querySelector('link[href*="family=Caveat"]')) {
    document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap">`);
  }
}
/** Deschide o conversație după cheie (din anunț ori din altă pagină); o cheie străină: lista. */
function deschideCheia(cheie) {
  if (!S.eu) return deschide({ de: "semn" });
  const k = String(cheie || "");
  if (CHEIE_BUNA.test(k) && !(k === "prof" && eAdmin())) deschide({ cheie: k, de: "semn" });
  else deschide({ de: "semn" });
}
/** Pagina pe care e omul când îi scrie profesorului (profesorul o vede deasupra mesajului). */
function paginaDeAici() {
  const titlu = (titluBaza ?? document.title).replace(/^\(\d+\+?\)\s*/, "").trim();
  return { titlu: titlu.slice(0, 120) || "O pagină a site-ului", url: (location.pathname + location.hash).slice(0, 300) };
}
/** Adresa paginii de unde s-a scris vine din browserul celuilalt: se folosește doar dacă e din site. */
function adresaDinSit(u) {
  const s = String(u || "");
  return /^\/(?![\/\\])/.test(s) ? s : "/";
}
/** Intrarea în cont, ieșirea ori alt cont: canalul se oprește și pornește pentru contul nou.
 *  (Evenimentul vine și la fiecare reînnoire a cheii, din oră în oră: atunci nu se schimbă nimic.) */
let generatie = 0;
async function schimbareDeCont() {
  const vechi = S.eu;
  const nou = repo.eu();
  if (vechi?.id === nou?.id && vechi?.admin === nou?.admin) { if (nou) S.eu = nou; return; }
  const g = ++generatie;
  opreste();
  // alt om la același calculator: browserul nu-i mai aduce anunțurile celui de dinainte
  if (vechi && vechi.id !== nou?.id) await repo.dezaboneazaPush({ dinBaza: false });
  if (g === generatie) porneste();
}

function porneste() {
  S.eu = repo.eu();
  el.dataset.rol = !S.eu ? "vizitator" : eAdmin() ? "prof" : "elev";
  // „de obicei răspunde…”: și vizitatorul o vede (funcția din bază dă doar numărul)
  repo.timpRaspuns().then((t) => { S.timpRaspuns = t; });
  if (!S.eu) { numarul(); return; }
  S.sync = iso();
  S.incarcare = incarcaLista();
  S.oprire = repo.urmareste({
    laMesaj: (r) => laMesajNou(r),
    laSchimbare: (r) => laMesajSchimbat(r),
    laReconectare: () => recupereaza(),
  });
  confirmaPrimite();
  if (eAdmin()) repo.raspunsuriRapide().then((l) => { S.rapide = l; });
  // anunțurile pornite în browserul ăsta: abonarea se reînnoiește (ori trece la contul ăsta)
  if (setari().desktop && "Notification" in window && Notification.permission === "granted") repo.aboneazaPush();
}

function opreste() {
  S.oprire?.();
  S.oprire = null;
  clearInterval(S.semnal);
  clearTimeout(ceasPrimite);
  for (const r of S.retrageri.values()) clearTimeout(r.ceas);
  Object.assign(S, { eu: null, convs: [], convsGata: false, cheie: null, vedere: "lista", filtru: "toate", cautare: "", rezultate: null, rapide: [], incarcare: null });
  S.fire.clear(); S.necitite.clear(); S.stiute.clear(); S.retrageri.clear(); S.poze.clear(); S.proaspete.clear(); S.vazut.clear();
  repo.uita();
  ascundeSemnul();
  if (S.deschis) inchide(false);
  numarul();
}

async function incarcaLista() {
  try {
    const l = await repo.conversatii();
    S.convs = l.map(({ necititeIds, ...c }) => c);
    S.necitite.clear();
    for (const c of l) for (const id of c.necititeIds) { S.necitite.set(id, c.cheie); S.stiute.add(id); }
    S.convsGata = true;
  } catch {
    S.convsGata = true;
  }
  numarul();
  if (S.deschis && S.vedere === "lista") deseneazaLista();
}

/** Câte mesaje necitite: în titlul filei și pentru clopoțel (notif.js le adună la celelalte). */
function numarul() {
  const n = numarNecitite();
  actualizeazaTitlul();
  // biletul de la margine pleacă singur când mesajele lui s-au citit (aici ori în altă filă)
  if (S.semn && !necititeIn(S.semn.cheie)) ascundeSemnul();
  window.dispatchEvent(new CustomEvent("atelier:mesaje", { detail: { necitite: n } }));
}
/** Pentru clopoțel și pentru variante: conversațiile, cu câte necitite are fiecare. */
export function rezumat() {
  return S.convs.map((c) => ({ cheie: c.cheie, nume: c.nume, tip: c.tip, avatar: c.avatar, initiale: c.initiale, culoare: c.culoare, meditatii: c.meditatii, ultimul: c.ultimul, necitite: necititeIn(c.cheie) }));
}
export const stare = () => ({ deschis: S.deschis, vedere: S.vedere, cheie: S.cheie, eu: S.eu, gata: S.convsGata, necitite: numarNecitite() });
export const avatarHtml = (c, mic = false) => avatar(c, mic);
/** Pentru variante: trece la o conversație ori înapoi la listă, cu fereastra deschisă (ciorna rămâne). */
export function arataConv(cheie) {
  if (!S.deschis) return deschide({ cheie });
  if (S.vedere === "conv" && S.cheie === cheie) return;
  salveazaCiornaCurenta();
  S.vedere = "conv"; S.cheie = cheie;
  deseneaza(); focuseaza();
}
export function arataLista() {
  if (!S.deschis || !S.eu) return;
  salveazaCiornaCurenta();
  S.vedere = "lista"; S.cheie = null;
  deseneaza(); focuseaza();
}

/* =========================================================
   Biletul de la margine: cine ți-a scris și începutul mesajului; un clic deschide conversația.
   Rămâne până îl citești ori îl dai la o parte (×); următorul mesaj îl aduce înapoi.
   ========================================================= */
function arataSemnul(r, c) {
  if (!semn) return;
  const ids = S.semn && S.semn.cheie === r.cheie ? [...S.semn.ids, r.id] : [r.id];
  S.semn = { cheie: r.cheie, ids };
  const n = necititeIn(r.cheie);
  const alti = new Set([...S.necitite.values()].filter((k) => k !== r.cheie)).size;
  const ce = !r.text ? "o poză" : r.text;
  semn.innerHTML = `
    <button type="button" class="msj-semn__deschide" data-semn="deschide" aria-label="Mesaj nou de la ${esc(c.nume)}. Deschide conversația">
      ${avatar(c, true)}
      <span class="msj-semn__txt">
        <span class="msj-semn__sus"><b class="msj-semn__cine">${esc(c.nume)}</b><span class="msj-semn__ora">${ora(r.la)}</span></span>
        <span class="msj-semn__ce">${esc(ce.slice(0, 120))}</span>
        ${n > 1 || alti ? `<span class="msj-semn__mai">${n > 1 ? `${n} mesaje noi` : ""}${n > 1 && alti ? " · " : ""}${alti ? `și de la încă ${alti === 1 ? "un om" : `${alti} oameni`}` : ""}</span>` : ""}
      </span>
    </button>
    <button type="button" class="msj-semn__x" data-semn="x" aria-label="Ascunde biletul" title="Ascunde">${IC.x}</button>`;
  const eraAscuns = semn.hidden;
  semn.hidden = false;
  semn.classList.remove("is-in", "is-iar");
  void semn.offsetWidth;
  semn.classList.add("is-in");
  if (!eraAscuns) semn.classList.add("is-iar");   // încă un mesaj peste biletul deja la vedere
}
function ascundeSemnul(deMana = false) {
  if (!semn || semn.hidden) { S.semn = null; return; }
  S.semn = null;
  semn.classList.remove("is-in", "is-iar");
  const gata = () => { if (!S.semn) semn.hidden = true; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) gata();
  else setTimeout(gata, 240);
  if (deMana) document.activeElement?.blur?.();
}
/** Mesajul abia venit (ori abia retras) intră o singură dată, chiar dacă firul se redesenează între timp. */
function proaspat(cheie) {
  const t = S.proaspete.get(cheie);
  if (!t) return null;
  const trecut = Date.now() - t;
  if (trecut > PROASPAT_MS) { S.proaspete.delete(cheie); return null; }
  return trecut;
}
const marcheazaProaspat = (cheie) => { if (cheie) S.proaspete.set(cheie, Date.now()); };

/* =========================================================
   Deschiderea și închiderea ferestrei (design 2: iese ca un bilet)
   ========================================================= */
/** Conversația cu un om, după id-ul lui (ex.: „✉️ Mesaj” de pe profilul lui, în Atelier). */
export async function scrieLui(id, o = {}) {
  const cheie = await repo.cheiaPentruOm(id);
  if (cheie && cheie !== `u:${repo.eu()?.id}`) deschide({ ...o, cheie });
}
let deschidereAsteptata = null;
export function deschide({ de = "antet", catreProf = false, cheie = null, deschizator = null } = {}) {
  // cerută înainte să pornească chatul (o pagină care o cere la încărcare): după pornire
  if (!el) { deschidereAsteptata = { de, catreProf, cheie, deschizator }; return; }
  S.deschizator = deschizator || document.activeElement;
  el.dataset.de = de;
  if (!S.eu) S.vedere = "vizitator";
  else if (cheie) { S.vedere = "conv"; S.cheie = cheie; }
  else if (catreProf && !eAdmin()) { S.vedere = "conv"; S.cheie = "prof"; }
  else if (!S.deschis) { S.vedere = "lista"; S.cheie = null; }
  // din antet (clopoțelul), fereastra stă chiar sub el (antetul site-ului se strânge la derulare, deci se măsoară)
  const ancora = de === "antet" ? deschizator : null;
  const sub = ancora?.isConnected ? ancora.getBoundingClientRect().bottom + 10 : 76;
  el.style.setProperty("--msj-sus", `${Math.round(sub)}px`);
  // de unde iese: variantele care „cresc” din locul apăsat (buzunarul, biletul de la margine) îl folosesc
  const r0 = (S.deschizator?.isConnected && S.deschizator !== document.body) ? S.deschizator.getBoundingClientRect() : null;
  if (r0 && r0.width) { el.style.setProperty("--din-x", `${Math.round(r0.left + r0.width / 2)}px`); el.style.setProperty("--din-y", `${Math.round(r0.top + r0.height / 2)}px`); }
  ascundeSemnul();
  const eraDeschis = S.deschis;
  S.deschis = true;
  deseneaza();
  if (!eraDeschis) {
    el.hidden = false;
    el.classList.remove("is-in");
    // fără tranziție cât se mută punctul de plecare (altfel fereastra ar porni din locul de data trecută)
    el.style.transition = "none";
    // cât e de la mijlocul ferestrei până la locul apăsat (offset*, nu getBoundingClientRect: nu țin cont de transform)
    if (r0?.width) {
      el.style.setProperty("--de-x", `${Math.round(r0.left + r0.width / 2 - (el.offsetLeft + el.offsetWidth / 2))}px`);
      el.style.setProperty("--de-y", `${Math.round(r0.top + r0.height / 2 - (el.offsetTop + el.offsetHeight / 2))}px`);
    } else { el.style.removeProperty("--de-x"); el.style.removeProperty("--de-y"); }
    void el.offsetWidth;            // ca tranziția să pornească din starea „strâns”
    el.style.transition = "";
    el.classList.add("is-in");
    document.documentElement.classList.add("msj-deschis");
    potrivesteTelefon();
    window.dispatchEvent(new CustomEvent("msj:deschis", { detail: { de } }));
  }
  focuseaza();
}
export function inchide(cuFocus = true) {
  if (!S.deschis) return;
  salveazaCiornaCurenta();
  S.deschis = false;
  inchideMeniu();
  el.classList.remove("is-in");
  document.documentElement.classList.remove("msj-deschis");
  const gata = () => { if (!S.deschis) el.hidden = true; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) gata();
  else setTimeout(gata, Number(getComputedStyle(el).getPropertyValue("--msj-iesire")) || 220);
  window.dispatchEvent(new CustomEvent("msj:inchis"));   // întâi (o variantă poate face pagina iar atingibilă)
  if (cuFocus && S.deschizator?.isConnected) S.deschizator.focus({ preventScroll: true });
}
function focuseaza() {
  requestAnimationFrame(() => {
    const t = el.querySelector("[data-focus]") || el.querySelector(".msj-scrie textarea, .msj-scrie input") || el.querySelector(".msj__cap button");
    t?.focus({ preventScroll: true });
  });
}
/** Pe telefon, fereastra ține tot ecranul, iar câmpul de scris rămâne deasupra tastaturii (design 7). */
function potrivesteTelefon() {
  const vv = window.visualViewport;
  if (!vv || !el) return;
  el.style.setProperty("--vv-h", `${vv.height}px`);
  el.style.setProperty("--vv-sus", `${vv.offsetTop}px`);
}

/* =========================================================
   Desenarea: o vedere se desenează o dată; apoi se schimbă doar bucata atinsă
   (lista, firul), niciodată câmpul de scris (sugestia 7)
   ========================================================= */
function deseneaza() {
  inchideMeniu();
  el.querySelector(".msj__bara").hidden = true;
  el.dataset.vedere = S.vedere;
  if (S.vedere === "vizitator") deseneazaVizitator();
  else if (S.vedere === "lista") deseneazaListaCompleta();
  else if (S.vedere === "nou") deseneazaNou();
  else if (S.vedere === "setari") deseneazaSetari();
  else if (S.vedere === "sabloane") deseneazaSabloane();
  else deseneazaConv();
  window.dispatchEvent(new CustomEvent("msj:desenat", { detail: { vedere: S.vedere, cheie: S.cheie } }));
}
const cap = (stanga, titlu, dreapta = "", sub = "") => `
  ${stanga}
  <div class="msj__id">${titlu}${sub ? `<p class="msj__sub">${sub}</p>` : ""}</div>
  ${dreapta}
  <button type="button" class="msj-ic" data-act="inchide" aria-label="Închide fereastra" title="Închide (Esc)">${IC.x}</button>`;
const inapoi = `<button type="button" class="msj-ic" data-act="inapoi" aria-label="Înapoi la listă" title="Înapoi la listă">${IC.inapoi}</button>`;

function avatar(c, mic = false) {
  const cls = `msj-av${mic ? " msj-av--mic" : ""}`;
  if (c.avatar) return `<span class="${cls}"><img src="${esc(c.avatar)}" alt="" loading="lazy"></span>`;
  return `<span class="${cls} msj-av--init" style="--a:${esc(c.culoare || "#64748b")}" aria-hidden="true">${esc(c.initiale || "?")}</span>`;
}

/* ---------- lista ---------- */
function deseneazaListaCompleta() {
  const admin = eAdmin();
  el.querySelector(".msj__cap").innerHTML = cap("",
    `<h2 class="msj__titlu" id="msj-titlu">Chat</h2>`,
    `${admin ? `<button type="button" class="msj-ic" data-act="nou" aria-label="Mesaj nou către un elev" title="Mesaj nou">${IC.nou}</button>` : ""}
     <button type="button" class="msj-ic" data-act="setari" aria-label="Setări" title="Setări">${IC.setari}</button>`);
  el.querySelector(".msj__corp").innerHTML = `
    <div class="msj-cauta">
      ${IC.cauta}
      <input type="search" data-camp="cautare" placeholder="${admin ? "Caută un elev ori ceva scris" : "Caută în mesaje"}" aria-label="Caută în mesaje" value="${esc(S.cautare)}" autocomplete="off">
    </div>
    ${admin ? `<div class="msj-filtre" role="group" aria-label="Arată">${["toate", "necitite", "meditatii", "vizitatori"].map((f) =>
      `<button type="button" class="msj-filtru" data-act="filtru" data-f="${f}" aria-pressed="${S.filtru === f}">${{ toate: "Toate", necitite: "Necitite", meditatii: "Meditații", vizitatori: "Vizitatori" }[f]}<span data-nr="${f}"></span></button>`).join("")}</div>` : ""}
    <div class="msj-lista-loc"></div>`;
  el.querySelector(".msj__jos").innerHTML = "";
  deseneazaLista();
}
function convsFiltrate() {
  let l = S.convs;
  if (S.filtru === "necitite") l = l.filter((c) => necititeIn(c.cheie));
  if (S.filtru === "meditatii") l = l.filter((c) => c.tip === "elev" && c.meditatii);
  if (S.filtru === "vizitatori") l = l.filter((c) => c.tip === "vizitator");
  if (!eAdmin()) l = [...l.filter((c) => c.tip === "prof"), ...l.filter((c) => c.tip !== "prof")]; // profesorul, mereu primul
  return l;
}
function randConv(c, q = "") {
  const n = necititeIn(c.cheie);
  const u = c.ultimul;
  let rez = "";
  if (!u) rez = c.tip === "prof" ? "Scrie-i orice nu-ți e clar." : "Niciun mesaj încă";
  else if (u.retras) rez = u.mine ? "Ai retras un mesaj" : "Mesaj retras";
  else rez = `${u.mine && !felBife(u, c) ? "Tu: " : ""}${!u.text ? "o poză" : u.text}`;
  const bife = u && !u.retras ? bifeHtml(u, c, true) : "";
  const cr = c.cheie !== S.cheie || S.vedere !== "conv" ? ciorna(c.cheie).trim() : "";
  const et = c.eticheta ? `<span class="msj-et msj-et--${c.eticheta}">${ETICHETE[c.eticheta]}</span>` : "";
  const tag = c.tip === "vizitator" ? `<span class="msj-tag">vizitator</span>` : eAdmin() && c.meditatii ? `<span class="msj-tag msj-tag--med">meditații</span>` : "";
  return `<li><button type="button" class="msj-rand${n ? " is-necitit" : ""}" data-act="deschide" data-cheie="${esc(c.cheie)}">
      ${avatar(c)}
      <span class="msj-rand__mij">
        <span class="msj-rand__sus"><b class="msj-rand__nume">${q ? evidentiaza(c.nume, q) : esc(c.nume)}</b>${tag}${et}<time class="msj-rand__ora">${u ? scurt(u.la) : ""}</time></span>
        <span class="msj-rand__jos">${cr ? `<span class="msj-rand__text"><span class="msj-rand__ciorna">Ciornă:</span> ${esc(cr.slice(0, 80))}</span>` : `<span class="msj-rand__text">${bife}${esc(rez.slice(0, 90))}</span>`}${n ? `<b class="msj-nr" aria-label="${n} necitite">${n}</b>` : ""}</span>
      </span>
    </button></li>`;
}
function deseneazaLista() {
  if (!S.deschis || S.vedere !== "lista") return;
  const loc = el.querySelector(".msj-lista-loc");
  if (!loc) return;
  el.querySelectorAll("[data-nr]").forEach((s) => {
    const f = s.dataset.nr;
    const k = f === "necitite" ? S.convs.filter((c) => necititeIn(c.cheie)).length : 0;
    s.textContent = k ? ` ${k}` : "";
  });
  if (S.cautare.trim().length >= 2) return deseneazaCautarea(loc);
  if (!S.convsGata) { loc.innerHTML = `<p class="msj-gol msj-gol--incarca">Se încarcă…</p>`; return; }
  const l = convsFiltrate();
  if (!l.length) {
    loc.innerHTML = S.filtru !== "toate"
      ? `<p class="msj-gol">Nimic aici acum.</p>`
      : `<p class="msj-gol">Niciun mesaj încă.${eAdmin() ? ` Începe tu unul, cu ${IC.nou.replace("<svg", '<svg class="msj-inline"')} sus.` : ""}</p>`;
    return;
  }
  loc.innerHTML = `<ul class="msj-lista" role="list">${l.map((c) => randConv(c)).join("")}</ul>`;
}
let ceasCautare = null;
async function deseneazaCautarea(loc) {
  const q = S.cautare.trim();
  const dupaNume = S.convs.filter((c) => norm(c.nume).includes(norm(q)));
  const desenat = (mesaje) => {
    loc.innerHTML = `
      ${dupaNume.length ? `<p class="msj-sectiune">Conversații</p><ul class="msj-lista" role="list">${dupaNume.map((c) => randConv(c, q)).join("")}</ul>` : ""}
      <p class="msj-sectiune">Mesaje</p>
      ${mesaje === null ? `<p class="msj-gol msj-gol--incarca">Se caută…</p>`
        : mesaje.length ? `<ul class="msj-lista" role="list">${mesaje.map((m) => {
            const c = conv(m.cheie) || { ...repo.despre(m.cheie, m), cheie: m.cheie };
            return `<li><button type="button" class="msj-rand" data-act="deschide" data-cheie="${esc(m.cheie)}" data-mesaj="${esc(m.id)}">
              ${avatar(c)}<span class="msj-rand__mij"><span class="msj-rand__sus"><b class="msj-rand__nume">${esc(c.nume)}</b><time class="msj-rand__ora">${scurt(m.la)}</time></span>
              <span class="msj-rand__jos"><span class="msj-rand__text msj-rand__text--tot">${m.mine ? "Tu: " : ""}${evidentiaza(m.text, q)}</span></span></span></button></li>`;
          }).join("")}</ul>`
        : `<p class="msj-gol">N-am găsit „${esc(q)}” în mesaje.</p>`}`;
  };
  desenat(S.rezultate?.q === q ? S.rezultate.lista : null);
  if (S.rezultate?.q === q) return;
  clearTimeout(ceasCautare);
  ceasCautare = setTimeout(async () => {
    try {
      const lista = await repo.cauta(q);
      S.rezultate = { q, lista };
    } catch { S.rezultate = { q, lista: [] }; }
    if (S.cautare.trim() === q && S.vedere === "lista") desenat(S.rezultate.lista);
  }, 250);
}

/* ---------- profesorul începe o conversație (sugestia 12) ---------- */
async function deseneazaNou() {
  el.querySelector(".msj__cap").innerHTML = cap(inapoi, `<h2 class="msj__titlu" id="msj-titlu">Mesaj nou</h2>`);
  el.querySelector(".msj__corp").innerHTML = `
    <div class="msj-cauta">${IC.cauta}<input type="search" data-camp="elev" data-focus placeholder="Numele elevului" aria-label="Caută elevul" autocomplete="off"></div>
    <div class="msj-elevi"><p class="msj-gol msj-gol--incarca">Se încarcă…</p></div>`;
  el.querySelector(".msj__jos").innerHTML = "";
  await listaElevi("");
}
async function listaElevi(q) {
  const l = await repo.elevi(q);
  const loc = el.querySelector(".msj-elevi");
  if (!loc || S.vedere !== "nou") return;
  if (!l.length) { loc.innerHTML = `<p class="msj-gol">Niciun elev cu numele ăsta.</p>`; return; }
  const med = l.filter((o) => o.meditatii), rest = l.filter((o) => !o.meditatii);
  const rand = (o) => `<li><button type="button" class="msj-rand msj-rand--elev" data-act="deschide" data-cheie="u:${esc(o.id)}">${avatar(o)}
      <span class="msj-rand__mij"><span class="msj-rand__sus"><b class="msj-rand__nume">${esc(o.nume)}</b>${o.meditatii ? `<span class="msj-tag msj-tag--med">meditații</span>` : ""}</span></span></button></li>`;
  loc.innerHTML = `${med.length ? `<p class="msj-sectiune">La meditații</p><ul class="msj-lista" role="list">${med.map(rand).join("")}</ul>` : ""}
    ${rest.length ? `<p class="msj-sectiune">Ceilalți membri</p><ul class="msj-lista" role="list">${rest.map(rand).join("")}</ul>` : ""}`;
}

/* ---------- setările (sunet, anunțuri, răspunsurile rapide ale profesorului) ---------- */
function deseneazaSetari() {
  const s = setari();
  const admin = eAdmin();
  const perm = "Notification" in window ? Notification.permission : "lipsa";
  el.querySelector(".msj__cap").innerHTML = cap(inapoi, `<h2 class="msj__titlu" id="msj-titlu">Setări</h2>`);
  el.querySelector(".msj__corp").innerHTML = `<div class="msj-setari">
    <label class="msj-comut"><input type="checkbox" data-setare="sunet" ${s.sunet ? "checked" : ""}><span><b>Sunet la mesaj nou</b><small>Un clinchet scurt, doar când nu ești chiar în conversația aceea.</small></span></label>
    <label class="msj-comut"><input type="checkbox" data-setare="desktop" ${s.desktop && perm === "granted" ? "checked" : ""} ${perm === "lipsa" || perm === "denied" ? "disabled" : ""}><span><b>Anunță-mă când îmi scrie cineva</b>
      <small>${perm === "denied" ? "Browserul a blocat anunțurile pentru site. Le poți porni din setările browserului (lacătul de lângă adresă)." : perm === "lipsa" ? "Browserul ăsta nu poate face anunțuri." : `Un anunț pe ecran (pe telefon, sus, ca la WhatsApp) când site-ul nu e în față${repo.poatePush() ? ", chiar și cu site-ul închis, cât browserul e pornit" : ""}.`}</small></span></label>
    ${admin ? `
    <div class="msj-setare msj-setare--rapide">
      <p><b>Răspunsurile tale rapide</b><small>Le pui în mesaj cu ${IC.rapide.replace("<svg", '<svg class="msj-inline"')}, apoi le poți schimba înainte să trimiți.</small></p>
      <ol class="msj-rapide-lista">${S.rapide.map((r, i) => randRapid(r, i)).join("")}</ol>
      <div class="msj-rapide-butoane">
        <button type="button" class="msj-btn msj-btn--usor" data-act="rapid-adauga">Adaugă unul</button>
        <button type="button" class="msj-btn" data-act="rapide-salveaza">Salvează</button>
      </div>
    </div>` : ""}
  </div>`;
  el.querySelector(".msj__jos").innerHTML = "";
}
const randRapid = (r, i) => `<li><textarea rows="2" data-rapid="${i}" aria-label="Răspunsul rapid ${i + 1}">${esc(r)}</textarea>
  <button type="button" class="msj-ic msj-ic--mic" data-act="rapid-sterge" data-i="${i}" aria-label="Scoate răspunsul ${i + 1}">${IC.x}</button></li>`;

/* ---------- vizitatorul (fără cont) ---------- */
function deseneazaVizitator(trimis = null) {
  el.querySelector(".msj__cap").innerHTML = cap("", `<h2 class="msj__titlu" id="msj-titlu">Scrie-i profesorului</h2>`);
  if (trimis) {
    el.querySelector(".msj__corp").innerHTML = `<div class="msj-trimis" role="status">
      <p class="msj-mana">Mulțumesc! Am primit mesajul. Îți răspund pe e-mail, la <b>${esc(trimis)}</b>.</p>
      <p class="msj-mana msj-mana--sem">profesorul</p>
      <button type="button" class="msj-btn msj-btn--usor" data-act="viz-altul">Mai scrie unul</button></div>`;
    el.querySelector(".msj__jos").innerHTML = "";
    return;
  }
  let v = {};
  try { v = JSON.parse(localStorage.getItem("msj:vizitator") || "{}"); } catch { /* nimic */ }
  el.querySelector(".msj__corp").innerHTML = `
    <p class="msj-mana msj-mana--intro">Nu ai nevoie de cont. Lasă-mi un e-mail și îți răspund acolo${S.timpRaspuns != null ? `, ${textRaspuns(S.timpRaspuns, true)}` : ""}.</p>
    <form class="msj-viz" novalidate>
      <label><span>Numele tău <small>(dacă vrei)</small></span><input name="nume" autocomplete="name" value="${esc(v.nume || "")}"></label>
      <label><span>E-mailul tău <small>(aici îți răspund)</small></span><input name="email" type="email" autocomplete="email" required value="${esc(v.email || "")}" ${v.email ? "" : "data-focus"}></label>
      <label>Mesajul<textarea name="text" rows="4" required ${v.email ? "data-focus" : ""}>${esc(ciorna("vizitator"))}</textarea></label>
      <label class="msj-capcana" aria-hidden="true">Nu completa câmpul ăsta<input name="site" tabindex="-1" autocomplete="off"></label>
      <p class="msj-eroare" role="alert" hidden></p>
      <button type="submit" class="msj-btn msj-btn--mare">Trimite</button>
    </form>`;
  el.querySelector(".msj__jos").innerHTML = "";
}
function textRaspuns(t, mic = false) {
  const h = t / 3600000;
  const s = h < 0.85 ? "în mai puțin de o oră" : h < 14 ? "în aceeași zi" : "în una-două zile";
  return mic ? `de obicei ${s}` : `De obicei răspunde ${s}`;
}

/* ---------- conversația ---------- */
function subtitlu(c) {
  const v = c.persoana ? S.vazut.get(c.persoana) : 0;
  const activ = v && Date.now() - v < 3 * MIN;
  if (c.tip === "vizitator") return `<span class="msj-sub__email">${esc(c.email)}</span> · fără cont`;
  if (activ) return `<span class="msj-activ">Activ acum</span>`;
  if (c.tip === "prof") return S.timpRaspuns != null ? textRaspuns(S.timpRaspuns) : "";
  if (eAdmin()) return c.meditatii ? "La meditații" : "Membru";
  return "Coleg din Atelier";
}
function deseneazaConv() {
  const cheie = S.cheie;
  let c = conv(cheie);
  if (!c) { c = { cheie, ...repo.despre(cheie), ultimul: null, eticheta: null }; S.convs.push(c); }
  const f = fir(cheie);
  el.querySelector(".msj__cap").innerHTML = cap(inapoi,
    `<div class="msj__cine">${avatar(c, true)}<h2 class="msj__titlu msj__titlu--nume" id="msj-titlu">${esc(c.nume)}</h2>${c.eticheta ? `<span class="msj-et msj-et--${c.eticheta}">${ETICHETE[c.eticheta]}</span>` : ""}</div>`,
    eAdmin() && c.tip !== "prof" ? `<button type="button" class="msj-ic" data-act="meniu-conv" data-meniu aria-label="Mai multe" aria-haspopup="menu">${IC.maiMult}</button>` : "",
    subtitlu(c));
  el.querySelector(".msj__corp").innerHTML = `
    <div class="msj-fara-net" ${peNet() ? "hidden" : ""}>${IC.fara}<span>Nu e conexiune. Mesajele scrise acum pleacă singure când revine.</span></div>
    ${indemnHtml(c)}
    <div class="msj-fir" role="log" aria-label="Mesajele cu ${esc(c.nume)}" tabindex="-1"></div>
    <button type="button" class="msj-pastila" data-act="la-ultimul" hidden>${IC.jos}<span>Mesaj nou</span></button>`;
  el.querySelector(".msj__jos").innerHTML = compozitor(c);
  el.querySelector(".msj-fir").addEventListener("scroll", laDerulare, { passive: true });
  potrivesteScrisul();
  if (!f.gata) {
    el.querySelector(".msj-fir").innerHTML = `<p class="msj-gol msj-gol--incarca">Se încarcă…</p>`;
    incarcaFirul(cheie);
  } else {
    deseneazaFirul({ jos: true });
    citesteDacaSePoate();
  }
  if (c.persoana) repo.vazutLa(c.persoana).then((v) => { S.vazut.set(c.persoana, v); if (S.cheie === cheie && S.vedere === "conv") el.querySelector(".msj__sub") && (el.querySelector(".msj__sub").innerHTML = subtitlu(c)); });
}
async function incarcaFirul(cheie, { laMesaj = null } = {}) {
  const f = fir(cheie);
  try {
    const { lista, maiSunt } = await repo.mesaje(cheie, { cate: PAGINA });
    // ce a venit între timp pe canal rămâne (se unește după id)
    const ids = new Set(lista.map((m) => m.id));
    f.lista = [...lista, ...f.lista.filter((m) => !ids.has(m.id) && (!m.id || m.la > (lista.at(-1)?.la || "")))];
    f.maiSunt = maiSunt;
    f.gata = true;
    f.primulNecitit = f.lista.find((m) => !m.mine && S.necitite.has(m.id))?.id || null;
    lista.forEach((m) => S.stiute.add(m.id));
  } catch {
    if (S.cheie === cheie && S.vedere === "conv") el.querySelector(".msj-fir").innerHTML = `<p class="msj-gol">Mesajele nu s-au putut încărca. <button type="button" class="msj-link" data-act="reincarca">Încearcă din nou</button></p>`;
    return;
  }
  if (S.cheie !== cheie || S.vedere !== "conv") return;
  if (laMesaj) await arataMesajul(laMesaj);
  else deseneazaFirul({ laNecitit: true });
  improspateazaCine(cheie);
  actualizeazaSabloanele();
  actualizeazaCota();
  puneIndemnul();
  citesteDacaSePoate();
}
/** Mesajele mai vechi, la cerere (sugestia 29); locul din fir rămâne pe loc. */
async function maiVechi() {
  const cheie = S.cheie;
  const f = fir(cheie);
  const primul = f.lista.find((m) => m.id);
  if (!primul) return;
  const b = el.querySelector('[data-act="mai-vechi"]');
  if (b) { b.disabled = true; b.textContent = "Se încarcă…"; }
  try {
    const { lista, maiSunt } = await repo.mesaje(cheie, { inainte: primul._la || primul.la, cate: PAGINA });
    f.lista = [...lista, ...f.lista];
    f.maiSunt = maiSunt;
    lista.forEach((m) => S.stiute.add(m.id));
  } catch {
    if (b) { b.disabled = false; b.textContent = "Nu s-au încărcat. Încearcă din nou"; }
    return;
  }
  if (S.cheie !== cheie) return;
  const sc = el.querySelector(".msj-fir");
  const dinJos = sc.scrollHeight - sc.scrollTop;
  deseneazaFirul();
  sc.scrollTop = sc.scrollHeight - dinJos;
}
async function arataMesajul(id) {
  const f = fir(S.cheie);
  for (let i = 0; i < 12 && !f.lista.some((m) => m.id === id) && f.maiSunt; i++) {
    const primul = f.lista.find((m) => m.id);
    const { lista, maiSunt } = await repo.mesaje(S.cheie, { inainte: primul._la || primul.la, cate: PAGINA });
    f.lista = [...lista, ...f.lista];
    f.maiSunt = maiSunt;
  }
  deseneazaFirul();
  const b = el.querySelector(`.msj-b[data-id="${CSS.escape(id)}"]`);
  if (b) { b.scrollIntoView({ block: "center" }); b.classList.add("is-gasit"); setTimeout(() => b.classList.remove("is-gasit"), 2400); }
}

/** Firul: zile, grupuri (același om, la câteva minute), ora doar la ultimul din grup, linia de stare (design 4, 6). */
function deseneazaFirul({ jos = false, laNecitit = false } = {}) {
  const sc = el.querySelector(".msj-fir");
  if (!sc) return;
  const eraJos = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 60;
  const f = fir(S.cheie);
  const c = conv(S.cheie) || {};
  const admin = eAdmin();
  const l = f.lista;
  let h = f.maiSunt ? `<button type="button" class="msj-mai-vechi" data-act="mai-vechi">Mesaje mai vechi</button>` : "";
  if (!l.length) h += golConv(c);
  let ziAnt = null;
  for (let i = 0; i < l.length; i++) {
    const m = l[i], ant = l[i - 1], urm = l[i + 1];
    const zi = new Date(ms(m.la)).toDateString();
    if (zi !== ziAnt) { h += `<p class="msj-zi"><span>${ziua(m.la)}</span></p>`; ziAnt = zi; }
    if (m.id && m.id === f.primulNecitit) h += `<p class="msj-noi"><span>Mesaje noi</span></p>`;
    const cuAnt = ant && ant.mine === m.mine && ant.de === m.de && aceeasiZi(ms(ant.la), ms(m.la)) && ms(m.la) - ms(ant.la) < GRUP_MS && !m.context && ant.id !== f.primulNecitit && m.id !== f.primulNecitit;
    const cuUrm = urm && urm.mine === m.mine && urm.de === m.de && aceeasiZi(ms(urm.la), ms(m.la)) && ms(urm.la) - ms(m.la) < GRUP_MS && !urm.context && urm.id !== f.primulNecitit;
    if (m.context && admin && !m.mine) h += `<a class="msj-ctx" href="${esc(adresaDinSit(m.context.url))}" target="_blank" rel="noopener">${IC.link}<span>scris de pe: ${esc(m.context.titlu || "o pagină")}</span></a>`;
    h += bula(m, { cuAnt, cuUrm, c });
    if (!cuUrm) h += `<p class="msj-ora${m.mine ? " msj-ora--eu" : ""}">${m.stare === "trimite" ? "" : ora(m.la)}</p>`;
  }
  const ultimulMeu = [...l].reverse().find((m) => m.mine);
  if (ultimulMeu && l.at(-1) === ultimulMeu && !ultimulMeu.retras) h += linieStare(ultimulMeu, c);
  sc.innerHTML = h;
  if (laNecitit && f.primulNecitit) {
    const n = sc.querySelector(".msj-noi");
    if (n) { sc.scrollTop = Math.max(0, n.offsetTop - 12); return; }
  }
  if (jos || eraJos || laNecitit) sc.scrollTop = sc.scrollHeight;
}
function golConv(c) {
  if (c.tip === "prof") return `<div class="msj-gol-conv"><p class="msj-mana">Scrie-mi orice nu-ți e clar: o cerință, un cuvânt, o temă. Îți răspund aici${S.timpRaspuns != null ? `, ${textRaspuns(S.timpRaspuns, true)}` : ""}.</p><p class="msj-mana msj-mana--sem">profesorul</p></div>`;
  if (c.tip === "elev") return `<p class="msj-gol">Niciun mesaj încă. Scrie-i tu primul.</p>`;
  return `<p class="msj-gol">Spune-i salut cu un șablon de mai jos.</p>`;
}
function bula(m, { cuAnt, cuUrm, c }) {
  // abia venit ori abia retras: o clasă pentru intrarea bulei; la o redesenare, animația continuă de unde era
  const tNou = proaspat(m.id) ?? proaspat(m.clientId);
  const tRetras = m.id && (m.retras || m.retragere) ? proaspat(`r:${m.id}`) : null;
  const dinProf = m.mine ? eAdmin() : c.tip === "prof";   // scrisul profesorului (unele variante îl fac de mână)
  const cls = ["msj-b", m.mine ? "msj-b--eu" : "msj-b--el", dinProf ? "msj-b--prof" : "", cuAnt ? "cu-ant" : "", cuUrm ? "cu-urm" : "", m.stare === "eroare" ? "is-eroare" : "", m.stare === "trimite" ? "is-trimite" : "", m.retras || m.retragere ? "is-retras" : "",
    tNou != null && !(m.retras || m.retragere) ? "is-nou" : "", tRetras != null ? "is-tocmai-retras" : ""].filter(Boolean).join(" ");
  const dupa = tNou ?? tRetras;
  let corp;
  if (m.retras || m.retragere) corp = `<span class="msj-b__retras">${m.mine ? "Ai retras mesajul" : "Mesaj retras"}</span>`;
  else {
    // bifele stau în colțul bulei; la capătul textului, un loc gol cât ele, ca să nu calce peste ultimul rând
    const b = bifeHtml(m, c);
    const loc = b ? `<span class="msj-b__loc" aria-hidden="true"></span>` : "";
    corp = `${m.imagine ? `<button type="button" class="msj-b__poza" data-act="poza" data-src="${esc(m.imagine)}" aria-label="Mărește poza"><img src="${esc(m.imagine)}" alt="Poză trimisă" loading="lazy"></button>` : m.cale ? `<span class="msj-b__fara-poza">Poza nu se poate deschide acum.</span>` : ""}${m.text ? `<span class="msj-b__t">${textHtml(m.text)}${loc}</span>` : ""}${b}`;
  }
  // un răspuns plecat pe e-mail (la vizitator) nu se mai poate lua înapoi
  const poateRetrage = m.mine && m.id && !m.retras && !m.retragere && c.tip !== "vizitator" && Date.now() - ms(m.la) < repo.POATE_RETRAGE_MS - 8000;
  const poateRaporta = !m.mine && !eAdmin() && c.tip === "coleg" && !m.retras;
  const actiuni = poateRetrage || poateRaporta
    ? `<button type="button" class="msj-b__act" data-act="meniu-mesaj" data-meniu data-id="${esc(m.id)}" aria-label="Ce poți face cu mesajul" aria-haspopup="menu">${IC.maiMult}</button>` : "";
  const eroare = m.stare === "eroare" ? `<p class="msj-b__eroare" role="alert">${esc(textEroare(m.eroare))}
      ${m.eroare === "net" || !m.eroare ? `<button type="button" class="msj-link" data-act="reincearca" data-client="${esc(m.clientId)}">Reîncearcă</button>` : ""}
      <button type="button" class="msj-link" data-act="editeaza" data-client="${esc(m.clientId)}">${m.eroare === "net" || !m.eroare ? "Scoate-l" : "Pune-l înapoi"}</button></p>` : "";
  const cine = m.mine ? "tine" : c.tip === "prof" ? "profesorul" : (c.nume || "").split(" ")[0];   // „de la…” (pentru variante)
  return `<div class="${cls}" data-id="${esc(m.id || "")}" data-client="${esc(m.clientId || "")}" data-cine="${esc(cine)}"${dupa != null ? ` style="--dupa:-${dupa}ms"` : ""}><div class="msj-b__bula">${corp}</div>${actiuni}</div>${eroare}`;
}
function textEroare(e) {
  return {
    net: "Nu s-a trimis: nu e conexiune.",
    cota: "Ai terminat mesajele libere cu colegul ăsta. Alege un șablon.",
    lung: "Mesajul liber are cel mult 30 de litere.",
    sablon: "Șablonul ăsta nu mai e în listă.",
    cont: "Nu mai ești în cont.",
  }[e] || "Nu s-a trimis.";
}
function linieStare(m, c) {
  // „se trimite”, „trimis” și „i-a ajuns” le spun bifele din bulă; sub ultimul mesaj rămâne doar ora la care l-a văzut
  let t;
  if (m.stare === "trimite" || m.stare === "eroare") return "";
  else if (c.tip === "vizitator") t = "Trimis pe e-mail";
  else if (m.citit) t = vazutText(m.citit);
  else return "";
  return `<p class="msj-stare" aria-live="polite">${t}</p>`;
}

/* ---------- câmpul de scris (design 5) ---------- */
function compozitor(c) {
  const sfat = matchMedia("(pointer: fine)").matches ? `<p class="msj-scrie__sfat">Enter trimite · Shift+Enter, rând nou</p>` : "";
  const poza = S.poze.get(c.cheie);
  const pozaHtml = `<div class="msj-scrie__poza" ${poza ? "" : "hidden"}>${poza ? `<img src="${poza}" alt="Poza de trimis"><button type="button" class="msj-ic msj-ic--mic" data-act="scoate-poza" aria-label="Scoate poza">${IC.x}</button>` : ""}</div>`;
  if (c.tip === "coleg") return sabloaneHtml(c) + liberHtml(c);
  // vizitatorul n-are cont: răspunsul pleacă din programul de e-mail al profesorului
  if (c.tip === "vizitator") return `<div class="msj-scrie msj-scrie--email">
      <p class="msj-scrie__nota msj-scrie__nota--email">${IC.plic.replace("<svg", '<svg class="msj-inline"')} Vizitatorul n-are cont: îi răspunzi pe e-mail, la <b>${esc(c.email)}</b>. Se deschide programul tău de e-mail, cu mesajul citat.</p>
      <button type="button" class="msj-btn" data-act="raspunde-email">Răspunde pe e-mail</button>
    </div>`;
  const loc = c.tip === "vizitator" ? `Răspunsul pleacă pe e-mail, la ${esc(c.email)}` : eAdmin() ? `Scrie-i lui ${esc(c.nume.split(" ")[0])}` : "Scrie-i profesorului";
  const poatePoza = c.tip !== "vizitator";
  return `<form class="msj-scrie">
      ${c.tip === "vizitator" ? `<p class="msj-scrie__nota msj-scrie__nota--email">${IC.plic.replace("<svg", '<svg class="msj-inline"')} Vizitatorul n-are cont: îi răspunzi pe e-mail.</p>` : ""}
      ${pozaHtml}
      <div class="msj-scrie__rand">
        ${poatePoza ? `<button type="button" class="msj-ic" data-act="ataseaza" aria-label="Adaugă o poză" title="Adaugă o poză">${IC.agrafa}</button>` : ""}
        ${eAdmin() ? `<button type="button" class="msj-ic" data-act="rapide" data-meniu aria-label="Răspunsuri rapide" aria-haspopup="menu" title="Răspunsuri rapide">${IC.rapide}</button>` : ""}
        <textarea data-camp="text" rows="1" placeholder="${loc}…" aria-label="${loc}">${esc(ciorna(c.cheie))}</textarea>
        <button type="submit" class="msj-trimite">Trimite</button>
      </div>
      ${sfat}
      <input type="file" accept="image/*" data-camp="poza" hidden>
    </form>`;
}
/* colegii: șabloanele potrivite cu ultimul mesaj primit, plus câteva mesaje libere, scurte */
function sabloaneHtml(c) {
  const nivel = nivelMeu();
  const ultimulPrimit = [...fir(c.cheie).lista].reverse().find((m) => !m.mine && !m.retras);
  const sug = suggestReplies(ultimulPrimit ? intentOfTemplate(ultimulPrimit.text) : "general", nivel, 6).filter((s) => !/\{\w+\}/.test(s.t));
  return `<div class="msj-sabloane" role="group" aria-label="Șabloane">${sug.map((s) => `<button type="button" class="msj-sablon" data-act="sablon" data-text="${esc(s.t)}">${esc(s.t)}</button>`).join("")}
    <button type="button" class="msj-sablon msj-sablon--toate" data-act="toate-sabloanele">Toate șabloanele</button></div>`;
}
function liberHtml(c) {
  const cota = repo.cotaLibera(c.cheie);   // null: încă nu se știe (vine cu mesajele)
  if (cota && cota.ramase <= 0) return `<p class="msj-scrie__nota">Ai folosit mesajele libere cu ${esc(c.nume.split(" ")[0])}. Mai ai șabloanele; cu puncte, primești altele.</p>`;
  return `<form class="msj-scrie msj-scrie--scurt">
      <div class="msj-scrie__rand">
        <input data-camp="text" maxlength="30" placeholder="Ceva scurt, al tău" aria-label="Mesaj liber, cel mult 30 de litere" value="${esc(ciorna(c.cheie))}" autocomplete="off">
        <span class="msj-scrie__cota" title="Mesaje libere rămase cu ${esc(c.nume)}">${cota ? `${cota.ramase} ${cota.ramase === 1 ? "rămas" : "rămase"}` : ""}</span>
        <button type="submit" class="msj-trimite">Trimite</button>
      </div></form>`;
}
/** Schimbă doar șabloanele (după un mesaj primit); câmpul liber rămâne cum e, cu ce ai scris în el. */
function actualizeazaSabloanele() {
  const c = conv(S.cheie);
  const loc = el.querySelector(".msj-sabloane");
  if (c?.tip === "coleg" && loc) loc.outerHTML = sabloaneHtml(c);
}
/** După un mesaj liber trimis: câte au mai rămas (ori nota, când s-au terminat). */
function actualizeazaCota() {
  const c = conv(S.cheie);
  if (c?.tip !== "coleg") return;
  const cota = repo.cotaLibera(c.cheie);
  const f = el.querySelector(".msj-scrie--scurt");
  if (!cota) return;
  if (f && cota.ramase > 0) f.querySelector(".msj-scrie__cota").textContent = `${cota.ramase} ${cota.ramase === 1 ? "rămas" : "rămase"}`;
  else if (f) f.outerHTML = liberHtml(c);
}
const areFieldSizing = CSS.supports?.("field-sizing", "content");
function potrivesteScrisul() {
  const t = el.querySelector(".msj-scrie textarea");
  if (!t || areFieldSizing) return;
  t.style.height = "auto";
  t.style.height = `${Math.min(t.scrollHeight + 2, 168)}px`;
}
function salveazaCiornaCurenta() {
  if (S.vedere === "conv" && S.cheie) {
    const t = el.querySelector('.msj-scrie [data-camp="text"]');
    if (t) puneCiorna(S.cheie, t.value);
  }
}

/* =========================================================
   Trimiterea: pe loc în fir („Se trimite…”), apoi „Trimis”; dacă pică, textul rămâne,
   cu „Reîncearcă” (sugestiile 8, 9); fără net, pleacă singur la revenire
   ========================================================= */
function contextDeTrimis(cheie) {
  if (eAdmin() || cheie !== "prof") return null;
  const ctx = (optiuni.context || paginaDeAici)();
  if (!ctx) return null;
  const ale = fir(cheie).lista.filter((m) => m.mine && m.id);
  const ult = ale.at(-1);
  const ultCtx = [...ale].reverse().find((m) => m.context)?.context;
  if (!ult || Date.now() - ms(ult.la) > 30 * MIN || ultCtx?.url !== ctx.url) return ctx;
  return null;
}
async function trimite({ text = "", sablon = false }) {
  const cheie = S.cheie;
  const imagine = sablon ? null : S.poze.get(cheie) || null;
  text = text.trim();
  if (!text && !imagine) return false;
  if (!eAdmin() && !sablon && findProfanity(text).length) {
    showToast("Mesajul are cuvinte nepotrivite. Reformulează, te rog.", { kind: "error" });
    return false;
  }
  const p = { id: null, clientId: crypto.randomUUID(), de: S.eu.id, mine: true, text, sablon, imagine, la: iso(), citit: null, retras: false,
    context: contextDeTrimis(cheie), cheie, stare: "trimite" };
  const f = fir(cheie);
  f.lista.push(p);
  f.primulNecitit = null;
  marcheazaProaspat(p.clientId);
  S.poze.delete(cheie);
  arataPozaPregatita();
  puneCiorna(cheie, "");
  deseneazaFirul({ jos: true });
  await trimiteAcum(p);
  return true;
}
async function trimiteAcum(p) {
  p.stare = "trimite";
  if (S.cheie === p.cheie) deseneazaFirul({ jos: true });
  let r;
  try { r = await repo.trimite({ cheie: p.cheie, text: p.text, sablon: p.sablon, imagine: p.imagine, context: p.context, clientId: p.clientId }); }
  catch { r = { eroare: "net" }; }
  if (r.mesaj) {
    Object.assign(p, r.mesaj, { stare: null, eroare: null });
    S.stiute.add(p.id);
    const c = conv(p.cheie);
    if (c && (!c.ultimul || c.ultimul.la <= p.la)) c.ultimul = p;
    S.convs.sort((a, b) => (b.ultimul?.la || "").localeCompare(a.ultimul?.la || ""));
    if (p.cheie === S.cheie && !eAdmin() && !p.sablon) actualizeazaCota();
    if (p.cheie === S.cheie && !eAdmin() && p.cheie === "prof") puneIndemnul();
  } else {
    p.stare = "eroare";
    p.eroare = r.eroare;
  }
  if (S.cheie === p.cheie && S.vedere === "conv") deseneazaFirul({ jos: true });
}
function retrimiteEsuate() {
  for (const f of S.fire.values()) for (const m of f.lista) if (m.stare === "eroare" && m.eroare === "net") trimiteAcum(m);
}
/* =========================================================
   Ce vine pe canal: un mesaj nou se adaugă singur (sugestiile 1, 2),
   „văzut” și „retras” se schimbă pe loc (3, 22, 25)
   ========================================================= */
/** Mi-au ajuns mesaje: le confirm (la cel care le-a trimis apar două bife), o dată pentru mai multe deodată. */
let ceasPrimite = null;
function confirmaPrimite() {
  clearTimeout(ceasPrimite);
  ceasPrimite = setTimeout(() => { if (S.eu && peNet()) repo.confirmaPrimite(); }, 200);
}
function laMesajNou(r, { tacut = false } = {}) {
  if (!S.eu) return;
  if (r.actualizat > S.sync) S.sync = r.actualizat;
  if (!r.mine && !r.primit && !r.retras) confirmaPrimite();
  const f = S.fire.get(r.cheie);
  if (f) {
    const i = f.lista.findIndex((m) => (m.id && m.id === r.id) || (r.clientId && m.clientId === r.clientId));
    if (i >= 0) f.lista[i] = { ...f.lista[i], ...r, stare: null, eroare: null };
    else if (f.gata) { f.lista.push(r); f.lista.sort((a, b) => a.la.localeCompare(b.la)); }
  }
  let c = conv(r.cheie);
  if (!c) { c = { cheie: r.cheie, ...repo.despre(r.cheie, r), ultimul: null, eticheta: null }; S.convs.push(c); }
  if (!c.ultimul || c.ultimul.la <= r.la) c.ultimul = r;
  S.convs.sort((a, b) => (b.ultimul?.la || "").localeCompare(a.ultimul?.la || ""));
  const nou = !S.stiute.has(r.id);
  S.stiute.add(r.id);
  if (nou && !r.mine) marcheazaProaspat(r.id);
  if (!r.mine && !r.citit && !r.retras) {
    S.necitite.set(r.id, r.cheie);
    if (nou && !tacut) semnaleaza(r, c);
  }
  numarul();
  if (S.deschis && S.vedere === "lista") deseneazaLista();
  if (S.deschis && S.vedere === "conv" && S.cheie === r.cheie) {
    const sc = el.querySelector(".msj-fir");
    const eraJos = sc && sc.scrollHeight - sc.scrollTop - sc.clientHeight < 60;
    deseneazaFirul();
    if (!r.mine && !eraJos) el.querySelector(".msj-pastila").hidden = false;
    if (!r.mine) actualizeazaSabloanele();
    citesteDacaSePoate();
  }
}
function laMesajSchimbat(r) {
  if (!S.eu) return;
  if (r.actualizat > S.sync) S.sync = r.actualizat;
  const f = S.fire.get(r.cheie);
  if (f) {
    const i = f.lista.findIndex((m) => m.id === r.id);
    if (i >= 0) {
      if (r.retras && !f.lista[i].retras && !f.lista[i].retragere) marcheazaProaspat(`r:${r.id}`);
      f.lista[i] = { ...f.lista[i], ...r };
    }
  }
  if (!r.mine && (r.citit || r.retras)) S.necitite.delete(r.id); // citit în altă filă a mea, ori retras de el
  const c = conv(r.cheie);
  if (c?.ultimul?.id === r.id) c.ultimul = { ...c.ultimul, ...r };
  numarul();
  if (S.deschis && S.vedere === "lista") deseneazaLista();
  if (S.deschis && S.vedere === "conv" && S.cheie === r.cheie) deseneazaFirul();
}
/** La revenirea netului ori a filei: tot ce s-a pierdut între timp (sugestia 6). */
let recuperez = false;
async function recupereaza() {
  if (!S.eu || recuperez || !peNet()) return;
  recuperez = true;
  await S.incarcare;       // întâi lista (altfel tot ce vine ar părea nou și ar suna)
  const de = S.sync;
  const acum = iso(Date.now() - 1500);
  try {
    const l = await repo.mesajeDupa(de);
    const noi = l.filter((r) => !S.stiute.has(r.id));
    for (const r of l) (S.stiute.has(r.id) ? laMesajSchimbat(r) : laMesajNou(r, { tacut: noi.length > 2 }));
    if (noi.filter((r) => !r.mine).length > 2) anunta(`${noi.length} mesaje noi`);
    if (acum > S.sync) S.sync = acum;
    confirmaPrimite();
  } catch { /* data viitoare */ }
  recuperez = false;
  retrimiteEsuate();
}
function laVizibilitate() {
  if (document.hidden) { S.ascunsLa = Date.now(); return; }
  opresteClipireaTitlului();
  // înapoi în filă: canalul mai e viu? (Chrome încetinește filele din spate) și ce s-a pierdut
  repo.verificaCanalul();
  if (S.ascunsLa && Date.now() - S.ascunsLa > 3000) recupereaza();
  citesteDacaSePoate();
}
function arataNet() {
  const b = el?.querySelector(".msj-fara-net");
  if (b) b.hidden = peNet();
  if (peNet()) retrimiteEsuate();
}

/* ---------- citit: conversația deschisă, în față, derulată jos (sugestiile 4, 5) ---------- */
let ceasCitire = null;
function citesteDacaSePoate() {
  if (!S.deschis || S.vedere !== "conv" || document.hidden || !necititeIn(S.cheie)) return;
  const sc = el.querySelector(".msj-fir");
  if (!sc || sc.scrollHeight - sc.scrollTop - sc.clientHeight > 60) return;
  clearTimeout(ceasCitire);
  const cheie = S.cheie;
  ceasCitire = setTimeout(async () => {
    const acum = iso();
    for (const [id, k] of [...S.necitite]) {
      if (k !== cheie) continue;
      S.necitite.delete(id);
      const m = fir(cheie).lista.find((x) => x.id === id);
      if (m) m.citit = acum;
    }
    numarul();
    el.querySelector(".msj-pastila") && (el.querySelector(".msj-pastila").hidden = true);
    await repo.marcheazaCitite(cheie);
  }, 350);
}
function laDerulare() {
  const sc = el.querySelector(".msj-fir");
  if (!sc) return;   // o derulare rămasă de la un fir deja înlocuit
  if (sc.scrollHeight - sc.scrollTop - sc.clientHeight < 60) {
    el.querySelector(".msj-pastila").hidden = true;
    citesteDacaSePoate();
  }
  if (!el.querySelector(".msj-meniu").hidden) inchideMeniu();
}

/* ---------- anunțul unui mesaj nou: pentru cititorul de ecran, titlul filei, sunet, calculator (design 10; 18, 19) ---------- */
function anunta(t) {
  const a = el.querySelector(".msj__anunt");
  a.textContent = "";
  setTimeout(() => { a.textContent = t; }, 60);
}
function semnaleaza(r, c) {
  const cine = c.nume;
  const ce = !r.text ? "o poză" : r.text.slice(0, 80);
  const vede = S.deschis && S.vedere === "conv" && S.cheie === r.cheie && !document.hidden;
  anunta(`Mesaj nou de la ${cine}: ${ce}`);
  if (vede) return;
  // fereastra închisă (ori deschisă pe altceva): biletul de la margine; în fereastra deschisă, lista și numărul ajung
  if (!S.deschis) arataSemnul(r, c);
  const s = setari();
  if (!document.hidden) {
    // fila din față sună și le spune celorlalte file ale site-ului că a sunat
    if (s.sunet) { clinchet(); fileSitului?.postMessage({ tip: "sunat", id: r.id }); }
    return;
  }
  clipesteTitlul(cine);
  const peEcran = s.desktop && "Notification" in window && Notification.permission === "granted";
  if (peEcran) anuntPeEcran(r, cine, ce);    // anunțul are sunetul lui
  else if (s.sunet && S.lider) setTimeout(() => { if (!S.sunate.has(r.id)) clinchet(); }, 600);
}
/** Anunțul pe ecran trece prin sw.js: el vede toate filele site-ului, îl arată o singură dată
 *  (și doar dacă nicio filă nu e în față), iar un clic aduce fila și conversația. */
async function anuntPeEcran(r, cine, ce) {
  try {
    const reg = await Promise.race([navigator.serviceWorker?.ready, new Promise((ok) => setTimeout(ok, 1500))]);
    if (reg?.active) { reg.active.postMessage({ tip: "msj", id: r.id, cheie: r.cheie, titlu: cine, text: ce }); return; }
  } catch { /* fără service worker: anunțul direct */ }
  try {
    const n = new Notification(cine, { body: ce, tag: `msj:${r.cheie}`, icon: "/assets/logo/semn-192.png" });
    n.onclick = () => { window.focus(); deschide({ cheie: r.cheie }); n.close(); };
  } catch { /* browserul vrea anunțurile doar prin service worker */ }
}
let titluBaza = null, ceasTitlu = null, cineTitlu = "";
function actualizeazaTitlul() {
  if (titluBaza === null) titluBaza = document.title.replace(/^\(\d+\+?\)\s*/, "");
  if (ceasTitlu) return;
  const n = numarNecitite();
  document.title = n ? `(${n}) ${titluBaza}` : titluBaza;
}
function clipesteTitlul(cine) {
  cineTitlu = cine;
  if (ceasTitlu) return;
  let pe = false;
  ceasTitlu = setInterval(() => {
    pe = !pe;
    const n = numarNecitite();
    document.title = pe ? `(${n}) ${cineTitlu} ți-a scris` : `(${n}) ${titluBaza}`;
  }, 1400);
}
function opresteClipireaTitlului() {
  clearInterval(ceasTitlu);
  ceasTitlu = null;
  actualizeazaTitlul();
}
let audio = null;
function clinchet() {
  try {
    audio ||= new AudioContext();
    const t = audio.currentTime;
    [[880, 0], [1318.5, 0.11]].forEach(([fr, d]) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = "sine"; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.45);
      o.connect(g).connect(audio.destination);
      o.start(t + d); o.stop(t + d + 0.5);
    });
  } catch { /* fără sunet */ }
}

/* =========================================================
   Meniurile mici (al mesajului, al conversației, răspunsurile rapide)
   ========================================================= */
function deschideMeniu(html, ancora, eticheta) {
  const m = el.querySelector(".msj-meniu");
  m.innerHTML = html;
  m.setAttribute("role", "menu");
  m.setAttribute("aria-label", eticheta);
  m.hidden = false;
  m._ancora = ancora;
  ancora.setAttribute("aria-expanded", "true");
  const p = el.getBoundingClientRect(), a = ancora.getBoundingClientRect();
  const w = m.offsetWidth, h = m.offsetHeight;
  let x = Math.min(Math.max(8, a.right - p.left - w), p.width - w - 8);
  let y = a.bottom - p.top + 4;
  if (y + h > p.height - 8) y = Math.max(8, a.top - p.top - h - 4);
  m.style.left = `${x}px`;
  m.style.top = `${y}px`;
  m.querySelector("button, a")?.focus();
}
function inchideMeniu(focus = false) {
  const m = el?.querySelector(".msj-meniu");
  if (!m || m.hidden) return;
  m.hidden = true;
  m._ancora?.setAttribute("aria-expanded", "false");
  if (focus) m._ancora?.focus();
}
const itemMeniu = (act, text, extra = "") => `<button type="button" role="menuitem" class="msj-meniu__i" data-act="${act}" ${extra}>${text}</button>`;

/* =========================================================
   Clicurile, tastele, câmpurile
   ========================================================= */
async function laClic(e) {
  const t = e.target.closest("[data-act]");
  if (!t || !el.contains(t)) return;
  const act = t.dataset.act;
  if (!t.closest(".msj-meniu") && !t.hasAttribute("data-meniu")) inchideMeniu();
  switch (act) {
    case "inchide": return inchide();
    case "inapoi": {
      salveazaCiornaCurenta();
      S.vedere = "lista"; S.cheie = null;
      deseneaza(); focuseaza();
      return;
    }
    case "deschide": {
      salveazaCiornaCurenta();
      S.vedere = "conv"; S.cheie = t.dataset.cheie;
      deseneaza();
      if (t.dataset.mesaj) {
        const f = fir(S.cheie);
        if (f.gata) arataMesajul(t.dataset.mesaj); else incarcaFirul(S.cheie, { laMesaj: t.dataset.mesaj });
      }
      focuseaza();
      return;
    }
    case "nou": S.vedere = "nou"; deseneaza(); focuseaza(); return;
    case "setari": S.vedere = "setari"; deseneaza(); focuseaza(); return;
    case "filtru": {
      S.filtru = t.dataset.f;
      el.querySelectorAll(".msj-filtru").forEach((b) => b.setAttribute("aria-pressed", String(b === t)));
      return deseneazaLista();
    }
    case "mai-vechi": return maiVechi();
    case "reincarca": return incarcaFirul(S.cheie);
    case "la-ultimul": {
      const sc = el.querySelector(".msj-fir");
      sc.scrollTo({ top: sc.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    case "poza": {
      const d = document.querySelector("#msj-poza");
      d.querySelector("img").src = t.dataset.src;
      d.showModal();
      return;
    }
    case "ataseaza": return el.querySelector('[data-camp="poza"]')?.click();
    case "scoate-poza": S.poze.delete(S.cheie); arataPozaPregatita(); return;
    case "sablon": {
      t.disabled = true;
      await trimite({ text: t.dataset.text, sablon: true });
      t.disabled = false;
      return;
    }
    case "reincearca": {
      const m = fir(S.cheie).lista.find((x) => x.clientId === t.dataset.client);
      if (m) trimiteAcum(m);
      return;
    }
    case "editeaza": {
      const f = fir(S.cheie);
      const i = f.lista.findIndex((x) => x.clientId === t.dataset.client);
      if (i < 0) return;
      const [m] = f.lista.splice(i, 1);
      deseneazaFirul();
      const camp = el.querySelector('.msj-scrie [data-camp="text"]');
      if (camp && m.text && !m.sablon) { camp.value = camp.value ? `${m.text}\n${camp.value}` : m.text; camp.focus(); potrivesteScrisul(); puneCiorna(S.cheie, camp.value); }
      if (m.imagine) { S.poze.set(S.cheie, m.imagine); arataPozaPregatita(); }
      return;
    }
    case "meniu-mesaj": {
      const m = fir(S.cheie).lista.find((x) => x.id === t.dataset.id);
      if (!m) return;
      const html = m.mine
        ? itemMeniu("retrage", "Retrage mesajul", `data-id="${esc(m.id)}"`) + `<p class="msj-meniu__nota">Poți retrage un mesaj în primele 5 minute.</p>`
        : `<p class="msj-meniu__titlu">Semnalează mesajul</p>${MOTIVE.map((x) => itemMeniu("semnaleaza", x, `data-id="${esc(m.id)}" data-motiv="${esc(x)}"`)).join("")}`;
      return deschideMeniu(html, t, "Mesajul");
    }
    case "retrage": inchideMeniu(); return retrageMesajul(t.dataset.id);
    case "anuleaza-retragerea": return anuleazaRetragerea(t.dataset.id);
    case "semnaleaza": {
      inchideMeniu();
      const r = await repo.raporteaza(t.dataset.id, t.dataset.motiv);
      if (r.ok) showToast("Mulțumim. Profesorul va vedea semnalarea.", { kind: "success" });
      else showToast("Semnalarea nu s-a trimis. Încearcă din nou.", { kind: "error" });
      return;
    }
    case "meniu-conv": {
      const c = conv(S.cheie);
      const html = `<p class="msj-meniu__titlu">Eticheta conversației</p>
        ${Object.entries(ETICHETE).map(([k, v]) => itemMeniu("eticheta", `<span class="msj-et msj-et--${k}">${v}</span>`, `data-e="${k}" aria-checked="${c?.eticheta === k}" role="menuitemradio"`)).join("")}
        ${itemMeniu("eticheta", "Fără etichetă", `data-e="" role="menuitemradio" aria-checked="${!c?.eticheta}"`)}`;
      return deschideMeniu(html, t, "Conversația");
    }
    case "eticheta": {
      inchideMeniu(true);
      const c = conv(S.cheie);
      if (!c) return;
      const vechi = c.eticheta;
      c.eticheta = t.dataset.e || null;
      deseneaza();
      const r = await repo.puneEticheta(c.cheie, c.eticheta);
      if (!r.ok) { c.eticheta = vechi; if (S.cheie === c.cheie) deseneaza(); showToast("Eticheta nu s-a salvat. Încearcă din nou.", { kind: "error" }); }
      return;
    }
    case "rapide": {
      const html = (S.rapide.length ? S.rapide.map((r, i) => itemMeniu("pune-rapid", esc(r), `data-i="${i}"`)).join("")
        : `<p class="msj-meniu__nota">Încă n-ai răspunsuri rapide.</p>`) + itemMeniu("setari", "Schimbă răspunsurile…", 'data-mic="1"');
      return deschideMeniu(`<div class="msj-meniu--rapide">${html}</div>`, t, "Răspunsuri rapide");
    }
    case "pune-rapid": {
      inchideMeniu();
      const camp = el.querySelector('.msj-scrie textarea');
      const r = S.rapide[Number(t.dataset.i)];
      if (!camp || !r) return;
      const [a, b] = [camp.selectionStart ?? camp.value.length, camp.selectionEnd ?? camp.value.length];
      camp.setRangeText(r, a, b, "end");
      camp.focus();
      potrivesteScrisul();
      puneCiorna(S.cheie, camp.value);
      return;
    }
    case "rapid-adauga": {
      colecteazaRapide();
      S.rapide.push("");
      el.querySelector(".msj-rapide-lista").innerHTML = S.rapide.map((r, i) => randRapid(r, i)).join("");
      el.querySelector(`[data-rapid="${S.rapide.length - 1}"]`)?.focus();
      return;
    }
    case "rapid-sterge": {
      colecteazaRapide();
      S.rapide.splice(Number(t.dataset.i), 1);
      el.querySelector(".msj-rapide-lista").innerHTML = S.rapide.map((r, i) => randRapid(r, i)).join("");
      return;
    }
    case "rapide-salveaza": {
      colecteazaRapide();
      S.rapide = S.rapide.map((r) => r.trim()).filter(Boolean);
      t.disabled = true;
      const r = await repo.salveazaRaspunsuriRapide(S.rapide);
      t.disabled = false;
      if (r.ok) { showToast("Răspunsurile rapide s-au salvat.", { kind: "success" }); el.querySelector(".msj-rapide-lista").innerHTML = S.rapide.map((x, i) => randRapid(x, i)).join(""); }
      else showToast("Nu s-au salvat. Încearcă din nou.", { kind: "error" });
      return;
    }
    case "viz-altul": return deseneazaVizitator();
    case "toate-sabloanele": salveazaCiornaCurenta(); S.vedere = "sabloane"; deseneaza(); focuseaza(); return;
    case "inapoi-conv": S.vedere = "conv"; deseneaza(); focuseaza(); return;
    case "sablon-ales": {
      S.vedere = "conv";
      deseneaza();
      await trimite({ text: t.dataset.text, sablon: true });
      focuseaza();
      return;
    }
    case "raspunde-email": {
      const c = conv(S.cheie);
      if (c?.tip === "vizitator") location.href = mailtoVizitator(c);
      return;
    }
    case "porneste-anunturi": return pornesteAnunturile(t);
    case "fara-indemn": {
      try { localStorage.setItem(cheieIndemn(), "1"); } catch { /* nimic */ }
      el.querySelector(".msj-indemn")?.remove();
      focuseaza();
      return;
    }
  }
}
function colecteazaRapide() {
  el.querySelectorAll("[data-rapid]").forEach((t) => { S.rapide[Number(t.dataset.rapid)] = t.value; });
}

/* ---------- retragerea: pe loc, cu „Anulează” 5 secunde; abia apoi pleacă (sugestia 25) ---------- */
function retrageMesajul(id) {
  const m = fir(S.cheie).lista.find((x) => x.id === id);
  if (!m) return;
  m.retragere = true;
  marcheazaProaspat(`r:${id}`);
  deseneazaFirul();
  const bara = el.querySelector(".msj__bara");
  bara.innerHTML = `<span>Ai retras mesajul.</span><button type="button" class="msj-link" data-act="anuleaza-retragerea" data-id="${esc(id)}">Anulează</button>`;
  bara.hidden = false;
  const ceas = setTimeout(async () => {
    S.retrageri.delete(id);
    if (!bara.hidden && bara.querySelector(`[data-id="${CSS.escape(id)}"]`)) bara.hidden = true;
    const r = await repo.retrage(id);
    m.retragere = false;
    if (r.ok) m.retras = true;
    else showToast(r.eroare === "tarziu" ? "Au trecut 5 minute: mesajul nu se mai poate retrage." : "Mesajul nu s-a retras. Încearcă din nou.", { kind: "error" });
    if (S.vedere === "conv") deseneazaFirul();
  }, ANULARE_MS);
  S.retrageri.set(id, { ceas, m });
}
function anuleazaRetragerea(id) {
  const r = S.retrageri.get(id);
  if (!r) return;
  clearTimeout(r.ceas);
  S.retrageri.delete(id);
  r.m.retragere = false;
  el.querySelector(".msj__bara").hidden = true;
  deseneazaFirul();
}

/* ---------- poza (sugestia 23): micșorată în browser, înainte să plece ---------- */
async function pregatestePoza(file) {
  if (!file || !/^image\//.test(file.type)) { showToast("Alege o poză (JPG, PNG).", { kind: "error" }); return; }
  if (file.size > 15 * 1024 * 1024) { showToast("Poza e prea mare (peste 15 MB).", { kind: "error" }); return; }
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    S.poze.set(S.cheie, c.toDataURL("image/jpeg", 0.82));
    arataPozaPregatita();
    el.querySelector(".msj-scrie textarea")?.focus();
  } catch { showToast("Poza nu s-a putut deschide.", { kind: "error" }); }
}
function arataPozaPregatita() {
  const loc = el.querySelector(".msj-scrie__poza");
  if (!loc) return;
  const p = S.poze.get(S.cheie);
  loc.hidden = !p;
  loc.innerHTML = p ? `<img src="${p}" alt="Poza de trimis"><button type="button" class="msj-ic msj-ic--mic" data-act="scoate-poza" aria-label="Scoate poza">${IC.x}</button>` : "";
}
function laLipire(e) {
  if (S.vedere !== "conv" || !el.querySelector('[data-act="ataseaza"]')) return;
  const f = [...(e.clipboardData?.files || [])].find((x) => /^image\//.test(x.type));
  if (f) { e.preventDefault(); pregatestePoza(f); }
}

let ceasCiorna = null;
function laScris(e) {
  const t = e.target;
  if (t.matches('[data-camp="cautare"]')) {
    S.cautare = t.value;
    return deseneazaLista();
  }
  if (t.matches('[data-camp="elev"]')) return listaElevi(t.value);
  if (t.matches('[data-camp="sablon"]')) return listaSabloane(t.value);
  if (t.matches('.msj-scrie [data-camp="text"]')) {
    potrivesteScrisul();
    clearTimeout(ceasCiorna);
    const cheie = S.cheie, val = t.value;
    ceasCiorna = setTimeout(() => puneCiorna(cheie, val), 250);
  }
  if (t.closest(".msj-viz") && t.name === "text") puneCiorna("vizitator", t.value);
}
function laTasta(e) {
  // Enter trimite, Shift+Enter face rând nou; pe telefon, Enter face rând nou (se trimite cu butonul)
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.matches('.msj-scrie textarea') && matchMedia("(pointer: fine)").matches) {
    e.preventDefault();
    e.target.form.requestSubmit();
  }
  // săgețile, prin meniu
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && e.target.closest(".msj-meniu")) {
    const it = [...el.querySelectorAll(".msj-meniu .msj-meniu__i")];
    const i = it.indexOf(document.activeElement);
    it[(i + (e.key === "ArrowDown" ? 1 : -1) + it.length) % it.length]?.focus();
    e.preventDefault();
  }
}
async function laTrimitere(e) {
  e.preventDefault();
  const f = e.target;
  if (f.classList.contains("msj-viz")) return trimiteVizitator(f);
  const camp = f.querySelector('[data-camp="text"]');
  const text = camp?.value || "";
  if (!text.trim() && !S.poze.get(S.cheie)) { camp?.focus(); return; }
  clearTimeout(ceasCiorna); // altfel, ciorna de dinainte de Enter s-ar scrie înapoi după trimitere
  if (camp) { camp.value = ""; potrivesteScrisul(); }
  const ok = await trimite({ text });
  if (!ok && camp && !camp.value) { camp.value = text; potrivesteScrisul(); }
  camp?.focus();
}
function laSchimbareCamp(e) {
  const t = e.target;
  if (t.matches('[data-camp="poza"]')) { pregatestePoza(t.files?.[0]); t.value = ""; return; }
  if (t.matches("[data-setare]")) return schimbaSetarea(t);
}
async function schimbaSetarea(t) {
  const k = t.dataset.setare;
  if (k === "desktop" && t.checked && "Notification" in window && Notification.permission !== "granted") {
    const p = await Notification.requestPermission();
    if (p !== "granted") { t.checked = false; if (S.vedere === "setari") deseneazaSetari(); return; }
  }
  puneSetare(k, t.checked);
  if (k === "sunet" && t.checked) clinchet();
  if (k === "desktop") {
    el.querySelector(".msj-indemn")?.remove();
    if (!t.checked) repo.dezaboneazaPush();
    else repo.aboneazaPush().then((ok) => {
      if (!ok && repo.poatePush()) showToast("Anunțurile merg cât site-ul e deschis; cele cu site-ul închis n-au pornit acum. Încearcă din nou mai târziu.", { kind: "info", duration: 4600 });
    });
  }
}

/* ---------- formularul vizitatorului: „trimis” doar dacă a ajuns (sugestiile 11, 26) ---------- */
async function trimiteVizitator(f) {
  const d = Object.fromEntries(new FormData(f));
  const er = f.querySelector(".msj-eroare");
  const spune = (t, camp) => { er.textContent = t; er.hidden = false; if (camp) f.elements[camp]?.focus(); };
  er.hidden = true;
  if (!d.email.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim())) return spune("Scrie un e-mail bun, ca să-ți pot răspunde.", "email");
  if (!d.text.trim()) return spune("Scrie mesajul.", "text");
  if (findProfanity(d.text).length) return spune("Mesajul are cuvinte nepotrivite. Reformulează, te rog.", "text");
  const b = f.querySelector('[type="submit"]');
  b.disabled = true;
  b.textContent = "Se trimite…";
  const r = await repo.scrieVizitator({ nume: d.nume, email: d.email, text: d.text, capcana: d.site, context: (optiuni.context || paginaDeAici)() });
  b.disabled = false;
  b.textContent = "Trimite";
  if (r.ok) {
    try { localStorage.setItem("msj:vizitator", JSON.stringify({ nume: d.nume, email: d.email.trim() })); } catch { /* nimic */ }
    puneCiorna("vizitator", "");
    deseneazaVizitator(d.email.trim());
    el.querySelector('[data-act="viz-altul"]')?.focus();
    return;
  }
  if (r.eroare === "limita") return spune(`Ai trimis deja trei mesaje în ultima oră. Mai poți scrie peste ${cateMinute(r.minute)}.`);
  if (r.eroare === "email") return spune("Adresa de e-mail nu pare bună.", "email");
  if (r.eroare === "net") return spune("Nu s-a trimis: nu e conexiune. Mesajul a rămas aici; încearcă din nou.");
  if (r.eroare === "gol") return spune("Scrie mesajul.", "text");
  return spune("Nu s-a trimis. Încearcă din nou.");
}

/* =========================================================
   Pe site, în plus față de probă
   ========================================================= */
/** Nivelul de pe bara de progres (deschide șabloanele mai rare). */
function nivelMeu() {
  try { return levelInfo(Number(repo.eu()?.puncte) || 0).level; } catch { return 1; }
}

/* ---------- toate șabloanele, într-o vedere a ferestrei (colegii) ---------- */
function deseneazaSabloane() {
  const c = conv(S.cheie) || { nume: "" };
  el.querySelector(".msj__cap").innerHTML = cap(
    `<button type="button" class="msj-ic" data-act="inapoi-conv" aria-label="Înapoi la conversație" title="Înapoi la conversație">${IC.inapoi}</button>`,
    `<h2 class="msj__titlu" id="msj-titlu">Șabloane</h2>`, "", c.nume ? `pentru ${esc(c.nume)}` : "");
  el.querySelector(".msj__corp").innerHTML = `
    <div class="msj-cauta">${IC.cauta}<input type="search" data-camp="sablon" data-focus placeholder="Caută un șablon" aria-label="Caută un șablon" autocomplete="off"></div>
    <div class="msj-sabloane-toate"></div>`;
  el.querySelector(".msj__jos").innerHTML = "";
  listaSabloane("");
}
function listaSabloane(q) {
  const loc = el.querySelector(".msj-sabloane-toate");
  if (!loc || S.vedere !== "sabloane") return;
  const nivel = nivelMeu();
  const k = norm(q.trim());
  // șabloanele cu goluri de completat ({opera}…) rămân în Comunitate, unde au alegerile lor
  const grupe = MESSAGE_TEMPLATES
    .map((g) => ({ cat: g.cat, items: g.items.filter((s) => !/\{\w+\}/.test(s.t) && (!k || norm(s.t).includes(k))) }))
    .filter((g) => g.items.length);
  if (!grupe.length) { loc.innerHTML = `<p class="msj-gol">Niciun șablon cu „${esc(q.trim())}”.</p>`; return; }
  loc.innerHTML = grupe.map((g) => `<p class="msj-sectiune">${esc(g.cat)}</p>
    <div class="msj-sabloane msj-sabloane--toate" role="group" aria-label="${esc(g.cat)}">${g.items.map((s) => ((s.lvl || 1) > nivel
      ? `<span class="msj-sablon is-incuiat" title="Se deschide la nivelul ${s.lvl}">${esc(s.t)}<small>niv. ${s.lvl}</small></span>`
      : `<button type="button" class="msj-sablon" data-act="sablon-ales" data-text="${esc(s.t)}">${esc(s.t)}</button>`)).join("")}</div>`).join("");
}

/* ---------- vizitatorul: răspunsul, din programul de e-mail al profesorului ---------- */
function mailtoVizitator(c) {
  const ult = [...fir(c.cheie).lista].reverse().find((m) => !m.mine && m.text);
  const nume = c.nume && c.nume !== c.email ? c.nume : "";
  const salut = `Bună ziua${nume ? `, ${nume.split(" ")[0]}` : ""},\n\n`;
  const d = ult ? new Date(ms(ult.la)) : null;   // data întreagă: e-mailul se citește și peste zile
  const citat = ult ? `\n\n\nPe ${d.getDate()} ${LUNI[d.getMonth()]} ${d.getFullYear()}, la ${ora(ult.la)}, ${nume || c.email} a scris pe atelierulderomana.ro:\n${ult.text.split("\n").map((x) => `> ${x}`).join("\n")}` : "";
  const catre = String(c.email).replace(/[^\w.@+-]/g, (x) => encodeURIComponent(x));
  return `mailto:${catre}?subject=${encodeURIComponent("Răspuns la mesajul tău de pe atelierulderomana.ro")}&body=${encodeURIComponent(salut + citat)}`;
}

/* ---------- conversație nouă, deschisă din altă pagină: numele omului, când vine ---------- */
function improspateazaCine(cheie) {
  const c = conv(cheie);
  if (!c || !cheie.startsWith("u:")) return;
  const d = repo.despre(cheie, c);
  if (d.nume === c.nume && d.avatar === c.avatar) return;
  Object.assign(c, { nume: d.nume, avatar: d.avatar, culoare: d.culoare, initiale: d.initiale, meditatii: d.meditatii });
  if (S.cheie !== cheie || S.vedere !== "conv") return;
  const av = el.querySelector(".msj__cine .msj-av");
  if (av) av.outerHTML = avatar(c, true);
  const h = el.querySelector(".msj__cine .msj__titlu");
  if (h) h.textContent = c.nume;
  const t = el.querySelector(".msj-scrie textarea");
  if (t && eAdmin()) { const loc = `Scrie-i lui ${c.nume.split(" ")[0]}`; t.placeholder = `${loc}…`; t.setAttribute("aria-label", loc); }
}

/* ---------- îndemnul la anunțuri: o fâșie subțire în conversație, cât nu sunt pornite ----------
   Profesorul o vede în orice conversație; elevul, abia după ce i-a scris profesorului
   (atunci are un răspuns de așteptat). „×” o ascunde de tot, în browserul ăsta. */
const cheieIndemn = () => `msj:indemn:${S.eu?.id || "vizitator"}`;
function indemnHtml(c) {
  if (!S.eu || !c || !("Notification" in window) || Notification.permission === "denied") return "";
  if (setari().desktop && Notification.permission === "granted") return "";
  try { if (localStorage.getItem(cheieIndemn())) return ""; } catch { /* nimic */ }
  if (!eAdmin() && !(c.tip === "prof" && fir(c.cheie).lista.some((m) => m.mine && m.id))) return "";
  const t = eAdmin() ? "Află pe loc când îți scrie un elev, chiar cu site-ul în spate." : "Află pe loc când îți răspunde profesorul, chiar cu site-ul în spate.";
  return `<div class="msj-indemn" role="note"><span>${t}</span>
    <button type="button" class="msj-link" data-act="porneste-anunturi">Pornește anunțurile</button>
    <button type="button" class="msj-ic msj-ic--mic" data-act="fara-indemn" aria-label="Nu acum" title="Nu acum">${IC.x}</button></div>`;
}
function puneIndemnul() {
  if (!S.deschis || S.vedere !== "conv" || el.querySelector(".msj-indemn")) return;
  const h = indemnHtml(conv(S.cheie));
  if (h) el.querySelector(".msj-fara-net")?.insertAdjacentHTML("afterend", h);
}
async function pornesteAnunturile(b) {
  b.disabled = true;
  let p = "Notification" in window ? Notification.permission : "denied";
  if (p === "default") { try { p = await Notification.requestPermission(); } catch { p = "denied"; } }
  el.querySelector(".msj-indemn")?.remove();
  if (p !== "granted") {
    showToast("Browserul n-a dat voie la anunțuri. Le poți porni din setările lui (lacătul de lângă adresă).", { kind: "info", duration: 4600 });
    return;
  }
  puneSetare("desktop", true);
  const ok = await repo.aboneazaPush();
  showToast(ok ? "Gata: afli pe loc când îți scrie cineva, chiar cu site-ul închis." : "Gata: afli pe loc când îți scrie cineva, cât site-ul e deschis.", { kind: "success", duration: 3600 });
}

/* =========================================================
   „Masa de lucru”: cu o conversație deschisă (și ecran lat), lista stă alături.
   Butonul de mărire face toată fereastra cât ecranul; alegerea rămâne (localStorage).
   ========================================================= */
const MARESTE = svg(`<path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"/>`);
const MICSOREAZA = svg(`<path d="M20 4l-6 6M14 5v5h5M4 20l6-6M10 19v-5H5"/>`);
const CHEIE_MARE = "msj:v9:mare";
const lat = () => matchMedia("(min-width: 900px)").matches;
const faraMiscare = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function masaDeLucru() {
  const el = document.querySelector("#msj");
  if (!el) return;
  const root = document.documentElement;
  const sina = document.createElement("aside");
  sina.className = "msj-sina";
  sina.setAttribute("aria-label", "Conversațiile");
  // înapoi la lista întreagă: săgeata din capul conversației (ca la celelalte variante)
  sina.innerHTML = `<div class="msj-sina__cap"><p class="msj-sina__titlu">Chat</p></div>
    <ul class="msj-sina__lista" role="list"></ul>
    <p class="msj-sina__sfat"><kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd>: omul de dinainte ori următorul</p>`;
  el.prepend(sina);

  const fond = document.createElement("div");
  fond.className = "msj-v9-fond";
  document.body.appendChild(fond);
  fond.addEventListener("click", () => inchide());

  /* ---------- mare ori mică ---------- */
  let mare = false;
  try { mare = localStorage.getItem(CHEIE_MARE) === "1"; } catch { /* fără localStorage */ }
  const aplicaMare = () => {
    el.classList.toggle("is-mare", mare);
    root.classList.toggle("msj-v9-mare", mare && stare().deschis);
  };
  const butonMare = () => {
    const cap = el.querySelector(".msj__cap");
    if (!cap || !stare().eu) return;
    let b = cap.querySelector("[data-v9='mare']");
    if (!b) {
      cap.querySelector("[data-act='inchide']")?.insertAdjacentHTML("beforebegin", `<button type="button" class="msj-ic msj-v9-mare-btn" data-v9="mare"></button>`);
      b = cap.querySelector("[data-v9='mare']");
    }
    if (!b) return;
    b.innerHTML = mare ? MICSOREAZA : MARESTE;
    b.setAttribute("aria-label", mare ? "Micșorează mesageria" : "Mărește: toată mesageria, pe tot ecranul");
    b.title = mare ? "Micșorează" : "Toată mesageria";
  };
  const puneMare = (da) => {
    const fa = () => {
      mare = da;
      try { localStorage.setItem(CHEIE_MARE, da ? "1" : ""); } catch { /* nimic */ }
      aplicaMare();
      // mărită din listă: se deschide și o conversație, ca să fie pline amândouă coloanele
      if (da && stare().vedere === "lista") {
        const l = rezumat();
        const c = l.find((x) => x.necitite) || l[0];
        if (c) arataConv(c.cheie);
      }
      deseneazaSina();
      butonMare();
      el.querySelector("[data-v9='mare']")?.focus({ preventScroll: true });
    };
    if (document.startViewTransition && !faraMiscare()) document.startViewTransition(fa);
    else fa();
  };
  el.addEventListener("click", (e) => { if (e.target.closest("[data-v9='mare']")) puneMare(!mare); });

  /* ---------- lista alături ---------- */
  let cheieAnt = null;
  const deseneazaSina = () => {
    const s = stare();
    const cu = s.deschis && s.vedere !== "lista" && s.vedere !== "vizitator" && !!s.eu && lat();
    el.classList.toggle("has-sina", cu);
    if (!cu) { cheieAnt = null; return; }
    const l = rezumat();
    sina.querySelector(".msj-sina__lista").innerHTML = l.map((c) => {
      const u = c.ultimul;
      const b = u && !u.retras ? bifeHtml(u, c, true) : "";   // bifele, înaintea mesajului meu (ca la WhatsApp)
      const t = !u ? "Niciun mesaj încă" : u.retras ? "Mesaj retras" : `${u.mine && !b ? "Tu: " : ""}${!u.text ? "o poză" : u.text}`;
      return `<li><button type="button" class="msj-sina__rand${c.necitite ? " is-necitit" : ""}" data-cheie="${esc(c.cheie)}" ${c.cheie === s.cheie ? 'aria-current="true"' : ""} title="${esc(c.nume)}">
          ${avatarHtml(c, true)}
          <span class="msj-sina__mij"><span class="msj-sina__nume">${esc(c.nume)}</span><span class="msj-sina__text">${b}${esc(t.slice(0, 70))}</span></span>
          ${c.necitite ? `<b class="msj-nr" aria-label="${c.necitite} necitite">${c.necitite}</b>` : ""}
        </button></li>`;
    }).join("");
    sina.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
    if (s.vedere === "conv" && cheieAnt && cheieAnt !== s.cheie) el.querySelector(".msj-fir")?.classList.add("is-schimbat");
    cheieAnt = s.cheie;
  };
  // ce stă după nume, pe același rând (adresa vizitatorului ori „La meditații”), se poate tăia: întreg la hover
  const titluSub = () => { const s = el.querySelector(".msj__cap .msj__sub"); if (s) s.title = s.textContent.trim(); };
  addEventListener("msj:desenat", () => { deseneazaSina(); butonMare(); titluSub(); });
  addEventListener("msj:deschis", () => { aplicaMare(); deseneazaSina(); butonMare(); });
  addEventListener("msj:inchis", () => { el.classList.remove("has-sina"); root.classList.remove("msj-v9-mare"); });
  addEventListener("atelier:mesaje", () => { if (el.classList.contains("has-sina")) deseneazaSina(); });
  addEventListener("resize", () => { if (stare().deschis) deseneazaSina(); });
  aplicaMare();

  sina.addEventListener("click", (e) => {
    const r = e.target.closest(".msj-sina__rand");
    if (r) arataConv(r.dataset.cheie);
  });
  // Alt+↑ / Alt+↓: omul de dinainte ori următorul din listă
  el.addEventListener("keydown", (e) => {
    if (!e.altKey || !el.classList.contains("has-sina") || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    const l = rezumat();
    const i = l.findIndex((c) => c.cheie === stare().cheie);
    const j = Math.min(l.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)));
    if (j !== i && l[j]) arataConv(l[j].cheie);
    e.preventDefault();
  });
}
