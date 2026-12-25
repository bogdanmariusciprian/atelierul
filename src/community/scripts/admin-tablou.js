// =========================================================
// Tabloul profesorului: ecranul întreg de la `#admin`.
//
// DOUĂ ÎNFĂȚIȘĂRI, ACELEAȘI UNELTE. „Mozaic” arată totul pe plăci, ca să vezi
// dintr-o privire ce e nou; „Trei uși” împarte uneltele după ce ai de făcut:
// răspund, pregătesc, urmăresc. Comutatorul stă în colțul din dreapta jos la
// amândouă, chiar și cu o unealtă deschisă, iar alegerea se ține minte.
//
// DE CE PE TOT ECRANUL. Aici se lucrează, nu se citește: antetul site-ului, bara
// cu nivelul, butoanele plutitoare și rama roșie ar lua din înălțime fără să
// ajute la nimic. Ele rămân pe toate celelalte pagini.
//
// Fișierul ăsta face numai DESENUL: primește datele gata pregătite (`d`, vezi
// `dateleTabloului` din community.js) și întoarce HTML. Uneltele vin ca text, în
// `d.corp`. Apăsările le ascultă community.js, prin `data-action`.
// Content Romanian, identifiers English.
// =========================================================
import { plural, countNoun } from "../../shared/scripts/format.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const nf = (n) => Number(n || 0).toLocaleString("ro-RO");

/* ---------- iconițele: linie, desenate aici, fără bibliotecă ---------- */
const DESEN = {
  decizie: "M4 5h16v14H4zM8 12l3 3 5-6",
  elevi: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8",
  joc: "M7 8h10a5 5 0 0 1 5 6l-.3 1.6a2.6 2.6 0 0 1-4.6 1L15.5 15h-7l-1.6 1.6a2.6 2.6 0 0 1-4.6-1L2 14a5 5 0 0 1 5-6zM8 10.5v3M6.5 12h3M16 12h.01",
  carte: "M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 1 2-2",
  test: "M7 3h10v18H7zM10 8h4M10 12h4M10 16h2",
  foc: "M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z",
  intreb: "M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .8-1 1.7M12 17h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  grafic: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  scut: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.500-7-10V6z",
  mesaj: "M3 6h18v12H3zM3 7l9 6 9-6",
  orar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  tabla: "M3 4h18v12H3zM9 20h6M12 16v4M7 12l3-3 2 2 4-4",
  catalog: "M4 4h16v16H4zM4 9h16M4 14.5h16M10 4v16",
  prezenta: "M4 4h16v16H4zM8 12.5l2.5 2.5 5-6",
  cauta: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",
  plus: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6L6 18", bifa: "M5 12.5l4.5 4.5L19 7",
  creion: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  dreapta: "M9 5l7 7-7 7", stanga: "M15 5l-7 7 7 7", jos: "M5 9l7 7 7-7",
  nota: "M5 4h14v11l-5 5H5zM14 20v-5h5M8 9h8M8 12.5h4",
  steag: "M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0",
  puzzle: "M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z",
  rotita: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1",
  forum: "M20 11.5a7.5 7.5 0 0 1-11 6.6L4 20l1.900-4.800A7.500 7.500 0 1 1 20 11.500z",
  nor: "M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.500a4.300 4.300 0 0 1-.500 8.500z",
  afara: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9",
  raft: "M4 4h4v16H4zM10 4h4v16h-4zM16.500 5l3.500-.800 2 15-3.600.600z",
  gunoi: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5",
  mozaic: "M3 4h9v16H3zM14 4h7v7h-7zM14 13h7v7h-7z",
  usi: "M3 4h5v16H3zM9.500 4h5v16h-5zM16 4h5v16h-5z",
};
export const I = (n, c = "") => `<svg class="tab-i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${DESEN[n] || ""}"/></svg>`;

