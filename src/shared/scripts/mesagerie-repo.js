// =========================================================
// Chatul, partea dinspre bază (Supabase). Aceleași funcții ca baza falsă din proba
// locală (Ateliere/Pagini/mesagerie/fals-repo.js), deci mesagerie.js nu știe de unde vin
// mesajele. Regulile (cine ce vede, ce poate schimba) sunt în bază: 0122_chat.sql.
//
// Cum ajung mesajele pe loc, fără reîncărcare (ca la Facebook ori WhatsApp):
//   • un singur canal Realtime pe filă, deschis cât ești în cont: baza împinge
//     singură în pagină fiecare mesaj nou și fiecare schimbare (bife, retras);
//   • ce se pierde când netul cade ori fila stă mult în spate (Chrome încetinește
//     filele din spate) se recuperează la revenire: „tot ce s-a schimbat de atunci”
//     (updated_at), la fiecare reconectare a canalului, la întoarcerea în filă și
//     la revenirea netului;
//   • cu fila închisă: anunțurile Web Push (push_abonamente, funcția chat-push, sw.js).
//
// Cheile conversațiilor: profesorul are „u:<elev>” și „v:<e-mailul vizitatorului>”;
// elevul are „prof” (tot ce vorbește cu profesorul) și „u:<coleg>”.
// =========================================================
import { supabase } from "./supabase-client.js";
import { CURRENT_USER, isAdmin, isLoggedIn } from "./session.js";
import { MY_PROFILE } from "./community-data.js";
import { reportContent, fetchConversationLabels } from "./forum-repo.js";

