// =========================================================
// Service worker — CONSERVATIVE, network-first.
//   • Online users ALWAYS get fresh content (no staleness after a deploy).
//   • Successful same-origin GETs are cached as a copy.
//   • Offline → serve from cache, falling back to the home shell.
//   • Găzduirea dă 5xx ori 429 (de moment) → copia din cache, dacă există;
//     altfel, răspunsul primit.
//   • Cross-origin (Supabase, Google, esm.sh CDN) is left untouched so
//     auth / data / ES-module loading never go through the cache.
// =========================================================
const CACHE = "atelier-v1";
const SHELL = ["/", "/favicon.svg", "/manifest.webmanifest", "/assets/logo/logo.webp", "/assets/logo/semn.webp", "/assets/logo/se-incarca.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Necazuri de moment ale găzduirii, nu ale fișierului: 5xx (căzută ori ocupată) și 429 (prea multe
   cereri deodată, de pildă o clasă întreagă pe același internet). */
const deMoment = (res) => res.status >= 500 || res.status === 429;

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // don't touch Supabase / Google / CDN

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        // Un singur modul lipsă lasă toată pagina albă: decât eroarea, mai bine copia de data trecută.
        if (deMoment(res)) return caches.match(req).then((c) => c || res, () => res);
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || caches.match("/")))
  );
});

// =========================================================
// Anunțurile chatului, ca la WhatsApp:
//   • push: vin de la funcția chat-push (Supabase), chiar cu site-ul închis, cât
//     browserul e pornit (pe calculator: și strâns în bară);
//   • message {tip:"msj"}: o filă a site-ului, lăsată în spate, cere anunțul
//     (merge și fără abonarea de mai sus).
// Același mesaj nu se arată de două ori (id-urile stau în anunț), iar mesajele
// unei conversații se strâng într-un singur anunț (tag). Cu o filă a site-ului chiar
// în față nu se arată nimic: pagina are biletul de la margine și sunetul ei.
// Un clic aduce fila (ori deschide site-ul) și conversația (mesagerie.js).
// =========================================================
const aratate = new Set();
let coada = Promise.resolve();
const inCoada = (f) => (coada = coada.then(f, f));

async function oFilaInFata() {
  const l = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return l.some((c) => c.focused && c.visibilityState === "visible");
}
async function arataAnunt(d) {
  if (!d || d.tip !== "msj" || !d.cheie) return;
  if (d.id && aratate.has(d.id)) return;
  if (await oFilaInFata()) return;
  const tag = `msj:${d.cheie}`;
  const vechi = (await self.registration.getNotifications({ tag }))[0];
  const ids = Array.isArray(vechi?.data?.ids) ? vechi.data.ids : [];
  if (d.id && ids.includes(d.id)) return;
  if (d.id) aratate.add(d.id);
  const toate = [...ids, d.id].filter(Boolean).slice(-30);
  const titlu = String(d.titlu || "Mesaj nou").slice(0, 80);
  await self.registration.showNotification(toate.length > 1 ? `${titlu} (${toate.length} mesaje noi)` : titlu, {
    body: String(d.text || "").slice(0, 200),
    tag,
    renotify: true,
    icon: "/assets/logo/semn-192.png",
    timestamp: Date.parse(d.la) || Date.now(),
    data: { cheie: d.cheie, ids: toate },
  });
}

self.addEventListener("push", (e) => {
  let d = null;
  try { d = e.data ? e.data.json() : null; } catch { d = null; }
  e.waitUntil(inCoada(() => arataAnunt(d)));
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.tip === "msj") e.waitUntil(inCoada(() => arataAnunt(e.data)));
});

self.addEventListener("notificationclick", (e) => {
  const cheie = e.notification.data && e.notification.data.cheie;
  e.notification.close();
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = l.find((x) => x.focused) || l.find((x) => x.visibilityState === "visible") || l[0];
    if (c) {
      try { await c.focus(); } catch { /* fereastra rămâne unde e */ }
      if (cheie) c.postMessage({ tip: "msj:deschide", cheie });
      return;
    }
    // după #, cheia nu pleacă la server (a unui vizitator are e-mailul în ea)
    await self.clients.openWindow(cheie ? `/#chat=${encodeURIComponent(cheie)}` : "/");
  })());
});
