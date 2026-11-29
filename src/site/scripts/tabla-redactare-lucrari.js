// =========================================================
// LUCRĂRILE DE PE TABLA DE REDACTARE: grila „operă × tip de eseu".
//
// Cerut de Marius pe 17 octombrie 2026, după previzualizarea din
// `Diverse/lucrarile-mele-preview.html` (modelul 3, „Grilă"): elevul pornit își
// păstrează în cont eseurile lucrate pe tablă și le revede oricând, pe etichete:
// opera și tipul eseului.
//
// O LUCRARE = O OPERĂ + UN TIP DE ESEU, ÎNTR-O ZI. Treptele (5, 8, 14, 18)
// cresc în aceeași lucrare. Stă în `learn_lessons_boards` (0074), sub lecția
// „lectura-redactare-enunturi": elevul își vede doar lucrările lui, profesorul
// le citește pe ale tuturor, fără să le poată schimba. Forma din `data`:
//   { versiune: 1, opera: {nume, autor}, tip, zi: "AAAA-LL-ZZ", treapta,
//     trepte: { "5": [...], "8": [...], ... } }   (doar treptele cu ceva scris)
//
// Aici stau grila și cititorul unei lucrări. Ce se întâmplă la creion o
// hotărăște tabla (`laPunePeTabla`, `laLucreazaSingur`): profesorul aduce
// lucrarea pe tabla live, elevul o deschide doar pentru el.
// =========================================================
import { listLessonSheets } from "../../shared/scripts/board-repo.js";
import { tutoringPupils } from "../../shared/scripts/pupils-repo.js";
import { CURRENT_USER } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";

export const LECTIE = "lectura-redactare-enunturi";

const LUNI = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august",
  "septembrie", "octombrie", "noiembrie", "decembrie"];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Ziua de azi, după ceasul elevului: „2026-10-17". */
export function ziDeAzi() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function ziFrumoasa(zi, scurt = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(zi || ""));
  if (!m) return "";
  const luna = LUNI[Number(m[2]) - 1] || "";
  return scurt ? `${Number(m[3])} ${luna.slice(0, 3)}.` : `${Number(m[3])} ${luna} ${m[1]}`;
}

/**
 * Opera, din numele fișei Word: „L. 08. b) Realism - Moromeții (Marin Preda).docx"
 * dă { nume: "Moromeții", autor: "Marin Preda" }. Se ia ce e după ultimul „ - ",
 * iar autorul e cel din paranteza de la capăt. `null` dacă nu iese nimic.
 */
export function operaDinFisa(numeFisa) {
  let s = String(numeFisa || "").replace(/\.(docx|pdf)$/i, "").trim();
  if (!s) return null;
  const bucati = s.split(/\s[-–]\s/);
  s = bucati[bucati.length - 1].trim();
  return operaDinText(s);
}
/** „Moromeții (Marin Preda)" → { nume, autor }; fără paranteză, doar numele. */
export function operaDinText(text) {
  const s = String(text || "").trim().slice(0, 160);
  if (!s) return null;
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(s);
  /* „(de Ioan Slavici)": „de" din fața autorului nu e din nume. */
  return m && m[1].trim() ? { nume: m[1].trim(), autor: m[2].trim().replace(/^de\s+/i, "") } : { nume: s, autor: "" };
}
export const textOpera = (o) => (o?.nume ? (o.autor ? `${o.nume} (${o.autor})` : o.nume) : "");
export const numeOpera = (o) => o?.nume || "Operă nenumită";

/**
 * Deschide fereastra cu grila.
 * @param {object} c
 * @param {boolean} c.admin              profesorul (vede lucrările tuturor)
 * @param {Array} c.tipuri               tipurile de eseu ale tablei: {cheie, etichete, trepte:[{n, parti}]}
 * @param {(cheie:string)=>string} c.numeTip
 * @param {(row)=>void} c.laPunePeTabla      creionul profesorului
 * @param {(row)=>void} c.laLucreazaSingur   creionul elevului
 * @param {({opera, tip})=>void} [c.laLucrareNoua]  „Lucrare nouă", la elev
 * @param {string} [c.operaImplicita]         opera de pe tablă, propusă la „Lucrare nouă"
 */