/* ---------- uneltele ----------
   `tab`: se deschide aici. `href`: are pagina ei și pleacă acolo.
   `go`: o știe hubul (chatul, forumul). `ce`: rândul mic de sub nume. */
export const UNELTE = {
  hotarat: { nume: "De hotărât", ic: "decizie", tab: "moderation", ce: "greșeli semnalate, propuneri, postări oprite" },
  mesaje: { nume: "Mesaje", ic: "mesaj", go: "mesaje", ce: "de la elevi" },
  notite: { nume: "De făcut", ic: "nota", tab: "todos", ce: "ce ți-ai notat pe site" },
  forum: { nume: "Forum", ic: "forum", href: "#forum", ce: "discuțiile elevilor" },
  lectii: { nume: "Lecții", ic: "carte", tab: "lessons", ce: "banca de cuvinte, pe lecții" },
  teste: { nume: "Teste", ic: "test", tab: "tests", ce: "fișierele din Drive" },
  provocari: { nume: "Provocări", ic: "foc", tab: "challenges", ce: "trei întrebări pe zi" },
  bonus: { nume: "Întrebări bonus", ic: "intreb", tab: "bonus", ce: "cele din zbor, la grila de Drept" },
  tabla: { nume: "Tabla", ic: "tabla", href: "/tabla/", ce: "pentru oră" },
  liceu: { nume: "Liceu", ic: "raft", href: "/liceu/", ce: "materialele orelor" },
  ora: { nume: "Ora cu elevul", ic: "creion", href: "/lectii/lectura/redactare-enunturi/tabla/", ce: "tabla de redactare, la meditații" },
  conturi: { nume: "Conturi", ic: "elevi", tab: "users", ce: "elevii și drepturile lor" },
  jocuri: { nume: "Jocuri", ic: "joc", tab: "games", ce: "rundele și punctajele" },
  statistici: { nume: "Statistici", ic: "grafic", tab: "overview", ce: "vizite, activi, lecții terminate" },
  catalog: { nume: "Catalog", ic: "catalog", href: "/comunitate/catalog/", ce: "notele" },
  prezenta: { nume: "Prezență BAC", ic: "prezenta", href: "/comunitate/prezenta/", ce: "pregătirea de pe Meet" },
  meditatii: { nume: "Meditații", ic: "orar", href: "/meditatii/", ce: "orele săptămânii" },
  setari: { nume: "Setările site-ului", ic: "rotita", tab: "site", ce: "lucruri pe care le schimbi rar" },
};

const USI = [
  { k: "r", nume: "Răspund", unelte: ["hotarat", "mesaje", "notite", "forum"] },
  { k: "p", nume: "Pregătesc", unelte: ["lectii", "teste", "provocari", "bonus", "tabla", "liceu", "ora"] },
  { k: "u", nume: "Urmăresc", unelte: ["conturi", "jocuri", "statistici", "catalog", "prezenta", "meditatii"] },
];
const CLASA = ["catalog", "prezenta", "meditatii", "tabla", "liceu", "ora"];

/** Ecranele care stau „înăuntrul” altei unelte: fila ei rămâne aprinsă. */
const PARINTE = { moderation: "hotarat", lessonQueue: "hotarat", todos: "notite", lessons: "lectii", tests: "teste",
  challenges: "provocari", challengeQueue: "provocari", bonus: "bonus", users: "conturi", pupil: "conturi",
  games: "jocuri", overview: "statistici", site: "setari", gamification: "setari" };
export const unealtaDeschisa = (tab) => PARINTE[tab] || null;

/* ---------- alegerea înfățișării ---------- */
const CHEIE = "tablou-fel";
export const FELURI = { mozaic: "Mozaic", usi: "Trei uși" };
export const felulTabloului = () => { const f = iaLocal(CHEIE, null); return FELURI[f] ? f : null; };
export const tineFelul = (f) => { if (FELURI[f]) punLocal(CHEIE, f); };

/* ---------- piese ---------- */

