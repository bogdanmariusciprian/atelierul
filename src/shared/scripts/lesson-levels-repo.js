// =========================================================
// Nivelurile din caruselul lecțiilor, pe cont (0174): câte au fost rezolvate și câte întrebări au
// ieșit din prima. Fără puncte: sunt antrenament. Vizitatorul le are numai pe dispozitivul lui.
// =========================================================
import { supabase } from "./supabase-client.js";

/** { nivel: câte din prima } pentru o lecție; {} dacă baza nu răspunde. */
export async function niveleleMele(slug) {
  const { data, error } = await supabase.from("learn_lesson_levels").select("nivel, din_prima").eq("slug", slug);
  if (error) { console.warn("learn_lesson_levels:", error.message); return {}; }
  return Object.fromEntries((data || []).map((r) => [r.nivel, r.din_prima]));
}

export async function salveazaNivelul(slug, nivel, dinPrima) {
  const { error } = await supabase.rpc("salveaza_nivel_lectie", { p_slug: slug, p_nivel: nivel, p_din_prima: dinPrima });
  if (error) console.warn("salveaza_nivel_lectie:", error.message);
}
