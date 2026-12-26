// =========================================================
// Conturi: tabelul membrilor din panoul de administrare.
//
// Ce alegi tu (se ține minte în browser, pentru contul tău):
//   • sortarea: clic pe capul oricărei coloane, iar al doilea clic o întoarce;
//   • câți membri vezi pe pagină: câți încap pe ecran, 10, 25, 50, 100 ori toți;
//   • pe cine vezi: toți, noi, activi, inactivi, cu meditații, cu lecții;
//   • coloanele, din „Coloane”: pe lângă cele de bază, și zilele active,
//     vizitele, timpul pe site, lecțiile terminate și postările (din Statistici);
//   • drepturile fiecăruia: patru întrerupătoare, aceleași ca în fișa lui;
//   • după cât timp fără nicio intrare e cineva „inactiv”: 4 luni, dacă nu alegi.
//
// Ce se face singur:
//   • inactivii apar cu gri;
//   • cei înscriși în ultimele 30 de zile au eticheta „nou”;
//   • sus, un rând spune cine s-a înscris de la ultima ta trecere pe aici.
//
// „Ultima vizită” vine din pulsul de prezență (`profiles.last_seen_at`,
// vezi presence.js). Pulsul bate o dată pe minut cât elevul are site-ul deschis
// în față, nu doar când se conectează. Un elev rămas logat luni de zile, dar
// care nu mai deschide site-ul, apare deci corect ca inactiv.
//
// Panoul se redesenează întreg la fiecare schimbare, așa că aici sunt doar
// funcții care citesc starea și întorc HTML. Ascultătorii stau în
// community.js, lângă ceilalți ai panoului.
// =========================================================
import { plural } from "../../shared/scripts/format.js";
import { levelInfo } from "../../shared/scripts/xp-bar.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { I } from "./admin-tablou.js";
import { DREPTURI, dreptul } from "./admin-unelte.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (n) => Number(n || 0).toLocaleString("ro-RO");

/** Pentru căutare și comparații: fără diacritice, cu litere mici („Rareș” → „rares”). */
const fara = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const ZI = 86400000;
const ZILE_NOU = 30;   // „nou”: înscris în ultimele 30 de zile
const ZILE_ACTIV = 7;  // „activ”: a intrat pe site în ultima săptămână
export const PRAGURI = [1, 2, 3, 4, 6, 9, 12];   // luni fără nicio intrare → inactiv
export const PE_PAGINA = [-1, 10, 25, 50, 100, 0];   // -1 = câți încap pe ecran, 0 = toți

/* „2”: din 25 dec. 2026 tabelul are alte coloane și se potrivește pe un ecran,
   deci alegerile de dinainte nu se mai potrivesc cu el. */
const CHEIE = "admin-conturi-2";
const CHEIE_TRECERE = "admin-conturi-trecere";

/* Coloanele, în ordinea din tabel.
   fixa: nu se poate ascunde. prima: direcția la primul clic pe cap (1 = crescător,
   −1 = descrescător); fără ea, coloana nu se sortează. ascunsa: nu se vede până
   nu o alegi. subNume: nu e coloană, e rândul mic de sub nume. desc: ce scrie
   când ții mausul pe capul coloanei. nota: ce scrie sub ea în „Coloane”. */
