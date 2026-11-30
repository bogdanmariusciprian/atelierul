// =========================================================
// TABLA DE REDACTARE (0121): lucrările, ora și cine scrie acum.
//
// LUCRAREA e un rând în `learn_lessons_boards` (0074), sub lecția
// „lectura-redactare-enunturi”. A elevului stă în contul lui; ale clasei și
// modelele profesorului, în contul profesorului. Tot ce e scris stă în `data`
// (forma o știe `tabla-redactare-trepte.js`).
//
// SCRIEREA trece prin `redactare_scrie`, care pune lucrarea doar dacă nu s-a
// schimbat între timp (`rev`); altfel întoarce lucrarea de acum. La oră scriu
// deodată profesorul și elevul: așa niciunul nu șterge ce a scris celălalt.
//
// ORA e un singur rând, `redactare_ora`: ce lucrare e pe tablă, cine o vede,
// treapta profesorului, fișele lecției. Îl scrie doar profesorul; îl citesc el,
// elevul orei și, la ora cu toată clasa, oricine.
//
// CINE SCRIE ACUM nu stă în bază: elevul de la meditații care scrie singur se
// arată pe un canal Realtime („presence”), care se golește singur când închide
// pagina; la oră, elevul spune pe același canal în ce câmp scrie.
// =========================================================
import { supabase } from "./supabase-client.js";
import { tutoringPupils } from "./pupils-repo.js";

export const LECTIE = "lectura-redactare-enunturi";
export const SLUG = "redactare-enunturi";
export { urcaFisa, adresaFisa, stergeFisierFisa } from "./tabla-live-repo.js";

const COLOANE = "id, user_id, title, data, updated_at";

/** Cine sunt, după sesiunea de acum (id-ul din bază) ori null. */
export async function eu() {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  } catch { return null; }
}

/** `laSchimbare(id | null)` când cineva intră în cont ori iese, pe pagina asta. */
export function laSchimbareaContului(laSchimbare) {
  supabase.auth.onAuthStateChange((ev, sesiune) => {
    if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") laSchimbare(sesiune?.user?.id || null);
  });
}

/** Sunt elev la meditații (ori profesorul)? `false` și la eroare. */
export async function laMeditatii() {
  const { data, error } = await supabase.rpc("has_planner_access");
  if (error) { console.warn("laMeditatii:", error.message); return false; }
  return !!data;
}

/** Elevii de la meditații (doar profesorul îi vede): [{ userId, name }]. Aruncă la eroare. */
export async function eleviiMeditatii() {
  return (await tutoringPupils()).map(({ userId, name }) => ({ userId, name }));
}

/* ---------------- lucrările ---------------- */

/** Lucrările tablei pe care le pot citi: ale mele ori, la profesor, ale tuturor. Aruncă la eroare. */
export async function listeazaLucrari({ aleTuturor = false, al = null } = {}) {
  let q = supabase.from("learn_lessons_boards").select(COLOANE).eq("lesson_slug", LECTIE);
  if (!aleTuturor && al) q = q.eq("user_id", al);
  const { data, error } = await q.order("updated_at", { ascending: false });
  if (error) throw new Error(error.message || "nu s-au putut citi lucrările");
  return data || [];
}

/** O lucrare, ori null (nu există ori nu am voie s-o văd). */
export async function citesteLucrarea(id) {
  const { data, error } = await supabase.from("learn_lessons_boards").select(COLOANE)
    .eq("id", id).eq("lesson_slug", LECTIE).maybeSingle();
  if (error) { console.warn("citesteLucrarea:", error.message); return null; }
  return data || null;
}

/**
 * O lucrare nouă. Cu `elev` (doar profesorul), în contul elevului, prin
 * `salveaza_lucrarea_elevului` (0109), care îi găsește singur un titlu liber.
 * Fără, în contul meu; un titlu luat primește „(2)”, „(3)”.
 * Întoarce rândul `{ id, user_id, title, data, updated_at }` ori `{ eroare }`.
 */
export async function lucrareNoua({ titlu, data, elev = null }) {
  if (elev) {
    const { data: id, error } = await supabase.rpc("salveaza_lucrarea_elevului", {
      p_elev: elev, p_lectie: LECTIE, p_titlu: titlu, p_data: data, p_id: null, p_nou: true,
    });
    if (error || !id) { console.warn("lucrareNoua (elev):", error?.message); return { eroare: "lucrarea nu s-a putut face în contul elevului" }; }
    return (await citesteLucrarea(id)) || { id, user_id: elev, title: titlu, data, updated_at: new Date().toISOString() };
  }
  const cine = await eu();
  if (!cine) return { eroare: "nu ești în cont" };
  for (let k = 1; k < 20; k++) {
    const t = k === 1 ? titlu : `${titlu} (${k})`;
    const { data: row, error } = await supabase.from("learn_lessons_boards")
      .insert({ user_id: cine, lesson_slug: LECTIE, title: t, data }).select(COLOANE).maybeSingle();
    if (row) return row;
    if (error?.code !== "23505") { console.warn("lucrareNoua:", error?.message); return { eroare: "lucrarea nu s-a putut face" }; }
  }
  return { eroare: "prea multe lucrări cu același titlu" };
}

/**
 * Pune lucrarea, dacă nu s-a schimbat de la `rev`. Întoarce `{ stare: "gata", rev }`,
 * `{ stare: "conflict", rev, data }` (lucrarea de acum), `{ stare: "inchis" | "lipsa" | "gresit" }`
 * ori `{ stare: "net" }`, când nu s-a putut întreba baza.
 */
