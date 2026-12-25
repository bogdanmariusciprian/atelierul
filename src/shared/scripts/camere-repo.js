// =========================================================
// Camerele „Cu colegii” (migrările 0156, 0157): drumul spre bază. Ecranele: joc-camera.js.
//
// Gazda face o cameră și primește un cod din 5 cifre; colegii intră din cont, scriind codul. Baza ține
// tot: ceasul, întrebările, răspunsurile, punctele. Pagina primește numai ce se vede: niciun id de
// întrebare și niciun răspuns corect înainte să se închidă întrebarea pentru toți. Nici n-are cum să le
// ceară: funcțiile de aici nu le întorc.
//
// ERORILE. Cele obișnuite vin ca răspuns: { ok:false, motiv } ori { primit:false, motiv }. Cele neașteptate
// vin ca excepții cu mesajul „camera:<cheie>” (cont, nu_esti, nu_poti, setari, joc, comanda, fara_cod): cheiaErorii()
// le scoate cheia, iar ePierduta() spune dacă o cerere doar s-a pierdut pe drum (atunci se mai încearcă).
//
// FAZA 1: pagina întreabă la interval (secțiunea 6 din proiect). Ajutoarele de la sfârșit țin ceasul
// bazei, spun când se cere din nou starea și trimit un răspuns cu reîncercări. Soneria vine în faza 3.
// =========================================================
import { supabase } from "./supabase-client.js";

const TIMP = 8000; // pe un Wi-Fi slab, o cerere care nu vine în 8 secunde se socotește pierdută

async function cheama(fn, args) {
  const ctrl = new AbortController();
  const ceas = setTimeout(() => ctrl.abort(), TIMP);
  try {
    const { data, error, status } = await supabase.rpc(fn, args).abortSignal(ctrl.signal);
    if (error) {
      error.status ??= status; // 0 = n-a ajuns ori n-a venit nimic (ePierduta)
      throw error;
    }
    return data;
  } finally { clearTimeout(ceas); }
}

/** Fă o cameră. `setari` (5.1): FlashGame { tema, secunde: 20 | 30 | 45, minus, pas: "singur" | "gazda" },
 *  VerbGame { tema, nivel: 1 … 4, cate: 10 | 20, secunde: 10 | 15 | 20, minus, pas }; ce lipsește ia valoarea
 *  obișnuită. `joaca`: joci și tu de pe acest aparat (altfel ești tabla). `noua`: închide camera ta deschisă.
 *  → { ok:true, camera, cod, joc, setari, nr:1 } | { ok:false, motiv:"are", camera, cod, joc, faza } |
 *    { ok:false, motiv:"prea_multe" } */
export const creeazaCamera = (joc, setari = {}, { joaca = true, noua = false } = {}) =>
  cheama("camera_creeaza", { p_joc: joc, p_setari: setari, p_joaca: joaca, p_noua: noua });

/** Intră cu un cod. → { ok:true, camera, nr, joc } | { ok:false, motiv } (forma, nu_e + ramase,
 *  asteapta + secunde, inchisa, incuiata, scos, plina). Numai „nu_e” se socotește greșeală. */
export const intraCuCodul = (cod) => cheama("camera_intra", { p_cod: String(cod ?? "") });

/** Ce e acum în cameră (5.3). `stiu`: versiunea pe care o ai; dacă e aceeași, vine doar
 *  { membru, v, acum, raspunsuri, activi }. 0 = starea întreagă. { membru:false[, scos:true] } = nu mai ești în ea. */
export const stareaCamerei = (camera, stiu = 0) => cheama("camera_stare", { p_camera: camera, p_stiu: stiu });

/** Un răspuns: `ales` = poziția apăsată pe ecranul tău (0 … 3) ori cuvântul scris (completare).
 *  → { primit:true, ales, toti } | { primit:false, motiv } (nu_joci, tarziu, pauza, devreme, gol, deja + ales).
 *  Nu spune niciodată dacă e bun. Cu reîncercări: trimiteRaspunsul, mai jos. */