/** Atributele unui buton ori ale unei legături care deschide unealta `k`. */
function spre(k, baza) {
  const u = UNELTE[k];
  if (u.tab) return { el: "button", at: `type="button" data-action="admin-go" data-tab="${u.tab}"` };
  if (u.go) return { el: "button", at: `type="button" data-action="go" data-id="${u.go}"` };
  return { el: "a", at: `href="${esc(u.href.startsWith("#") ? u.href : baza + u.href.slice(1))}"` };
}
const leaga = (k, baza, cls, dinauntru, extra = "") => { const s = spre(k, baza); return `<${s.el} class="${cls}" ${s.at}${extra}>${dinauntru}</${s.el}>`; };
const pleaca = (k) => !!UNELTE[k].href;

export const nr = (n, titlu = "") => (n ? `<b class="tab-nr"${titlu ? ` title="${esc(titlu)}"` : ""}>${n}</b>` : "");

/** Numărul unei unelte (numai cele care așteaptă ceva de la tine au unul). */
const numarul = (d, k) => (k === "hotarat" ? (d.decizii || []).length : k === "mesaje" ? d.necitite : k === "notite" ? d.deFacut || 0 : 0);

/** Comutatorul Mozaic / Trei uși: același loc la amândouă. */
const comutator = (fel) => `<div class="tab-fel" role="group" aria-label="Cum arată tabloul">${Object.entries(FELURI).map(([k, t]) =>
  `<button type="button" data-action="tab-fel" data-fel="${k}" aria-pressed="${k === fel}">${I(k)}${t}</button>`).join("")}</div>`;

/** Un întrerupător pornit/oprit. `inchis`: de ce nu se poate apăsa. */
export const intrerupator = ({ on, act, date = "", text, mut = false, inchis = "" }) =>
  `<button type="button" class="tab-cm" role="switch" aria-checked="${!!on}" data-action="${act}" ${date}${inchis ? ` disabled title="${esc(inchis)}"` : ""}${mut ? ` aria-label="${esc(text)}${inchis ? `, ${esc(inchis)}` : ""}"` : ""}><i></i>${mut ? "" : `<span>${esc(text)}${inchis ? ` <small>(${esc(inchis)})</small>` : ""}</span>`}</button>`;

export const gol = (titlu, sub = "") => `<div class="tab-gol">${I("bifa")}<b>${esc(titlu)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>`;

/** Barele pe zile. `serie`: [{day, …}], `cheie`: ce se numără. */
export function bare(serie, cheie, { unul, multe, cap = true }) {
  if (!serie?.length) return `<p class="tab-mut">Încă nu sunt date.</p>`;
  const val = serie.map((r) => r[cheie] || 0), max = Math.max(1, ...val);
  const zi = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("ro-RO", { day: "numeric", month: "short" });
  const semne = [0, 1, 2, 3, 4].map((i) => serie[Math.round((i * (serie.length - 1)) / 4)]);
  return `<div class="tab-gr"><div class="tab-gr__b" role="img" aria-label="Pe zile, în ultimele ${serie.length}: între ${Math.min(...val)} și ${Math.max(...val)} ${esc(multe)}">${serie.map((r, i) =>
    `<i style="--h:${Math.round((100 * val[i]) / max)}%"${i === serie.length - 1 ? ' class="azi"' : ""}><u>${esc(zi(r.day))}: ${esc(countNoun(val[i], unul, multe))}</u></i>`).join("")}</div>
    ${cap ? `<div class="tab-gr__x">${semne.map((r) => `<span>${esc(zi(r.day))}</span>`).join("")}</div>` : ""}</div>`;
}

