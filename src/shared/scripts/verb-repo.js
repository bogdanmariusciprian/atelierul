// =========================================================
// VerbGame: verbele din bază (verb_verbe și verb_forme, migrările 0144 și 0145).
//
// Runda vine FĂRĂ răspunsuri; pentru fiecare verb, serverul spune ce era abia după ce
// s-a ales. Cu cont de elev, tot el ține viețile și punctele și scrie runda în cont;
// fără cont, le socotește jocul, după aceeași regulă (verb-coduri.js). Dacă salvarea nu
// merge, se joacă mai departe pe drumul celor fără cont.
// =========================================================
import { supabase } from "./supabase-client.js";
import { isLoggedIn, isAdmin } from "./session.js";

const caVerbe = (lista) => (Array.isArray(lista) ? lista : []).map((q) => ({
  id: q.id, aur: !!q.aur, revenit: !!q.revenit, forma: q.forma || "", cod: q.cod ?? null,
  variante: Array.isArray(q.variante) ? q.variante : [],
}));

/** O rundă nouă: { id, verbe }. `id` e runda din cont, ori null când nu se salvează.
 *  Un verb obișnuit are `forma` și variante-căsuțe; verbul de aur are `cod` (căsuța
 *  descrisă) și variante-forme. `vazute`, `gresite`: ce ține minte browserul.
 *  null = n-a mers. */
export async function aduRundaVerb({ tema = null, nivel, ceas = 0, vazute = [], gresite = [] }) {
  const p = { p_tema: tema, p_nivel: nivel, p_vazute: vazute, p_gresite: gresite };
  if (isLoggedIn() && !isAdmin()) {
    const { data, error } = await supabase.rpc("verb_incepe", { ...p, p_ceas: ceas });
    if (!error && data) return { id: data.runda || null, verbe: caVerbe(data.verbe) };
    console.warn("aduRundaVerb (cu salvare):", error?.message);
  }
  const { data, error } = await supabase.rpc("verb_runda", p);
  if (error) { console.warn("aduRundaVerb:", error.message); return null; }
  return { id: null, verbe: caVerbe(data) };
}

/** Verdictul. `q`: verbul; `i`: a câta variantă, ori null = timpul a trecut; `runda` și
 *  `loc` (de la 0): unde se scrie, dacă se salvează; `ms`: cât a stat verbul pe ecran.
 *  { bun, cod, forma, infinitiv, conjugare, rand, ales: { cod, forma } | null }, iar dacă
 *  s-a salvat și { salvat, i, puncteAcum, vitezaAcum, sir, vieti, viata, puncte, final, putere, scut,
 *  puteri }: `i` e varianta scrisă în cont, alta decât cea cerută numai dacă verdictul dintâi s-a
 *  pierdut pe drum; `putere`: ce a câștigat cu el (0155); `scut`: scutul i-a păstrat viața și șirul.
 *  null = n-a mers (netul). */
export async function verificaVerb({ q, i, runda = null, loc = 0, ms = 0, puteri = false }) {
  if (runda) {
    // `puteri`: pagina știe de puteri (0155); una mai veche, încă în cache, nu le cere.
    const { data, error } = await supabase.rpc("verb_da", { p_runda: runda, p_loc: loc + 1, p_ales: i, p_cu: puteri ? { ms, puteri: true } : { ms } });
    if (!error && data && !data.error) {
      return { ...caVerdict(data), salvat: true, i: data.r ?? null, puncteAcum: data.p, vitezaAcum: data.z || 0, sir: data.sir,
        vieti: data.vieti, viata: !!data.viata, puncte: data.puncte, final: data.final || null,
        putere: data.putere || null, scut: !!data.scut, puteri: data.puteri || null };
    }
    // Fără net se mai încearcă o dată. Altfel (a ieșit din cont în altă filă, runda s-a
    // încheiat în altă parte) jocul merge înainte, nesalvat.
    if (error && error.code !== "42501") { console.warn("verificaVerb:", error.message); return null; }
  }
  const { data, error } = await supabase.rpc("verb_raspuns", {
    p_id: q.id, p_aur: q.aur, p_ales: i == null ? "" : String(q.variante[i]) });
  if (error || !data || data.error) { console.warn("verificaVerb:", error?.message || data?.error); return null; }
  return { ...caVerdict(data), salvat: false, i };
}

const caVerdict = (d) => ({
  bun: !!d.bun, cod: d.cod, forma: d.forma || "", infinitiv: d.infinitiv || "", conjugare: d.conjugare || "",
  rand: Array.isArray(d.rand) ? d.rand : [], ales: d.ales || null,
});

/** „Semnalează o greșeală”: ajunge la profesor, în Moderare. Merge și fără cont. */
export async function semnaleazaVerbul(id, motiv, raspuns = null) {
  const { error } = await supabase.rpc("verb_semnaleaza", { p_id: id, p_motiv: motiv, p_raspuns: raspuns });
  if (error) { console.warn("semnaleazaVerbul:", error.message); return false; }
  return true;
}

// ---------- numai profesorul (baza refuză pe oricine altcineva) ----------

/** Toate verbele: { id, infinitiv, conjugare, activ, forme: [75], joc: [{ id, cod, activ,
 *  jucate, corecte }] }. `joc`: formele care se joacă. null = n-a mers. */
export async function aduVerbele() {
  const { data, error } = await supabase.rpc("verb_tabel");
  if (error) { console.warn("aduVerbele:", error.message); return null; }
  return (data || []).map((v) => ({ ...v,
    joc: v.joc.map(([id, cod, activ, jucate, corecte]) => ({ id, cod, activ: !!activ, jucate, corecte })) }));
}

/** Scoate din joc ori pune la loc un verb întreg (`ce` = "verb") sau o singură formă
 *  ("forma"). Întoarce dacă a mers. */
export async function schimbaInJoc(ce, id, activ) {
  const { data, error } = await supabase.from(ce === "verb" ? "verb_verbe" : "verb_forme")
    .update({ activ }).eq("id", id).select("id");
  if (error) console.warn("schimbaInJoc:", error.message);
  return !error && data?.length === 1;
}