export function deschideLucrarile(c) {
  document.querySelector(".tl-voal")?.remove();
  const voal = document.createElement("div");
  voal.className = "tl-voal";
  voal.innerHTML = `<div class="tl-fereastra" role="dialog" aria-modal="true" aria-label="Lucrările">
      <div class="tl-cap"><h2>${c.admin ? "📁 Lucrările elevilor" : "📁 Lucrările mele"}</h2>
        <span class="tl-numar"></span>
        <span class="tl-export"><button type="button" class="tl-mic" data-tl="toate" title="Bifează ori debifează toate lucrările din grilă">☑ Toate</button>
          <span class="tl-export__bifate" hidden><span class="tl-nota" data-tl-cate></span>
          <button type="button" class="tl-creion" data-tl="copiaza" title="Lucrările bifate, una sub alta, într-o singură imagine, gata de lipit (Ctrl+V)">📋 Copiază ca imagine</button>
          <button type="button" class="tl-mic" data-tl="jpeg" title="Aceeași imagine, descărcată ca fișier JPEG">⬇ JPEG</button></span></span>
        <span class="tl-g"></span>
        ${!c.admin && c.laLucrareNoua ? `<button type="button" class="tl-creion" data-tl="nou">✎ Lucrare nouă</button>` : ""}
        <button type="button" class="tl-x" data-tl="inchide" aria-label="Închide">×</button></div>
      <div class="tl-elevi" hidden></div>
      <div class="tl-corp"><p class="tl-gol">Se aduc lucrările…</p></div>
    </div>`;
  document.body.append(voal);
  const corp = voal.querySelector(".tl-corp");
  const elevi = voal.querySelector(".tl-elevi");

  let randuri = [];          // { id, user_id, title, data, updated_at }
  const nume = new Map();    // user_id → numele elevului
  let elevAles = "toti";
  let deschis = null, treapta = 0, mod = "una";
  let formular = false;      // „Lucrare nouă": opera și tipul eseului
  const bifate = new Set();  // id-urile lucrărilor bifate pentru imagine

  const tipul = (k) => c.tipuri.find((t) => t.cheie === k) || c.tipuri[0];
  const treptele = (k) => tipul(k).trepte.map((t) => t.n);
  /* Câte enunțuri are fiecare parte pe treapta `n` a lucrării: cum a fost
     scrisă (`forme`, 0112), ori, la una mai veche, forma din pagină. */
  const partile = (d, n) => {
    const t = tipul(d.tip), f = d.forme?.[n];
    if (Array.isArray(f) && f.length === t.etichete.length && f.every((y) => Number.isInteger(y) && y >= 0)) return f;
    return ((t.implicit || t.trepte).find((x) => x.n === n) || t.trepte.find((x) => x.n === n))?.parti || [];
  };
  const cate = (d, n) => partile(d, n).reduce((a, x) => a + x, 0);
  const atinse = (r) => treptele(r.data.tip).filter((n) => Array.isArray(r.data.trepte?.[n]));
  const ultima = (r) => Math.max(...atinse(r), 0);
  const numeElev = (id) => nume.get(id) || "elev";
  const initiale = (id) => numeElev(id).split(/\s+/).map((x) => x[0] || "").join("").slice(0, 2).toUpperCase();
  const cheieOpera = (r) => `${(r.data.opera?.nume || "").toLowerCase()}|${(r.data.opera?.autor || "").toLowerCase()}`;
  const vazute = () => (c.admin && elevAles !== "toti" ? randuri.filter((r) => r.user_id === elevAles) : randuri);
  const cuNume = () => c.admin && elevAles === "toti";
  const trepteMici = (r) => `<span class="tl-trepte tl-${esc(r.data.tip)}">${treptele(r.data.tip)
    .map((n) => `<i class="${r.data.trepte?.[n] ? "on" : ""}">${cate(r.data, n)}</i>`).join("")}</span>`;
  const av = (id) => `<span class="tl-av">${esc(initiale(id))}</span>`;

  function inchide() { voal.remove(); document.removeEventListener("keydown", tasta); }
  function tasta(e) {
    if (e.key !== "Escape") return;
    if (deschis) { deschis = null; deseneaza(); } else inchide();
  }
  document.addEventListener("keydown", tasta);

  function deseneazaElevii() {
    if (!c.admin) return;
    const cu = [...new Set(randuri.map((r) => r.user_id))];
    elevi.hidden = !cu.length;
    elevi.innerHTML = `<span class="tl-nota">Elevul:</span>`
      + [["toti", "Toți elevii", randuri.length], ...cu.map((id) => [id, numeElev(id), randuri.filter((r) => r.user_id === id).length])]
        .sort((a, b) => (a[0] === "toti" ? -1 : b[0] === "toti" ? 1 : a[1].localeCompare(b[1], "ro")))
        .map(([k, n, cate]) => `<button type="button" data-tl-elev="${esc(k)}" class="${elevAles === k ? "is-on" : ""}">${esc(n)}<small>${cate}</small></button>`).join("")
      + `<span class="tl-nota tl-dreapta">doar de citit · ✎ le aduce pe tablă</span>`;
  }

  function grila() {
    const v = vazute();
    voal.querySelector(".tl-numar").textContent = `${v.length} ${v.length === 1 ? "lucrare" : "lucrări"}`;
    if (!v.length) {
      return `<p class="tl-gol">${c.admin ? "Niciun elev n-are încă lucrări salvate aici." :
        "N-ai încă lucrări salvate. Când profesorul te pornește pe tablă, ce lucrați se salvează aici singur."}</p>`;
    }
    const opere = new Map();
    for (const r of v) if (!opere.has(cheieOpera(r))) opere.set(cheieOpera(r), r.data.opera || {});
    const sir = [...opere.entries()].sort((a, b) => numeOpera(a[1]).localeCompare(numeOpera(b[1]), "ro"));
    return `<table class="tl-grila"><thead><tr><th>Opera</th>${c.tipuri.map((t) => `<th>${esc(c.numeTip(t.cheie))}</th>`).join("")}</tr></thead><tbody>
      ${sir.map(([k, o]) => `<tr><td>📖 ${esc(numeOpera(o))}${o.autor ? `<small>${esc(o.autor)}</small>` : ""}</td>
        ${c.tipuri.map((t) => {
          const ale = v.filter((r) => cheieOpera(r) === k && r.data.tip === t.cheie)
            .sort((a, b) => `${b.data.zi}${b.data.ora || ""}`.localeCompare(`${a.data.zi}${a.data.ora || ""}`) || String(b.updated_at).localeCompare(String(a.updated_at)));
          if (!ale.length) return `<td><span class="tl-celula tl-celula--goala">nelucrat încă</span></td>`;
          if (cuNume()) {
            const pe = [...new Set(ale.map((r) => r.user_id))].map((id) => ale.find((r) => r.user_id === id));
            return `<td><div class="tl-celula">${pe.map((r) => `<div class="tl-bif-rand">${bifa(r.id)}<button type="button" class="tl-elev-rand" data-tl-deschide="${esc(r.id)}">${av(r.user_id)}<span>${esc(numeElev(r.user_id).split(" ")[0])}</span>${trepteMici(r)}</button></div>`).join("")}</div></td>`;
          }
          return `<td><div class="tl-bif-celula">${bifa(ale[0].id)}<button type="button" class="tl-celula" data-tl-deschide="${esc(ale[0].id)}">${trepteMici(ale[0])}
            <span class="tl-nota">${esc(ziFrumoasa(ale[0].data.zi, true))}${ale[0].data.ora ? `, ${esc(ale[0].data.ora)}` : ""}${ale.length > 1 ? ` · ${ale.length} încercări` : ""}</span></button></div></td>`;
        }).join("")}</tr>`).join("")}
    </tbody></table>
    <p class="tl-nota">O căsuță deschide lucrarea cea mai nouă; încercările mai vechi le alegi din ea. Bifa de lângă ea o pune în imaginea de copiat.</p>`;
  }

  function cititor() {
    const r = deschis, d = r.data, t = tipul(d.tip);
    const parti = (n) => {
      const pe = partile(d, n);
      const sus = treptele(d.tip)[treptele(d.tip).indexOf(n) - 1];
      const peSus = sus ? partile(d, sus) : null;
      let nr = 0;
      return t.etichete.map((et, p) => {
        const cati = pe[p] || 0, start = nr;
        nr += cati;
        const nou = peSus && cati > peSus[p];
        const enunturi = (d.trepte[n] || []).slice(start, start + cati);
        return `<div class="tl-parte${p > 0 && p < t.etichete.length - 1 ? " tl-parte--r" : ""}"><span class="tl-parte__et">${esc(et)}</span>
          ${enunturi.map((e, j) => `<div class="tl-enunt${nou ? " tl-enunt--nou" : ""}"><b>${start + j + 1}.</b><span>${e ? esc(e) : "<em>gol</em>"}</span></div>`).join("")}</div>`;
      }).join("");
    };
    const incercari = randuri.filter((x) => x.user_id === r.user_id && cheieOpera(x) === cheieOpera(r) && x.data.tip === d.tip)
      .sort((a, b) => `${b.data.zi}${b.data.ora || ""}`.localeCompare(`${a.data.zi}${a.data.ora || ""}`));
    const alCui = r.user_id === CURRENT_USER.authId;
    const creion = c.admin
      ? `<button type="button" class="tl-creion" data-tl="pune" title="Aduce lucrarea pe tabla live, ca s-o continuați">✎ Pune pe tablă</button>`
      : alCui ? `<button type="button" class="tl-creion" data-tl="singur" title="O deschide doar pentru tine, ca s-o lucrezi mai departe">✎ Lucrează pe ea</button>` : "";
    const corpul = mod === "una"
      ? parti(treapta) + `<p class="tl-nota"><i class="tl-mostra"></i>enunțurile rescrise pe treapta asta; celelalte vin de pe treapta dinainte</p>`
      : `<div class="tl-alaturi">${treptele(d.tip).map((n) => `<div class="tl-coloana"><h4>${cate(d, n)} enunțuri</h4>${
        d.trepte[n] ? parti(n) : `<div class="tl-gol">Lucrarea s-a oprit la ${cate(d, ultima(r))} enunțuri.</div>`}</div>`).join("")}</div>`;
    return `<div class="tl-cititor-cap">
        <button type="button" class="tl-inapoi" data-tl="grila">‹ Grila</button>
        <div><h3>${esc(numeOpera(d.opera))} · ${esc(c.numeTip(d.tip))}</h3>
          <div class="tl-etichete">${c.admin ? `<span class="tl-et tl-et--elev">${esc(numeElev(r.user_id))}</span>` : ""}
            ${d.opera?.autor ? `<span class="tl-et">📖 ${esc(d.opera.autor)}</span>` : ""}
            <span class="tl-et tl-et--zi">${esc(ziFrumoasa(d.zi))}${d.ora ? `, ${esc(d.ora)}` : ""}</span>
            ${incercari.length > 1 ? `<span class="tl-nota">încercări:</span>${incercari.map((x) => `<button type="button" class="tl-et tl-incercare${x.id === r.id ? " is-on" : ""}" data-tl-deschide="${esc(x.id)}">${esc(ziFrumoasa(x.data.zi, true))}${x.data.ora ? `, ${esc(x.data.ora)}` : ""}</button>`).join("")}` : ""}
          </div></div>
        <span class="tl-g"></span>
        <label class="tl-bifa tl-bifa--text" title="O pune în imaginea de copiat">${bifaInput(r.id)} în imagine</label>
        <div class="tl-comut">${treptele(d.tip).map((n) => `<button type="button" data-tl-treapta="${n}" class="${mod === "una" && n === treapta ? "is-on" : ""}"${d.trepte[n] ? "" : " disabled"}>${cate(d, n)}</button>`).join("")}</div>
        <div class="tl-comut"><button type="button" data-tl-mod="una" class="${mod === "una" ? "is-on" : ""}">O treaptă</button><button type="button" data-tl-mod="toate" class="${mod === "toate" ? "is-on" : ""}">Toate alături</button></div>
        ${creion}
      </div>
      <div class="tl-cititor-corp tl-${esc(d.tip)}">${corpul}</div>`;
  }

  /* LUCRARE NOUĂ (elevul, singur, de acasă): opera și tipul eseului, apoi tabla
     trece pe lucrarea lui, ca la „Lucrează pe ea". */
  function lucrareNoua() {
    return `<div class="tl-nou">
        <h3>✎ Lucrare nouă</h3>
        <p class="tl-nota">Lucrezi singur, pe tabla obișnuită: ce scrii se salvează în contul tău și nu apare pe tabla live.</p>
        <label class="tl-nou__camp">Opera, cu autorul în paranteză
          <input type="text" data-tl-opera maxlength="160" placeholder="de exemplu: Moromeții (Marin Preda)" value="${esc(c.operaImplicita || "")}"></label>
        <div class="tl-nou__camp">Tipul eseului
          <div class="tl-comut">${c.tipuri.map((t, i) => `<button type="button" data-tl-tip="${esc(t.cheie)}" class="${i === 0 ? "is-on" : ""}">${esc(c.numeTip(t.cheie))}</button>`).join("")}</div></div>
        <div class="tl-nou__butoane"><button type="button" class="tl-creion" data-tl="incepe">Începe lucrarea</button>
          <button type="button" class="tl-inapoi" data-tl="grila">Renunță</button></div>
      </div>`;
  }

  /* ---------- bifele și imaginea lucrărilor bifate ---------- */
  function bifaInput(id) { return `<input type="checkbox" data-tl-bifa="${esc(id)}"${bifate.has(id) ? " checked" : ""}>`; }
  function bifa(id) { return `<label class="tl-bifa" title="Bifează pentru imagine">${bifaInput(id)}</label>`; }
  function arataBifate() {
    const n = [...bifate].filter((id) => randuri.some((r) => r.id === id)).length;
    voal.querySelector(".tl-export__bifate").hidden = !n;
    voal.querySelector("[data-tl-cate]").textContent = `${n} ${n === 1 ? "bifată" : "bifate"}`;
    voal.querySelector('[data-tl="toate"]').hidden = !randuri.length || !!deschis || formular;
  }

  /* Desenează lucrările bifate, una sub alta, cu treapta lor cea mai mare:
     titlul (operă · tip), elevul și ziua, apoi părțile cu enunțurile numerotate. */
  function imagine() {
    const alese = randuri.filter((r) => bifate.has(r.id))
      .sort((a, b) => numeOpera(a.data.opera).localeCompare(numeOpera(b.data.opera), "ro") || a.data.tip.localeCompare(b.data.tip)
        || numeElev(a.user_id).localeCompare(numeElev(b.user_id), "ro"));
    const L = 1100, PAD = 48, K = 2, LAT = L - 2 * PAD;
    const acc = (getComputedStyle(document.documentElement).getPropertyValue("--accent") || "").trim() || "#b5562d";
    const FONT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
    const cv = document.createElement("canvas"), x = cv.getContext("2d");
    const rup = (text, lat) => {
      const cuv = String(text).split(/\s+/).filter(Boolean), rand = []; let r = "";
      for (const c0 of cuv) { const t = r ? r + " " + c0 : c0; if (r && x.measureText(t).width > lat) { rand.push(r); r = c0; } else r = t; }
      if (r) rand.push(r); return rand.length ? rand : [""];
    };
    // două treceri: întâi măsor înălțimea, apoi desenez
    const treci = (deseneaza) => {
      let y = PAD;
      const scrie = (text, font, culoare, xx, lat, linie) => {
        x.font = font; let n = 0;
        for (const rd of rup(text, lat)) { if (deseneaza) { x.fillStyle = culoare; x.fillText(rd, xx, y + n * linie); } n++; }
        y += n * linie;
      };
      alese.forEach((r, i) => {
        const d = r.data, t = tipul(d.tip), n = ultima(r), pe = partile(d, n), enunturi = d.trepte[n] || [];
        if (i > 0) { y += 22; if (deseneaza) { x.fillStyle = "#e6ddd3"; x.fillRect(PAD, y, LAT, 2); } y += 34; }
        y += 26; scrie(`${numeOpera(d.opera)} · ${c.numeTip(d.tip)}`, `700 26px ${FONT}`, "#2a211b", PAD, LAT, 34);
        const sub = [c.admin ? numeElev(r.user_id) : "", d.opera?.autor || "", `${ziFrumoasa(d.zi)}${d.ora ? `, ${d.ora}` : ""}`, `${cate(d, n)} enunțuri`].filter(Boolean).join("  ·  ");
        y += 2; scrie(sub, `400 16px ${FONT}`, "#7a6a5c", PAD, LAT, 24); y += 12;
        let nr = 0;
        t.etichete.forEach((et, p) => {
          const cati = pe[p] || 0, start = nr; nr += cati;
          y += 14; scrie(et, `700 16px ${FONT}`, acc, PAD, LAT, 24); y += 2;
          enunturi.slice(start, start + cati).forEach((e, j) => {
            x.font = `700 18px ${FONT}`; const nrT = `${start + j + 1}.`;
            if (deseneaza) { x.fillStyle = "#9b8a7b"; x.fillText(nrT, PAD, y + 0); }
            scrie(e || "(gol)", `400 18px ${FONT}`, e ? "#2a211b" : "#b3a596", PAD + 34, LAT - 34, 27);
            y += 4;
          });
        });
      });
      return y + PAD;
    };
    x.textBaseline = "top";
    const H = Math.ceil(treci(false));
    cv.width = L * K; cv.height = H * K;
    x.scale(K, K); x.textBaseline = "top";
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, L, H);
    treci(true);
    return { cv, n: alese.length };
  }
  const blob = (cv, tip, calit) => new Promise((ok, nu) => cv.toBlob((b) => (b ? ok(b) : nu(new Error("imaginea n-a ieșit"))), tip, calit));
  function descarca(b, ext) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(b);
    a.download = `lucrari-${ziDeAzi()}.${ext}`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  async function copiaza() {
    const { cv, n } = imagine(); if (!n) return;
    // clipboardul browserelor primește imagini doar ca PNG (JPEG nu e acceptat acolo)
    const png = blob(cv, "image/png");
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      showToast(`📋 ${n === 1 ? "Lucrarea e copiată" : `Cele ${n} lucrări sunt copiate`} ca imagine. Lipește cu Ctrl+V.`, { kind: "success", duration: 3600 });
    } catch {
      descarca(await png, "png");
      showToast("Browserul n-a lăsat copierea, așa că imaginea s-a descărcat.", { kind: "info", duration: 4200 });
    }
  }
  async function jpeg() {
    const { cv, n } = imagine(); if (!n) return;
    descarca(await blob(cv, "image/jpeg", 0.92), "jpg");
  }

  function deseneaza() {
    deseneazaElevii();
    corp.innerHTML = formular ? lucrareNoua() : deschis ? cititor() : grila();
    if (formular) corp.querySelector("[data-tl-opera]")?.focus();
    arataBifate();
  }

  voal.addEventListener("click", (e) => {
    if (e.target === voal || e.target.closest('[data-tl="inchide"]')) { inchide(); return; }
    if (e.target.closest("[data-tl-bifa]") || e.target.closest(".tl-bifa")) return; // bifa nu deschide lucrarea
    if (e.target.closest('[data-tl="copiaza"]')) { copiaza(); return; }
    if (e.target.closest('[data-tl="jpeg"]')) { jpeg(); return; }
    if (e.target.closest('[data-tl="toate"]')) {
      const din = [...corp.querySelectorAll("[data-tl-bifa]")].map((i) => i.dataset.tlBifa);
      const toate = din.length && din.every((id) => bifate.has(id));
      for (const id of din) { if (toate) bifate.delete(id); else bifate.add(id); }
      deseneaza(); return;
    }
    const el = e.target.closest("[data-tl-elev]");
    if (el) { elevAles = el.dataset.tlElev; deschis = null; deseneaza(); return; }
    const d = e.target.closest("[data-tl-deschide]");
    if (d) {
      deschis = randuri.find((r) => r.id === d.dataset.tlDeschide) || null;
      if (deschis) { treapta = ultima(deschis); mod = "una"; }
      deseneaza(); return;
    }
    if (e.target.closest('[data-tl="grila"]')) { deschis = null; formular = false; deseneaza(); return; }
    if (e.target.closest('[data-tl="nou"]')) { deschis = null; formular = true; deseneaza(); return; }
    const tp = e.target.closest("[data-tl-tip]");
    if (tp) { corp.querySelectorAll("[data-tl-tip]").forEach((b) => b.classList.toggle("is-on", b === tp)); return; }
    if (e.target.closest('[data-tl="incepe"]')) {
      const opera = operaDinText(corp.querySelector("[data-tl-opera]")?.value || "");
      const tip = corp.querySelector("[data-tl-tip].is-on")?.dataset.tlTip || c.tipuri[0].cheie;
      inchide();
      c.laLucrareNoua({ opera, tip });
      return;
    }
    const t = e.target.closest("[data-tl-treapta]");
    if (t && !t.disabled) { treapta = Number(t.dataset.tlTreapta); mod = "una"; deseneaza(); return; }
    const m = e.target.closest("[data-tl-mod]");
    if (m) { mod = m.dataset.tlMod; deseneaza(); return; }
    if (e.target.closest('[data-tl="pune"]') && deschis) { const r = deschis; inchide(); c.laPunePeTabla(r, numeElev(r.user_id)); return; }
    if (e.target.closest('[data-tl="singur"]') && deschis) { const r = deschis; inchide(); c.laLucreazaSingur(r); }
  });

  voal.addEventListener("change", (e) => {
    const b = e.target.closest?.("[data-tl-bifa]"); if (!b) return;
    if (b.checked) bifate.add(b.dataset.tlBifa); else bifate.delete(b.dataset.tlBifa);
    arataBifate();
  });

  (async () => {
    try {
      const [toate, lista] = await Promise.all([
        listLessonSheets(LECTIE, { aleTuturor: c.admin }),
        c.admin ? tutoringPupils().catch(() => []) : Promise.resolve([]),
      ]);
      for (const p of lista) nume.set(p.userId, p.name);
      randuri = toate.filter((r) => r.data && r.data.versiune === 1 && c.tipuri.some((t) => t.cheie === r.data.tip) && r.data.trepte);
    } catch (e) {
      corp.innerHTML = `<p class="tl-gol">N-am putut aduce lucrările.<br><code>${esc(e?.message || e)}</code></p>`;
      return;
    }
    deseneaza();
  })();
}
