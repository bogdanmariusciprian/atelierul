// =========================================================
// Șabloanele de mesaj ale chatului (mesagerie.js).
//
// Elevii își scriu între ei din șabloane sigure, nu cu text liber; profesorului
// îi scriu cu cuvintele lor. Aici stau doar catalogul și „Răspunsuri potrivite”.
// Mesajele propriu-zise stau în baza Supabase (mesagerie-repo.js).
// =========================================================
import { TEMPLATE_CATALOGUE, CATEGORY_INTENT, REPLY_INTENTS } from "./message-templates.js";

// ---------- The template catalogue ----------
// The ~520 one-liners live in message-templates.js (28 categories).
// About HALF of them UNLOCK at progress-bar levels — growing in level
// literally gives you more to say. Normalized here to { t, lvl }.
export const MESSAGE_TEMPLATES = TEMPLATE_CATALOGUE.map((c) => ({
  cat: c.cat,
  intent: CATEGORY_INTENT[c.cat] || "general",
  items: c.items.map((it) => (Array.isArray(it) ? { t: it[0], lvl: it[1] } : { t: it, lvl: 1 })),
}));

/** Suggested reply templates given the intent of the LAST received message,
 *  unlocked at the viewer's level → [{ cat, t, lvl }]. Drives „sugestii". */
export function suggestReplies(lastIntent, level = 1, limit = 6) {
  const wants = REPLY_INTENTS[lastIntent || "general"] || REPLY_INTENTS.general;
  const hits = [];
  for (const c of MESSAGE_TEMPLATES) {
    if (!wants.includes(c.intent)) continue;
    for (const i of c.items) if (i.lvl <= level) hits.push({ cat: c.cat, t: i.t, lvl: i.lvl });
  }
  return hits.slice(0, limit);
}

/** The intent a template text belongs to (for threading reply suggestions). */
export function intentOfTemplate(text) {
  for (const c of MESSAGE_TEMPLATES) {
    for (const i of c.items) {
      if (i.t === text) return c.intent;
      // a filled slot template still maps to its category's intent
    }
  }
  // slot templates: match by pattern
  for (const c of MESSAGE_TEMPLATES) {
    if (c.intent === "general") continue;
    for (const i of c.items) {
      if (!/\{\w+\}/.test(i.t)) continue;
      // cheap check: same prefix before the first slot
      const prefix = i.t.split("{")[0];
      if (prefix.length > 4 && text.startsWith(prefix)) return c.intent;
    }
  }
  return "general";
}