/* ---------- rândul unei hotărâri (lista scurtă de pe Mozaic) ---------- */
export function decizieRand(x) {
  const butoane = x.iute
    ? `<button type="button" class="tab-b tab-b--da mic" data-action="hot-da" data-cheie="${esc(x.cheie)}">${I("bifa")}${esc(x.da)}</button><button type="button" class="tab-b tab-b--nu mic" data-action="hot-nu" data-cheie="${esc(x.cheie)}">${I("x")}${esc(x.nu)}</button>`
    : `<button type="button" class="tab-b mic" data-action="hot-vezi" data-cheie="${esc(x.cheie)}">Vezi${I("dreapta")}</button>`;
  return `<div class="tab-dr"><span class="tab-dr__i">${I(x.ic)}</span><button type="button" class="tab-dr__t" data-action="hot-vezi" data-cheie="${esc(x.cheie)}"><b>${esc(x.titlu)}</b><small>${esc([x.felul, x.autor, x.scurt || x.cand].filter(Boolean).join(" · "))}</small></button><div class="tab-dr__b">${butoane}</div></div>`;
}

/* ---------- 1. MOZAICUL ---------- */
function mozaicAcasa(d) {
  const n = (d.decizii || []).length;
  const placa = (cls, k, titlu, corp, dreapta = "") => `<section class="tab-pl ${cls}"><header><h2>${leaga(k, d.baza, "tab-pl__t", `${titlu}${I("dreapta", "mic")}`)}</h2>${dreapta}</header>${corp}</section>`;
  const mare = (x) => `<b class="tab-mare">${x}</b>`;
  const asteapta = `<p class="tab-asteapta">Se încarcă…</p>`;

  const hot = !d.gata ? asteapta : n ? `<div class="tab-drs" data-incape>${d.decizii.map(decizieRand).join("")}</div>`
    : `<div class="tab-gata"><img src="${d.baza}assets/images/mascota.webp" alt="" width="345" height="360" /><b>Nimic de hotărât.</b><span>Când apare ceva, vine aici.</span></div>`;

  const azi = d.dash?.series?.at(-1)?.sessions || 0, activi = d.dash?.counts?.active_7 || 0;
  const pZi = !d.dash ? asteapta : `<div class="tab-azi"><p>${mare(nf(azi))}<span>${plural(azi, "vizită", "vizite")}</span></p><p>${mare(nf(activi))}<span>${plural(activi, "elev activ", "elevi activi")} săptămâna asta</span></p></div>${bare(d.dash.series, "sessions", { unul: "vizită", multe: "vizite", cap: false })}`;

  const p = d.provocari;
  const prov = !d.gata ? asteapta : `<p class="tab-q"><small>${p.acum ? `Acum, de la ${p.acum.ora}` : "Acum"}</small><b>${p.acum ? esc(p.acum.prompt) : "Nicio întrebare pusă."}</b></p>
    <div class="tab-zile">${p.zile.map((z) => `<span class="${z.pline ? "" : "lib"}" title="${z.pline === 3 ? "toate trei sunt puse" : z.pline ? `${z.pline} din 3 puse` : "nimic pus"}"><small>${esc(z.scurt)}</small>${z.nr}<i>${[0, 1, 2].map((k) => `<u class="${z.locuri[k] ? "p" : ""}"></u>`).join("")}</i></span>`).join("")}</div>
    <p>${p.libere ? `${countNoun(p.libere, "loc liber", "locuri libere")} până ${esc(p.zile.at(-1).lung)}` : "Săptămâna e plină."}</p>`;

  const elevi = !d.gata ? asteapta : `<div class="tab-el2">${d.recenti.map((e) => elevul(e)).join("")}</div>`;
  const clasa = `<div class="tab-clasa">${CLASA.map((k) => leaga(k, d.baza, "tab-b", `${I(UNELTE[k].ic)}<span>${UNELTE[k].nume}</span>`)).join("")}</div>`;
  const mic = (k, sub) => leaga(k, d.baza, "tab-pm", `${I(UNELTE[k].ic)}<span><b>${UNELTE[k].nume}</b><small>${esc(sub)}</small></span>`);
  const S = (v) => (d.gata ? v : "…");

  return `<div class="tab-moz">
    ${placa(`p-hot${d.gata && !n ? " p-gol" : ""}`, "hotarat", "De hotărât", hot, n ? mare(n) : "")}
    ${placa("p-azi", "statistici", "Azi pe site", pZi)}
    ${placa("p-prov", "provocari", "Provocări", prov)}
    ${placa("p-elev", "conturi", "Elevi", elevi, d.gata ? mare(nf(d.nrElevi)) : "")}
    <section class="tab-pl p-cl"><header><h2>La clasă</h2></header>${clasa}</section>
    <nav class="p-mici" aria-label="Celelalte unelte">
      ${mic("lectii", countNoun(d.nrLectii, "lecție", "lecții"))}
      ${mic("teste", S(countNoun(d.nrFisiere, "fișier", "fișiere")))}
      ${mic("jocuri", "rundele elevilor")}
      ${mic("bonus", S(countNoun(d.nrBonus, "întrebare", "întrebări")))}
      ${mic("mesaje", d.necitite ? `${d.necitite} ${d.necitite === 1 ? "necitit" : "necitite"}` : "niciunul nou")}
      ${mic("notite", d.deFacut == null ? "…" : d.deFacut ? countNoun(d.deFacut, "notiță", "notițe") : "nimic notat")}
    </nav></div>`;
}

