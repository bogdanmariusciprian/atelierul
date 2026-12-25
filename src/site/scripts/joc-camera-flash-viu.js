// =========================================================
// „CU COLEGII” · FlashGame, VIU: ce se aude, se mișcă și se simte într-o rundă din cameră, ca la jocul de unul
// singur: intrarea cărții, baloanele intrusului, lumina și vestea întrebării speciale, fitilul, bateria, mascota,
// strigătul cu fanfara și vocea lui, fulgerul, punctele care urcă, sfârșitul rundei. Cele comune amândurora sunt
// în joc-flash-simt.js; HTML-ul îl face joc-camera-flash.js, iar momentele le spune joc-camera.js: pregateste
// (intrarea în cameră), inainte (scena se desenează din nou), dupa (s-a desenat), tic (de cinci ori pe secundă),
// pleaca (gata cu camera).
//
// NIMIC ÎNAINTE DE REZULTAT nu spune dacă un răspuns e bun: pagina nici nu știe. Până la faza „rezultate”, mascota,
// sunetul și culorile sunt aceleași orice s-ar fi ales.
//
// TELEFONUL trăiește runda jucătorului lui: șirul de răspunsuri bune și greșelile la rând se socotesc din runda de
// acum, ca la jocul de unul singur. TABLA trăiește runda clasei: partea celor care au răspuns bine alege tăria.
//
// CEASUL E AL BAZEI: nicio animație nu ține camera pe loc. Tot ce e pornit aici și n-a apucat să se vadă se stinge
// la faza următoare (curata) și la plecare. O fază prinsă din mers (pagina reîncărcată pe rezultat) nu se mai
// sărbătorește: se văd numai starea și cifrele.
//
// SUNETUL: efectele, strigătele și vocile se aud pe fiecare aparat, după butonul „Sunet” al lui. Muzica o cântă
// tabla; pe telefoane se aude numai când camera n-are tablă (doi prieteni): treizeci de telefoane cu aceeași
// muzică, fiecare puțin decalată, ar fi numai gălăgie.
// =========================================================
import { calm, confetti, urcaCifra, arataJos } from "./joc-comun.js";
import { efect, fanfara, muzica, intensitate, pregatesteSunetul } from "./joc-sunet.js";
import { poza, vibreaza } from "./joc-simt.js";
import { lumina, curentMic, instrumente, chipul, greseala, lovitura, laSfarsit } from "./joc-flash-simt.js";
import { plutesc, pocneste } from "./joc-flash-baloane.js";
import { curge } from "./joc-rezervor.js";
import { faMascota } from "./joc-mascota.js";
import { countNoun } from "../../shared/scripts/format.js";

const CHEIE = "camera:runda"; // sessionStorage: runda mea până acum (bateria și șirul rezistă la o reîncărcare)
const BUCURIE = 3400;         // ms: cât ține bucuria mascotei după un răspuns bun (SINGUR, la jocul de unul singur)
const LOC_LIBER = 250;        // ms: cu atât înaintea întrebării următoare, strigătul s-a și stins
const STRIGAT = 3300;         // ms: cât stă cel mult; din cele 5 secunde, restul e pentru explicație și pentru colegii de sub el
const PUTIN = 8000;           // ms: de aici, ceasul e roșu, iar mascota intră în panică

const V = {
  root: null, acum: () => Date.now(), camera: null,
  strigate: null, voce: null, voceCeruta: false,
  mascota: null, locul: "",         // „runda” ori „final”: la final e alta, întreagă, ca la jocul de unul singur
  faza: "",                         // „runda:loc:faza”, ultima desenată
  vazuta: "",                       // „runda:loc”: întrebarea văzută deschisă de pagina asta
  jucata: 0,                        // runda din care s-a văzut ceva pe pagina asta (altfel podiumul nu se sărbătorește)
  pornita: 0,                       // runda al cărei început s-a auzit
  secunda: null, fitil: null,       // ultima secundă bătută; { cheie, k }: unde s-a oprit fitilul la răspunsul meu
  poza: null, inalta: 0,
  canta: false, cantaAici: false,   // muzica pornită; muzica se aude de pe acest aparat
  tablaE: null,                     // camera are tablă? (null: încă nu se știe)
  serbata: "",                      // „runda:loc”: rezultatul deja sărbătorit (după o pauză se vede încă o dată)
  runda: null,                      // { camera, runda, loc: { 1: { r, s } } }: r = b | g | t (fără răspuns) | a (anulată) | ? (nu se știe)
  buneInainte: null,                // tabla: { runda, loc, de: Map(nr → bune) }, pentru întrebările fără „câți au ales”
  ceasuri: new Set(), pregatire: 0,
};