const MIN = 60000;
export const POATE_RETRAGE_MS = 5 * MIN;   // cât timp poți retrage un mesaj (și în bază: chat_retrage)
const GALEATA = "chat-poze";
const COLS = "id, sender_id, recipient_id, to_admin, body, template_key, created_at, read_at, delivered_at, withdrawn_at, image_path, context, client_id, updated_at, guest_name, guest_email";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Cheia publică pentru anunțurile Web Push (VAPID). Cea privată stă doar în bază (push_config). */
export const VAPID_PUBLIC = "BAiNIoq48S0Lw0293SfB4hUelkyEI5WQI53X-kC017AE4zaKbILYKfjN8jFA3CUD2CRnXn2mW_Y-liQGqRvE9Ek";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const initiale = (n) => String(n || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
const isoMs = (t) => (t ? new Date(t).toISOString() : null);
const avatarUrl = (a) => (!a ? null : /^(https?:|\/)/.test(a) ? a : `/${a}`);

/* ---------- cine sunt ---------- */
/** Cine e în cont în fila asta (null = vizitator). */
export function eu() {
  if (!isLoggedIn() || !CURRENT_USER.authId) return null;
  const admin = isAdmin();
  const nume = admin ? "Profesorul" : CURRENT_USER.name || "Tu";
  return {
    id: CURRENT_USER.authId,
    nume,
    admin,
    puncte: Number(MY_PROFILE.points) || 0,
    avatar: avatarUrl(MY_PROFILE.avatar),
    culoare: CURRENT_USER.color || "#64748b",
    initiale: admin ? "P" : initiale(nume),
  };
}

/* ---------- oamenii (profiles), ținuți minte cât stă pagina deschisă ---------- */
const OAMENI = new Map();      // id → { id, nume, avatar, culoare, puncte, admin }
const ADMINI = new Set();
let MEDITATII = new Set();
let baza = null;               // promisiunea primei încărcări (profesorii, meditațiile)
function gata() {
  if (!baza) {
    baza = (async () => {
      const { data } = await supabase.from("profiles").select("id, display_name, avatar, avatar_color, points, role").eq("role", "admin");
      (data || []).forEach(puneOm);
      if (eu()?.admin) {
        const { data: m } = await supabase.from("planner_pupils").select("user_id");
        MEDITATII = new Set((m || []).map((r) => r.user_id));
      }
    })().catch(() => { baza = null; });
  }
  return baza || Promise.resolve();
}
function puneOm(p) {
  const admin = p.role === "admin";
  if (admin) ADMINI.add(p.id);
  OAMENI.set(p.id, { id: p.id, nume: admin ? "Profesorul" : p.display_name || "Membru", avatar: avatarUrl(p.avatar), culoare: p.avatar_color || "#64748b", puncte: p.points || 0, admin });
}
async function asiguraOameni(ids) {
  const lipsa = [...new Set(ids.filter((id) => id && UUID.test(id) && !OAMENI.has(id)))];
  if (!lipsa.length) return;
  const { data } = await supabase.from("profiles").select("id, display_name, avatar, avatar_color, points, role").in("id", lipsa);
  (data || []).forEach(puneOm);
}
const primulAdmin = () => [...ADMINI][0] || null;

/* ---------- pozele: găleată privată, deci adrese semnate (6 ore), ținute minte ---------- */
const POZE = new Map();        // cale → { url, pana }
async function pregatestePoze(randuri) {
  const acum = Date.now();
  const cai = [...new Set(randuri.map((r) => (!r.withdrawn_at ? r.image_path : null)).filter((c) => c && !(POZE.get(c)?.pana > acum + 10 * MIN)))];
  if (!cai.length) return;
  try {
    const { data } = await supabase.storage.from(GALEATA).createSignedUrls(cai, 6 * 3600);
    for (const d of data || []) if (d.signedUrl && d.path) POZE.set(d.path, { url: d.signedUrl, pana: acum + 6 * 3600 * 1000 });
  } catch { /* fără poză: bula arată doar textul */ }
}

/* ---------- rândul din bază → mesajul din pagină ---------- */
function cheiaPentru(r, e) {
  if (!e) return null;
  if (e.admin) {
    if (!r.sender_id) return r.guest_email ? `v:${String(r.guest_email).toLowerCase()}` : null;
    const altul = r.sender_id === e.id ? r.recipient_id : r.sender_id;
    return altul ? `u:${altul}` : null;
  }
  if (r.to_admin || ADMINI.has(r.sender_id) || ADMINI.has(r.recipient_id)) return "prof";
  const altul = r.sender_id === e.id ? r.recipient_id : r.sender_id;
  return altul ? `u:${altul}` : null;
}
function public_(r, e = eu()) {
  const retras = !!r.withdrawn_at;
  return {
    id: r.id,
    clientId: r.client_id || null,
    de: r.sender_id,
    catre: r.recipient_id,
    mine: !!e && r.sender_id === e.id,
    text: retras ? "" : r.body || "",
    sablon: !!r.template_key,
    la: isoMs(r.created_at),
    _la: r.created_at,                   // ora exactă, pentru „mesaje mai vechi”
    primit: isoMs(r.delivered_at),
    citit: isoMs(r.read_at),
    retras,
    imagine: retras || !r.image_path ? null : POZE.get(r.image_path)?.url || null,
    cale: retras ? null : r.image_path || null,
    context: retras ? null : r.context || null,
    laProf: !!r.to_admin,
    vizitator: r.sender_id ? null : { nume: r.guest_name || null, email: String(r.guest_email || "").toLowerCase() },
    actualizat: isoMs(r.updated_at || r.created_at),
    cheie: cheiaPentru(r, e),
  };
}

/** Cine e de partea cealaltă a unei conversații. */
export function despre(cheie, c = {}) {
  if (cheie === "prof") return { tip: "prof", nume: "Profesorul", persoana: primulAdmin(), avatar: null, culoare: "#088060", initiale: "P" };
  if (cheie.startsWith("v:")) {
    const email = cheie.slice(2);
    const v = c.vizitator || {};
    return { tip: "vizitator", nume: v.nume || email, email, persoana: null, avatar: null, culoare: "#64748b", initiale: initiale(v.nume || email) };
  }
  const id = cheie.slice(2);
  const o = OAMENI.get(id) || { nume: "Membru" };
  return { tip: eu()?.admin ? "elev" : "coleg", nume: o.nume, persoana: id, avatar: o.avatar || null, culoare: o.culoare || "#64748b", initiale: initiale(o.nume), meditatii: MEDITATII.has(id) };
}

/** Cheia conversației cu un om (după id): la elev, profesorul e „prof”. */
export async function cheiaPentruOm(id) {
  const e = eu();
  if (!e || !UUID.test(String(id))) return null;
  await gata();
  return !e.admin && ADMINI.has(id) ? "prof" : `u:${id}`;
}

/* ---------- citirea ---------- */
export async function conversatii() {
  const e = eu();
  if (!e) return [];
  await gata();
  const { data: k, error } = await supabase.rpc("chat_conversatii");
  if (error) throw error;
  const ids = (k || []).map((x) => x.ultimul_id).filter(Boolean);
  let randuri = [];
  if (ids.length) {
    const r = await supabase.from("social_messages").select(COLS).in("id", ids);
    if (r.error) throw r.error;
    randuri = r.data || [];
  }
  await asiguraOameni([...(k || []).map((x) => (x.cheie.startsWith("u:") ? x.cheie.slice(2) : null)), ...randuri.flatMap((r) => [r.sender_id, r.recipient_id])]);
  await pregatestePoze(randuri);
  const etichete = e.admin ? await fetchConversationLabels().catch(() => ({})) : {};
  const dupaId = new Map(randuri.map((r) => [r.id, r]));
  const lista = (k || []).map((x) => {
    const r = dupaId.get(x.ultimul_id);
    const c = { cheie: x.cheie, ultimul: r ? public_(r, e) : null, necititeIds: x.necitite || [], numar: Number(x.numar) || 0 };
    if (x.cheie.startsWith("v:") && r) c.vizitator = { nume: r.guest_name || null, email: x.cheie.slice(2) };
    return { ...c, ...despre(x.cheie, c), eticheta: x.cheie.startsWith("u:") ? etichete[x.cheie.slice(2)] || null : null };
  });
  if (!e.admin && !lista.some((c) => c.cheie === "prof")) lista.push({ cheie: "prof", ultimul: null, necititeIds: [], numar: 0, ...despre("prof"), eticheta: null });
  return lista.sort((a, b) => (b.ultimul?.la || "").localeCompare(a.ultimul?.la || ""));
}

/** Filtrul unei conversații (aceeași împărțire ca în chat_conversatii). */
function filtru(q, cheie, e) {
  const admini = [...ADMINI].join(",");
  if (cheie === "prof" && !e.admin) {
    const spreAdmin = admini ? `,and(sender_id.eq.${e.id},recipient_id.in.(${admini})),and(sender_id.in.(${admini}),recipient_id.eq.${e.id})` : "";
    return q.or(`and(sender_id.eq.${e.id},to_admin.eq.true)${spreAdmin}`);
  }
  if (cheie.startsWith("v:") && e.admin) return q.is("sender_id", null).eq("to_admin", true).eq("guest_email", cheie.slice(2));
  const x = cheie.slice(2);
  if (!cheie.startsWith("u:") || !UUID.test(x)) return null;
  if (e.admin) return q.or(`and(sender_id.eq.${x},to_admin.eq.true),and(sender_id.eq.${x},recipient_id.eq.${e.id}),and(sender_id.eq.${e.id},recipient_id.eq.${x})`);
  return q.or(`and(sender_id.eq.${e.id},recipient_id.eq.${x},to_admin.eq.false),and(sender_id.eq.${x},recipient_id.eq.${e.id})`);
}
/** Mesajele unei conversații, pe pagini: ultimele `cate`, dinainte de `inainte`. */
export async function mesaje(cheie, { inainte = null, cate = 30 } = {}) {
  const e = eu();
  if (!e) return { lista: [], maiSunt: false };
  await gata();
  let q = filtru(supabase.from("social_messages").select(COLS).order("created_at", { ascending: false }).limit(cate + 1), cheie, e);
  if (!q) return { lista: [], maiSunt: false };
  if (inainte) q = q.lt("created_at", inainte);
  const [{ data, error }] = await Promise.all([q, !e.admin && cheie.startsWith("u:") && !inainte ? incarcaCota(cheie.slice(2), e) : null]);
  if (error) throw error;
  const randuri = (data || []).slice(0, cate).reverse();
  // și omul conversației, chiar fără niciun mesaj încă (o conversație abia începută)
  await asiguraOameni([cheie.startsWith("u:") ? cheie.slice(2) : null, ...randuri.flatMap((r) => [r.sender_id, r.recipient_id])]);
  await pregatestePoze(randuri);
  return { lista: randuri.map((r) => public_(r, e)), maiSunt: (data || []).length > cate };
}
/** Tot ce s-a schimbat după un moment: mesaje noi, bife, retrase (cu un minut de
 *  rezervă, pentru ceasurile care nu bat la fel; dublurile le scoate pagina). */
export async function mesajeDupa(dupa) {
  const e = eu();
  if (!e) return [];
  await gata();
  const de = new Date(Date.parse(dupa) - MIN).toISOString();
  const { data, error } = await supabase.from("social_messages").select(COLS).gt("updated_at", de).order("updated_at", { ascending: true }).limit(500);
  if (error) throw error;
  await asiguraOameni((data || []).flatMap((r) => [r.sender_id, r.recipient_id]));
  await pregatestePoze(data || []);
  return (data || []).map((r) => public_(r, e)).filter((m) => m.cheie);
}
/** Caută în mesaje (fără diacritice): în ultimele 1000 pe care le vezi. */
export async function cauta(q) {
  const e = eu();
  const n = norm(q);
  if (!e || n.length < 2) return [];
  await gata();
  const { data, error } = await supabase.from("social_messages").select(COLS).is("withdrawn_at", null).order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  const gasite = (data || []).filter((r) => norm(r.body).includes(n) || norm(r.guest_name).includes(n)).slice(0, 20);
  await asiguraOameni(gasite.flatMap((r) => [r.sender_id, r.recipient_id]));
  return gasite.map((r) => public_(r, e)).filter((m) => m.cheie);
}

/* ---------- mesajele libere între colegi (cât le dau punctele; le numără baza) ---------- */
const COTE = new Map();        // coleg → { ramase }
async function incarcaCota(x, e) {
  if (!UUID.test(x)) return;
  const { count } = await supabase.from("social_messages").select("id", { count: "exact", head: true })
    .eq("sender_id", e.id).eq("recipient_id", x).eq("to_admin", false).is("template_key", null);
  const voie = 3 + Math.floor((e.puncte || 0) / 100);
  COTE.set(x, { ramase: Math.max(0, voie - (count || 0)) });
}
/** Câte mesaje libere mai ai cu un coleg (null: încă nu se știe). */
export function cotaLibera(cheie) {
  return cheie.startsWith("u:") ? COTE.get(cheie.slice(2)) || null : null;
}

/* ---------- scrierea ---------- */
function eroareDin(error) {
  const t = `${error?.message || ""} ${error?.code || ""}`;
  if (/fetch|network|Failed|timeout|AbortError/i.test(t) || !navigator.onLine) return "net";
  if (/JWT|401|not signed in|PGRST301/i.test(t)) return "cont";
  return null;
}
async function randDupaClient(e, clientId) {
  const { data } = await supabase.from("social_messages").select(COLS).eq("sender_id", e.id).eq("client_id", clientId).maybeSingle();
  return data || null;
}
export async function trimite({ cheie, text = "", sablon = false, imagine = null, context = null, clientId }) {
  const e = eu();
  if (!e) return { eroare: "cont" };
  if (!navigator.onLine) return { eroare: "net" };
  await gata();
  try {
    let cale = null;
    if (imagine) {
      cale = `${e.id}/${clientId}.jpg`;
      const blob = await (await fetch(imagine)).blob();
      const { error } = await supabase.storage.from(GALEATA).upload(cale, blob, { contentType: "image/jpeg", upsert: true });
      if (error) return { eroare: eroareDin(error) };
      POZE.set(cale, { url: imagine, pana: Date.now() + 3600 * 1000 });   // până vine adresa semnată
    }
    const x = cheie.startsWith("u:") ? cheie.slice(2) : null;
    if (x && !UUID.test(x)) return { eroare: null };
    // colegii: mesajul liber trece prin bază, care numără câte mai ai
    if (x && !e.admin && !sablon) {
      const { data, error } = await supabase.rpc("send_free_message", { p_recipient: x, p_body: text, p_client_id: clientId });
      if (error) return { eroare: eroareDin(error) };
      if (data?.error) return { eroare: { quota: "cota", "too-long": "lung" }[data.error] || null };
      if (typeof data?.remaining === "number") COTE.set(x, { ramase: data.remaining });
      const r = await randDupaClient(e, clientId);
      return r ? { mesaj: public_(r, e) } : { eroare: null };
    }
    const rand = { sender_id: e.id, body: text, client_id: clientId, image_path: cale, context: context || null };
    if (cheie === "prof" && !e.admin) Object.assign(rand, { to_admin: true, recipient_id: null });
    else if (x) Object.assign(rand, { to_admin: false, recipient_id: x, template_key: sablon && !e.admin ? "sablon" : null });
    else return { eroare: null };
    const { data, error } = await supabase.from("social_messages").insert(rand).select(COLS).single();
    if (error) {
      // a ajuns deja (răspunsul s-a pierdut pe drum): îl iau pe cel din bază
      if (error.code === "23505") { const r = await randDupaClient(e, clientId); if (r) return { mesaj: public_(r, e) }; }
      return { eroare: eroareDin(error) };
    }
    await pregatestePoze([data]);
    return { mesaj: public_(data, e) };
  } catch {
    return { eroare: "net" };
  }
}
export async function marcheazaCitite(cheie) {
  if (!eu()) return 0;
  const { data } = await supabase.rpc("chat_marcheaza_citite", { p_cheie: cheie });
  return data || 0;
}
/** Mi-au ajuns mesajele (la cel care le-a scris apar două bife). */
export async function confirmaPrimite() {
  if (!eu()) return 0;
  const { data } = await supabase.rpc("chat_confirma_primite");
  return data || 0;
}
export async function retrage(id) {
  const { data, error } = await supabase.rpc("chat_retrage", { p_id: id });
  if (error) return { eroare: eroareDin(error) || "nu" };
  if (data?.ok && data.poza) supabase.storage.from(GALEATA).remove([data.poza]).catch(() => {});
  return data?.ok ? { ok: true } : { eroare: data?.eroare || "nu" };
}
/** Semnalează un mesaj, cu motivul (îl vede profesorul, la Moderare). */
export async function raporteaza(id, motiv) {
  return (await reportContent("message", id, motiv)) ? { ok: true } : { eroare: "nu" };
}
export async function puneEticheta(cheie, eticheta) {
  const e = eu();
  const x = cheie.slice(2);
  if (!e?.admin || !cheie.startsWith("u:") || !UUID.test(x)) return { eroare: "nu" };
  const { error } = eticheta
    ? await supabase.from("social_messages_labels").upsert({ user_id: x, label: eticheta, updated_at: new Date().toISOString() })
    : await supabase.from("social_messages_labels").delete().eq("user_id", x);
  return error ? { eroare: "nu" } : { ok: true };
}

/* ---------- răspunsurile rapide ale profesorului (app_settings, nepublice) ---------- */
const CHEIE_RAPIDE = "chat_raspunsuri_rapide";
const RAPIDE_INITIAL = [
  "Mulțumesc, am primit. Mă uit diseară și îți răspund.",
  "Trimite-mi o poză cu ce ai scris și îți spun ce să schimbi.",
  "Lămurim asta la oră, data viitoare.",
  "Foarte bine! Continuă așa.",
  "Uită-te întâi în lecție, la exemplul rezolvat, apoi scrie-mi dacă tot nu e clar.",
];
export async function raspunsuriRapide() {
  if (!eu()?.admin) return [];
  const { data } = await supabase.from("app_settings").select("value").eq("key", CHEIE_RAPIDE).maybeSingle();
  if (!data) return [...RAPIDE_INITIAL];
  try { const l = JSON.parse(data.value); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch { return []; }
}
export async function salveazaRaspunsuriRapide(lista) {
  if (!eu()?.admin) return { eroare: "nu" };
  const { error } = await supabase.from("app_settings").upsert({ key: CHEIE_RAPIDE, value: JSON.stringify(lista.filter(Boolean)), is_public: false, updated_at: new Date().toISOString() });
  return error ? { eroare: "nu" } : { ok: true };
}

/* ---------- profesorul începe o conversație ---------- */
let eleviCache = null;
export async function elevi(q = "") {
  const e = eu();
  if (!e?.admin) return [];
  await gata();
  if (!eleviCache || Date.now() - eleviCache.la > 2 * MIN) {
    const { data } = await supabase.from("profiles").select("id, display_name, avatar, avatar_color, points, role").neq("role", "admin");
    (data || []).forEach(puneOm);
    eleviCache = { la: Date.now(), ids: (data || []).map((p) => p.id) };
  }
  const n = norm(q);
  return eleviCache.ids.map((id) => OAMENI.get(id)).filter((o) => o && (!n || norm(o.nume).includes(n)))
    .map((o) => ({ ...o, initiale: initiale(o.nume), meditatii: MEDITATII.has(o.id) }))
    .sort((a, b) => (b.meditatii - a.meditatii) || a.nume.localeCompare(b.nume, "ro"));
}

/* ---------- vizitatorul (fără cont) ---------- */
export async function scrieVizitator({ nume = "", email = "", text = "", capcana = "", context = null }) {
  if (capcana) return { ok: true };   // un robot a completat câmpul ascuns: pare trimis, dar nu pleacă
  if (!navigator.onLine) return { eroare: "net" };
  const { data, error } = await supabase.rpc("contact_teacher", { p_name: nume, p_email: email, p_body: text, p_context: context });
  if (error) return { eroare: eroareDin(error) || "nu" };
  if (data?.ok) return { ok: true };
  return { eroare: data?.eroare || "nu", minute: data?.minute };
}

/* ---------- prezența și „de obicei răspunde…” ---------- */
/** Prezența o ține presence.js (un puls pe minut, în tot site-ul). */
export function semnal() {}
/** Când a fost văzut ultima oară pe site (ms; 0 = nu se știe). */
export async function vazutLa(id) {
  if (!id || !UUID.test(id)) return 0;
  const { data } = await supabase.from("profiles").select("last_seen_at").eq("id", id).maybeSingle();
  return Date.parse(data?.last_seen_at || 0) || 0;
}
let timp = null;
/** Cât îi ia de obicei profesorului să răspundă (ms), din conversațiile adevărate. */
export async function timpRaspuns() {
  if (!timp) timp = supabase.rpc("chat_timp_raspuns").then(({ data }) => (typeof data === "number" ? data * 1000 : null), () => null);
  return timp;
}

/* =========================================================
   Realtime: un singur canal pe filă. La fiecare (re)abonare, pagina recuperează
   ce a pierdut (laReconectare); un canal căzut se reface singur.
   ========================================================= */
const ascultatori = new Set();
let canal = null;
let pornitPentru = null;       // contul pentru care e deschis canalul
let coada = Promise.resolve(); // evenimentele, în ordinea în care au venit
let incercari = 0, ceasRefacere = null, stareCanal = "inchis", deLa = 0;

function trimiteMai(tip, rand) {
  coada = coada.then(async () => {
    const e = eu();
    if (!e || e.id !== pornitPentru) return;
    await gata();
    await asiguraOameni([rand.sender_id, rand.recipient_id]);
    await pregatestePoze([rand]);
    const m = public_(rand, e);
    if (!m.cheie) return;
    ascultatori.forEach((a) => (tip === "ins" ? a.laMesaj?.(m) : a.laSchimbare?.(m)));
  }).catch(() => {});
}
async function deschideCanalul() {
  const e = eu();
  if (!e || canal) return;
  pornitPentru = e.id;
  stareCanal = "se-leaga";
  deLa = Date.now();
  // canalul are nevoie de cheia contului (altfel baza nu știe cui să-i trimită)
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.access_token) await supabase.realtime.setAuth(data.session.access_token);
  } catch { /* merge și cu cheia pe care o are deja */ }
  if (canal || eu()?.id !== pornitPentru) return;
  const c = supabase.channel(`chat:${e.id}:${Math.random().toString(36).slice(2, 8)}`);
  canal = c;
  c.on("postgres_changes", { event: "INSERT", schema: "public", table: "social_messages" }, (p) => trimiteMai("ins", p.new))
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "social_messages" }, (p) => trimiteMai("upd", p.new))
    .subscribe((st) => {
      if (canal !== c) return;
      if (st === "SUBSCRIBED") {
        stareCanal = "legat";
        incercari = 0;
        ascultatori.forEach((a) => a.laReconectare?.());
      } else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || st === "CLOSED") {
        stareCanal = "cazut";
        refaCanalul();
      }
    });
}
function inchideCanalul() {
  clearTimeout(ceasRefacere);
  const c = canal;
  canal = null;
  stareCanal = "inchis";
  if (c) supabase.removeChannel(c).catch(() => {});
}
/** Canalul a căzut: îl refac, tot mai rar (1 s, 2 s, 5 s, 10 s, apoi la 30 s). */
function refaCanalul() {
  clearTimeout(ceasRefacere);
  const pauza = [1000, 2000, 5000, 10000][incercari] ?? 30000;
  incercari++;
  ceasRefacere = setTimeout(() => {
    if (!ascultatori.size || !eu()) return;
    inchideCanalul();
    deschideCanalul();
  }, pauza);
}
/** Pagina s-a întors (fila în față, netul înapoi): canalul e viu? Dacă nu, îl refac pe loc. */
export function verificaCanalul() {
  if (!ascultatori.size || !eu()) return;
  try { if (!supabase.realtime.isConnected()) supabase.realtime.connect(); } catch { /* nimic */ }
  if (!canal || (stareCanal !== "legat" && Date.now() - deLa > 8000)) {
    incercari = 0;
    inchideCanalul();
    deschideCanalul();
  }
}
/** Abonarea: { laMesaj, laSchimbare, laReconectare } → oprește(). */
export function urmareste(a) {
  ascultatori.add(a);
  if (eu() && pornitPentru !== eu().id) inchideCanalul();
  deschideCanalul();
  return () => {
    ascultatori.delete(a);
    if (!ascultatori.size) { inchideCanalul(); pornitPentru = null; }
  };
}
/** La ieșirea din cont ori la schimbarea lui: ce se știa despre celălalt cont se uită. */
export function uita() {
  COTE.clear();
  eleviCache = null;
  MEDITATII = new Set();
  baza = null;
}

