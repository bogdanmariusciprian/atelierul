// =========================================================
// TABLA DE REDACTARE: o lucrare deschisă, care se salvează singură.
//
// La oră scriu deodată profesorul și elevul, în aceeași lucrare. Ca niciunul să
// nu șteargă ce a scris celălalt, pagina nu trimite „lucrarea mea”, ci PAȘII
// făcuți (scrie aici, adaugă un câmp, încuie; vezi `aplica` din
// tabla-redactare-trepte.js), puși peste lucrarea din bază:
//   - `baza`: lucrarea cum o știe baza, cu numărul ei (`rev`);
//   - `pasi`: ce am făcut aici și n-a ajuns încă în bază;
//   - ce se vede = baza + pașii.
// Trimiterea (`redactare_scrie`, 0121) pune lucrarea doar dacă baza n-a mers mai
// departe între timp; altfel întoarce lucrarea de acum, peste care pașii se pun
// din nou, și se mai încearcă. O singură trimitere pe drum; literele se strâng
// 300 ms, dar cine scrie fără pauză trimite tot cel târziu la o secundă (ca
// celălalt să vadă textul venind, nu abia la prima pauză). Fără net, pașii așteaptă (și în browser, în contul omului: o pagină
// închisă îi trimite la următoarea deschidere) și pleacă singuri când revine.
// =========================================================
import { scrieLucrarea } from "../../shared/scripts/redactare-repo.js";
import { iaLocal, punLocal, stergLocal } from "../../shared/scripts/session.js";
import { aplica, copie, deTrimis, normalizeaza } from "./tabla-redactare-trepte.js";

const CHEIE = (id) => `redactare:pasi:${id}`;
const ASTEAPTA = 300;
const CEL_MULT = 1000;   // literele de la rând nu amână trimiterea mai mult de atât

/**
 * O lucrare vie.
 * @param {object} rand rândul din bază ({ id, user_id, title, data, updated_at })
 * @param {{ laSchimbare: (l)=>void, laSalvare: (s)=>void }} ev
 *   `laSalvare({ fel: "ok" | "merge" | "net" | "inchis", la })`
 */
