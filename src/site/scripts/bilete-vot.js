// =========================================================
// Biletele de pe Acasă („Știai că…” și citatul din colțul bannerului):
// ce e acum pe ele (din bază, la fel pentru toți) și butoanele de sub ele.
//
//   · oricine vede câte aprecieri și disprecieri are biletul;
//   · cine e în cont: 👍 / 👎, un vot pe bilet (al doilea clic îl retrage);
//   · profesorul: 👍 îl păstrează, 👎 îl scoate din bază și pune pe loc altul
//     (cu „Anulează” câteva secunde), ↻ trece la următorul.
// Programul (cine stă pe bilet în fiecare tură) se ține în bază: migrarea 0129.
// =========================================================
import { supabase } from "../../shared/scripts/supabase-client.js";
import { isAdmin, isLoggedIn, CURRENT_USER } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";

// pe fiecare cont, ca votul meu să nu se vadă la altcineva care intră pe același calculator
const cine = () => CURRENT_USER.authId || (isLoggedIn() ? "cont" : "oaspete");
const CHEIE = (tip) => `bilet-acum:${tip}:${cine()}`;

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

/** Ce e acum pe bilet, din bază. */
export async function biletAcum(tip) {
  const { data, error } = await supabase.rpc("bilet_acum", { p_tip: tip });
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
};
const nr = (n) => (n > 0 ? String(n) : "");
const cate = (n, unu, multe) => (n === 1 ? `o ${unu}` : `${n} ${multe}`);

/**
 * Bara de sub bilet. `aplica(dNou)` pune alt bilet pe hârtie (după „scot” ori „următorul”).
 * Întoarce { el, pune(d), date() }: `pune` o redesenează pentru biletul dat.
 */
export function creeazaBara(tip, aplica) {
  const el = document.createElement("div");
  el.className = "vot";
  el.setAttribute("role", "group");
  const ce = tip === "citat" ? "citatul" : "biletul";
  let d = null, ocupat = false;

  const deseneaza = () => {
    if (!d) { el.innerHTML = ""; return; }
    el.setAttribute("aria-label", tip === "citat" ? "Părerea despre citat" : "Părerea despre „Știai că…”");
    const sus = d.sus || 0, jos = d.jos || 0;
    const nSus = `<span class="vot__n">${nr(sus)}</span>`, nJos = `<span class="vot__n">${nr(jos)}</span>`;
    let h;
    if (isAdmin()) {
      const pastrat = !!d.pastrat;
      h = `<button type="button" class="vot__b vot__b--sus" data-act="pastreaza" aria-pressed="${pastrat}"
              title="${pastrat ? `Păstrat. Apasă ca să nu mai fie marcat.` : `Îl păstrez`}${sus ? ` · ${cate(sus, "apreciere", "aprecieri")}` : ""}"
              aria-label="${pastrat ? "Păstrat" : `Păstrez ${ce}`}">${ICO.sus}${nSus}</button>
           <button type="button" class="vot__b vot__b--jos" data-act="scoate"
              title="Îl scot din bază și pun altul${jos ? ` · ${cate(jos, "dispreciere", "disprecieri")}` : ""}"
              aria-label="Scot ${ce} din bază și pun altul">${ICO.jos}${nJos}</button>
           <span class="vot__sep" aria-hidden="true"></span>
           <button type="button" class="vot__b vot__b--urm" data-act="urmatorul"
              title="${tip === "citat" ? "Următorul citat" : "Următorul „Știai că…”"}"
              aria-label="${tip === "citat" ? "Următorul citat" : "Următorul „Știai că…”"}">${ICO.urm}</button>`;
    } else {
      h = `<button type="button" class="vot__b vot__b--sus" data-v="1" aria-pressed="${d.votul_meu === 1}"
              title="Îmi place${sus ? ` · ${cate(sus, "apreciere", "aprecieri")}` : ""}"
              aria-label="Îmi place (${sus})">${ICO.sus}${nSus}</button>
           <button type="button" class="vot__b vot__b--jos" data-v="-1" aria-pressed="${d.votul_meu === -1}"
              title="Nu-mi place${jos ? ` · ${cate(jos, "dispreciere", "disprecieri")}` : ""}"
              aria-label="Nu-mi place (${jos})">${ICO.jos}${nJos}</button>`;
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
    if (!isLoggedIn()) { showToast("Intră în cont ca să votezi."); return; }
    const vechi = { ...d };
    // pe loc, ca să se simtă clicul; baza confirmă
    const meu = d.votul_meu === v ? null : v;
    d = { ...d,
      sus: (d.sus || 0) + (meu === 1) - (d.votul_meu === 1),
      jos: (d.jos || 0) + (meu === -1) - (d.votul_meu === -1),
      votul_meu: meu };
    deseneaza();
    if (meu) pop(v === 1 ? ".vot__b--sus" : ".vot__b--jos");
    const { data, error } = await supabase.rpc("voteaza_bilet", { p_tip: tip, p_id: d.id, p_vot: v });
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
    pune(nou) { d = nou; deseneaza(); },
    date: () => d,
  };
}
