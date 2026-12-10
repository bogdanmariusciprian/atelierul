// =========================================================
// NOTIȚELE CLASEI (0131), cerute de Marius pe 10 decembrie 2026.
//
// Profesorul își ține idei pentru oră, pe clasă (întâi la 11D). Le vede DOAR
// EL, și doar trecând cu MAUSUL peste numele clasei din bară ori peste becul
// de lângă el. Pe tabla smart clasa vede ecranul, deci creionul și degetul nu
// le deschid; iar becul le oprește de tot pe aparatul pe care apeși (ține
// minte, în aparat). Pe ecranele tactile pornesc oprite: unele table smart
// se dau drept maus.
//
// Nu trec prin canalul live și nu stau în desenul paginilor: se citesc și se
// scriu direct în `tabla_alba_notite`, pe care o păzește `is_admin_user()`.
//
// O idee pe rând. Numerele se pun singure. Ce e între paranteze la sfârșitul
// rândului apare dedesubt, mai mic, câte un sprijin pe rând: „;" din afara
// ghilimelelor le desparte, iar numele din fața lui „:" iese îngroșat.
// Cuprins în română, nume în engleză.
//
// Cardul (cerut tot pe 10 decembrie): literele se fac mai mici ori mai mari
// (A− / A+, de la 6 la 24 de pixeli, cu tot cu titlul), se mută trăgând de
// capul lui, se mărește ori se micșorează trăgând de orice latură ori colț, iar
// pioneza îl fixează: rămâne pe ecran până îl închizi (×, Esc ori becul).
// Mărimea literelor, locul și lățimea se țin minte pe aparat; fixarea, nu
// (după reîncărcare, cardul vine iar doar la trecerea mausului).
// =========================================================
import { notitele, salveazaNotitele } from "../../shared/scripts/tabla-alba-repo.js";
import { ic } from "./tabla-alba-icone.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const CHEIE = "tabla-alba:notite";
const CHEIE_CARD = "tabla-alba:notite-card";
const LITERE = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24];
const MARGINI = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];
const LAT_MIN = 180, INALT_MIN = 80;
const DESCHID = "„“«";
const INCHID = "”»";

/* ---------- din text, ideile ---------- */

/** Paranteza de la sfârșitul rândului: unde începe, ori -1. Numără parantezele
 *  de la coadă spre cap, ca să sară peste cele din interior. */
function parantezaDeLaCapat(r) {
  const sf = r.endsWith(").") ? r.length - 2 : r.endsWith(")") ? r.length - 1 : -1;
  if (sf < 0) return -1;
  let adanc = 0;
  for (let i = sf; i >= 0; i--) {
    if (r[i] === ")") adanc++;
    else if (r[i] === "(" && --adanc === 0) return i;
  }
  return -1;
}

/** Desparte la „;", dar nu în interiorul ghilimelelor. */
function despartePeSprijine(s) {
  const bucati = [];
  let adanc = 0, drepte = false, de = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (DESCHID.includes(c)) adanc++;
    else if (INCHID.includes(c)) adanc = Math.max(0, adanc - 1);
    else if (c === '"') drepte = !drepte;
    else if (c === ";" && !adanc && !drepte) { bucati.push(s.slice(de, i)); de = i + 1; }
  }
  bucati.push(s.slice(de));
  return bucati.map((b) => b.trim()).filter(Boolean);
}