/* Un setTimeout care nu supraviețuiește fazei. */
function peste(fa, ms) {
  const id = setTimeout(() => { V.ceasuri.delete(id); fa(); }, ms);
  V.ceasuri.add(id);
}
function curata() {
  for (const id of V.ceasuri) clearTimeout(id);
  V.ceasuri.clear();
  V.strigate?.stingeStrigatul();
}

// ---------- runda mea până acum ----------

const citeste = () => { try { return JSON.parse(sessionStorage.getItem(CHEIE)) || null; } catch { return null; } };
const tine = () => { try { sessionStorage.setItem(CHEIE, JSON.stringify({ ...V.runda, tabla: V.tablaE })); } catch { /* fără memorie, merge și așa */ } };

/* Camera are tablă? Se vede din lista jucătorilor (gazda joacă ori nu; până la 0167 venea numai în așteptare și la
   podium); gazda de pe telefon știe că nu are. */
function aflaTabla(st) {
  const gazda = (st.jucatori || []).find((j) => j.gazda);
  const e = st.tabla ? true : st.eu?.gazda ? false : gazda ? !gazda.joaca : V.tablaE;
  if (e !== V.tablaE) { V.tablaE = e; tine(); }
}

function noteaza(st, faza) {
  if (V.runda?.camera !== st.camera || V.runda.runda !== st.runda) V.runda = { camera: st.camera, runda: st.runda, loc: {} };
  const r = st.pas?.rezultat, L = V.runda.loc;
  if (faza !== "rezultate" || !r || L[st.loc]) return;
  L[st.loc] = { r: r.anulata ? "a" : r.bun == null ? "t" : r.bun ? "b" : "g", s: !!st.pas.intrebare?.special };
  // Întrebările pe care pagina nu le-a prins: dacă la număr sunt toate bune, sunt; altfel, nu se știe care.
  const lipsa = [];
  let stiute = 0;
  for (let i = 1; i <= st.loc; i++) { if (!L[i]) lipsa.push(i); else if (L[i].r === "b") stiute += 1; }
  const bune = (Number(st.eu?.bune) || 0) - stiute === lipsa.length;
  for (const i of lipsa) L[i] = { r: bune ? "b" : "?", s: false };
  tine();
}

/* Câte bune la rând, ca la jocul de unul singur: o specială greșită (ori o întrebare anulată) nu rupe șirul. */
function sirul(loc) {
  let n = 0;
  for (let i = 1; i <= loc; i++) {
    const x = V.runda.loc[i];
    if (x?.r === "b") n += 1; else if (!(x?.r === "a" || (x?.s && x.r !== "?"))) n = 0;
  }
  return n;
}
/* Câte greșite la rând, cu cea de acum. */
function greselile(loc) {
  let n = 0;
  for (let i = loc; i > 0; i--) {
    const x = V.runda.loc[i];
    if (!x || x.r === "b" || x.r === "?") break;
    if (x.r !== "a" && !x.s) n += 1;
  }
  return n;
}

/** Bateria rundei, pentru randator: o celulă de fiecare întrebare; speciala se face stea când vine. */
export function celulele(st, faza) {
  noteaza(st, faza);
  const L = V.runda.loc, iese = [];
  for (let i = 1; i <= (Number(st.n) || 0); i++) {
    const x = L[i], acum = i === st.loc;
    iese.push({
      stea: x ? x.s : acum && !!st.pas?.intrebare?.special,
      cum: x ? (x.r === "b" ? "ok" : x.r === "g" || x.r === "t" ? "no" : "") : acum ? "acum" : "",
    });
  }
  return iese;
}

// ---------- ceasul ----------

