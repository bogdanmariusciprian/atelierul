// =========================================================
// Biletele de pe Acasă („Știai că…” și citatul din colțul bannerului):
// ce e acum pe ele (din bază, la fel pentru toți) și butoanele de sub ele.
//
//   · oricine votează: 👍 / 👎, un vot pe bilet (al doilea clic îl retrage,
//     clicul pe celălalt îl schimbă). Cine e în cont votează cu contul; cine nu,
//     cu browserul: un semn întâmplător, ținut minte în el (migrarea 0132).
//     Votul dat fără cont trece pe cont la primul vot dat din cont în același
//     browser, ca să nu se numere de două ori;
//   · câte 👍 și câte 👎 are biletul vede DOAR profesorul: mereu, chiar și 0, lângă
//     simboluri, iar cu mausul pe ele, câte sunt cu cont și câte fără. Ceilalți își
//     văd doar votul lor. Profesorul nu votează, deci nici nu se numără;
//   · profesorul: 👍 îl păstrează, 👎 îl scoate din bază și pune pe loc altul
//     (cu „Anulează” câteva secunde), ↻ trece la următorul;
//   · tot doar profesorul vede când a mai stat biletul pe Acasă (migrarea 0135):
//     pe „Știai că…”, un rând mic sub sursă: „prima apariție”, data și ora celei
//     de dinainte ori „Apariții 3 · 12 dec., 19:00”; pe colțul cu citatul, un ceas
//     cu numărul lor. Cu mausul deasupra, toate, cu data și ora.
// Programul (cine stă pe bilet în fiecare tură) se ține în bază: migrarea 0129.
// =========================================================
import { supabase } from "../../shared/scripts/supabase-client.js";
import { isAdmin, isLoggedIn, CURRENT_USER } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";

// pe fiecare cont, ca votul meu să nu se vadă la altcineva care intră pe același calculator
const cine = () => CURRENT_USER.authId || (isLoggedIn() ? "cont" : "oaspete");
const CHEIE = (tip) => `bilet-acum:${tip}:${cine()}`;

/* Semnul browserului, cu care votează cine nu e în cont: un id întâmplător, făcut
   la primul vot și ținut minte. E al browserului, nu al vreunui cont, așa că nu
   are „::cont” la coadă și rămâne când se schimbă contul (vezi session.js).
   Cu localStorage oprit ori plin, ține cât stă pagina deschisă. */
const CHEIA_SEMNULUI = "atelier:oaspete";
const E_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let semnul = null;

function uuidNou() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // pagină deschisă fără https (acolo randomUUID lipsește): aceeași formă, versiunea 4
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Semnul browserului; cu `faDacaLipseste`, îl face acum (la primul vot fără cont). */
function semnulBrowserului(faDacaLipseste = false) {
  if (!semnul) {
    try { semnul = localStorage.getItem(CHEIA_SEMNULUI); } catch { /* oprit */ }
    if (semnul && !E_UUID.test(semnul)) semnul = null;
  }
  if (!semnul && faDacaLipseste) {
    semnul = uuidNou();
    try { localStorage.setItem(CHEIA_SEMNULUI, semnul); } catch { /* plin ori oprit */ }
  }
  return semnul;
}

/** Argumentele pentru bază, cu semnul browserului când există. */
function cuSemn(args, faDacaLipseste = false) {
  const s = semnulBrowserului(faDacaLipseste);
  return s ? { ...args, p_oaspete: s } : args;
}

/** Biletul ținut minte de la ultima deschidere, dacă încă e cel de acum. */
export function dinCache(tip) {
  try {
    const c = JSON.parse(localStorage.getItem(CHEIE(tip)) || "null");
    if (c && c.id && Date.parse(c.schimba_la) > Date.now()) return c;
  } catch { /* stricat ori oprit */ }
  return null;
}
function tine(tip, d) {
  try { if (d && d.id) localStorage.setItem(CHEIE(tip), JSON.stringify(d)); } catch { /* plin ori oprit */ }
}