export const elevul = (e, sub = e.vazut) => `<button type="button" class="tab-el" data-action="admin-go" data-tab="pupil" data-elev="${esc(e.uuid)}">${e.avatar}<span><b>${esc(e.nume)}</b><small>${esc(sub)}</small></span></button>`;

function mozaic(d) {
  const acasa = d.tab === "acasa", n = (d.decizii || []).length;
  const sus = acasa ? `<h1 class="tab-sigla" tabindex="-1">Tablou</h1>`
    : `<button type="button" class="tab-b tab-inapoi" data-action="admin-go" data-tab="acasa">${I("stanga")}Tablou</button>`;
  return `<header class="tab-sus">${sus}<span class="tab-sp"></span>
      ${!acasa && n && unealtaDeschisa(d.tab) !== "hotarat" ? leaga("hotarat", d.baza, "tab-lk", `De hotărât ${nr(n)}`) : ""}
      ${inapoiPeSite(d)}</header>
    ${acasa ? mozaicAcasa(d) : `<main class="tab-una">${titlul(d)}<div class="tab-corp tab-sul" data-sul="${esc(d.tab)}">${d.corp}</div></main>`}
    <footer class="tab-jos"><span class="tab-mut">Le folosești rar:</span>${leaga("setari", d.baza, "tab-lk", `Setările site-ului`)}${leaga("forum", d.baza, "tab-lk", `Forum${I("afara")}`)}<span class="tab-sp"></span>${comutator("mozaic")}</footer>`;
}

const inapoiPeSite = (d) => `<a class="tab-ies" href="${esc(d.inapoi)}">${I("stanga")}Înapoi pe site</a>`;
const titlul = (d) => `<header class="tab-ti">${d.sus || ""}<h1 tabindex="-1">${esc(d.titlu)}</h1>${d.sub ? `<p>${esc(d.sub)}</p>` : ""}${d.dreapta ? `<div class="tab-ti__d">${d.dreapta}</div>` : ""}</header>`;

