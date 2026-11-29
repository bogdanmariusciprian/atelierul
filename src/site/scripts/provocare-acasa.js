// =========================================================
// „Provocarea zilei” pe Acasă: un card fix (nu mai e în caruselul de la
// „Noutăți”), cu provocarea de acum din coada aprobată de profesor
// (learn_challenges, câte trei pe zi: de la 6, de la 14 și de la 19).
// Dacă tura de acum n-are încă provocare, rămâne ultima care a fost.
// Răspunsul îl decide serverul (solve_challenge), ca în Comunitate; până nu
// răspunzi, varianta corectă nu ajunge în pagină.
// =========================================================
import { supabase } from "../../shared/scripts/supabase-client.js";
import { CURRENT_USER, isAdmin, isLoggedIn } from "../../shared/scripts/session.js";
import { solveChallenge, fetchChallengeAnswer, fetchMyChallengeSolve } from "../../shared/scripts/challenges-repo.js";

const ORE = ["6", "14", "19"];
const LITERE = ["A", "B", "C", "D"];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ziua și tura de acum, după ora României */
function turaAcum() {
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

/* provocarea turei de acum; dacă lipsește, cea mai nouă dintre cele trecute */
async function provocareaDeAcum() {
  const [zi, tura] = turaAcum();
  const { data, error } = await supabase
    .from("learn_challenges")
    .select("id, active_date, slot, prompt, data, reward")
    .lte("active_date", zi)
    .order("active_date", { ascending: false })
    .order("slot", { ascending: false, nullsFirst: false })
    .limit(8);
  if (error) { console.warn("provocarea zilei:", error.message); return null; }
  const r = (data || []).find((x) => x.active_date < zi || x.slot == null || x.slot <= tura);
  if (!r) return null;
  const d = r.data || {};
  return {
    id: r.id,
    prompt: r.prompt || "",
    options: Array.isArray(d.options) ? d.options : [],
    explanation: d.explanation || "",
    reward: r.reward ?? 15,
    slot: r.slot,
    azi: r.active_date === zi,
  };
}

export function mountProvocareAcasa(gazda) {
  if (!gazda) return;
  let ch = null, rez = null, corect = null, astept = false, mesaj = "";

  const deseneaza = () => {
    if (!ch) { gazda.hidden = true; gazda.innerHTML = ""; return; }
    gazda.hidden = false;
    const cand = ch.slot != null && ch.azi ? `de la ora ${ORE[ch.slot]}` : ch.azi ? "azi" : "cea mai recentă";
    const variante = ch.options.map((o, i) => {
      let cls = "pz-var";
      if (rez) {
        if (corect === i) cls += " pz-var--ok";
        else if (rez.choice === i) cls += " pz-var--gresit";
        else cls += " pz-var--stins";
      }
      return `<button type="button" class="${cls}" data-i="${i}" ${rez || astept ? "disabled" : ""}>
        <span class="pz-var__lit">${LITERE[i] || i + 1}</span><span>${esc(o)}</span></button>`;
    }).join("");
    let jos = "";
    if (rez) {
      const bine = corect != null ? rez.choice === corect : rez.correct;
      jos = `<p class="pz-verdict ${bine ? "pz-verdict--ok" : "pz-verdict--gresit"}">${bine ? "Corect!" : "Nu e varianta corectă."}${rez.puncte ? ` <b>+${rez.puncte} puncte</b>` : ""}</p>
        ${ch.explanation ? `<p class="pz-expl">${esc(ch.explanation)}</p>` : ""}`;
    } else if (mesaj) {
      jos = `<p class="pz-mesaj">${mesaj}</p>`;
    } else {
      jos = `<p class="pz-mesaj">O singură încercare. Răspunsul corect aduce ${ch.reward} puncte.</p>`;
    }
    gazda.innerHTML = `
      <article class="news-card pz" style="--card-color:#db2777">
        <div class="pz-cap">
          <span class="news-card__tag"><span class="news-card__icon" aria-hidden="true">🎯</span>Provocarea zilei</span>
          <span class="pz-cand">${cand}</span>
        </div>
        <p class="pz-intrebare">${esc(ch.prompt)}</p>
        <div class="pz-variante">${variante}</div>
        ${jos}
      </article>`;
  };

  gazda.addEventListener("click", (e) => {
    const b = e.target.closest(".pz-var");
    if (!b || !ch || rez || astept) return;
    const choice = Number(b.dataset.i);
    if (!isLoggedIn()) {
      mesaj = `<a href="comunitate/">Conectează-te</a> ca să afli dacă e corect și să primești puncte.`;
      return deseneaza();
    }
    astept = true; deseneaza();
    if (isAdmin()) {
      // profesorul doar încearcă: fără puncte, fără scriere în bază
      fetchChallengeAnswer(ch.id).then((ans) => {
        astept = false; corect = ans; rez = { choice, correct: ans === choice }; deseneaza();
      });
      return;
    }
    solveChallenge(ch.id, choice).then((r) => {
      astept = false;
      if (!r || r.error) { mesaj = "Răspunsul nu s-a putut trimite. Încearcă din nou."; return deseneaza(); }
      if (r.answer != null) corect = Number(r.answer);
      rez = { choice, correct: !!r.correct, puncte: r.correct && r.awarded ? r.awarded : 0 };
      deseneaza();
    });
  });

  const incarca = async () => {
    const nou = await provocareaDeAcum();
    if (nou && ch && nou.id === ch.id) return;
    ch = nou; rez = null; corect = null; mesaj = ""; astept = false;
    if (ch && CURRENT_USER.authId) {
      const s = await fetchMyChallengeSolve(ch.id);
      if (s) {
        rez = { choice: Number(s.choice), correct: !!s.correct };
        corect = await fetchChallengeAnswer(ch.id);
      }
    }
    deseneaza();
  };
  incarca();
  // la 6, 14 și 19 vine provocarea următoare și dacă pagina stă deschisă
  setInterval(incarca, 5 * 60 * 1000);
}