const totul = (st) => (Number(st.pas?.intrebare?.secunde) || 0) * 1000;
const ramase = (st) => Math.max(0, Math.min(totul(st), Date.parse(st.termen) - V.acum()));
const cheia = (st) => `${st.runda}:${st.loc}`;
const aRaspuns = (trimis) => !!trimis && /^(trimite|trimis)$/.test(trimis.stare);

/** Fitilul, pentru randator: cât a mai rămas din el (1–0), dacă s-a oprit (ai răspuns), dacă e pe terminate. */
export function fitilul(st, faza, trimis) {
  const oprit = V.fitil?.cheie === cheia(st);
  if (faza === "rezultate") return { k: oprit ? V.fitil.k : 0, oprit: true, putin: false };
  const tot = totul(st), ms = Number.isFinite(ramase(st)) ? ramase(st) : 0;
  return { k: oprit ? V.fitil.k : tot ? ms / tot : 0, oprit: oprit || aRaspuns(trimis), putin: !oprit && ms < PUTIN };
}

/* De cinci ori pe secundă, cât e întrebarea deschisă: fitilul, bătăile din ultimele cinci secunde, panica mascotei. */
function tic({ st, faza, tabla, trimis }) {
  if (faza !== "intrebare" && faza !== "timp") return;
  const raspuns = !tabla && aRaspuns(trimis), ms = ramase(st), tot = totul(st);
  if (!Number.isFinite(ms) || !tot) return;
  if (!raspuns && V.fitil?.cheie === cheia(st)) V.fitil = null; // „Nu s-a putut trimite”: ceasul merge mai departe
  if (raspuns && V.fitil?.cheie !== cheia(st)) V.fitil = { cheie: cheia(st), k: Number((ms / tot).toFixed(3)) };
  const bara = V.root?.querySelector(".cam-fitil");
  if (bara) {
    const { k, oprit, putin } = fitilul(st, faza, trimis);
    bara.firstElementChild.style.transform = `scaleX(${k})`;
    bara.style.setProperty("--k", k);
    bara.classList.toggle("is-putin", putin);
    bara.classList.toggle("is-oprit", oprit);
  }
  const s = Math.ceil(ms / 1000), m = V.mascota;
  if (!raspuns) {
    if (V.secunda != null && s < V.secunda && s <= 5 && s > 0) { efect("tic"); if (!tabla) vibreaza("tic"); }
    if (ms < PUTIN && ms > 0 && m && m.acum !== "panica") m.stare("panica");
  } else if (m?.acum === "panica") m.stare("atent");
  V.secunda = s;
}

// ---------- mascota ----------

function puneMascota(faza) {
  const loc = V.root?.querySelector(".cam .fls-mascota");
  if (!loc) return; // numărătoarea dintre întrebări: așteaptă, nedesenată
  const care = faza === "podium" ? "final" : "runda";
  if (V.mascota && V.locul === care) return V.mascota.muta(loc);
  V.mascota?.opreste();
  V.mascota = faMascota(loc, "flash");
  V.locul = care;
}
const vorbeste = (dupaMs, text) => peste(() => V.mascota?.spune(text, 3400), dupaMs);

// ---------- întrebarea ----------

function intrebarea({ st, tabla, trimis }) {
  const q = st.pas?.intrebare, card = V.root.querySelector(".cam-card");
  if (!q || !card) return;
  V.vazuta = cheia(st);
  V.secunda = null;
  V.poza = null;
  // Pe un telefon scund, variantele ar rămâne sub ecran: capul (numele, butoanele) iese pe sus, rămân bordul și cartea.
  if (!tabla && card.getBoundingClientRect().bottom > innerHeight) V.root.querySelector(".cam-bord").scrollIntoView({ block: "start", behavior: "instant" });
  if (q.tip === "intrus" && !tabla && !aRaspuns(trimis)) plutesc(card.querySelector(".fls-variante"), `${st.camera}:${cheia(st)}`);
  const m = V.mascota;
  m?.poateDormi(false);
  m?.priveste(card.querySelector(".fls-q"));
  m?.stare(q.special ? "uimit" : "atent", q.special ? 2200 : 0, "atent");
  // „Întrebare specială!”: numai când chiar se deschide. Ceasul e al bazei, deci merge și în timpul strigătului.
  if (q.special && V.strigate && V.acum() - Date.parse(st.deschisa_la) < 2500) {
    const a = V.strigate.alegeStrigatul("anunt");
    fanfara(a, false);
    if (!calm()) V.strigate.striga(a, { langa: card, masa: V.root.querySelector(".cam-masa") });
  }
  // vocea vine, ca la jocul de unul singur, abia după ce se vede prima întrebare
  if (!V.voceCeruta) {
    V.voceCeruta = true;
    import("./joc-voce.js").then((x) => { V.voce = x; if (V.root) x.pregatesteVocile(); }).catch((e) => { V.voceCeruta = false; console.warn("vocea:", e.message); });
  }
}

