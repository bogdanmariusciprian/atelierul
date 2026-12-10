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
// =========================================================
import { notitele, salveazaNotitele } from "../../shared/scripts/tabla-alba-repo.js";
import { ic } from "./tabla-alba-icone.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const CHEIE = "tabla-alba:notite";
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

  /* ---- cardul ---- */
  let ceasAscunde = null;
  let alCui = null;
  function arata(ancora) {
    const k = clasaAcum();
    if (!k || !pornite() || ed.open) return;
    clearTimeout(ceasAscunde);
    alCui = k.id;
    const lista = ideile(note.get(k.id));
    card.setAttribute("aria-label", `Notițele clasei ${k.nume}`);
    card.innerHTML = `
      <header class="ta-notite__cap">
        <span class="ta-notite__titlu">${ic("bec", 18)} Notițele clasei <b>${esc(k.nume)}</b></span>
        <span class="ta-notite__doar">doar tu le vezi</span>
        <button type="button" class="ta-btn" data-notite-a="schimba">${ic("creion", 16)} ${lista.length ? "Schimbă" : "Scrie"}</button>
      </header>
      ${!citite ? `<p class="ta-notite__gol">Notițele n-au putut fi aduse. Verifică netul.</p>`
        : lista.length ? `<ol class="ta-notite__lista">${lista.map((x) => `<li>
            <p class="ta-notite__idee">${esc(x.idee)}</p>
            ${x.sprijin.length ? `<ul class="ta-notite__sprijin">${x.sprijin.map((s) =>
              `<li>${s.cine ? `<b>${esc(s.cine)}:</b> ` : ""}${esc(s.ce)}</li>`).join("")}</ul>` : ""}
          </li>`).join("")}</ol>`
        : `<p class="ta-notite__gol">Nicio notiță pentru ${esc(k.nume)}. Apasă „Scrie”.</p>`}`;
    card.hidden = false;
    const r = ancora.getBoundingClientRect();
    const lat = card.offsetWidth;
    card.style.top = `${Math.round(r.bottom + 6)}px`;
    card.style.left = `${Math.round(Math.max(8, Math.min(r.left - 8, innerWidth - lat - 8)))}px`;
    card.style.maxHeight = `${Math.max(160, Math.round(innerHeight - r.bottom - 18))}px`;
  }
  function ascunde() { clearTimeout(ceasAscunde); card.hidden = true; alCui = null; }
  function ascundeCurand() { clearTimeout(ceasAscunde); ceasAscunde = setTimeout(ascunde, 280); }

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
  card.addEventListener("pointerleave", (e) => { if (!peAncora(e.relatedTarget)) ascundeCurand(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !card.hidden) ascunde(); });
  addEventListener("resize", ascunde);
  card.addEventListener("click", (e) => {
    if (e.target.closest("[data-notite-a='schimba']")) deschideEditorul();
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
    ascunde();
    textInitial = note.get(k.id) || "";
    ed.dataset.clasa = k.id;
    ed.innerHTML = `<form class="ta-notite-ed__forma">
        <h2>Notițele clasei ${esc(k.nume)}</h2>
        <p class="ta-nota">O idee pe rând; numerele se pun singure. Ce pui între paranteze la sfârșitul rândului apare dedesubt, mai mic, iar „;” desparte citatele. Doar tu le vezi.</p>
        <textarea name="ideile" rows="16" spellcheck="true" aria-label="Notițele clasei ${esc(k.nume)}"></textarea>
        <p class="ta-notite-ed__eroare" role="alert" hidden></p>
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
  const inchideEditorul = () => { if (!schimbat() || confirm("Renunți la ce ai schimbat în notițe?")) ed.close(); };
  ed.addEventListener("click", (e) => { if (e.target.closest("[data-ed='renunta']")) inchideEditorul(); });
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
    dupaBara() { if (!card.hidden && alCui !== clasaAcum()?.id) ascunde(); },
  };
}
