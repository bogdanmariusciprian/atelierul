// =========================================================
// Punctajele la jocuri, din contul elevului (tabelul jocuri_runde, migrarea 0143).
//
// Aici doar se CITESC. De scris, le scrie serverul, pe măsură ce elevul răspunde
// (flash-repo.js): pagina nu trimite niciodată un punctaj. Baza îi dă fiecăruia
// numai rundele lui, iar profesorului pe ale tuturor.
// =========================================================
import { supabase } from "./supabase-client.js";

/** Cum se numește fiecare joc. */
export const NUME_JOC = { flashgame: "FlashGame" };

/** Din ce se poate juca la FlashGame. `key: null` = din toate. */
export const TEME_FLASH = [
  { key: null, nume: "Toate" },
  { key: "gramatica", nume: "Gramatică" },
  { key: "literatura", nume: "Textul literar" },
  { key: "narativ", nume: "Narativ" },
  { key: "liric", nume: "Liric" },
  { key: "dramatic", nume: "Dramatic" },
];

/** Ce am eu la fiecare joc: { flashgame: { runde, medie, record, recorduri } }.
 *  `recorduri` e pe teme („toate” = din toate). null = n-a mers. */
export async function jocurileMele() {
  const { data, error } = await supabase.rpc("jocurile_mele");
  if (error) { console.warn("jocurileMele:", error.message); return null; }
  return data || {};
}

/** Rundele terminate, de la cea mai nouă. `elev`: id-ul contului; fără el, ale
 *  tuturor (numai profesorul le primește). Vin câte 1000, cât dă serverul o dată.
 *  null = n-a mers. */
export async function aduRundele(elev = null) {
  const toate = [];
  for (let de = 0; ; de += 1000) {
    let q = supabase.from("jocuri_runde")
      .select("id, user_id, joc, tema, ceas, total, corecte, punctaj, inceputa, terminata")
      .not("terminata", "is", null);
    if (elev) q = q.eq("user_id", elev);
    const { data, error } = await q.order("terminata", { ascending: false }).order("id").range(de, de + 999);
    if (error) { console.warn("aduRundele:", error.message); return null; }
    toate.push(...(data || []).map((r) => ({
      id: r.id, elev: r.user_id, joc: r.joc, tema: r.tema, ceas: r.ceas, total: r.total,
      corecte: r.corecte, punctaj: r.punctaj,
      cand: Date.parse(r.terminata), durata: Math.max(0, Date.parse(r.terminata) - Date.parse(r.inceputa)),
    })));
    if ((data || []).length < 1000) return toate;
  }
}

/** Întrebările unei runde terminate, cu ce s-a răspuns și cu răspunsurile corecte. */
export async function revedeRunda(id) {
  const { data, error } = await supabase.rpc("flash_revede", { p_runda: id });
  if (error) { console.warn("revedeRunda:", error.message); return null; }
  return Array.isArray(data) ? data : null;
}