// ---------- rezultatul ----------

/* Cât mai e până la întrebarea următoare ori până la podium (`urmeaza`, din joc-camera.js): rezultatul, cu tot cu strigăt,
   stă pe ecran și în numărătoare, deci mesajul se poate citi până la capăt. */
const catMaiE = (st) => { const ms = st.urmeaza - V.acum() - LOC_LIBER; return ms > 0 ? ms : Infinity; };
/* Cât poate ține bucuria: ca la jocul de unul singur, dar nu peste clipa în care camera merge mai departe. */
const catAsteapta = (st, strigat) => Math.max(1200, Math.min(catMaiE(st), Math.max(BUCURIE, strigat ? V.strigate.catTine(strigat) + 450 : 0)));

/* Colegii, lângă rezultatul meu: cei care au răspuns corect sar de bucurie, cu confetti din grupul lor, iar cei care au
   greșit se clatină și se lasă o clipă sub nor (joc-camera.css). Vin după strigătul meu, ca să nu se calce. */
function bucuraColegii(card) {
  const g = card.querySelector(".cam-grupuri");
  if (!g) return;
  g.classList.add("e-viu");
  const bine = g.querySelector(".is-bine");
  if (bine) peste(() => { if (bine.isConnected) confetti(bine, { cate: 22 }); }, 1050);
}

function rezultatulMeu({ st }) {
  const r = st.pas?.rezultat, q = st.pas?.intrebare, card = V.root.querySelector(".cam-card"), m = V.mascota;
  if (!r || !card || !st.eu?.joaca) return;
  if (r.anulata || V.vazuta !== cheia(st) || V.serbata === cheia(st)) return void m?.stare("atent");
  V.serbata = cheia(st);
  if (V.inalta && !document.body.classList.contains("joc-incape")) card.style.minHeight = `${V.inalta}px`; // foaia nu sare când se schimbă ce e sub întrebare
  const bun = r.bun === true, expirat = r.bun == null, sir = sirul(st.loc), greseli = greselile(st.loc);
  const pocnit = q.tip === "intrus" && pocneste(card); // balonul intrusului se sparge
  const strigat = V.strigate?.alegeStrigatul(q.special ? (bun ? "special" : "special-gresit") : bun ? "bun" : expirat ? "expirat" : "gresit", sir, greseli);
  if (strigat) fanfara(strigat, bun);
  const asteapta = catAsteapta(st, strigat);
  if (bun) curentMic(sir);
  intensitate(instrumente(sir));
  chipul(m, { bun, special: q.special, sir, greseli, asteapta });
  const jos = card.querySelector(".cam-jos"), urca = jos ? arataJos(jos) : 0;
  if (calm()) return;
  bucuraColegii(card);
  const masa = V.root.querySelector(".cam-masa"), tinta = card.querySelector(bun ? ".opt-correct, .fls-cuvant" : ".opt-wrong, .fls-cuvant") || card;
  if (strigat) V.strigate.striga(strigat, { langa: tinta, masa, sir: bun ? sir : 0, urca, pana: Math.min(STRIGAT, catMaiE(st)) });
  if (!bun) return greseala({ card, masa, expirat, poza: V.poza, pocnit });
  const puncte = V.root.querySelector(".cam-bord__p"), cifra = puncte?.querySelector("b"), total = Number(st.eu.puncte) || 0, plus = Number(r.puncte) || 0;
  if (cifra) cifra.textContent = total - plus; // urcă odată cu scânteile
  lovitura({
    masa, tinta, celula: V.root.querySelectorAll(".fls-baterie i")[st.loc - 1], puncte, plus: `+${plus}`, cine: () => V.mascota, asteapta, ceas: peste,
    perfect: st.loc >= st.n && Object.values(V.runda.loc).every((x) => x.r === "b" || x.s),
    rupe: q.tip === "intrus" && !pocnit,
    laPuncte: () => peste(() => {
      if (!puncte?.isConnected) return;
      const fitil = V.root.querySelector(".cam-fitil");
      const urca = () => { puncte.classList.add("vine"); efect("timp"); urcaCifra(cifra, total, { dela: total - plus, cat: 420 }); };
      curge(fitil?.offsetWidth && V.fitil?.k > 0.03 ? fitil.firstElementChild : card.querySelector(".cam-verdict"), puncte, { lume: "flash", cate: 6 + Math.min(8, Math.round(plus / 20)), laSosire: () => { if (puncte.isConnected) urca(); } });
      fitil?.classList.add("e-golit");
    }, 560),
  });
}

