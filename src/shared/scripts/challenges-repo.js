// =========================================================
// Daily challenge — REAL data (Supabase `challenges` + `challenge_solves`).
//   • The teacher schedules challenges per date (admin-only writes, gated by
//     RLS). Today's challenge = the one whose active_date is today.
//   • A pupil answers ONCE via the solve_challenge RPC, which decides
//     correctness and awards points server-side (cheat-safe). See 0011.
// Row shape in the DB: { id, active_date, prompt, data:{options,explanation},
// correct:"<index>", reward }. Mapped here to the shape the UI already uses.
// =========================================================
import { supabase } from "./supabase-client.js";
import { CURRENT_USER } from "./session.js";

/* Locul de ACUM în program, după ora României (ca `challenge_slot_now` din 0120):
   trei provocări pe zi, de la 6, de la 14 și de la 19; între 0 și 6 ține cea de
   la 19 din ziua dinainte. → [ "AAAA-LL-ZZ", 0 | 1 | 2 ] */
export function slotNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const h = Number(p.hour), azi = `${p.year}-${p.month}-${p.day}`;
  if (h < 6) {
    const d = new Date(`${azi}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
    return [d.toISOString().slice(0, 10), 2];
  }
  return [azi, h < 14 ? 0 : h < 19 ? 1 : 2];
}

function mapRow(row) {
  if (!row) return null;
  const data = row.data || {};
  return {
    id: row.id,
    prompt: row.prompt || "",
    options: Array.isArray(data.options) ? data.options : [],
    // The ANSWER is hidden from the browser (0024: the `correct` column is
    // revoked). It's null for a pupil until they answer — then it arrives from
    // solve_challenge / get_challenge_answer. The teacher gets it via the
    // admin RPC below.
    correct: row.correct != null && row.correct !== "" ? Number(row.correct) : null,
    explanation: data.explanation || "",
    reward: row.reward ?? 15,
    date: row.active_date || null,
    slot: row.slot ?? null, // 0, 1, 2 = de la 6, 14, 19; null = toată ziua
  };
}

/** Today's scheduled challenge, or null if the teacher hasn't set one.
 *  NOTE: deliberately does NOT select `correct` — the answer never reaches the
 *  browser before the pupil has used their one attempt. */
export async function fetchTodayChallenge() {
  const [zi, tura] = slotNow();
  // cea a turei de acum; dacă nu e, una pusă pe toată ziua (cum erau înainte)
  const { data, error } = await supabase
    .from("learn_challenges")
    .select("id, active_date, slot, prompt, data, reward")
    .eq("active_date", zi)
    .or(`slot.eq.${tura},slot.is.null`)
    .order("slot", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) {
    console.warn("fetchTodayChallenge:", error.message);
    return undefined; // n-a venit; `null` = azi nu e niciuna
  }
  return mapRow((data || [])[0]);
}

/** The correct index — only AFTER you've answered (or if you're the teacher).
 *  Returns null when you're not allowed to see it yet. */
export async function fetchChallengeAnswer(challengeId) {
  if (!challengeId) return null;
  const { data, error } = await supabase.rpc("get_challenge_answer", { p_challenge: challengeId });
  if (error) {
    console.warn("fetchChallengeAnswer:", error.message);
    return null;
  }
  return data == null ? null : Number(data);
}

/** Whether the current user already answered a challenge (+ what they chose). */
export async function fetchMyChallengeSolve(challengeId) {
  if (!challengeId || !CURRENT_USER.authId) return null;
  const { data } = await supabase
    .from("learn_challenges_solves")
    .select("choice, correct")
    .eq("challenge_id", challengeId)
    .eq("user_id", CURRENT_USER.authId)
    .maybeSingle();
  return data || null;
}

/** Solve today's challenge — the SERVER decides correctness and awards points.
 *  Returns { correct, awarded, choice, already } or null on error. */
export async function solveChallenge(challengeId, choice) {
  const { data, error } = await supabase.rpc("solve_challenge", {
    p_challenge: challengeId,
    p_choice: choice,
  });
  if (error) {
    console.warn("solveChallenge:", error.message);
    return null;
  }
  return data;
}

// ---------------------------------------------------------
// Admin scheduling (writes gated by RLS → admin only).
// ---------------------------------------------------------
/** The teacher's scheduling list — WITH the answers. Goes through an
 *  admin-only RPC because the `correct` column is revoked from direct SELECT. */
export async function listChallenges() {
  const { data, error } = await supabase.rpc("list_challenges_admin");
  if (error) {
    console.warn("listChallenges:", error.message);
    return [];
  }
  return (data || []).map(mapRow);
}

function toRow({ prompt, options, correct, explanation, date, slot, reward }) {
  return {
    active_date: date || null,
    slot: date && slot != null ? slot : null, // fără zi, ora n-are niciun înțeles
    prompt,
    data: { options: options || [], explanation: explanation || "" },
    correct: String(correct ?? 0),
    reward: Math.max(5, Math.min(50, Number(reward) || 15)),
  };
}

export async function createChallenge(fields) {
  const { data, error } = await supabase
    .from("learn_challenges")
    .insert({ ...toRow(fields), created_by: CURRENT_USER.authId })
    .select("id")
    .single();
  if (error) {
    console.warn("createChallenge:", error.message);
    return null;
  }
  return data;
}

/** Întoarce `true` dacă s-a salvat (două întrebări nu încap în aceeași zi la aceeași oră). */
export async function updateChallenge(id, fields) {
  const { error } = await supabase.from("learn_challenges").update(toRow(fields)).eq("id", id);
  if (error) console.warn("updateChallenge:", error.message);
  return !error;
}

export async function deleteChallenge(id) {
  const { error } = await supabase.from("learn_challenges").delete().eq("id", id);
  if (error) console.warn("deleteChallenge:", error.message);
  return !error;
}
