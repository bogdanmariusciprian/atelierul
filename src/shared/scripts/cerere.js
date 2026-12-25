// =========================================================
// O cerere către bază, făcută pentru un net slab: cel mult 8 secunde de așteptare, apoi încă trei încercări.
// Se retrimite numai ce s-a pierdut pe drum (fără internet, fără răspuns, serverul căzut); un „nu” al bazei
// rămâne „nu”. Funcțiile chemate de aici pot primi aceeași cerere de două ori: a doua oară întorc ce au scris
// la prima (flash_da, verb_da, joc_putere).
//
// Cât se reîncearcă, documentul primește evenimentul „cerere-reia”, iar la capăt „cerere-gata” (joc-tura.js
// scrie atunci „Netul merge greu…”).
// =========================================================
import { supabase } from "./supabase-client.js";

const TIMP = 8000, PAUZE = [400, 1200, 2500];
const somn = (ms) => new Promise((gata) => setTimeout(gata, ms));

/** S-a pierdut pe drum? Atunci are rost să se mai încerce. */
export function sAPierdut({ error, status }) {
  const s = Number(status) || 0;
  return !!error && (s === 0 || s === 408 || s === 429 || s >= 500 || (s === 401 && /jwt/i.test(String(error.message ?? ""))));
}

/** Cheamă funcția `fn` a bazei. `de`: de câte ori, cel mult. Întoarce { data, error, status }, ca supabase.rpc. */
export async function cere(fn, args = {}, { de = 4 } = {}) {
  let r, reia = false;
  for (let i = 1; ; i++) {
    const ctrl = new AbortController(), ceas = setTimeout(() => ctrl.abort(), TIMP);
    try { r = await supabase.rpc(fn, args).abortSignal(ctrl.signal); } catch (error) { r = { data: null, error, status: 0 }; }
    clearTimeout(ceas);
    if (i >= de || !sAPierdut(r)) break;
    if (!reia) { reia = true; document.dispatchEvent(new Event("cerere-reia")); }
    await somn(PAUZE[Math.min(i, PAUZE.length) - 1]);
  }
  if (reia) document.dispatchEvent(new Event("cerere-gata"));
  return r;
}
