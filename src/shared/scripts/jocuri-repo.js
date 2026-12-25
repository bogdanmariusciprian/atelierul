// =========================================================
// Punctajele la jocuri, din contul elevului (tabelul jocuri_runde, migrările 0143, 0145, 0154).
//
// Aici doar se CITESC. De scris, le scrie serverul, pe măsură ce elevul răspunde
// (flash-repo.js, verb-repo.js): pagina nu trimite niciodată un punctaj. Baza îi dă
// fiecăruia numai rundele lui, iar profesorului pe ale tuturor.
//
// PUNCTAJUL e la orice joc din 100: cât la sută din rundă a fost corect. PUNCTELE sunt
// numai la VerbGame (nivel, șir, vieți), iar BONUSUL, numai la FlashGame (întrebările speciale, 0151).
// VITEZA e la amândouă: puncte pentru timpul rămas la răspunsurile bune (0154). Ele umplu și REZERVORUL,
// care aduce o piesă pentru album.
// =========================================================
import { supabase } from "./supabase-client.js";
import { cere } from "./cerere.js";
import { TEME_VERB } from "./verb-coduri.js";

/** Din ce se poate juca la FlashGame. `key: null` = din toate. O rundă despre un singur text studiat are
 *  tema „text:oracolul” (0152): titlul lui îl știe baza (aduTextele, din flash-repo.js). */
export const TEME_FLASH = [
  { key: null, nume: "Toate" },
  { key: "gramatica", nume: "Gramatică" },
  { key: "literatura", nume: "Textul literar" },
  { key: "narativ", nume: "Narativ" },
  { key: "liric", nume: "Liric" },
  { key: "dramatic", nume: "Dramatic" },
  { key: "texte", nume: "Texte studiate" },
  { key: "nonliterar", nume: "Nonliterar" },
  { key: "redactare", nume: "Redactare" },
];

/** Din ce se poate juca la FlashGame, la clasa a 12-a (0160): cele șapte dosare cu întrebări de liceu.
 *  „liceu” = din toate; cheile nu se întâlnesc cu ale gimnaziului, așa că o rundă își știe clasa din temă. */
export const TEME_FLASH_12 = [
  { key: "liceu", nume: "Toate" },
  { key: "opere", nume: "Conținutul operelor" },
  { key: "interpretari", nume: "Interpretări și semnificații" },
  { key: "critica", nume: "Critici și context" },
  { key: "teorie", nume: "Teorie literară" },
  { key: "subiect1a", nume: "Subiectul I A" },
  { key: "argumentativ", nume: "Text argumentativ" },
  { key: "corectare", nume: "Enunțuri de corectat" },
];

/** Jocurile care se salvează: numele și din ce se poate juca la fiecare. `toate`: cum se
 *  numește runda fără temă. Un joc nou se scrie și aici. */
export const JOCURI_SALVATE = {
  flashgame: { nume: "FlashGame", teme: [...TEME_FLASH, ...TEME_FLASH_12.map((t) => ({ ...t, nume: `Clasa a 12-a: ${t.key === "liceu" ? "toate temele" : t.nume}` }))], toate: "Toate temele" },
  verbgame: { nume: "VerbGame", teme: TEME_VERB, toate: "Toate modurile" },
};

/** Ce am eu la fiecare joc: { flashgame: { runde, medie, record, recorduri, puncte, rezervor } }.
 *  `recorduri` e pe teme („toate” = din toate), cu tot cu bonus și viteză; `puncte`, numai la VerbGame: cele
 *  mai multe, pe niveluri; `rezervor`: { are, din }. null = n-a mers. */
export async function jocurileMele() {
  const { data, error } = await cere("jocurile_mele");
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
      .select("id, user_id, joc, tema, ceas, total, corecte, punctaj, bonus, viteza, inceputa, terminata, nivel, puncte, vieti")
      .not("terminata", "is", null);
    if (elev) q = q.eq("user_id", elev);
    const { data, error } = await q.order("terminata", { ascending: false }).order("id").range(de, de + 999);
    if (error) { console.warn("aduRundele:", error.message); return null; }
    toate.push(...(data || []).map((r) => ({
      id: r.id, elev: r.user_id, joc: r.joc, tema: r.tema, ceas: r.ceas, total: r.total,
      corecte: r.corecte, punctaj: r.punctaj, bonus: r.bonus || 0, viteza: r.viteza || 0, nivel: r.nivel, puncte: r.puncte, vieti: r.vieti,
      cand: Date.parse(r.terminata), durata: Math.max(0, Date.parse(r.terminata) - Date.parse(r.inceputa)),
    })));
    if ((data || []).length < 1000) return toate;
  }
}

/** Întrebările (ori verbele) unei runde terminate, cu ce s-a răspuns și cu răspunsurile
 *  corecte. `r`: runda, cum vine din aduRundele. */
export async function revedeRunda(r) {
  const { data, error } = await cere(r.joc === "verbgame" ? "verb_revede" : "flash_revede", { p_runda: r.id });
  if (error) { console.warn("revedeRunda:", error.message); return null; }
  return Array.isArray(data) ? data : null;
}
