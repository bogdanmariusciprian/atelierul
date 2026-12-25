// =========================================================
// FlashGame: întrebările din bază (tabelul flash_intrebari, migrarea 0142).
//
// Elevul primește o rundă FĂRĂ răspunsuri; răspunsul corect și explicația vin de
// la server abia după ce a ales, pentru întrebarea aceea și atât. De aceea aici
// nu există nicio funcție care să aducă răspunsurile pentru toată lumea: tabelul
// întreg îl poate citi doar profesorul (îl oprește baza, nu pagina).
//
// CU CONT DE ELEV, runda se salvează (0143): serverul o ține minte de la pornire,
// scrie fiecare răspuns și îi pune singur punctajul după ultima întrebare. Dacă
// salvarea nu merge, se joacă totuși, pe drumul celor fără cont.
//
// ÎNTREBĂRILE SPECIALE (0151) vin printre cele zece, cel mult două: mai grele, cu bonus.
//
// TEXTELE STUDIATE la clasă (0152): fiecare are o prezentare de citit și întrebările lui.
// =========================================================
import { supabase } from "./supabase-client.js";
import { cere, sAPierdut } from "./cerere.js";
import { caIntrebari, verdictulFlash } from "./runda-repo.js";
import { isLoggedIn, isAdmin } from "./session.js";

/** O rundă nouă: { id, intrebari }. Zece întrebări și cel mult două speciale, fără
 *  răspunsuri; `id` e runda din cont, ori null când nu se salvează. `domeniu`: null = toate, „texte” = din
 *  textele studiate, „text:oracolul” = numai dintr-unul; `vazute`:
 *  id-urile jucate de curând, de la cea mai veche la cea mai nouă; `ceas`: secunde
 *  de întrebare; `reiau`: greșelile care se pot întoarce, fără cont (joc-tura.js); cu cont le știe
 *  baza (0169). O întrebare întoarsă vine cu `revenit`. Numărul unei întrebări e cifrat și nu e același
 *  cu cont și fără cont: cu el nu se poate cere răspunsul înainte de vreme. null = n-a mers. */
export async function aduRunda(domeniu = null, vazute = [], ceas = 0, reiau = []) {
  const { data, error, status } = await cere("flash_runda_noua", { p_tema: domeniu, p_vazute: vazute, p_ceas: ceas, p_reiau: reiau });
  if (!error && data) return { id: data.runda || null, intrebari: caIntrebari(data.intrebari) };
  console.warn("aduRunda:", error?.message);
  if (!isLoggedIn() || isAdmin() || sAPierdut({ error, status })) return null; // fără net n-are rost altă cerere
  const r = await cere("flash_runda", { p_domeniu: domeniu, p_vazute: vazute }, { de: 2 }); // poate doar salvarea nu merge
  return r.error ? null : { id: null, intrebari: caIntrebari(r.data) };
}

/** Serverul hotărăște și abia acum spune răspunsul. `raspuns`: numărul variantei
 *  (0–3) ori cuvântul scris; gol = timpul a trecut. `runda`: cea din cont, dacă se
 *  salvează; `ms`: cât a stat întrebarea pe ecran. null = n-a mers.
 *  `trimis` e răspunsul scris în cont: altul decât `raspuns` numai când primul a
 *  ajuns, dar verdictul lui s-a pierdut pe drum. `viteza`: punctele pentru timpul rămas, cum le-a
 *  socotit serverul; null fără cont. `final` vine după ultima întrebare: { punctaj, corecte, bonus,
 *  viteza, scutite, rezervor, record }, cu recordul de dinainte, socotit cu tot cu bonus și viteză.
 *  Cu `puteri` (0155): și { putere, scut, puteri }; iar dacă scutul a apărat prima încercare, numai
 *  { incearca, puteri, trimis }, fără să se spună răspunsul.
 *  `expirat` (0169): timpul a trecut, dar cuvântul era scris; se socotește, fără viteză. `aproape`: bun, cu o
 *  literă greșită; `tarziu`: a venit mult după ce a trecut timpul, deci nu se ia. { incheiata: true } = runda nu
 *  mai poate continua (a ieșit din cont ori a terminat-o în altă parte). */
export async function verificaRaspuns(id, raspuns, runda = null, ms = 0, puteri = false, expirat = false) {
  const p = { p_id: id, p_raspuns: String(raspuns ?? "") };
  // `puteri`: pagina știe de puteri (0155). O pagină mai veche, încă în cache, nu le cere: nu primește ce n-ar ști să arate.
  const { data, error } = runda
    ? await cere("flash_da", { ...p, p_runda: runda, p_cu: { ms, ...(puteri ? { puteri: true } : {}), ...(expirat ? { expirat: true } : {}) } })
    : await cere("flash_raspuns", p);
  if (runda && (error?.code === "42501" || data?.error === "runda")) return { incheiata: true };
  if (error) { console.warn("verificaRaspuns:", error.message); return null; }
  if (!data || data.error) return null;
  // Scutul (0155): prima greșeală nu se spune, mai ai o încercare. Răspunsul bun nu vine încă.
  if (data.incearca) return { incearca: true, salvat: true, puteri: data.puteri || null, trimis: data.r ?? p.p_raspuns };
  return verdictulFlash(data, p.p_raspuns);
}