export const raspundeInCamera = (camera, loc, ales) =>
  cheama("camera_raspunde", { p_camera: camera, p_loc: loc, p_ales: String(ales ?? "") });

/** O comandă (5.5): plec, porneste, arata, mai_departe, pauza, continua, incuie, descuie, scoate / primeste
 *  ({ nr }), setari ({ setari?, joaca? }), joc ({ joc, setari? }), iar, termina, inchide.
 *  → { ok:true } | { ok:false, motiv } (faza, gol, fara_intrebari, joci, nu, inchisa). După ea se cere starea. */
export const comandaCamerei = (camera, ce, cu = {}) => cheama("camera_comanda", { p_camera: camera, p_ce: ce, p_cu: cu });

/** La podium: { ok:true, joc, runda, pasi: [pas …] }, fiecare cu răspunsul tău și rezultatul; altfel { ok:false, motiv:"faza" }. */
export const recapitularea = (camera) => cheama("camera_recapitulare", { p_camera: camera });

/** „Semnalează o greșeală” la o întrebare deja judecată. false = motiv gol, întrebare nejudecată ori prea multe. */
export const semnaleazaInCamera = (camera, loc, motiv) =>
  cheama("camera_semnaleaza", { p_camera: camera, p_loc: loc, p_motiv: motiv });

/** Rundele cu colegii, terminate, cele mai noi întâi. `elev`: id-ul contului; fără el, ale tuturor (numai profesorul le
 *  primește; elevul, tot numai pe ale lui). Fiecare rând e un jucător dintr-o rundă. null = n-a mers. */
export async function rundeleCuColegii(elev = null) {
  const toate = [];
  for (let de = 0; ; de += 1000) { // un rând = un jucător: o clasă trece repede de cât dă baza deodată
    let q = supabase.from("camere_rezultate").select("camera, runda, user_id, joc, setari, nume, locul, jucatori, puncte, bune, intrebari, la");
    if (elev) q = q.eq("user_id", elev);
    const { data, error } = await q.order("la", { ascending: false }).order("camera").order("runda").order("locul").order("user_id").range(de, de + 999);
    if (error) { console.warn("rundeleCuColegii:", error.message); return null; }
    toate.push(...(data || []).map((r) => ({
      id: `${r.camera}:${r.runda}`, camera: r.camera, runda: r.runda, elev: r.user_id, nume: r.nume || "", joc: r.joc,
      tema: r.setari?.tema || null, ceas: r.setari?.secunde ?? null, locul: r.locul, jucatori: r.jucatori,
      puncte: r.puncte, corecte: r.bune, total: r.intrebari, cand: Date.parse(r.la),
    })));
    if ((data || []).length < 1000) return toate;
  }
}

/** Soneria (faza 3: postgres_changes pe camere_semnal). Până atunci nu sună: pagina întreabă la interval. */
export function ascultaCamera(_camera, _laSemnal) {
  return { vie: false, opreste() {} };
}

// ---------- erorile ----------

/** Cheia unei erori a camerei: „camera:nu_esti” → "nu_esti". Fără sesiune (rolul anon n-are voie la
 *  funcțiile camerelor) e tot "cont". Altă eroare → null. */
export function cheiaErorii(e) {
  const mesaj = String(e?.message ?? "");
  const m = /^camera:([a-z_]+)$/.exec(mesaj);
  if (m) return m[1];
  return e?.code === "42501" && /^permission denied for function camera_/.test(mesaj) ? "cont" : null;
}

/** Cererea s-a pierdut pe drum (fără internet, 8 secunde fără răspuns, serverul căzut ori sesiunea de
 *  reîmprospătat)? Atunci se mai încearcă. Altfel e un răspuns adevărat al bazei. */