const COLOANE = [
  { key: "nume", cap: "Membru", fixa: true, prima: 1 },
  { key: "email", cap: "E-mail", subNume: true, ascunsa: true, nota: "sub nume" },
  { key: "inscris", cap: "Înscris", prima: -1, ascunsa: true },
  { key: "vazut", cap: "Ultima vizită", prima: -1, desc: "ultima dată când a avut site-ul deschis", nota: "ultima dată când a avut site-ul deschis" },
  { key: "puncte", cap: "Puncte", prima: -1 },
  { key: "zile", cap: "Zile active", prima: -1, ascunsa: true, desc: "zile în care a fost pe site ori a scris ceva", nota: "zile în care a fost pe site ori a scris ceva" },
  { key: "vizite", cap: "Vizite", prima: -1, ascunsa: true, desc: "vizite în ultimele 90 de zile", nota: "în ultimele 90 de zile" },
  { key: "timp", cap: "Timp pe site", prima: -1, ascunsa: true, desc: "în ultimele 90 de zile", nota: "în ultimele 90 de zile" },
  { key: "medie", cap: "Cât stă", prima: -1, ascunsa: true, desc: "cât ține o vizită, în medie", nota: "cât ține o vizită, în medie" },
  { key: "terminate", cap: "Lecții terminate", prima: -1, ascunsa: true },
  { key: "postari", cap: "Postări", prima: -1, ascunsa: true, desc: "postări pe forum", nota: "pe forum" },
  ...DREPTURI.map((d) => ({ key: d.k, cap: d.nume, prima: -1, drept: d, desc: d.numaiMed ? `${d.lung} (numai cei de la meditații)` : d.lung })),
  { key: "actiuni", cap: "Mesaj" },
];

/** „o lună”, „4 luni”, „un an”: pragul, spus cum se vorbește. */
function cateLuni(n) {
  if (n === 1) return "o lună";
  if (n === 12) return "un an";
  return `${n} ${plural(n, "lună", "luni")}`;
}

/* Pe cine arată tabelul. `cine` primește membrul și starea lui (vezi `stareMembru`). */
const FILTRE = [
  { key: "toti", eticheta: "Toți", cine: () => true },
  { key: "noi", eticheta: "Noi", desc: () => `înscriși în ultimele ${ZILE_NOU} de zile`, cine: (m, st) => st.nou },
  { key: "activi", eticheta: "Activi", desc: () => `au intrat pe site în ultimele ${ZILE_ACTIV} zile`, cine: (m, st) => st.activ },
  { key: "inactivi", eticheta: "Inactivi", desc: (s) => `n-au mai intrat pe site de ${cateLuni(s.pragLuni)} ori mai mult`, cine: (m, st) => st.inactiv },
  { key: "meditatii", eticheta: "Cu meditații", desc: () => "au acces la planificatorul de meditații", cine: (m) => m.meditatii },
  { key: "lectii", eticheta: "Cu lecții", desc: () => "pot scrie lecții", cine: (m) => m.lectii },
];

const IMPLICIT = {
  sort: "-puncte",
  filtru: "toti",
  pePagina: -1,
  pragLuni: 4,
  ascunse: COLOANE.filter((c) => c.ascunsa).map((c) => c.key),
};

// ---------- starea tabelului ----------

/** Alegerile ținute minte, plus căutarea și pagina (care nu se țin minte).
 *  Ce vine din browser se verifică: o valoare veche ori stricată cade pe cea obișnuită. */
export function stareInitiala() {
  const tinute = iaLocal(CHEIE, {}) || {};
  const s = { ...IMPLICIT, ...tinute, q: "", pagina: 1, trecereaDinainte: undefined };
  if (!PE_PAGINA.includes(s.pePagina)) s.pePagina = IMPLICIT.pePagina;
  if (!PRAGURI.includes(s.pragLuni)) s.pragLuni = IMPLICIT.pragLuni;
  if (!FILTRE.some((f) => f.key === s.filtru)) s.filtru = IMPLICIT.filtru;
  if (!Array.isArray(s.ascunse)) s.ascunse = IMPLICIT.ascunse;
  s.ascunse = s.ascunse.filter((k) => COLOANE.some((c) => c.key === k && !c.fixa));
  if (typeof s.sort !== "string" || !COLOANE.some((c) => c.prima && c.key === s.sort.replace(/^-/, ""))) s.sort = IMPLICIT.sort;
  return s;
}

export function tineMinte(s) {
  punLocal(CHEIE, { sort: s.sort, filtru: s.filtru, pePagina: s.pePagina, pragLuni: s.pragLuni, ascunse: s.ascunse });
}

/** O dată pe încărcare de pagină, după ce a venit lista: află când ai trecut
 *  ultima oară pe aici (pentru rândul cu cei noi) și notează trecerea de acum. */
