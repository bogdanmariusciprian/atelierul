// =========================================================
// PROVOCĂRILE PROPUSE și COADA lor (migrarea 0120).
//
// Profesorul le citește, le îndreaptă, le acceptă ori le respinge. Ce acceptă
// primește singur următorul loc din program: trei pe zi, de la 6, de la 14 și
// de la 19 (ora României). Locul îl dă BAZA (accept_challenge_proposal), nu
// pagina, ca două file deschise să nu dea același loc de două ori.
//
// Paza e în bază: tabelul și funcțiile cer rolul de profesor.
// Cuprins în română, nume în engleză.
// =========================================================
import { supabase } from "./supabase-client.js";

export const ORE_TURE = ["6:00", "14:00", "19:00"];

function mapRow(r) {
  const loc = r.learn_challenges || null;
  return {
    id: r.id,
    extId: r.ext_id || "",
    domeniu: r.domeniu || "",
    subiect: r.subiect || "",
    nivel: r.nivel || "",
    prompt: r.prompt || "",
    options: Array.isArray(r.options) ? r.options : [],
    correct: Number(r.correct ?? 0),
    explanation: r.explanation || "",
    nota: r.nota || "",
    original: r.original || null,
    status: r.status || "nou",
    challengeId: r.challenge_id || null,
    date: loc ? loc.active_date : null,
    slot: loc ? loc.slot : null,
  };
}

/** Toate propunerile, cu locul din program al celor acceptate. */
export async function listProposals() {
  const toate = [];
  // câte 1000 (limita obișnuită a API-ului), până se termină
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase
      .from("learn_challenge_proposals")
      .select("id, ext_id, domeniu, subiect, nivel, prompt, options, correct, explanation, nota, original, status, challenge_id, learn_challenges(active_date, slot)")
      .order("ext_id", { ascending: true })
      .range(de, de + 999);
    if (error) { console.warn("listProposals:", error.message); return null; }
    toate.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return toate.map(mapRow);
}

/** Încarcă propuneri noi (din fișierul de pe calculatorul profesorului).
 *  Cele care există deja (același ext_id) rămân neatinse. Întoarce câte au intrat. */
export async function importProposals(lista) {
  let intrate = 0;
  for (let i = 0; i < lista.length; i += 100) {
    const bucata = lista.slice(i, i + 100).map((p) => ({
      ext_id: p.ext_id,
      domeniu: p.domeniu || "",
      subiect: p.subiect || "",
      nivel: p.nivel || "",
      prompt: p.prompt,
      options: p.options,
      correct: p.correct,
      explanation: p.explanation || "",
      original: { prompt: p.prompt, options: p.options, correct: p.correct, explanation: p.explanation || "" },
    }));
    const { data, error } = await supabase
      .from("learn_challenge_proposals")
      .upsert(bucata, { onConflict: "ext_id", ignoreDuplicates: true })
      .select("id");
    if (error) { console.warn("importProposals:", error.message); return { intrate, eroare: error.message }; }
    intrate += (data || []).length;
  }
  return { intrate };
}

const campuri = (p) => ({
  p_id: p.id,
  p_prompt: p.prompt,
  p_options: p.options,
  p_correct: p.correct,
  p_explanation: p.explanation,
  p_nota: p.nota,
});

/** Acceptă: salvează textele și pune provocarea în coadă. → { date, slot } ori null */
export async function acceptProposal(p) {
  const { data, error } = await supabase.rpc("accept_challenge_proposal", campuri(p));
  if (error) { console.warn("acceptProposal:", error.message); return null; }
  return data;
}

/** Salvează îndreptările (și la provocarea din coadă, cât n-a apărut). */
export async function saveProposal(p) {
  const { error } = await supabase.rpc("save_challenge_proposal", campuri(p));
  if (error) { console.warn("saveProposal:", error.message); return false; }
  return true;
}

/** „nou" ori „respins". Una care stătea în coadă și n-a apărut iese din program,
 *  iar cele de după ea urcă un loc. */
export async function setProposalStatus(id, status, nota = null) {
  const { error } = await supabase.rpc("set_challenge_proposal_status", { p_id: id, p_status: status, p_nota: nota });
  if (error) { console.warn("setProposalStatus:", error.message); return false; }
  return true;
}
