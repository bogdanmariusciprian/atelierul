// =========================================================
// chat-push: anunțul unui mesaj nou, trimis în browserele omului (Web Push),
// ca să-l afle și cu site-ul închis ori cu Chrome strâns în bară.
//
// O cheamă baza (0122, chat_push_anunta), la fiecare mesaj nou al cuiva care are
// anunțurile pornite: { id } plus parola din push_config, în antetul x-chat-secret.
// Funcția citește mesajul, află cui îi e adresat (profesorului, ori elevului), și
// trimite anunțul, criptat (RFC 8291) și semnat (VAPID, RFC 8292), prin serviciul
// de anunțuri al fiecărui browser. Un browser care nu mai vrea anunțuri (404, 410)
// e scos din listă. Pagina (sw.js) arată anunțul doar dacă site-ul nu e chiar în față.
// =========================================================
import * as webpush from "jsr:@negrel/webpush@0.5.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Config = { secret: string; server: webpush.ApplicationServer };
let config: Promise<Config> | null = null;
function iaConfig(): Promise<Config> {
  if (!config) {
    config = (async () => {
      const { data, error } = await db.from("push_config").select("vapid_jwk, secret").eq("id", 1).single();
      if (error || !data) throw new Error(`push_config: ${error?.message ?? "lipsește"}`);
      const vapidKeys = await webpush.importVapidKeys(data.vapid_jwk, { extractable: false });
      const server = await webpush.ApplicationServer.new({ contactInformation: "https://atelierulderomana.ro", vapidKeys });
      return { secret: data.secret as string, server };
    })();
    config.catch(() => { config = null; });
  }
  return config;
}

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

/** Compară parola fără să lase timpul să spună câte litere s-au potrivit. */
function egale(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Proba: un browser inventat, la Google. Răspunsul (o eroare de „nu există”) arată
 *  că semnătura și criptarea s-au făcut; o semnătură greșită ar da 401/403. */
async function proba(c: Config) {
  const k = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
  const p256dh = b64url(new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey)));
  const auth = b64url(crypto.getRandomValues(new Uint8Array(16)));
  try {
    await c.server.subscribe({ endpoint: "https://fcm.googleapis.com/fcm/send/proba-atelier-0", keys: { p256dh, auth } })
      .pushTextMessage(JSON.stringify({ tip: "proba" }), { ttl: 60, urgency: webpush.Urgency.Normal });
    return { status: 201 };
  } catch (e) {
    if (e instanceof webpush.PushMessageError) return { status: e.response.status, text: (await e.response.text()).slice(0, 300) };
    return { status: 0, text: String(e) };
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ eroare: "doar POST" }, 405);
  let c: Config;
  try { c = await iaConfig(); } catch (e) { return json({ eroare: "config", ce: String(e).slice(0, 200) }, 500); }
  if (!egale(req.headers.get("x-chat-secret") ?? "", c.secret)) return json({ eroare: "nu" }, 401);

  let corp: { id?: string; proba?: boolean } = {};
  try { corp = await req.json(); } catch { /* fără corp */ }
  if (corp.proba) return json(await proba(c));
  if (!corp.id) return json({ eroare: "id" }, 400);

  const { data: m } = await db.from("social_messages")
    .select("id, sender_id, recipient_id, to_admin, body, image_path, guest_name, guest_email, withdrawn_at, created_at")
    .eq("id", corp.id).maybeSingle();
  if (!m || m.withdrawn_at) return json({ trimise: 0 });

  const { data: admini } = await db.from("profiles").select("id").eq("role", "admin");
  const adm = new Set((admini ?? []).map((a: { id: string }) => a.id));
  const catre = (m.to_admin ? [...adm] : m.recipient_id ? [m.recipient_id] : []).filter((u) => u !== m.sender_id);
  if (!catre.length) return json({ trimise: 0 });

  let cine = "Vizitator";
  if (m.sender_id && adm.has(m.sender_id)) cine = "Profesorul";
  else if (m.sender_id) {
    const { data: p } = await db.from("profiles").select("display_name").eq("id", m.sender_id).maybeSingle();
    cine = p?.display_name || "Un coleg";
  } else cine = m.guest_name || m.guest_email || "Vizitator";
  const text = m.body ? String(m.body).slice(0, 160) : m.image_path ? "o poză" : "";

  const { data: abonari } = await db.from("push_abonamente").select("id, user_id, abonare").in("user_id", catre);
  let trimise = 0;
  const erori: (number | string)[] = [];
  await Promise.all((abonari ?? []).map(async (a: { id: string; user_id: string; abonare: webpush.PushSubscription }) => {
    // conversația, așa cum o știe pagina celui care primește
    const cheie = adm.has(a.user_id)
      ? (m.sender_id ? `u:${m.sender_id}` : `v:${String(m.guest_email || "").toLowerCase()}`)
      : (m.sender_id && adm.has(m.sender_id) ? "prof" : `u:${m.sender_id}`);
    const mesaj = JSON.stringify({ tip: "msj", id: m.id, cheie, titlu: cine, text, la: m.created_at });
    try {
      await c.server.subscribe(a.abonare).pushTextMessage(mesaj, { ttl: 86400, urgency: webpush.Urgency.High });
      trimise++;
    } catch (e) {
      const st = e instanceof webpush.PushMessageError ? e.response.status : 0;
      if (st === 404 || st === 410) await db.from("push_abonamente").delete().eq("id", a.id);
      erori.push(st || String(e).slice(0, 120));
    }
  }));
  return json({ trimise, erori });
});