/* Cât din clasă a răspuns bine (0–1), ori null când nu se știe. La întrebările cu variante, baza spune câți au ales
   pe fiecare. La completare nu spune, deci se socotește din clasament cine a mai strâns un răspuns bun: întocmai
   într-o clasă care încape toată în clasament; într-una mai mare se văd numai primii, așa că partea lor nu trece
   de treapta din mijloc. */
function parteaClasei(st) {
  const r = st.pas.rezultat, cati = Math.max(Number(st.activi) || 0, Number(st.raspunsuri) || 0);
  const de = new Map((st.clasament || []).map((j) => [j.nr, Number(j.bune) || 0])), era = V.buneInainte;
  V.buneInainte = { runda: st.runda, loc: st.loc, de };
  if (!cati) return null;
  if (Array.isArray(r.cati) && r.bun_la != null) return Math.min(1, (Number(r.cati[r.bun_la]) || 0) / cati);
  const stiut = st.loc === 1 ? { get: () => 0 } : era?.runda === st.runda && era.loc === st.loc - 1 ? era.de : null;
  if (!stiut) return null;
  let vazuti = 0, bune = 0;
  for (const [nr, b] of de) { const a = stiut.get(nr); if (a == null) continue; vazuti += 1; if (b > a) bune += 1; }
  if (!vazuti) return null;
  if (vazuti >= (Number(st.in_clasament) || 0)) return Math.min(1, bune / cati);
  return Math.min(0.79, bune / vazuti, (Number(st.raspunsuri) || 0) / cati);
}

function rezultatulClasei({ st }) {
  const r = st.pas?.rezultat, q = st.pas?.intrebare, card = V.root.querySelector(".cam-card"), m = V.mascota;
  if (!r || !card) return;
  const parte = r.anulata ? null : parteaClasei(st);
  if (parte == null || V.vazuta !== cheia(st) || V.serbata === cheia(st)) return void m?.stare("atent");
  V.serbata = cheia(st);
  card.classList.add("e-viu"); // numele de sub varianta corectă se bucură, celelalte se clatină (joc-camera.css)
  // de la 80% în sus, treptele cele mai mari; între 50 și 79%, cele din mijloc; sub 50%, o încurajare blândă
  const bun = parte >= 0.5, sir = parte === 1 ? 10 : parte >= 0.8 ? 8 : parte >= 0.65 ? 6 : 4;
  const strigat = V.strigate?.alegeStrigatul(q.special ? (bun ? "special" : "special-gresit") : bun ? "bun" : "gresit", sir, 1);
  if (strigat) fanfara(strigat, bun);
  const asteapta = catAsteapta(st, strigat);
  intensitate(bun ? instrumente(sir) : 1);
  chipul(m, { bun, special: q.special, sir, greseli: 1, asteapta });
  if (calm()) return;
  const masa = V.root.querySelector(".cam-masa"), tinta = card.querySelector(".is-buna, .fls-cuvant") || card;
  if (strigat) V.strigate.striga(strigat, { langa: tinta, masa, sir: 0, pana: Math.min(STRIGAT, catMaiE(st)) });
  if (!bun) return; // clasa nu se clatină: strigătul blând ajunge
  lovitura({ masa, tinta, cine: () => V.mascota, asteapta, ceas: peste, perfect: st.loc >= st.n && parte >= 0.8 });
  if (parte >= 0.8) peste(() => confetti(tinta, { cate: parte === 1 ? 60 : 44 }), 380);
}

