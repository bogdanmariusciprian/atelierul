// =========================================================
// Authentication helpers — Google sign-in via Supabase.
// Shared by Community and Planner zones (DRY).
// =========================================================
import { supabase } from "./supabase-client.js";

/**
 * Start Google OAuth sign-in.
 * @param {string} redirectTo Where Google returns the user. Defaults to the
 *   current page (minus any #hash) so the session is captured where the flow
 *   began. Must be on the Redirect URLs allow-list in the Supabase dashboard.
 */
export async function signInWithGoogle(redirectTo = window.location.href.split("#")[0]) {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) throw error;
  return data;
}

/* UNDE SE ÎNTOARCE DUPĂ CONECTARE. Pagina care l-a trimis la „Intră în cont” își lasă
   adresa aici, iar pagina de conectare îl duce înapoi la ea, nu la forum. Stă numai
   în fila aceasta (sessionStorage) și nu mai contează după un sfert de oră. */
const CHEIE_INTOARCERE = "atelier:inapoi";

export function intoarceAiciDupaConectare() {
  try {
    sessionStorage.setItem(CHEIE_INTOARCERE,
      JSON.stringify({ unde: location.pathname + location.search + location.hash, la: Date.now() }));
  } catch { /* fără memorie în browser: ajunge la forum, ca oricine */ }
}

/** Adresa lăsată, ori null. Numai o pagină de pe site (începe cu un singur „/”). */
export function loculDeIntoarcere() {
  try {
    const x = JSON.parse(sessionStorage.getItem(CHEIE_INTOARCERE) || "null");
    return x && Date.now() - x.la < 15 * 60000 && /^\/(?![\/\\])/.test(x.unde) ? x.unde : null;
  } catch { return null; }
}

export function uitaLoculDeIntoarcere() {
  try { sessionStorage.removeItem(CHEIE_INTOARCERE); } catch { /* n-are ce uita */ }
}

/** Sign the current user out. */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Get the current logged-in user, or null. */
export async function getCurrentUser() {
  const { data } = await supabase.auth.getUser();
  return data?.user ?? null;
}

/** Subscribe to auth state changes (login/logout). */
export function onAuthChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
}