export function notezTrecerea(s) {
  if (s.trecereaDinainte !== undefined) return;
  s.trecereaDinainte = iaLocal(CHEIE_TRECERE, null);
  punLocal(CHEIE_TRECERE, Date.now());
}

/** Clic pe capul unei coloane: pe alta, începe cu direcția ei; pe aceeași, o întoarce. */
export function schimbaSortarea(s, key) {
  const col = COLOANE.find((c) => c.key === key && c.prima);
  if (!col) return;
  const acum = s.sort.replace(/^-/, "");
  const dir = s.sort.startsWith("-") ? -1 : 1;
  const nou = acum === key ? -dir : col.prima;
  s.sort = `${nou === -1 ? "-" : ""}${key}`;
  s.pagina = 1;
}

/** Bifa din „Coloane”. Întoarce lista nouă de coloane ascunse. */
export function comutaColoana(s, key, vizibila) {
  if (!COLOANE.some((c) => c.key === key && !c.fixa)) return s.ascunse;
  const rest = s.ascunse.filter((k) => k !== key);
  s.ascunse = vizibila ? rest : [...rest, key];
  return s.ascunse;
}

export const filtruValid = (key) => FILTRE.some((f) => f.key === key);

// ---------- timp ----------

const LUNI_SCURT = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sept.", "oct.", "nov.", "dec."];
const pad = (n) => String(n).padStart(2, "0");
const ziua = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const zileIntre = (ms, acum) => Math.round((ziua(acum) - ziua(ms)) / ZI);
export const ora = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** „5 dec.”; cu anul doar dacă nu e anul acesta: „10 iul. 2025”. */
function dataScurta(ms, acum) {
  const d = new Date(ms);
  const an = d.getFullYear() !== new Date(acum).getFullYear() ? ` ${d.getFullYear()}` : "";
  return `${d.getDate()} ${LUNI_SCURT[d.getMonth()]}${an}`;
}

/** „azi”, „ieri”, „5 dec.” */
export function ziScurta(ms, acum = Date.now()) {
  const zile = zileIntre(ms, acum);
  return zile <= 0 ? "azi" : zile === 1 ? "ieri" : dataScurta(ms, acum);
}

const dataLunga = (ms) => new Date(ms).toLocaleString("ro-RO",
  { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Luni întregi între două momente (5 iul. → 4 dec. = 4 luni). */
function luniIntre(ms, acum) {
  const a = new Date(ms), b = new Date(acum);
  let n = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) n -= 1;
  return Math.max(0, n);
}

/** Momentul de acum „n” luni (15 dec., 4 luni → 15 aug.). */
function inUrmaCu(luni, acum) {
  const d = new Date(acum);
  const zi = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() - luni);
  const ultima = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(zi, ultima));
  return d.getTime();
}

/** „azi”, „ieri”, „acum 5 zile”, „acum 3 săptămâni”, „acum 5 luni”, „acum un an”. */
function deCand(ms, acum) {
  const zile = zileIntre(ms, acum);
  if (zile <= 0) return "azi";
  if (zile === 1) return "ieri";
  if (zile < 14) return `acum ${zile} ${plural(zile, "zi", "zile")}`;
  const luni = luniIntre(ms, acum);
  if (luni < 2) {
    const s = Math.floor(zile / 7);
    return `acum ${s} ${plural(s, "săptămână", "săptămâni")}`;
  }
  if (luni < 12) return `acum ${luni} ${plural(luni, "lună", "luni")}`;
  const ani = Math.floor(luni / 12);
  return ani === 1 ? "acum un an" : `acum ${ani} ${plural(ani, "an", "ani")}`;
}

