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

// realtime.worker: pulsul care ține legătura vie (chatul, tabla, clopoțelul) bate dintr-un
// Web Worker. Chrome încetinește ceasurile filelor lăsate în spate, iar pulsul din pagină
// ajungea prea rar: serverul închidea legătura și mesajele nu mai veneau pe loc.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: { worker: true },
});
