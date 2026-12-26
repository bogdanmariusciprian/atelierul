// =========================================================
// Supabase client — single shared instance (DRY).
// Import { supabase } anywhere instead of re-creating it.
//
// Loads the Supabase JS library from a CDN via ES modules,
// so no build step / npm install is required.
// Docs: https://supabase.com/docs/reference/javascript
// =========================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

/* CE SE SCRIE CHIAR LA PLECARE. O cerere pornită când se închide fila e tăiată de
   browser odată cu pagina. `keepalive` o lasă să ajungă la capăt, dar cere loc
   dintr-un total mic (64 KB pentru toată pagina): peste el, browserul refuză cererea
   cu totul. De aceea se pune numai la plecare și numai la scrierile mici; una mare
   (catalogul întreg, de pildă) pleacă obișnuit, ca până acum. */
let plec = false;
addEventListener("pagehide", () => { plec = true; }, { capture: true });
addEventListener("pageshow", () => { plec = false; });
const mica = (o) => !o?.body || (typeof o.body === "string" && new Blob([o.body]).size < 30000);

// realtime.worker: pulsul care ține legătura vie (chatul, tabla, clopoțelul) bate dintr-un
// Web Worker. Chrome încetinește ceasurile filelor lăsate în spate, iar pulsul din pagină
// ajungea prea rar: serverul închidea legătura și mesajele nu mai veneau pe loc.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: { worker: true },
  global: {
    fetch: (cale, optiuni) => {
      const raspuns = fetch(cale, plec && mica(optiuni) ? { ...optiuni, keepalive: true } : optiuni);
      // Cât se deschide pagina, plasa-pornire.js așteaptă și datele. Fișierele mari (/storage/) își arată singure mersul.
      // Se așteaptă răspunsul până la ultimul rând (`clone`), nu numai începutul lui: la un tabel mare, restul mai vine o vreme.
      // Unde datele își au locul lor de așteptare (Comunitatea), pagina nu le așteaptă: `atelierAsteaptaBaza` lipsește.
      if (window.atelierAsteaptaBaza && String(cale?.url ?? cale).includes("/rest/v1/")) window.atelierAsteaptaBaza(raspuns.then((r) => r.clone().arrayBuffer()));
      return raspuns;
    },
  },
});