/** „Semnalează o greșeală”: ajunge la profesor, în Moderare. Merge și fără cont. */
export async function semnaleazaIntrebarea(id, motiv, raspuns = null) {
  const { error } = await cere("flash_semnaleaza", { p_id: id, p_motiv: motiv, p_raspuns: raspuns }, { de: 1 }); // o singură dată: nu se trimite de două ori
  if (error) { console.warn("semnaleazaIntrebarea:", error.message); return false; }
  return true;
}

// ---------- textele studiate ----------

let texte = null;             // lista, cerută o singură dată pe pagină
const prezentari = new Map(); // cele citite deja

/** Textele cu întrebări, pe clase: [{ slug, titlu, autor, clasa, gen, intrebari }]. [] = n-au venit. */
export function aduTextele() {
  texte ||= cere("flash_textele").then(({ data, error }) => {
    if (!error) return Array.isArray(data) ? data : [];
    console.warn("aduTextele:", error.message);
    texte = null;
    return [];
  });
  return texte;
}

/** Un text, cu `prezentare`. null = n-a mers. */
export async function aduTextul(slug) {
  if (prezentari.has(slug)) return prezentari.get(slug);
  const { data, error } = await cere("flash_text", { p_slug: slug });
  if (error) console.warn("aduTextul:", error.message);
  if (!data) return null;
  prezentari.set(slug, data);
  return data;
}

// ---------- numai profesorul (baza refuză pe oricine altcineva) ----------

const COLOANE = "id, nr, clasa, tip, domeniu, tema, text_id, enunt, variante, corect, raspunsuri, explicatie, special, activ, jucate, corecte, updated_at";

/** Toate întrebările unei clase (8 ori 12, 0160), cu răspunsuri. Serverul dă cel mult 1000 o dată: prima
 *  cerere spune și câte sunt, iar restul vin deodată. `laPas(câte au venit, din câte)`. */
export async function aduIntrebarile(laPas, clasa = 8) {
  const cere = (de, o) => supabase.from("flash_intrebari").select(COLOANE, o).eq("clasa", clasa).order("nr").range(de, de + 999);
  const { data, error, count } = await cere(0, { count: "exact" });
  if (error) { console.warn("aduIntrebarile:", error.message); return null; }
  let venite = data.length;
  laPas?.(venite, count);
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(count / 1000) - 1) }, async (_, i) => {
    const r = (await cere((i + 1) * 1000)).data || (await cere((i + 1) * 1000)).data; // o pagină pierdută se mai cere o dată
    if (r) laPas?.(venite += r.length, count);
    return r;
  }));
  if (rest.some((r) => !r)) { console.warn("aduIntrebarile: lipsește o parte"); return null; }
  return data.concat(...rest);
}

/** Schimbă o întrebare (ori doar o oprește). Întoarce rândul nou, ori null. */
export async function schimbaIntrebarea(id, campuri) {
  const { data, error } = await supabase.from("flash_intrebari")
    .update({ ...campuri, updated_at: new Date().toISOString() }).eq("id", id).select(COLOANE).single();
  if (error) { console.warn("schimbaIntrebarea:", error.message); return null; }
  return data;
}

/** O întrebare nouă, cu numărul următor. Întoarce rândul, ori null. */
export async function adaugaIntrebare(campuri) {
  const { data: ultima } = await supabase.from("flash_intrebari").select("nr")
    .order("nr", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase.from("flash_intrebari")
    .insert({ ...campuri, nr: (ultima?.nr || 0) + 1 }).select(COLOANE).single();
  if (error) { console.warn("adaugaIntrebare:", error.message); return null; }
  return data;
}

const COLOANE_TEXT = "slug, titlu, autor, clasa, gen, prezentare, ordine, activ, updated_at";

/** Toate textele, și cele scoase din joc, cu prezentările lor. null = n-a mers. */
export async function aduTexteleToate() {
  const { data, error } = await supabase.from("flash_texte").select(COLOANE_TEXT).order("clasa").order("ordine").order("titlu");
  if (error) { console.warn("aduTexteleToate:", error.message); return null; }
  return data;
}

/** Scrie un text: cel cu `slug`, ori unul nou (atunci `campuri` are și slugul lui). Titlul schimbat se
 *  schimbă și ca temă a întrebărilor despre el: o face baza. Întoarce rândul, ori null. */
export async function scrieTextul(slug, campuri) {
  const t = supabase.from("flash_texte");
  const { data, error } = await (slug ? t.update(campuri).eq("slug", slug) : t.insert(campuri)).select(COLOANE_TEXT).single();
  if (error) { console.warn("scrieTextul:", error.message); return null; }
  texte = null;
  prezentari.delete(data.slug);
  return data;
}