/** Minute ca vorbă: 47 min, 2 h 15 min. */
function durata(min) {
  const m = Math.round(Number(min) || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

// ---------- membrii ----------

/** Ce se vede singur la un membru. Cine n-a apărut niciodată pe site
 *  se socotește de la înscriere: abia venit nu e „inactiv”. */
function stareMembru(m, s, acum) {
  const ultima = m.vazut || m.inscris || 0;
  return {
    nou: !!m.inscris && acum - m.inscris < ZILE_NOU * ZI,
    activ: !!m.vazut && acum - m.vazut < ZILE_ACTIV * ZI,
    inactiv: !!ultima && ultima < inUrmaCu(s.pragLuni, acum),
  };
}

const VALOARE = {
  nume: (m) => m.nume || "",
  inscris: (m) => m.inscris || 0,
  vazut: (m) => m.vazut || 0,
  puncte: (m) => m.puncte || 0,
  zile: (m) => m.zile ?? -1,
  vizite: (m) => m.vizite ?? -1,
  timp: (m) => m.timp ?? -1,
  medie: (m) => m.medie ?? -1,
  terminate: (m) => m.terminate ?? -1,
  postari: (m) => m.postari ?? -1,
  ...Object.fromEntries(DREPTURI.map((d) => [d.k, (m) => (m[d.k] ? 1 : 0)])),
};

const dupaNume = (a, b) => (a.nume || "").localeCompare(b.nume || "", "ro", { sensitivity: "base" });

function sorteaza(lista, sort) {
  const dir = sort.startsWith("-") ? -1 : 1;
  const v = VALOARE[sort.replace(/^-/, "")] || VALOARE.puncte;
  return [...lista].sort((a, b) => {
    const x = v(a), y = v(b);
    const d = typeof x === "string" ? x.localeCompare(y, "ro", { sensitivity: "base" }) : x - y;
    return d * dir || dupaNume(a, b);
  });
}

/** „A”, „A și B”, „A, B și C”. */
const insiruire = (xs) => xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} și ${xs[xs.length - 1]}`;

// ---------- bucățile tabelului ----------

function capColoana(c, s) {
  const cls = `ct-c-${c.key}${c.drept ? " ct-c-drept" : ""}`;
  const titlu = c.desc ? ` title="${esc(c.desc)}"` : "";
  if (!c.prima) return `<th scope="col" class="${cls}"${titlu}>${esc(c.cap)}</th>`;
  const key = s.sort.replace(/^-/, "");
  const dir = s.sort.startsWith("-") ? -1 : 1;
  const on = key === c.key;
  const aria = on ? ` aria-sort="${dir === 1 ? "ascending" : "descending"}"` : "";
  const sageata = on ? (dir === 1 ? "↑" : "↓") : "↕";
  return `<th scope="col" class="${cls}"${aria}${titlu}><button type="button" class="ct-sort${on ? " on" : ""}" data-action="ct-sort" data-key="${c.key}">${esc(c.cap)}<span class="ct-sageata" aria-hidden="true">${sageata}</span></button></th>`;
}

function alegereaColoanelor(s, areActivitate) {
  const bife = COLOANE.filter((c) => !c.fixa).map((c) => {
    const nota = c.ascunsa && !areActivitate ? "se încarcă din Statistici…" : c.nota || "";
    return `<label class="ct-col"><input type="checkbox" data-action="ct-col" data-key="${c.key}"${s.ascunse.includes(c.key) ? "" : " checked"} />
      <span>${esc(c.cap)}${nota ? `<small>${esc(nota)}</small>` : ""}</span></label>`;
  }).join("");
  return `<details class="ct-coloane">
      <summary class="tab-b mic">Coloane</summary>
      <div class="ct-coloane__lista" role="group" aria-label="Coloanele tabelului">${bife}</div>
    </details>`;
}

function noiDeLaTrecere(membri, s, acum) {
  const t = s.trecereaDinainte;
  if (!t) return "";
  const noi = membri.filter((m) => m.inscris > t).sort((a, b) => b.inscris - a.inscris);
  if (!noi.length) return "";
  const nume = noi.slice(0, 4).map((m) => `<button type="button" class="tab-lk" data-action="admin-go" data-tab="pupil" data-elev="${esc(m.uuid)}">${esc(m.nume)}</button>`);
  if (noi.length > 4) nume.push(`încă ${noi.length - 4}`);
  return `<p class="ct-noi">De la ultima ta trecere pe aici (${esc(dataScurta(t, acum))}, ${esc(ora(t))}) ${noi.length === 1 ? "s-a înscris" : "s-au înscris"} ${insiruire(nume)}.</p>`;
}

/* Înscrierea: doar data. Cât de demult e se vede ținând mausul deasupra. */
function celulaInscris(m, acum) {
  if (!m.inscris) return "—";
  return `<span title="${esc(`${dataLunga(m.inscris)} (${deCand(m.inscris, acum)})`)}">${esc(dataScurta(m.inscris, acum))}</span>`;
}

/** „azi, 13:40”, „ieri, 9:05”, „acum 5 zile”, pe scurt, pentru fișă și plăci. */
export function vazutScurt(ms, acum = Date.now()) {
  if (!ms) return "niciodată";
  const zile = zileIntre(ms, acum);
  return zile <= 0 ? `azi, ${ora(ms)}` : zile === 1 ? `ieri, ${ora(ms)}` : deCand(ms, acum);
}

function celulaVazut(m, acum) {
  if (!m.vazut) return "niciodată";
  const zile = zileIntre(m.vazut, acum);
  const sus = vazutScurt(m.vazut, acum);
  return `<span title="${esc(dataLunga(m.vazut))}">${esc(sus)}</span>${zile > 1 ? `<small>${esc(dataScurta(m.vazut, acum))}</small>` : ""}`;
}

const cifra = (n) => (n == null ? "—" : nf(n));

function rand(m, st, acum) {
  const li = levelInfo(m.puncte || 0);
  const cls = `ct-r${st.inactiv ? " ct-r--inactiv" : ""}`;
  const nou = st.nou ? `<i class="ct-nou" title="s-a înscris ${esc(deCand(m.inscris, acum))}">nou</i>` : "";
  const sub = [m.clasa, m.localitate].filter(Boolean).join(" · ");
  return `<tr class="${cls}">
    <th scope="row" class="ct-c-nume"><button type="button" class="tab-el" data-action="admin-go" data-tab="pupil" data-elev="${esc(m.uuid)}">${m.avatar}<span><b>${esc(m.nume)}${nou}</b><small>${esc(sub) || "&nbsp;"}</small>${m.email ? `<small class="ct-email" title="${esc(m.email)}">${esc(m.email)}</small>` : ""}</span></button></th>
    <td class="ct-c-inscris">${celulaInscris(m, acum)}</td>
    <td class="ct-c-vazut">${celulaVazut(m, acum)}</td>
    <td class="ct-c-puncte" title="nivelul ${li.level}${li.prestige ? `, cu ${li.prestige} ⭐` : ""}">${nf(m.puncte)}</td>
    <td class="ct-c-zile">${cifra(m.zile)}</td>
    <td class="ct-c-vizite">${cifra(m.vizite)}</td>
    <td class="ct-c-timp">${m.timp == null ? "—" : esc(durata(m.timp))}</td>
    <td class="ct-c-medie">${m.medie == null ? "—" : esc(durata(m.medie))}</td>
    <td class="ct-c-terminate">${cifra(m.terminate)}</td>
    <td class="ct-c-postari">${cifra(m.postari)}</td>
    ${DREPTURI.map((d) => `<td class="ct-c-${d.k} ct-c-drept">${dreptul(d, m, true)}</td>`).join("")}
    <td class="ct-c-actiuni"><button type="button" class="tab-ico" data-action="msg-to" data-uid="${m.id}" title="Scrie-i un mesaj" aria-label="Mesaj către ${esc(m.nume)}">${I("mesaj")}</button></td>
  </tr>`;
}

// ---------- tabelul ----------

/** `membri`: rândurile pregătite în community.js:
 *    { id, uuid, nume, clasa, localitate, email, puncte, inscris, vazut,
 *      meditatii, lectii, explicatii, explicatiiDrept, etichetare (drepturile),
 *      zile, vizite, timp, medie, terminate, postari (null = încă nu se știe),
 *      avatar (HTML) }
 *  `s`: starea tabelului (stareInitiala); `s.incap` = câte rânduri încap, măsurat după desen. `areActivitate`: au venit cifrele din Statistici. */
export function conturiHtml(membri, s, { areActivitate = false, acum = Date.now() } = {}) {
  const stari = new Map(membri.map((m) => [m.id, stareMembru(m, s, acum)]));
  const filtru = FILTRE.find((f) => f.key === s.filtru) || FILTRE[0];
  const q = fara(s.q.trim());

  let lista = membri.filter((m) => filtru.cine(m, stari.get(m.id)));
  if (q) lista = lista.filter((m) => fara(m.nume).includes(q) || fara(m.email).includes(q));
  lista = sorteaza(lista, s.sort);

  const pe = s.pePagina === -1 ? s.incap || 8 : s.pePagina || Math.max(1, lista.length);
  const pagini = Math.max(1, Math.ceil(lista.length / pe));
  s.pagina = Math.min(Math.max(1, s.pagina), pagini);
  const start = (s.pagina - 1) * pe;
  const felie = lista.slice(start, start + pe);

  const filtre = FILTRE.map((f) => {
    const n = membri.filter((m) => f.cine(m, stari.get(m.id))).length;
    const on = f.key === filtru.key;
    const desc = f.desc ? f.desc(s) : "";
    return `<button type="button" class="tab-f${on ? " on" : ""}" data-action="ct-filtru" data-key="${f.key}" aria-pressed="${on}"${desc ? ` title="${esc(desc)}"` : ""}>${esc(f.eticheta)} <b>${n}</b></button>`;
  }).join("");

  const pePagina = `<label class="ct-pp">Pe pagină
      <select class="ct-select" data-action="ct-pepagina">${PE_PAGINA.map((n) =>
        `<option value="${n}"${n === s.pePagina ? " selected" : ""}>${n === -1 ? "câți încap" : n || "toți"}</option>`).join("")}</select>
    </label>`;

  const coloane = COLOANE.filter((c) => !c.subNume);
  const gol = `<tr><td class="ct-gol" colspan="${coloane.length}">Niciun membru nu se potrivește.
      <button type="button" class="tab-lk" data-action="ct-toti">Arată-i pe toți</button></td></tr>`;

  const prag = `<select class="ct-select" data-action="ct-prag" aria-label="După cât timp fără nicio intrare e cineva inactiv">${PRAGURI.map((n) =>
      `<option value="${n}"${n === s.pragLuni ? " selected" : ""}>${cateLuni(n)}</option>`).join("")}</select>`;

  const interval = lista.length
    ? `${nf(start + 1)}–${nf(start + felie.length)} din ${nf(lista.length)}`
    : "0 din 0";
  const pager = `<span class="ct-pager"><span>${interval}</span>
      <button type="button" class="tab-ico" data-action="ct-pagina" data-dir="-1" aria-label="Pagina dinainte"${s.pagina === 1 ? " disabled" : ""}>${I("stanga")}</button>
      <button type="button" class="tab-ico" data-action="ct-pagina" data-dir="1" aria-label="Pagina următoare"${s.pagina === pagini ? " disabled" : ""}>${I("dreapta")}</button></span>`;

  return `<div class="ct">
      <div class="ct-sus"><label class="tab-ct">${I("cauta")}<input id="cx-admin-usearch" type="search" placeholder="Caută un elev…" aria-label="Caută un elev după nume ori e-mail" value="${esc(s.q)}" autocomplete="off" /></label>
        <div class="tab-fl" role="group" aria-label="Pe cine arată tabelul">${filtre}</div>${alegereaColoanelor(s, areActivitate)}</div>
      ${noiDeLaTrecere(membri, s, acum)}
      <div class="ct-wrap tab-sul" data-sul="conturi" data-fara="${esc(s.ascunse.join(" "))}"${s.pePagina === -1 ? " data-randuri" : ""}>
        <table class="ct-tab">
          <thead><tr>${coloane.map((c) => capColoana(c, s)).join("")}</tr></thead>
          <tbody>${felie.length ? felie.map((m) => rand(m, stari.get(m.id), acum)).join("") : gol}</tbody>
        </table>
      </div>
      <div class="ct-jos"><span>Cu gri: cine n-a mai intrat pe site de ${prag} ori mai mult.</span><span class="tab-sp"></span>${pePagina}${pager}</div>
    </div>`;
}