// ---------- sfârșitul rundei ----------

/* Treptele podiumului: punctele urcă odată cu treapta, iar fiecare e primită cu confetti (a treia, a doua, prima). */
function urcaTreptele(tabla) {
  [[3, 650, 24], [2, 900, 32], [1, 1150, 60]].forEach(([loc, cand, cate]) => {
    const t = V.root.querySelector(`.cam-treapta--${loc}`), p = t?.querySelector(".cam-treapta__p");
    if (!t) return;
    const pana = parseInt(p.textContent, 10) || 0;
    if (!calm()) urcaCifra(p, pana, { cat: cand + 250, laPas: (v) => { p.textContent = countNoun(v, "punct", "puncte"); } });
    if (tabla) peste(() => confetti(t.querySelector(".cam-treapta__om"), { cate }), cand);
  });
}

/* Tabelul tuturor: rândurile vin unul după altul, iar al meu se aprinde. */
function vinRandurile() {
  const t = V.root.querySelector('[data-parte="scoruri"]');
  t?.classList.add("e-viu");
  peste(() => t?.classList.remove("e-viu"), 4200); // o listă redesenată mai târziu nu mai intră o dată
}

function sfarsitulMeu({ st, din }) {
  vinRandurile();
  const scor = V.root.querySelector(".fls-scor"), m = V.mascota;
  if (!scor || !(din > 0)) return urcaTreptele(false);
  const bune = Number(st.eu?.bune) || 0, p = Math.round((100 * bune) / din);
  const treapta = p >= 100 ? 7 : p >= 90 ? 6 : p >= 80 ? 5 : p >= 70 ? 4 : p >= 60 ? 3 : p >= 50 ? 2 : 1;
  if (m) { m.trepte(treapta, p >= 50 ? 0 : 1); laSfarsit(m, p, vorbeste); }
  efect(p >= 50 ? "fanfara" : "pierdut");
  urcaCifra(scor.querySelector(".fls-scor__n"), bune, { laPas: (v) => scor.style.setProperty("--p", (100 * v) / din) });
  if (treapta >= 5) confetti(scor, { cate: [28, 36, 44][treapta - 5] });
  const treaptaMea = (st.clasament || []).slice(0, 3).findIndex((j) => j.nr === st.eu?.nr) + 1; // la egalitate, locul nu spune treapta
  if (treaptaMea) peste(() => confetti(V.root.querySelector(`.cam-treapta--${treaptaMea}`) || scor), 1150);
  urcaTreptele(false);
}

function sfarsitulClasei({ st }) {
  const m = V.mascota;
  vinRandurile();
  if (!(st.clasament || []).length) return;
  if (m) { m.trepte(7, 0); laSfarsit(m, 100, vorbeste); }
  efect("fanfara");
  urcaTreptele(true);
  peste(() => confetti(V.root.querySelector(".cam-podium__t"), { cate: 60 }), 1900);
}

// ---------- ce cheamă joc-camera.js ----------

function muzicaCamerei(faza) {
  const da = V.cantaAici && /^(numaratoare|intrebare|timp|rezultate)$/.test(faza);
  if (da === V.canta) return;
  V.canta = da;
  muzica(da ? "flash" : null);
}