export function ePierduta(e) {
  if (!e || cheiaErorii(e)) return false;
  const s = Number(e.status) || 0;
  return s === 0 || s === 408 || s === 429 || s >= 500 || (s === 401 && /jwt/i.test(String(e.message ?? "")));
}

// ---------- ceasul bazei (6.2) ----------

/** Ceasul bazei, potrivit din drumurile cererilor: ultimele 5 mostre de `acum − (t0 + t1) / 2`, fără drumurile
 *  mai lungi de 3 s, și mediana lor. `ceas.acum()`: ce oră e acum în bază, în milisecunde. Numărătorile, cercul
 *  timpului și arătarea întrebării merg după el, nu după ceasul telefonului. */
export function ceasulBazei() {
  let mostre = [];
  let decalaj = 0;
  return {
    potriveste(acum, t0, t1) {
      const b = Date.parse(acum ?? "");
      if (!Number.isFinite(b) || !(t1 >= t0) || t1 - t0 > 3000) return;
      mostre = [...mostre.slice(-4), b - (t0 + t1) / 2];
      const s = [...mostre].sort((x, y) => x - y);
      decalaj = s[Math.floor(s.length / 2)];
    },
    acum: () => Date.now() + decalaj,
    get decalaj() { return decalaj; },
  };
}

/** stareaCamerei, cu ceasul potrivit din drumul ei. */
export async function stareaCuCeasul(camera, stiu, ceas) {
  const t0 = Date.now();
  const st = await stareaCamerei(camera, stiu);
  ceas?.potriveste(st?.acum, t0, Date.now());
  return st;
}

// ---------- când se cere starea (6.3, fără sonerie) ----------

/** Cât se așteaptă între două cereri, după faza camerei. Pe rezultat, în numărătoare și în pauză, la 1 s: „Pauză” trebuie
 *  să oprească toate ecranele repede, iar „Continuă” pornește oricând o numărătoare de cel mult 3 s, și întrebarea
 *  trebuie să ajungă înaintea deschiderii și pe o rețea lentă (cereri scurte). */
export const FUNDAL = { asteapta: 2000, numaratoare: 1000, intrebare: 3000, rezultate: 1000, pauza: 1000, podium: 4000 };
/** După 1, 2, 3, 4 ori mai multe cereri pierdute la rând. */
export const REINCERCARI = [1000, 2000, 5000, 10000];

/** Când se cere din nou starea și dacă trebuie întreagă (`plin`: p_stiu = 0). `st`: ultima stare întreagă;
 *  `acum`: ceasul bazei, în ms; `greseli`: cereri pierdute la rând; `sonerie`: e vie soneria (intervalele se
 *  triplează); `plinLa`: când a venit ultima stare întreagă (gazda în așteptare o cere o dată la 10 s, pentru
 *  semnul „activ” de lângă nume); `raspuns`: pagina a trimis deja răspunsul la întrebarea de acum (baza îl
 *  spune numai în starea întreagă, ca `pas.ales`); `intamplare`: 0 … 1, ca 30 de telefoane să nu bată în
 *  aceeași milisecundă.
 *  Deschiderea întrebării nu scrie nimic, deci nu schimbă versiunea: o stare venită în numărătoare, cu
 *  întrebarea în ea, rămâne cea ținută cât e întrebarea deschisă (cererile de după primesc răspunsul scurt).
 *  De la deschisa_la încolo, după ceasul bazei, ea se socotește deci „intrebare” (la 3 s; la 1,5 s după
 *  răspuns ori într-o cameră cu cel mult opt jucători, unde „a răspuns!” trebuie să vină repede; gazda, tabla
 *  și, într-o cameră mică, cine a răspuns deja, la 1 s: din cele 5 secunde de rezultat să se piardă cât mai puțin), nu „numaratoare”.
 *  Momentele știute au întâietate: deschisa_la − 2,5 s (aduce întrebarea), termen + 1,2 s (o închide și o
 *  judecă), urmatoarea_la + 0,15 s. Dacă cererea de la termen + 1,2 s a ajuns totuși prea devreme (ceasul
 *  potrivit din drumuri lungi), întrebarea nejudecată se cere din nou la 1 s, nu la 3 s, până vine rezultatul.
 *  → { peste (ms, cel puțin 150), plin } */
