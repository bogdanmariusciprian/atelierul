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

// `cerinta`: completarea cerinței, scrisă de profesor (0159). Numai la verbele obișnuite: la cel de aur
// forma e chiar răspunsul, iar cerința l-ar putea da (nici baza nu o trimite acolo).
const caVerbe = (lista) => (Array.isArray(lista) ? lista : []).map((q) => ({
  id: q.id, aur: !!q.aur, revenit: !!q.revenit, forma: q.forma || "", cod: q.cod ?? null,
  variante: Array.isArray(q.variante) ? q.variante : [],
  cerinta: !q.aur && typeof q.cerinta === "string" ? q.cerinta : "",
}));

/** O rundă nouă: { id, verbe }. `id` e runda din cont, ori null când nu se salvează.
 *  Un verb obișnuit are `forma`, variante-căsuțe și `cerinta` profesorului ("" = fără); verbul
 *  de aur are `cod` (căsuța descrisă) și variante-forme. `vazute`, `gresite`: ce ține minte browserul.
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
 *  { bun, cod, forma, infinitiv, conjugare, rand, ales: { cod, forma } | null, cerinta, explicatie }
 *  (notele profesorului, "" = fără), iar dacă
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

/* Notele profesorului vin abia cu verdictul (0159): `explicatie` nu pleacă niciodată odată cu întrebarea. */
const caVerdict = (d) => ({
  bun: !!d.bun, cod: d.cod, forma: d.forma || "", infinitiv: d.infinitiv || "", conjugare: d.conjugare || "",
  rand: Array.isArray(d.rand) ? d.rand : [], ales: d.ales || null,
  cerinta: typeof d.cerinta === "string" ? d.cerinta : "", explicatie: typeof d.explicatie === "string" ? d.explicatie : "",
});

/** „Semnalează o greșeală”: ajunge la profesor, în Moderare. Merge și fără cont. */
export async function semnaleazaVerbul(id, motiv, raspuns = null) {
  const { error } = await supabase.rpc("verb_semnaleaza", { p_id: id, p_motiv: motiv, p_raspuns: raspuns });
  if (error) { console.warn("semnaleazaVerbul:", error.message); return false; }
  return true;
}

// ---------- numai profesorul (baza refuză pe oricine altcineva) ----------

/** Toate verbele: { id, infinitiv, conjugare, activ, forme: [75], joc: [{ id, cod, activ,
 *  jucate, corecte, cerinta, explicatie }] }. `joc`: formele care se joacă; `cerinta`, `explicatie`:
 *  notele profesorului (0159), "" = fără. null = n-a mers. */
export async function aduVerbele() {
  const { data, error } = await supabase.rpc("verb_tabel");
  if (error) { console.warn("aduVerbele:", error.message); return null; }
  return (data || []).map((v) => ({ ...v,
    joc: v.joc.map(([id, cod, activ, jucate, corecte, cerinta = null, explicatie = null]) =>
      ({ id, cod, activ: !!activ, jucate, corecte, cerinta: cerinta || "", explicatie: explicatie || "" })) }));
}

/** Scoate din joc ori pune la loc un verb întreg (`ce` = "verb") sau o singură formă
 *  ("forma"). Întoarce dacă a mers. */
export async function schimbaInJoc(ce, id, activ) {
  const { data, error } = await supabase.from(ce === "verb" ? "verb_verbe" : "verb_forme")
    .update({ activ }).eq("id", id).select("id");
  if (error) console.warn("schimbaInJoc:", error.message);
  return !error && data?.length === 1;
}

/** Cât de lungi pot fi notele unei forme, în semne (ca în bază: verb_forme_cerinta_marime și
 *  verb_forme_explicatie_marime, 0159). */
export const NOTA_MAX = { cerinta: 200, explicatie: 1000 };
/** O notă, curățată ca în bază: capetele goale pleacă, rândurile dinăuntru rămân; gol = null. */
export const notaCurata = (t) => String(t ?? "").replace(/\r\n?/g, "\n").trim() || null;
/** Câte semne are, numărate ca în bază (char_length): o literă cu diacritice e un semn. */
export const semneNota = (t) => [...(notaCurata(t) || "")].length;

/** Notele profesorului la o formă (0159): `cerinta` se vede sub formă cât se răspunde (nu și la
 *  verbul de aur), `explicatie` numai după verdict. Gol = fără. Scrie direct în tabel, ca bifa „în
 *  joc”; baza lasă numai profesorul. `id` peste 100000 (a doua formă a unei căsuțe) are nota
 *  rândului id % 100000. Întoarce { ok: true, cerinta, explicatie } (cum au rămas în bază, "" = fără)
 *  ori { ok: false, cod }: „23514” = prea lungă, „42501” = fără drept. */
export async function noteazaForma(id, { cerinta = null, explicatie = null } = {}) {
  const nota = { cerinta: notaCurata(cerinta), explicatie: notaCurata(explicatie) };
  for (const k of Object.keys(nota)) if (semneNota(nota[k]) > NOTA_MAX[k]) return { ok: false, cod: "23514" };
  const { data, error } = await supabase.from("verb_forme")
    .update(nota).eq("id", Number(id) % 100000).select("id, cerinta, explicatie");
  if (error) { console.warn("noteazaForma:", error.message); return { ok: false, cod: error.code || "" }; }
  if (data?.length !== 1) return { ok: false, cod: "42501" }; // politica a ascuns rândul: nu e profesorul
  return { ok: true, cerinta: data[0].cerinta || "", explicatie: data[0].explicatie || "" };
}