/* ---------- 2. TREI UȘI ---------- */
function treiUsi(d) {
  const acum = unealtaDeschisa(d.tab), usa = acum === "setari" ? "s" : USI.find((u) => u.unelte.includes(acum))?.k || "";
  const asteapta = (u) => u.unelte.reduce((s, k) => s + (numarul(d, k) || 0), 0);

  const inchisa = (u) => `<section class="tab-usa u-${u.k}"><h2>${u.nume}</h2><ul>${u.unelte.map((k) => {
    const x = numarul(d, k);
    return `<li>${leaga(k, d.baza, "tab-ur", `<span><b>${UNELTE[k].nume}</b><small>${UNELTE[k].ce}</small></span>${x ? `<strong>${x}</strong>` : I(pleaca(k) ? "afara" : "dreapta")}`)}</li>`;
  }).join("")}</ul></section>`;

  /* Ușa închisă, cât alta e deschisă: o fâșie. O apăsare o deschide la prima ei unealtă. */
  const fasie = (u) => { const x = asteapta(u); return leaga(u.unelte[0], d.baza, `tab-usa tab-fasie u-${u.k}`, `<b>${u.nume}</b>${nr(x)}`); };

  const deschisa = (u) => `<section class="tab-usa on u-${u.k}"><header><h2>${u.nume}</h2><nav aria-label="${u.nume}">${u.unelte.map((k) =>
    leaga(k, d.baza, `tab-uf${k === acum ? " on" : ""}`, `${UNELTE[k].nume}${nr(numarul(d, k))}${pleaca(k) ? I("afara", "mic") : ""}`, k === acum ? ' aria-current="page"' : "")).join("")}</nav>
    ${inchide}</header>${corpul}</section>`;
  const inchide = `<button type="button" class="tab-ico" data-action="admin-go" data-tab="acasa" aria-label="Închide ușa" title="Închide ușa">${I("x")}</button>`;
  const corpul = usa ? `<main class="tab-ucorp">${titlul(d)}<div class="tab-corp tab-sul" data-sul="${esc(d.tab)}">${d.corp}</div></main>` : "";

  return `${usa ? "" : `<h1 class="tab-ascuns" tabindex="-1">Tablou</h1>`}
    <div class="tab-usi${usa ? ` des d-${usa}` : ""}">${USI.map((u) => (u.k === usa ? deschisa(u) : usa ? fasie(u) : inchisa(u))).join("")}
      ${usa === "s" ? `<section class="tab-usa on u-s"><header><h2>Setări</h2><span class="tab-sp"></span>${inchide}</header>${corpul}</section>` : ""}</div>
    <footer class="tab-jos">
      ${d.gata ? intrerupator({ on: d.sitePublic, act: "gate-toggle", text: "Site-ul e public" }) : ""}
      ${d.liceu == null ? "" : intrerupator({ on: d.liceu, act: "liceu-toggle", text: "Partea de liceu e afișată" })}
      ${leaga("setari", d.baza, "tab-lk", "Setările site-ului")}
      <span class="tab-sp"></span>${inapoiPeSite(d)}${comutator("usi")}</footer>`;
}

/** Tabloul întreg. */
export const tablouHtml = (d) => `<div class="tab tab--${d.fel}${d.tab === "acasa" ? " e-acasa" : ""}" id="tablou" data-gata="${d.gata ? 1 : 0}">${(d.fel === "usi" ? treiUsi : mozaic)(d)}</div>`;

/* ---------- mărimea ----------
   Totul e desenat pentru un ecran de laptop (cam 1440 × 720). Pe unul mai mare
   crește și scrisul, nu numai golul dintre lucruri; pe unul mai mic se strâng
   distanțele, din CSS. Pe telefon rămâne o coloană obișnuită. */
export function potriveste(t) {
  if (!t) return;
  const w = innerWidth, h = innerHeight;
  const cat = w < 1000 ? 1 : Math.max(1, 1 + (Math.min(w / 1440, h / 740) - 1) * 0.72);
  t.style.zoom = cat.toFixed(3);
  document.body.style.setProperty("--tab-zoom", cat.toFixed(3)); // veștile stau în afara tabloului
}

/** Pe plăci se văd numai rânduri întregi: ce nu încape se scoate de tot. */
export function lasaCeIncape(t) {
  for (const l of t?.querySelectorAll("[data-incape]") || []) {
    while (l.children.length > 1 && l.scrollHeight > l.clientHeight + 1) l.lastElementChild.remove();
  }
}