/** Ce e acum pe bilet, din bază (cu votul meu: al contului ori al browserului). */
export async function biletAcum(tip) {
  const { data, error } = await supabase.rpc("bilet_acum", cuSemn({ p_tip: tip }));
  if (error || !data || !data.id) throw error || new Error("Biletul n-a venit.");
  tine(tip, data);
  return data;
}

/** La ora de schimbare (și când pagina revine în față după ea) cere biletul nou. */
export function urmaresteSchimbarea(tip, iaData, aplica) {
  let t = null;
  const programeaza = () => {
    clearTimeout(t);
    const d = iaData();
    const ms = d ? Date.parse(d.schimba_la) - Date.now() + 1500 : 5 * 60 * 1000;
    t = setTimeout(verifica, Math.max(5000, Math.min(ms, 2 ** 31 - 1)));
  };
  const verifica = async () => {
    const d = iaData();
    if (!d || Date.parse(d.schimba_la) <= Date.now()) {
      try { aplica(await biletAcum(tip)); } catch { /* rămâne cel de acum */ }
    }
    programeaza();
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") verifica(); });
  // contul s-a schimbat (intrare, ieșire, alt cont): alt vot al meu, poate alte butoane.
  // (evenimentul vine și la pornire ori la reîmprospătarea cheii: atunci nu se cere nimic)
  let contul = cine();
  window.addEventListener("atelier:role", () => {
    if (cine() === contul) return;
    contul = cine();
    biletAcum(tip).then(aplica).catch(() => {});
  });
  programeaza();
}

/* iconițe subțiri, în culoarea textului din jur */
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const ICO = {
  sus: svg('<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>'),
  jos: svg('<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>'),
  urm: svg('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>'),
  // cu mărimea scrisă în el: cât browserul mai ține stiai-ca.css de dinainte, nu iese uriaș
  ceas: '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---- aparițiile pe site (doar profesorului): când a mai stat biletul pe Acasă ----
   Baza le trimite ca [{la, pana, acum}], de la cea mai veche la cea de acum; `pana` e
   ora la care profesorul a trecut la altul (↻, ori „Anulează” după 👎) înainte de capătul turei. */
const FUS = "Europe/Bucharest";                 // ora României, ca turele
const CU_ANUL = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: FUS });
const FARA_AN = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: FUS });
const ANUL = new Intl.DateTimeFormat("ro-RO", { year: "numeric", timeZone: FUS });
const NUMARATE_DIN = "8 dec. 2026";             // de când se ține programul turelor (0129)