/* =========================================================
   Anunțurile cu site-ul închis (Web Push). Abonarea e a browserului; baza ține
   minte al cui cont e (chat_aboneaza), ca să știe cui îi duce anunțul.
   ========================================================= */
const cheieServer = () => {
  const s = atob(VAPID_PUBLIC.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
export const poatePush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** sw.js, odată pornit (fără el, „ready” n-ar veni niciodată: după 5 secunde, nimic). */
const inregistrarea = () => Promise.race([navigator.serviceWorker.ready, new Promise((ok) => setTimeout(() => ok(null), 5000))]);
export async function aboneazaPush() {
  if (!poatePush() || !eu() || Notification.permission !== "granted") return false;
  try {
    const reg = await inregistrarea();
    if (!reg) return false;
    let s = await reg.pushManager.getSubscription();
    if (!s) {
      try { s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cheieServer() }); }
      catch {
        // o abonare veche, cu altă cheie: o scot și fac una nouă
        await (await reg.pushManager.getSubscription())?.unsubscribe().catch(() => {});
        s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cheieServer() });
      }
    }
    const { error } = await supabase.rpc("chat_aboneaza", { p_abonare: s.toJSON() });
    return !error;
  } catch {
    return false;
  }
}
export async function dezaboneazaPush({ dinBaza = true } = {}) {
  if (!poatePush()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration("/");
    const s = await reg?.pushManager.getSubscription();
    if (!s) return;
    if (dinBaza && eu()) await supabase.rpc("chat_dezaboneaza", { p_endpoint: s.endpoint });
    await s.unsubscribe();
  } catch { /* nimic */ }
}
