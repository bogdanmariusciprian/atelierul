// =========================================================
// FlashGame: întrebările din bază (tabelul flash_intrebari, migrarea 0142).
//
// Elevul primește o rundă FĂRĂ răspunsuri; răspunsul corect și explicația vin de
// la server abia după ce a ales, pentru întrebarea aceea și atât. De aceea aici
// nu există nicio funcție care să aducă răspunsurile pentru toată lumea: tabelul
// întreg îl poate citi doar profesorul (îl oprește baza, nu pagina).
// =========================================================
import { supabase } from "./supabase-client.js";

/** Zece întrebări, fără răspunsuri. `domeniu`: null = toate; `vazute`: id-urile
 *  jucate de curând, de la cea mai veche la cea mai nouă. null = n-a mers. */
export async function aduRunda(domeniu = null, vazute = []) {
  const { data, error } = await supabase.rpc("flash_runda", { p_domeniu: domeniu, p_vazute: vazute });
  if (error) { console.warn("aduRunda:", error.message); return null; }
  return (Array.isArray(data) ? data : []).map((r) => ({
    id: r.id, nr: r.nr, tip: r.tip, domeniu: r.domeniu, tema: r.tema || "",
    enunt: r.enunt || "", variante: Array.isArray(r.variante) ? r.variante : null,
  }));
}

/** Serverul hotărăște și abia acum spune răspunsul. `raspuns`: numărul variantei
 *  (0–3) ori cuvântul scris; gol = timpul a trecut. null = n-a mers. */
export async function verificaRaspuns(id, raspuns) {
  const { data, error } = await supabase.rpc("flash_raspuns", { p_id: id, p_raspuns: String(raspuns ?? "") });
  if (error) { console.warn("verificaRaspuns:", error.message); return null; }
  if (!data || data.error) return null;
  return {
    bun: !!data.bun, varianta: data.varianta ?? null,
    raspuns: data.raspuns || "", explicatie: data.explicatie || "",
  };
}

/** „Semnalează o greșeală”: ajunge la profesor, în Moderare. Merge și fără cont. */
export async function semnaleazaIntrebarea(id, motiv, raspuns = null) {
  const { error } = await supabase.rpc("flash_semnaleaza", { p_id: id, p_motiv: motiv, p_raspuns: raspuns });
  if (error) { console.warn("semnaleazaIntrebarea:", error.message); return false; }
  return true;
}

// ---------- numai profesorul (baza refuză pe oricine altcineva) ----------

const COLOANE = "id, nr, tip, domeniu, tema, enunt, variante, corect, raspunsuri, explicatie, activ, jucate, corecte, updated_at";

/** Toate întrebările, cu răspunsuri. Vin câte 1000, cât dă serverul o dată. */
export async function aduIntrebarile() {
  const toate = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from("flash_intrebari").select(COLOANE)
      .order("nr").range(de, de + 999);
    if (error) { console.warn("aduIntrebarile:", error.message); return null; }
    toate.push(...(data || []));
    if ((data || []).length < 1000) return toate;
  }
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