export const viu = {
  /** Intrarea în cameră. `acum`: ceasul bazei, în ms. */
  pregateste(root, st, { acum }) {
    Object.assign(V, { root, acum, camera: st.camera, faza: "", vazuta: "", jucata: 0, pornita: 0, secunda: null, fitil: null, poza: null, canta: false, cantaAici: false, tablaE: null, serbata: "", runda: null, buneInainte: null });
    const t = citeste();
    if (t?.camera === st.camera) { V.runda = { camera: t.camera, runda: t.runda, loc: t.loc || {} }; V.tablaE = t.tabla ?? null; }
    aflaTabla(st);
    pregatesteSunetul("flash", { cuMuzica: !!st.tabla || V.tablaE === false });
    import("./joc-strigate.js").then((m) => { V.strigate = m; }).catch((e) => console.warn("strigătele:", e.message));
    // Mascota se face din sala de așteptare, în afara paginii: altfel prima întrebare s-ar deschide cu o clipă mai târziu.
    clearTimeout(V.pregatire); // nu prin `peste`: nu e a unei faze
    V.pregatire = setTimeout(() => { if (V.root && !V.mascota) { V.mascota = faMascota(document.createElement("div"), "flash"); V.locul = "runda"; } }, 400);
  },

  /** Muzica se aude de pe acest aparat? (false: în cameră e o tablă, care o cântă) */
  areMuzica: () => V.tablaE !== true || V.cantaAici,

  /** Scena veche încă se vede: varianta aleasă, așa cum arată acum, se va sparge dacă a fost greșită. */
  inainte() {
    const card = V.root?.querySelector(".cam--telefon .cam-card"), aleasa = card?.querySelector(".fls-opt.opt-picked");
    V.inalta = card?.offsetHeight || 0;
    if (!aleasa) return;
    V.poza = poza(aleasa);
    V.poza?.removeAttribute("data-cam");
  },

  /** S-a desenat. `noua`: scena e alta (nu numai părțile ei). `din`: din câte se socotesc cele bune, la podium. `pauza`:
   *  gazda a pus pauză pe rezultat: el rămâne pe ecran, dar muzica tace, ca să se poată vorbi. */
  dupa({ st, faza, tabla, trimis, din, noua, pauza = false }) {
    aflaTabla(st);
    V.cantaAici = tabla || V.tablaE === false;
    noteaza(st, faza);
    const inainte = V.faza, acum = faza === "asteapta" || faza === "podium" ? `${st.runda}::${faza}` : `${cheia(st)}:${faza}`;
    const alta = acum !== inainte;
    if (alta) {
      V.faza = acum;
      if (faza !== "timp") curata();
      // Runda pornește: același sunet ca la apăsarea pe „Joacă”, dar pe toate ecranele deodată.
      if (faza === "numaratoare" && st.loc === 1 && V.pornita !== st.runda) {
        V.pornita = st.runda;
        if (inainte) efect("pornit");
        intensitate(1);
      }
    }
    muzicaCamerei(pauza ? "pauza" : faza);
    lumina(/^(intrebare|timp|rezultate)$/.test(faza) && !!st.pas?.intrebare?.special);
    if (alta || noua) puneMascota(faza);
    if (alta) {
      const ce = { st, faza, tabla, trimis, din }, vazuta = V.jucata === st.runda;
      if (faza === "intrebare") intrebarea(ce);
      else if (faza === "rezultate") { if (tabla) rezultatulClasei(ce); else rezultatulMeu(ce); }
      else if (faza === "podium" && vazuta) { if (tabla) sfarsitulClasei(ce); else sfarsitulMeu(ce); }
      else if (faza === "podium") V.mascota?.stare("bine");
      if (/^(numaratoare|intrebare|timp|rezultate)$/.test(faza)) V.jucata = st.runda;
      if (faza === "asteapta" || faza === "podium") V.poza = null;
    }
    tic({ st, faza, tabla, trimis });
  },

  tic,

  /** Un coleg a răspuns (nu se știe cum): mascota se uită la anunț, iar un sunet scurt urcă odată cu câți au răspuns.
   *  Într-o clasă întreagă sună numai tabla: treizeci de telefoane ar țârâi la fiecare răspuns. */
  coleg({ tabla, cati, din, mic, chip }) {
    if (tabla || mic) efect("coleg", Math.round((12 * cati) / Math.max(1, din)));
    if (chip && V.mascota && V.mascota.acum !== "panica") V.mascota.priveste(chip);
  },

  /** Gata cu camera (ori cu ecranul ei): nimic nu mai cântă, nu mai mișcă și nu mai așteaptă. */
  pleaca() {
    if (!V.root) return;
    curata();
    clearTimeout(V.pregatire);
    plutesc(null);
    V.voce?.opresteVocile();
    V.voceCeruta = false;
    muzica(null);
    lumina(false);
    V.mascota?.opreste();
    Object.assign(V, { root: null, mascota: null, locul: "", faza: "", poza: null, canta: false });
  },
};