export async function scrieLucrarea(id, rev, data) {
  const { data: r, error } = await supabase.rpc("redactare_scrie", { p_id: id, p_rev: rev, p_data: data });
  if (error) { console.warn("scrieLucrarea:", error.message); return { stare: "net" }; }
  return r && typeof r === "object" ? r : { stare: "net" };
}

/** Șterge o lucrare: a mea direct; a unui elev, prin `redactare_sterge` (doar profesorul). */
export async function stergeLucrarea(id, { aUnuiElev = false } = {}) {
  if (aUnuiElev) {
    const { data, error } = await supabase.rpc("redactare_sterge", { p_id: id });
    if (error) { console.warn("stergeLucrarea:", error.message); return false; }
    return !!data;
  }
  const { error } = await supabase.from("learn_lessons_boards").delete().eq("id", id).eq("lesson_slug", LECTIE);
  if (error) { console.warn("stergeLucrarea:", error.message); return false; }
  return true;
}

/**
 * Urmărește lucrările tablei pe care am voie să le văd: `laRand(rand)` la una
 * nouă ori schimbată, `laRand({ id, sters: true })` la una ștearsă (ștergerile
 * nu se pot filtra: vine doar id-ul). `laStare(conectat)`. Întoarce oprirea.
 */
export function urmaresteLucrarile(laRand, laStare = () => {}) {
  const canal = supabase.channel(`redactare-lucrari:${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "learn_lessons_boards", filter: `lesson_slug=eq.${LECTIE}` }, (p) => {
      try {
        if (p.eventType === "DELETE") { if (p.old?.id) laRand({ id: p.old.id, sters: true }); return; }
        if (p.new?.id) laRand(p.new);
      } catch (e) { console.warn("urmaresteLucrarile:", e?.message); }
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "learn_lessons_boards" }, (p) => {
      try { if (p.old?.id) laRand({ id: p.old.id, sters: true }); } catch { /* nimic */ }
    })
    .subscribe((s) => laStare(s === "SUBSCRIBED"));
  return () => { try { supabase.removeChannel(canal); } catch { /* deja închis */ } };
}

/* ---------------- ora ---------------- */

/** Rândul orei, dacă am voie să-l văd; altfel null. `{ eroare }` dacă nu s-a putut întreba. */
export async function citesteOra() {
  const { data, error } = await supabase.from("redactare_ora").select("*").eq("slug", SLUG).maybeSingle();
  if (error) { console.warn("citesteOra:", error.message); return { eroare: error.message }; }
  return data || null;
}

/** Schimbă ora (doar profesorul). `true` dacă a intrat. */
export async function puneOra(schimbari) {
  const { error } = await supabase.from("redactare_ora")
    .update({ ...schimbari, actualizat_la: new Date().toISOString() }).eq("slug", SLUG);
  if (error) { console.warn("puneOra:", error.message); return false; }
  return true;
}

/** Urmărește ora: `laOra(rand)` la fiecare schimbare pe care am voie s-o văd. Întoarce oprirea. */
export function urmaresteOra(laOra, laStare = () => {}) {
  const canal = supabase.channel(`redactare-ora:${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "redactare_ora", filter: `slug=eq.${SLUG}` }, (p) => {
      try { if (p.new?.slug === SLUG) laOra(p.new); } catch (e) { console.warn("urmaresteOra:", e?.message); }
    })
    .subscribe((s) => laStare(s === "SUBSCRIBED"));
  return () => { try { supabase.removeChannel(canal); } catch { /* deja închis */ } };
}

/* ---------------- cine scrie acum ---------------- */

/**
 * Canalul tablei: cine scrie singur acum (presence) și, la oră, în ce câmp scrie
 * elevul (un mesaj scurt). `laSinguri(lista)` primește `[{ e, l, n }]` (elevul,
 * lucrarea, treapta); `laScrie({ e, n, id })`.
 * Întoarce `{ arata(stare | null), scrie({ n, id }), opreste() }`.
 */
export function canalTabla({ cheie, laSinguri = () => {}, laScrie = () => {} }) {
  const canal = supabase.channel(`redactare-tabla:${SLUG}`, { config: { presence: { key: cheie || `vizitator-${Math.random().toString(36).slice(2)}` }, broadcast: { self: false } } });
  let gata = false;
  let deArata = null;
  const lista = () => Object.values(canal.presenceState()).flat()
    .filter((x) => x && typeof x.e === "string" && typeof x.l === "string")
    .map((x) => ({ e: x.e, l: x.l, n: Number(x.n) || null }));
  canal
    .on("presence", { event: "sync" }, () => { try { laSinguri(lista()); } catch (e) { console.warn("canalTabla:", e?.message); } })
    .on("broadcast", { event: "scrie" }, ({ payload }) => { try { if (payload?.e) laScrie(payload); } catch { /* nimic */ } })
    .subscribe(async (s) => {
      if (s !== "SUBSCRIBED") return;
      gata = true;
      if (deArata) await canal.track(deArata);
    });
  return {
    async arata(st) {
      deArata = st;
      if (!gata) return;
      try { if (st) await canal.track(st); else await canal.untrack(); } catch { /* nimic */ }
    },
    scrie(ev) { if (gata) canal.send({ type: "broadcast", event: "scrie", payload: ev }).catch(() => {}); },
    opreste() { try { supabase.removeChannel(canal); } catch { /* deja închis */ } },
  };
}