/** Un rând → `{ idee, sprijin: [{ cine, ce }] }`. */
export function desparteIdeea(rand) {
  const r = String(rand).trim().replace(/^\d{1,3}[.)]\s+/, "");
  const i = parantezaDeLaCapat(r);
  if (i <= 0) return { idee: r, sprijin: [] };
  const idee = r.slice(0, i).trim();
  const inauntru = r.slice(i + 1, r.lastIndexOf(")")).trim();
  const sprijin = despartePeSprijine(inauntru).map((b) => {
    const m = /^([^:„“"«]{2,40}):\s+([\s\S]+)$/.exec(b);
    return m ? { cine: m[1].trim(), ce: m[2] } : { cine: "", ce: b };
  });
  return { idee, sprijin };
}

/** Tot textul → ideile, în ordine (rândurile goale se sar). */
export function ideile(text) {
  return String(text || "").split(/\r?\n/).map((r) => r.trim()).filter(Boolean).map(desparteIdeea);
}

/* ---------- pe pagină ---------- */

/**
 * Pune notițele pe tabla adminului. `bara` e bara de sus (își desenează singură
 * ancorele cu `ancora()` și `buton()`), `clasaAcum()` dă clasa deschisă,
 * `vestea(text, eroare)` arată un mesaj jos.
 */
export function puneNotitele({ bara, clasaAcum, vestea, laSchimbare }) {
  const note = new Map();
  let citite = false;
  const ecranTactil = matchMedia("(any-pointer: coarse)").matches;
  const pornite = () => {
    let v = null;
    try { v = localStorage.getItem(CHEIE); } catch { /* nimic */ }
    return v === null ? !ecranTactil : v === "1";
  };
  const pune = (da) => { try { localStorage.setItem(CHEIE, da ? "1" : "0"); } catch { /* nimic */ } };

  const card = document.createElement("aside");
  card.className = "ta-notite";
  card.hidden = true;
  document.body.append(card);

  const ed = document.createElement("dialog");
  ed.className = "ta-notite-ed";
  document.body.append(ed);

  (async () => {
    const m = await notitele();
    if (m) { for (const [k, v] of m) note.set(k, v); citite = true; }
    laSchimbare();
  })();

  /* ---- cardul: cum arată pe aparatul ăsta (litere, loc, mărime) ---- */
  const vedere = (() => {
    let v = {};
    try { v = JSON.parse(localStorage.getItem(CHEIE_CARD) || "{}") || {}; } catch { v = {}; }
    const nr = (x) => (Number.isFinite(x) ? x : null);
    return { litere: LITERE.includes(v.litere) ? v.litere : 14, x: nr(v.x), y: nr(v.y), w: nr(v.w), h: nr(v.h) };
  })();
  const scrieVederea = () => { try { localStorage.setItem(CHEIE_CARD, JSON.stringify(vedere)); } catch { /* nimic */ } };
  const mutat = () => vedere.x !== null && vedere.y !== null;
  const puneLiterele = () => card.style.setProperty("--notite-litere", `${vedere.litere}px`);
  puneLiterele();

  /* ---- cardul ---- */
  let ceasAscunde = null;
  let alCui = null;
  let fixat = false;     // pioneza: rămâne pe ecran până îl închizi
  let trag = null;       // îl muți acum: { id, dx, dy }
  let lat = null;        // îl mărești dintr-o margine acum: { id, m, x0, y0, r }

  const butonMic = (a, titlu, icon, alt = "") =>
    `<button type="button" class="ta-notite__b" data-notite-a="${a}" title="${titlu}" aria-label="${titlu}"${alt}>${icon}</button>`;
  function capul(k, sunt) {
    const i = LITERE.indexOf(vedere.litere);
    return `<header class="ta-notite__cap" data-notite-trage title="Trage de aici ca să muți notițele">
        <span class="ta-notite__titlu">${ic("bec", 18)} Notițele clasei <b>${esc(k.nume)}</b></span>
        <span class="ta-notite__doar">doar tu le vezi</span>
        <span class="ta-notite__unelte">
          ${butonMic("mic", "Litere mai mici", ic("literaMica", 17), i <= 0 ? " disabled" : "")}
          ${butonMic("mare", "Litere mai mari", ic("literaMare", 17), i >= LITERE.length - 1 ? " disabled" : "")}
          ${mutat() ? butonMic("la-loc", "Înapoi sub numele clasei", ic("inapoi", 17)) : ""}
          ${butonMic("fixeaza", fixat ? "Desprinde: se ascunde iar când pleci cu mausul" : "Fixează: rămâne pe ecran până îl închizi",
            ic("pin", 17), ` aria-pressed="${fixat}"`)}
          <button type="button" class="ta-btn" data-notite-a="schimba">${ic("creion", 16)} ${sunt ? "Schimbă" : "Scrie"}</button>
          ${fixat ? butonMic("inchide", "Închide notițele (Esc)", ic("x", 17)) : ""}
        </span>
      </header>`;
  }
  /** Scrie cardul pentru clasa deschisă, fără să-l mute și fără să piardă unde citeai. */
  function deseneaza() {
    const k = clasaAcum();
    if (!k) return false;
    const sus = alCui === k.id ? (card.querySelector(".ta-notite__corp")?.scrollTop || 0) : 0;
    alCui = k.id;
    const lista = ideile(note.get(k.id));
    card.setAttribute("aria-label", `Notițele clasei ${k.nume}`);
    card.classList.toggle("is-fixat", fixat);
    card.innerHTML = `${capul(k, lista.length > 0)}
      <div class="ta-notite__corp">${!citite ? `<p class="ta-notite__gol">Notițele n-au putut fi aduse. Verifică netul.</p>`
        : lista.length ? `<ol class="ta-notite__lista">${lista.map((x) => `<li>
            <p class="ta-notite__idee">${esc(x.idee)}</p>
            ${x.sprijin.length ? `<ul class="ta-notite__sprijin">${x.sprijin.map((s) =>
              `<li>${s.cine ? `<b>${esc(s.cine)}:</b> ` : ""}${esc(s.ce)}</li>`).join("")}</ul>` : ""}
          </li>`).join("")}</ol>`
        : `<p class="ta-notite__gol">Nicio notiță pentru ${esc(k.nume)}. Apasă „Scrie”.</p>`}</div>
      ${MARGINI.map((m) => `<span class="ta-notite__margine" data-margine="${m}" aria-hidden="true"></span>`).join("")}`;
    card.querySelector(".ta-notite__corp").scrollTop = sus;
    return true;
  }
  /** Ține cardul întreg pe ecran (dacă e mai înalt decât ecranul, se strânge). */
  function tineInEcran(x, y) {
    const lat = card.offsetWidth;
    const inalt = Math.min(card.offsetHeight, innerHeight - 16);
    const st = Math.round(Math.max(8, Math.min(x, innerWidth - lat - 8)));
    const su = Math.round(Math.max(8, Math.min(y, innerHeight - inalt - 8)));
    card.style.left = `${st}px`;
    card.style.top = `${su}px`;
    card.style.maxHeight = `${Math.max(160, innerHeight - su - 8)}px`;
  }
  function aseaza(ancora) {
    card.style.width = vedere.w ? `${vedere.w}px` : "";
    card.style.height = vedere.h ? `${vedere.h}px` : "";
    if (mutat()) { tineInEcran(vedere.x, vedere.y); return; }
    const r = (ancora || bara.querySelector(".ta-clasa[data-notite]") || bara).getBoundingClientRect();
    const lat = card.offsetWidth;
    card.style.top = `${Math.round(r.bottom + 6)}px`;
    card.style.left = `${Math.round(Math.max(8, Math.min(r.left - 8, innerWidth - lat - 8)))}px`;
    card.style.maxHeight = `${Math.max(160, Math.round(innerHeight - r.bottom - 18))}px`;
  }
  function arata(ancora) {
    const k = clasaAcum();
    if (!k || !pornite() || ed.open) return;
    clearTimeout(ceasAscunde);
    if (!card.hidden && (fixat || trag || lat) && alCui === k.id) return;   // fixat: rămâne cum e
    const eraAscuns = card.hidden;
    deseneaza();
    card.hidden = false;
    if (eraAscuns || !fixat) aseaza(ancora);
  }
  function ascunde() {
    clearTimeout(ceasAscunde);
    card.hidden = true;
    alCui = null;
    if (fixat) { fixat = false; card.classList.remove("is-fixat"); }
  }
  /* Mutat departe de nume, mausul are nevoie de mai mult timp până la el. */
  function ascundeCurand() {
    if (fixat || trag || lat) return;
    clearTimeout(ceasAscunde);
    ceasAscunde = setTimeout(ascunde, mutat() ? 700 : 280);
  }

  const peAncora = (t) => t?.closest?.("[data-notite]") || null;
  /* DOAR MAUSUL. Degetul și creionul tablei smart trimit `touch` ori `pen`. */
  bara.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const a = peAncora(e.target);
    if (a) arata(a);
  });
  bara.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse" || !peAncora(e.target)) return;
    if (!peAncora(e.relatedTarget) && !card.contains(e.relatedTarget)) ascundeCurand();
  });
  card.addEventListener("pointerover", () => clearTimeout(ceasAscunde));
  /* Cu butonul apăsat (îl lărgești din colț și ai ieșit puțin din el), nu pleacă. */
  let apasatInCard = false;
  card.addEventListener("pointerdown", () => { apasatInCard = true; }, true);
  addEventListener("pointerup", () => {
    if (!apasatInCard) return;
    apasatInCard = false;
    if (!card.hidden && !card.matches(":hover")) ascundeCurand();
  }, true);
  card.addEventListener("pointerleave", (e) => {
    if (apasatInCard || peAncora(e.relatedTarget)) return;
    ascundeCurand();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !card.hidden && !ed.open) ascunde(); });
  addEventListener("resize", () => {
    if (card.hidden) return;
    if (fixat || mutat()) tineInEcran(parseFloat(card.style.left) || 8, parseFloat(card.style.top) || 8);
    else ascunde();
  });

  /* Mutatul: tragi de cap (nu de butoane). */
  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.target.closest("[data-notite-trage]") || e.target.closest("button")) return;
    e.preventDefault();
    const r = card.getBoundingClientRect();
    trag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
    card.setPointerCapture(e.pointerId);
    card.classList.add("is-trag");
  });
  card.addEventListener("pointermove", (e) => {
    if (trag?.id === e.pointerId) tineInEcran(e.clientX - trag.dx, e.clientY - trag.dy);
  });
  const gataMutat = (e) => {
    if (trag?.id !== e.pointerId) return;
    trag = null;
    card.classList.remove("is-trag");
    const x = parseFloat(card.style.left), y = parseFloat(card.style.top);
    if (x === vedere.x && y === vedere.y) return;
    const eraMutat = mutat();
    vedere.x = x; vedere.y = y;
    scrieVederea();
    if (!eraMutat) deseneaza();   // apare „Înapoi sub numele clasei”
  };
  card.addEventListener("pointerup", gataMutat);
  card.addEventListener("pointercancel", gataMutat);

  /* Mărit ori micșorat din orice latură ori colț. Trasă de sus ori din stânga,
   * cardul își schimbă și locul, deci rămâne de atunci acolo (ca mutat). */
  card.addEventListener("pointerdown", (e) => {
    const m = e.target.closest("[data-margine]")?.dataset.margine;
    if (!m || e.button !== 0) return;
    e.preventDefault();
    lat = { id: e.pointerId, m, x0: e.clientX, y0: e.clientY, r: card.getBoundingClientRect() };
    card.setPointerCapture(e.pointerId);
    card.classList.add("is-lat");
  });
  card.addEventListener("pointermove", (e) => {
    if (lat?.id !== e.pointerId) return;
    const dx = e.clientX - lat.x0, dy = e.clientY - lat.y0;
    let { left, top, width, height } = lat.r;
    const intre = (v, a, b) => Math.max(a, Math.min(v, b));
    if (lat.m.includes("e")) width = intre(width + dx, LAT_MIN, innerWidth - 8 - left);
    if (lat.m.includes("s")) height = intre(height + dy, INALT_MIN, innerHeight - 8 - top);
    if (lat.m.includes("w")) { const w = intre(width - dx, LAT_MIN, left + width - 8); left += width - w; width = w; }
    if (lat.m.includes("n")) { const h = intre(height - dy, INALT_MIN, top + height - 8); top += height - h; height = h; }
    Object.assign(card.style, {
      left: `${Math.round(left)}px`, top: `${Math.round(top)}px`,
      width: `${Math.round(width)}px`, height: `${Math.round(height)}px`,
      maxHeight: `${Math.round(innerHeight - top - 8)}px`,
    });
  });
  const gataLat = (e) => {
    if (lat?.id !== e.pointerId) return;
    const m = lat.m;
    lat = null;
    card.classList.remove("is-lat");
    vedere.w = parseFloat(card.style.width);
    vedere.h = parseFloat(card.style.height);
    const eraMutat = mutat();
    if (m.includes("n") || m.includes("w")) { vedere.x = parseFloat(card.style.left); vedere.y = parseFloat(card.style.top); }
    scrieVederea();
    if (!eraMutat && mutat()) deseneaza();   // apare „Înapoi sub numele clasei”
  };
  card.addEventListener("pointerup", gataLat);
  card.addEventListener("pointercancel", gataLat);

  card.addEventListener("click", (e) => {
    const a = e.target.closest("[data-notite-a]")?.dataset.notiteA;
    if (!a) return;
    if (a === "schimba") { deschideEditorul(); return; }
    if (a === "inchide") { ascunde(); return; }
    if (a === "mic" || a === "mare") {
      const i = LITERE.indexOf(vedere.litere) + (a === "mare" ? 1 : -1);
      if (i < 0 || i >= LITERE.length) return;
      vedere.litere = LITERE[i];
      puneLiterele();
      scrieVederea();
      card.querySelector("[data-notite-a='mic']").disabled = i <= 0;
      card.querySelector("[data-notite-a='mare']").disabled = i >= LITERE.length - 1;
      return;
    }
    if (a === "fixeaza") {
      fixat = !fixat;
      deseneaza();
      card.querySelector("[data-notite-a='fixeaza']")?.focus();
      return;
    }
    if (a === "la-loc") {
      vedere.x = vedere.y = null;
      scrieVederea();
      deseneaza();
      aseaza();
    }
  });

  /* Becul: pornește ori oprește notițele pe aparatul ăsta. */
  bara.addEventListener("click", (e) => {
    const b = e.target.closest("[data-notite-bec]");
    if (!b) return;
    const da = !pornite();
    pune(da);
    if (!da) ascunde();
    laSchimbare();
    vestea(da ? "Notițele apar la trecerea mausului, doar pe aparatul ăsta." : "Notițele sunt oprite pe aparatul ăsta.");
    if (da && e.pointerType === "mouse") { const a = bara.querySelector("[data-notite-bec]"); if (a) arata(a); }
  });

  /* ---- editorul ---- */
  let textInitial = "";
  function deschideEditorul() {
    const k = clasaAcum();
    if (!k) return;
    clearTimeout(ceasAscunde);
    card.hidden = true;            // fixat, revine după editor
    if (!fixat) alCui = null;
    textInitial = note.get(k.id) || "";
    ed.dataset.clasa = k.id;
    ed.innerHTML = `<form class="ta-notite-ed__forma">
        <h2>Notițele clasei ${esc(k.nume)}</h2>
        <p class="ta-nota">O idee pe rând; numerele se pun singure. Ce pui între paranteze la sfârșitul rândului apare dedesubt, mai mic, iar „;” desparte citatele. Doar tu le vezi.</p>
        <textarea name="ideile" rows="16" spellcheck="true" aria-label="Notițele clasei ${esc(k.nume)}"></textarea>
        <p class="ta-notite-ed__eroare" role="alert" hidden></p>
        <div class="ta-notite-ed__intreb" hidden>
          <span role="alert">Ai schimbat notițele. Renunți la ce ai scris acum?</span>
          <button type="button" class="ta-btn" data-ed="raman">Rămân</button>
          <button type="button" class="ta-btn ta-btn--rosu" data-ed="arunca">Renunț la schimbări</button>
        </div>
        <div class="ta-notite-ed__jos">
          <button type="button" class="ta-btn" data-ed="renunta">Renunță</button>
          <button type="submit" class="ta-btn ta-btn--plin">Salvează</button>
        </div>
      </form>`;
    const ta = ed.querySelector("textarea");
    ta.value = textInitial;
    ed.showModal();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  const schimbat = () => (ed.querySelector("textarea")?.value ?? textInitial) !== textInitial;
  /* Fără fereastra browserului: întrebarea apare în editor, deasupra butoanelor. */
  const intrebarea = () => ed.querySelector(".ta-notite-ed__intreb");
  const inchideEditorul = () => {
    if (!schimbat()) { ed.close(); return; }
    intrebarea().hidden = false;
    ed.querySelector("[data-ed='raman']").focus();
  };
  ed.addEventListener("click", (e) => {
    const a = e.target.closest("[data-ed]")?.dataset.ed;
    if (a === "renunta") inchideEditorul();
    else if (a === "arunca") ed.close();
    else if (a === "raman") { intrebarea().hidden = true; ed.querySelector("textarea").focus(); }
  });
  /* Notițele fixate revin pe ecran după editor, cu ce ai salvat. */
  ed.addEventListener("close", () => {
    if (!fixat || !pornite() || !deseneaza()) { fixat = false; return; }
    card.hidden = false;
    tineInEcran(parseFloat(card.style.left) || 8, parseFloat(card.style.top) || 8);
  });
  ed.addEventListener("cancel", (e) => { e.preventDefault(); inchideEditorul(); });
  ed.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = ed.dataset.clasa;
    const text = ed.querySelector("textarea").value.replace(/\s+$/, "");
    const buton = ed.querySelector("[type='submit']");
    const er = ed.querySelector(".ta-notite-ed__eroare");
    buton.disabled = true;
    const problema = await salveazaNotitele(id, text);
    buton.disabled = false;
    if (problema) { er.textContent = `Nu s-au salvat: ${problema}`; er.hidden = false; return; }
    note.set(id, text);
    ed.close();
    laSchimbare();
    vestea("Notițele s-au salvat.");
  });

  return {
    /** Numele clasei din bară, ca ancoră a cardului. */
    ancora(k) {
      const are = pornite() && ideile(note.get(k.id)).length > 0;
      return `<span class="ta-clasa${are ? " ta-clasa--notite" : ""}" data-notite>${esc(k.nume)}</span>`;
    },
    /** Becul: pornite / oprite, pe aparatul ăsta. */
    buton() {
      const da = pornite();
      return `<button type="button" class="ta-btn ta-bec${da ? " is-on" : ""}" data-notite-bec${da ? " data-notite" : ""}
        aria-pressed="${da}" title="${da ? "Notițele clasei: pornite pe aparatul ăsta (le vezi doar tu, cu mausul). Apasă ca să le oprești." : "Notițele clasei: oprite pe aparatul ăsta. Apasă ca să le pornești."}">${ic("bec", 18)}</button>`;
    },
    /** Bara s-a desenat din nou: un card rămas de la altă clasă pleacă. */
    /* Fixat, trece la notițele clasei noi; altfel pleacă. */
    dupaBara() {
      if (card.hidden || alCui === clasaAcum()?.id) return;
      if (fixat && pornite() && deseneaza()) return;
      ascunde();
    },
  };
}