export function urmatoareaCerere(st, { acum = Date.now(), greseli = 0, sonerie = false, plinLa = 0, raspuns = false, intamplare = Math.random } = {}) {
  const la = (iso) => (iso ? Date.parse(iso) : NaN);
  let faza = st?.faza;
  if (faza === "numaratoare" && st?.pas && acum >= la(st.deschisa_la)) faza = "intrebare";
  const gazda = !!(st?.tabla || st?.eu?.gazda);
  let peste = greseli ? REINCERCARI[Math.min(greseli, 4) - 1] : FUNDAL[faza] ?? 3000;
  if (!greseli && faza === "intrebare") {
    const putini = Number(st.activi) > 0 && Number(st.activi) <= 8;
    const am = raspuns || st.pas?.ales != null;
    peste = gazda || (am && putini) ? 1000 : am || putini ? 1500 : 3000;
    if (acum > la(st.termen) + 1200) peste = Math.min(peste, 1000);
  }
  if (!greseli && sonerie) peste *= 3;
  // Cât n-a venit întrebarea (numărătoarea fără `pas`), starea se cere întreagă: versiunea nu se schimbă la deschidere.
  let plin = ["numaratoare", "intrebare"].includes(faza) && !st?.pas;
  for (const [m, cuTot] of [[la(st?.deschisa_la) - 2500, true], [la(st?.termen) + 1200, false], [la(st?.urmatoarea_la) + 150, false]]) {
    if (m > acum && m - acum < peste) { peste = m - acum + intamplare() * 400; plin ||= cuTot; }
  }
  if (faza === "asteapta" && gazda && acum + peste - plinLa >= 10000) plin = true;
  return { peste: Math.max(150, Math.round(peste)), plin };
}

// ---------- răspunsul de pe telefon (6.4) ----------

/** Trimite un răspuns de cel mult 4 ori: încă o dată după 0,4, 0,8 și 1,2 s, cât mai e timp (până la `termen`
 *  + 1 s, după ceasul bazei: `acum`). Întoarce:
 *   { primit:true, ales, toti[, deja] }  a ajuns; și când un drum dinainte ajunsese, dar răspunsul lui s-a
 *                                        pierdut („deja”): `ales` e atunci cel ținut minte de bază;
 *   { primit:false, motiv }              baza l-a refuzat (tarziu, pauza, gol, nu_joci; devreme, după 4 încercări);
 *   null                                 nu s-a putut trimite: „Nu s-a putut trimite. Încearcă din nou.”
 *  Excepțiile camerei („camera:cont”, „camera:nu_esti”) trec mai departe. */
export async function trimiteRaspunsul(camera, loc, ales, { termen = null, acum = () => Date.now() } = {}) {
  const pana = termen ? Date.parse(termen) + 1000 : Infinity;
  let refuz = null;
  for (const [i, pauza] of [0, 400, 800, 1200].entries()) {
    if (pauza) await new Promise((r) => setTimeout(r, pauza));
    if (i && acum() > pana) break;
    try {
      const r = await raspundeInCamera(camera, loc, ales);
      if (r?.primit) return { primit: true, ales: r.ales ?? String(ales), toti: !!r.toti };
      if (r?.motiv === "deja") return { primit: true, ales: r.ales ?? String(ales), toti: false, deja: true };
      refuz = { primit: false, motiv: r?.motiv ?? "gol" };
      if (refuz.motiv !== "devreme") return refuz; // „devreme”: ceasul telefonului a luat-o puțin înainte
    } catch (e) {
      if (!ePierduta(e)) throw e;
    }
  }
  return refuz;
}
