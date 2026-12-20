// =========================================================
// PUTERILE din jocuri (migrarea 0155): 50:50, timpul înghețat și scutul.
//
// Se câștigă cu răspunsuri bune la rând și se folosesc în aceeași rundă. La rundele din cont le ține
// socoteala serverul: el spune când vine una, ce variante ascunde 50:50 și când apără scutul. Fără cont
// (și la profesor) socoteala o ține jocul, după aceeași regulă; serverul spune numai ce variante se pot
// ascunde și, la scut, dacă prima încercare e bună. Desenul lor e în joc-puteri.js.
// =========================================================
import { supabase } from "./supabase-client.js";

/** La al câtelea răspuns bun la rând vine fiecare. Aceeași regulă e în bază (_joc_putere_noua). */
const PRAGURI = { verbgame: { 3: "j", 6: "t", 10: "s" }, flashgame: { 3: "j", 5: "t", 8: "s" } };
/** Cât stă înghețat cronometrul. */
export const INGHETAT = 10000;

/** Ce putere aduce al `sir`-lea răspuns bun la rând; null = niciuna. `cate`: câte variante are o întrebare.
 *  Unde una n-ar avea rost, vine alta: fără cronometru nu se îngheață nimic, iar cu două variante nu e 50:50. */
export function puterePrag(joc, ceas, cate, sir) {
  const ce = PRAGURI[joc][sir];
  if (ce === "j" && cate < 3) return ceas ? "t" : "s";
  if (ce === "t" && !ceas) return cate >= 3 ? "j" : "s";
  return ce || null;
}

/** Ce se poate câștiga într-o rundă, fiecare cu primul prag la care vine: [["j", 3], ["t", 6], ["s", 10]]. */
export function felurile(joc, ceas, cate) {
  const are = new Map();
  for (const sir of Object.keys(PRAGURI[joc]).map(Number)) {
    const ce = puterePrag(joc, ceas, cate, sir);
    if (!are.has(ce)) are.set(ce, sir);
  }
  return ["j", "t", "s"].filter((ce) => are.has(ce)).map((ce) => [ce, are.get(ce)]);
}

/** O putere folosită la întrebarea `loc` (de la 1) a unei runde din cont: "j" ori "t".
 *  { ascunse: [variantele de ascuns, cum le-a dat serverul], puteri: { j, t, s } }; null = n-a mers. */
export async function folosestePuterea(runda, loc, ce) {
  const { data, error } = await supabase.rpc("joc_putere", { p_runda: runda, p_loc: loc, p_ce: ce });
  if (error || !data || data.error) { console.warn("folosestePuterea:", error?.message || data?.error); return null; }
  return { ascunse: Array.isArray(data.ascunse) ? data.ascunse : [], puteri: data.puteri };
}

/** Fără cont: ce variante ascunde 50:50 la o întrebare de FlashGame. `fara`: cea încercată deja, după scut. */
export async function jumatateFlash(id, fara = null) {
  const { data, error } = await supabase.rpc("flash_jumatate", { p_id: id, p_fara: fara == null ? null : String(fara) });
  if (error || !Array.isArray(data?.ascunse)) { console.warn("jumatateFlash:", error?.message); return null; }
  return { ascunse: data.ascunse };
}

/** Fără cont: ce variante ascunde 50:50 la un verb (`q`: cum l-a primit jocul). */
export async function jumatateVerb(q) {
  const { data, error } = await supabase.rpc("verb_jumatate", { p_id: q.id, p_aur: !!q.aur, p_variante: q.variante });
  if (error || !Array.isArray(data?.ascunse)) { console.warn("jumatateVerb:", error?.message); return null; }
  return { ascunse: data.ascunse };
}

/** Fără cont, cu scutul pregătit: e bună încercarea? Fără să spună care era răspunsul și fără să numere.
 *  null = n-a mers (atunci se verifică pe drumul obișnuit). */
export async function incercareFlash(id, raspuns) {
  const { data, error } = await supabase.rpc("flash_incearca", { p_id: id, p_raspuns: String(raspuns ?? "") });
  if (error || typeof data?.bun !== "boolean") { console.warn("incercareFlash:", error?.message); return null; }
  return data.bun;
}