export function lucrareVie(rand, { laSchimbare = () => {}, laSalvare = () => {} } = {}) {
  let baza = normalizeaza(rand);
  if (!baza) throw new Error("lucrarea nu se poate citi");
  const id = baza.id;
  let pasi = Array.isArray(iaLocal(CHEIE(id))) ? iaLocal(CHEIE(id)) : [];
  let inZbor = 0;            // câți dintre primii pași sunt acum pe drum
  let ceas = null, ceasNet = null, pauza = 1000;
  let deLa = 0;              // de când așteaptă trimiterea programată acum
  let vazuta = null;
  let oprita = false;
  let salvare = { fel: pasi.length ? "merge" : "ok", la: Date.now() };

  const refa = () => {
    const l = copie(baza);
    for (const p of pasi) aplica(l, p);
    vazuta = l;
  };
  refa();
  const spune = (fel) => {
    salvare = { fel, la: fel === "ok" ? Date.now() : salvare.la };
    laSalvare(salvare);
  };
  const tine = () => { if (pasi.length) punLocal(CHEIE(id), pasi); else stergLocal(CHEIE(id)); };

  function programeaza(ms = ASTEAPTA) {
    if (oprita) return;
    const acum = Date.now();
    if (!ceas) deLa = acum;
    const pana = Math.min(acum + ms, deLa + CEL_MULT);
    clearTimeout(ceas);
    ceas = setTimeout(() => { ceas = null; trimite(); }, Math.max(0, pana - acum));
  }

  async function trimite() {
    if (oprita || inZbor || !pasi.length) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) { spune("net"); return; }
    inZbor = pasi.length;
    const de = baza.rev;
    const noua = copie(baza);
    for (const p of pasi.slice(0, inZbor)) aplica(noua, p);
    spune("merge");
    const r = await scrieLucrarea(id, de, deTrimis(noua));
    const trimisi = inZbor;
    inZbor = 0;
    if (oprita) return;
    if (r.stare === "gata") {
      pauza = 1000;
      // între timp poate a venit din bază o lucrare și mai nouă (a celuilalt, scrisă peste a noastră)
      if (!(baza.rev >= r.rev)) baza = Object.assign(noua, { rev: r.rev });
      pasi = pasi.slice(trimisi);
      tine();
      refa();
      laSchimbare(vazuta);
      if (pasi.length) programeaza(0); else spune("ok");
      return;
    }
    if (r.stare === "conflict") {
      const b = normalizeaza({ id, user_id: baza.user_id, updated_at: baza.updated_at, data: r.data });
      if (b) { baza = Object.assign(b, { rev: Number(r.rev) || 0 }); refa(); laSchimbare(vazuta); }
      programeaza(0);
      return;
    }
    if (r.stare === "net") {
      spune("net");
      clearTimeout(ceasNet);
      ceasNet = setTimeout(trimite, pauza);
      pauza = Math.min(15000, pauza * 2);
      return;
    }
    // „inchis”, „lipsa”, „gresit”: nu mai are rost să încercăm (lucrarea s-a șters ori nu mai e a noastră)
    console.warn("tabla-redactare: lucrarea nu s-a salvat:", r.stare);
    spune("inchis");
  }

  const peNet = () => { if (pasi.length) programeaza(0); };
  addEventListener("online", peNet);

  if (pasi.length) programeaza(0);

  return {
    id,
    get l() { return vazuta; },
    get baza() { return baza; },
    get salvare() { return salvare; },
    /** Încă e ceva de trimis? */
    get inAsteptare() { return pasi.length > 0 || inZbor > 0; },
    /** Un pas nou, făcut aici. Literele de la rând, în același enunț, se strâng într-un singur pas. */
    fa(pas) {
      if (oprita) return false;
      const proba = copie(vazuta);
      if (!aplica(proba, pas)) return false;
      const u = pasi[pasi.length - 1];
      if (pas.f === "scrie" && u && pasi.length > inZbor && u.f === "scrie" && u.n === pas.n && u.id === pas.id) pasi[pasi.length - 1] = pas;
      else pasi.push(pas);
      vazuta = proba;
      tine();
      spune(typeof navigator !== "undefined" && navigator.onLine === false ? "net" : "merge");
      programeaza();
      laSchimbare(vazuta);
      return true;
    },
    /** Lucrarea din bază s-a schimbat (Realtime): se ia doar dacă e mai nouă decât cea știută. */
    primeste(r) {
      if (oprita) return;
      const b = normalizeaza(r);
      if (!b) return;
      const rev = Number.isInteger(r?.data?.rev) ? r.data.rev : 0;
      if (rev <= baza.rev) return;
      baza = Object.assign(b, { rev });
      refa();
      laSchimbare(vazuta);
    },
    /** Lucrarea de acum din bază, pusă cu totul altfel (de exemplu, „Închidere fără salvare”): pașii de aici se aruncă. */
    uita() {
      pasi = [];
      tine();
      refa();
    },
    /** Trimite acum ce a rămas; se rezolvă când nu mai e nimic pe drum (ori după `ms`). */
    async gata(ms = 6000) {
      clearTimeout(ceas);
      ceas = null;
      const pana = Date.now() + ms;
      while ((pasi.length || inZbor) && Date.now() < pana && !oprita && salvare.fel !== "inchis") {
        if (!inZbor) await trimite();
        else await new Promise((res) => setTimeout(res, 80));
        if (salvare.fel === "net") break;
      }
      return !pasi.length && !inZbor;
    },
    opreste() {
      oprita = true;
      clearTimeout(ceas);
      ceas = null;
      clearTimeout(ceasNet);
      removeEventListener("online", peNet);
    },
  };
}
