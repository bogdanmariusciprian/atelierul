// =========================================================
// Statisticile din tablou: numai cifre, pe un singur ecran.
//
// UN SINGUR GRAFIC, NU TREI. Trei desene unul sub altul se citeau derulând, iar
// două serii pe aceeași scară se turteau una pe alta. Acum alegi ce se numără,
// iar barele se schimbă pe loc. Cifra unei zile apare când ții mausul pe bară,
// din CSS, deci nu trebuie legată din nou la fiecare redesenare.
//
// Tabelul cu toți elevii nu mai e aici: e același cu cel din Conturi, care are
// acum și coloanele de activitate.
//
// Datele vin de la dashboard-repo.js: sume făcute pe server, niciodată mesaje
// ori alt conținut privat. Content Romanian, identifiers English.
// =========================================================
import { countNoun, plural } from "../../shared/scripts/format.js";
import { esc, nf, bare, elevul } from "./admin-tablou.js";

/** Minute ca vorbă: 47 min, 2 h 15 min. */
export function durata(min) {
  const m = Math.round(Number(min) || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h${m % 60 ? ` ${m % 60} min` : ""}`;
}

/** Ce se poate vedea în grafic. */
const SERII = [
  { k: "sessions", nume: "Vizite", unul: "vizită", multe: "vizite" },
  { k: "minutes", nume: "Minute pe site", unul: "minut", multe: "minute" },
  { k: "lessons", nume: "Lecții terminate", unul: "lecție", multe: "lecții" },
  { k: "posts", nume: "Postări", unul: "postare", multe: "postări" },
  { k: "comments", nume: "Comentarii", unul: "comentariu", multe: "comentarii" },
  { k: "members", nume: "Conturi noi", unul: "cont", multe: "conturi" },
];
export const serieValida = (k) => SERII.some((s) => s.k === k);

const cifra = (n, l, h) => `<div class="tab-cf"><b>${n}</b><span>${esc(l)}</span><small>${esc(h)}</small></div>`;

/** `d`: ce a întors fetchDashboard. `serie`: ce arată graficul. `fisa(uuid)`: elevul din Conturi, cu avatar cu tot. */
export function statisticiHtml(d, serie, fisa) {
  if (!d) return `<p class="tab-mut">Aduc cifrele…</p>`;
  const { counts: c = {}, series = [], members = [] } = d, s = SERII.find((x) => x.k === serie) || SERII[0];
  const noi = (n, unul, multe) => (n ? `${nf(n)} ${n === 1 ? unul : multe} săptămâna asta` : "nimic nou săptămâna asta");
  const activi = [...members].filter((m) => m.sessions).sort((a, b) => b.sessions - a.sessions).slice(0, 4);
  const veniti = [...members].sort((a, b) => b.joined - a.joined).slice(0, 2);
  const rand = (m, sub) => { const e = fisa(m.id); return e ? elevul(e, sub) : ""; };
  return `<div class="tab-cfs sase">
      ${cifra(nf(c.members), plural(c.members || 0, "elev cu cont", "elevi cu cont"), noi(c.members_new_7, "nou", "noi"))}
      ${cifra(nf(c.active_7), plural(c.active_7 || 0, "elev activ în 7 zile", "elevi activi în 7 zile"), c.online_now ? `${nf(c.online_now)} chiar acum` : "niciunul chiar acum")}
      ${cifra(nf(c.sessions_total), plural(c.sessions_total || 0, "vizită în 90 de zile", "vizite în 90 de zile"), `cam ${durata(c.session_minutes_avg)} fiecare`)}
      ${cifra(nf(c.lessons_done), plural(c.lessons_done || 0, "lecție terminată", "lecții terminate"), `${nf(c.points_total)} ${plural(c.points_total || 0, "punct dat", "puncte date")}`)}
      ${cifra(nf(c.posts), plural(c.posts || 0, "postare", "postări"), noi(c.posts_7, "nouă", "noi"))}
      ${cifra(nf(c.comments), plural(c.comments || 0, "comentariu", "comentarii"), noi(c.comments_7, "nou", "noi"))}</div>
    <div class="tab-doua lat2"><section class="tab-cs"><div class="tab-fl" role="group" aria-label="Ce arată graficul">${SERII.map((x) =>
      `<button type="button" class="tab-f${x === s ? " on" : ""}" aria-pressed="${x === s}" data-action="dash-serie" data-serie="${x.k}">${x.nume}</button>`).join("")}</div>
      ${bare(series, s.k, s)}</section>
    <section class="tab-cs"><h3>Cei mai activi</h3>${activi.map((m) => rand(m, `${countNoun(m.sessions, "vizită", "vizite")}, ${durata(m.minutesTotal)}`)).join("") || `<p class="tab-mut">Nimeni încă.</p>`}
      <h3>Cei mai noi</h3>${veniti.map((m) => rand(m, m.joined ? `s-a înscris pe ${new Date(m.joined).toLocaleDateString("ro-RO", { day: "numeric", month: "long" })}` : "")).join("") || `<p class="tab-mut">Nimeni încă.</p>`}</section></div>
    <p class="tab-mut">Mesaje: ${nf(c.msgs_total)}, dintre care ${nf(c.msgs_to_admin)} către tine (${nf(c.msgs_unread_admin)} necitite). Notificări trimise: ${nf(c.notif_total)} (${nf(c.notif_unread)} necitite).</p>`;
}