/** „câteva secunde”, „7 min”, „2 h 5 min” */
function catAStat(ms) {
  const min = Math.round(ms / 60000);
  if (min < 1) return "câteva secunde";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** { numar, scurt, lung } pentru profesor; null dacă baza n-a trimis aparițiile */
function despreAparitii(d) {
  const ap = Array.isArray(d.aparitii) ? d.aparitii : null;
  if (!ap || !ap.length) return null;
  const linii = ap.map((a) => {
    const la = new Date(a.la);
    let rand = `· ${CU_ANUL.format(la)}`;
    if (a.acum) rand += " (acum)";
    else if (a.pana) rand += ` (a stat ${catAStat(Date.parse(a.pana) - la)})`;
    return rand;
  });
  const trecute = ap.filter((a) => !a.acum);
  const ultima = trecute.length ? new Date(trecute[trecute.length - 1].la) : null;
  const data = (t) => (ANUL.format(t) === ANUL.format(new Date()) ? FARA_AN : CU_ANUL).format(t);
  const scurt = !ultima ? "prima apariție"
    : trecute.length === 1 ? data(ultima)
    : `Apariții ${ap.length} · ${data(ultima)}`;
  const cap = ap.length === 1 ? "O apariție pe site" : `${ap.length} apariții pe site`;
  return { numar: ap.length, scurt, lung: `${cap}:\n${linii.join("\n")}\n(numărate din ${NUMARATE_DIN})` };
}

/** „nicio apreciere”, „o apreciere”, „5 aprecieri”, „20 de aprecieri”, „101 aprecieri” */
function cate(n, unu, multe) {
  if (n === 0) return `nicio ${unu}`;
  if (n === 1) return `o ${unu}`;
  const cuDe = n % 100 === 0 || n % 100 >= 20;
  return `${n} ${cuDe ? "de " : ""}${multe}`;
}
/** Pentru profesor, cu mausul pe buton: „3 aprecieri: 2 cu cont, 1 fără cont” */
function defalcare(total, cuCont, faraCont, unu, multe) {
  return total ? `${cate(total, unu, multe)}: ${cuCont} cu cont, ${faraCont} fără cont` : cate(0, unu, multe);
}

/**
 * Bara de sub bilet. `aplica(dNou)` pune alt bilet pe hârtie (după „scot” ori „următorul”).
 * Întoarce { el, pune(d), date() }: `pune` o redesenează pentru biletul dat.
 */
export function creeazaBara(tip, aplica) {
  const el = document.createElement("div");
  el.className = "vot";
  el.setAttribute("role", "group");
  // pe „Știai că…”, aparițiile stau pe un rând al lor, sub sursă (le pune stiai-ca.js);
  // pe colțul cu citatul nu e loc de scris: acolo sunt un ceas cu număr, în bară
  const elAp = document.createElement("span");
  elAp.className = "bilet-aparitii";
  const ce = tip === "citat" ? "citatul" : "biletul";
  let d = null, ocupat = false, votPeDrum = false;

  const deseneaza = () => {
    if (!d) { el.innerHTML = ""; elAp.innerHTML = ""; elAp.removeAttribute("title"); return; }
    const ap = isAdmin() ? despreAparitii(d) : null;
    elAp.innerHTML = ap && tip !== "citat" ? `${ICO.ceas}<span>${esc(ap.scurt)}</span>` : "";
    if (ap && tip !== "citat") elAp.title = ap.lung; else elAp.removeAttribute("title");
    el.setAttribute("aria-label", tip === "citat" ? "Părerea despre citat" : "Părerea despre „Știai că…”");
    let h;
    if (isAdmin()) {
      // numerele stau doar aici: baza le trimite numai profesorului
      const sus = d.sus ?? 0, jos = d.jos ?? 0;
      const despreSus = defalcare(sus, d.sus_cont ?? 0, d.sus_oaspeti ?? 0, "apreciere", "aprecieri");
      const despreJos = defalcare(jos, d.jos_cont ?? 0, d.jos_oaspeti ?? 0, "dispreciere", "disprecieri");
      const pastrat = !!d.pastrat;
      h = `<button type="button" class="vot__b vot__b--sus" data-act="pastreaza" aria-pressed="${pastrat}"
              title="${pastrat ? "Păstrat. Apasă ca să nu mai fie marcat." : "Îl păstrez"} · ${despreSus}"
              aria-label="${pastrat ? "Păstrat" : `Păstrez ${ce}`}, ${despreSus}">${ICO.sus}<span class="vot__n">${sus}</span></button>
           <button type="button" class="vot__b vot__b--jos" data-act="scoate"
              title="Îl scot din bază și pun altul · ${despreJos}"
              aria-label="Scot ${ce} din bază și pun altul, ${despreJos}">${ICO.jos}<span class="vot__n">${jos}</span></button>
           <span class="vot__sep" aria-hidden="true"></span>
           <button type="button" class="vot__b vot__b--urm" data-act="urmatorul"
              title="${tip === "citat" ? "Următorul citat" : "Următorul „Știai că…”"}"
              aria-label="${tip === "citat" ? "Următorul citat" : "Următorul „Știai că…”"}">${ICO.urm}</button>`;
      if (ap && tip === "citat") {
        h += `<span class="vot__ap" role="img" title="${esc(ap.lung)}" aria-label="${esc(ap.lung)}">${ICO.ceas}<span class="vot__n">${ap.numar}</span></span>`;
      }
    } else {
      h = `<button type="button" class="vot__b vot__b--sus" data-v="1" aria-pressed="${d.votul_meu === 1}"
              title="Îmi place" aria-label="Îmi place">${ICO.sus}</button>
           <button type="button" class="vot__b vot__b--jos" data-v="-1" aria-pressed="${d.votul_meu === -1}"
              title="Nu-mi place" aria-label="Nu-mi place">${ICO.jos}</button>`;
    }
    el.innerHTML = h;
  };

  const pop = (sel) => {
    const b = el.querySelector(sel);
    if (!b) return;
    b.classList.remove("is-pop"); void b.offsetWidth; b.classList.add("is-pop");
  };
  const ocupa = (da) => { ocupat = da; el.classList.toggle("is-ocupat", da); };

  async function voteaza(v) {
    if (votPeDrum) return;            // un vot pe drum: următorul, după răspuns
    votPeDrum = true;
    const vechi = d;
    // pe loc, ca să se simtă clicul; baza confirmă
    d = { ...d, votul_meu: d.votul_meu === v ? null : v };
    deseneaza();
    if (d.votul_meu) pop(v === 1 ? ".vot__b--sus" : ".vot__b--jos");
    // fără cont, votul e al browserului (semnul se face acum, dacă n-a mai votat);
    // în cont, semnul îi arată bazei votul de oaspete care trece pe cont
    const args = cuSemn({ p_tip: tip, p_id: d.id, p_vot: v }, !isLoggedIn());
    let raspuns;
    try { raspuns = await supabase.rpc("voteaza_bilet", args); }
    catch (e) { raspuns = { error: e }; }
    finally { votPeDrum = false; }
    const { data, error } = raspuns;
    if (error || !data) {
      d = vechi; deseneaza();
      showToast("Votul nu s-a putut salva. Mai încearcă o dată.", { kind: "error" });
      return;
    }
    d = data; tine(tip, d); deseneaza();
  }

  // `rand`: la „readu”, rândul scos (cum l-a dat baza), ca să fie pus înapoi întocmai
  async function profesor(act, rand = null) {
    ocupa(true);
    const args = { p_tip: tip, p_act: act, p_id: rand ? rand.id : d.id };
    if (rand) args.p_rand = rand;
    const { data, error } = await supabase.rpc("bilet_admin", args);
    ocupa(false);
    if (error || !data || !data.id) {
      showToast(act === "scoate" ? "Nu l-am putut scoate." : act === "readu" ? "Nu l-am putut pune înapoi." : "Nu s-a putut. Mai încearcă o dată.", { kind: "error" });
      return;
    }
    const { scos, ...nou } = data;
    tine(tip, nou);
    if (act === "pastreaza") {
      d = nou; deseneaza(); pop(".vot__b--sus");
      showToast(nou.pastrat ? "Păstrat." : "Nu mai e marcat ca păstrat.");
      return;
    }
    aplica(nou);
    if (act === "scoate" && scos) {
      // „Anulează” stă în mesaj, nu lângă butoane: pe colțul bannerului n-ar avea loc
      showToast(tip === "citat" ? "Am scos citatul din bază și am pus altul." : "Am scos biletul din bază și am pus altul.", {
        duration: 9000,
        action: { label: "Anulează", onClick: () => profesor("readu", scos) },
      });
    } else if (act === "readu") showToast("L-am pus înapoi.", { kind: "success" });
  }

  // pe colțul bannerului, apăsarea nu trebuie să tragă de hârtie
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !d || ocupat) return;
    e.preventDefault();
    e.stopPropagation();
    if (b.dataset.v) voteaza(Number(b.dataset.v));
    else if (b.dataset.act && isAdmin()) profesor(b.dataset.act);
  });

  return {
    el,
    aparitii: elAp,
    pune(nou) { d = nou; deseneaza(); },
    date: () => d,
  };
}
