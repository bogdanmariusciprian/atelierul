// =========================================================
// Butonul „TO-DO" al profesorului, în colțul din stânga jos.
//
// LA CE E BUN. Notezi ce ai de făcut CHIAR ACOLO unde ți-ai dat seama, iar nota
// rămâne legată de pagina aceea. A doua zi deschizi pagina și te așteaptă în ea.
// Un caiet de notițe deschis pe alt ecran se uită; unul care iese singur în
// calea ta, nu.
//
// DOUĂ FILE, ȘI AMÂNDOUĂ TREBUIE. „Aici" e lucrul de acum. „Toate" e ce ai
// împrăștiat prin site, așezat pe pagini, cu legătură spre fiecare: fără ea,
// notițele scrise prin colțuri s-ar pierde, iar o listă din care nu mai găsești
// nimic e mai rea decât nicio listă.
//
// NUMAI PROFESORUL. Nu se desenează deloc pentru ceilalți, nici ascuns: ce nu
// există în pagină nu se poate deschide cu unealta de dezvoltare. Iar dincolo de
// ce se vede, serverul refuză oricum orice cerere (migrarea 0081): butonul care
// lipsește e curtoazie, politica din bază e paza.
//
// UNDE APARE: pe paginile cu bara site-ului, nu și pe table (vezi `fab-dock.js`).
// STILURILE ȘI LE ADUCE SINGUR (`todo.css`), ca să nu atârne de foaia paginii.
// Content Romanian, identifiers English.
// =========================================================
import { isAdmin, iaLocal, punLocal } from "../scripts/session.js";
import { fabDock } from "./fab-dock.js";
import {
  cheiaPaginii, numelePaginii, listTodos, addTodo,
  setTodoDone, setTodoBody, removeTodo, pePagini,
} from "../scripts/todo-repo.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Notițele, ținute minte pe calculatorul ăsta.

   NU ca să lucreze fără internet, ci ca NUMĂRUL DE PE BUTON să fie drept din
   prima clipă. Fără el, deschizi o pagină, butonul iese gol, și abia după ce
   răspunde serverul apare cifra: pe o legătură leneșă, sunt secunde bune în
   care butonul te minte că n-ai nimic de făcut acolo. Adevărul de la server
   vine tot, imediat ce sosește, și îl întrece pe ăsta. */
const CHEIE_MEMORIE = "atelier:todo";

/* Ținute pe CONT, nu pe browser: altfel, pe un calculator împărțit, numărul de
   pe buton ar fi al altcuiva. Vezi `session.js`. */
function dinMemorie() {
  const note = iaLocal(CHEIE_MEMORIE, []);
  return Array.isArray(note) ? note : [];
}
function inMemorie(note) {
  punLocal(CHEIE_MEMORIE, note);
}

let radacina = null;
let toate = [];
let cheiaDeAcum = "";   // pe ce pagină eram la ultima desenare
/* Ce n-a mers la ultima încercare. Se arată în panou, nu se înghite: o notiță
   care nu se salvează și nu spune de ce e mai rea decât una care nu se scrie
   deloc, fiindcă tu crezi că ai scris-o. */
let motiv = "";
let fila = "aici";      // „aici" | „toate"
let deschis = false;
let bazaSitului = "";

/** Foaia de stil, adusă o singură dată, oricâte pagini ar chema widgetul. */
function aduStilurile(basePath) {
  const href = `${basePath}src/shared/styles/todo.css`;
  if (document.querySelector(`link[data-todo-css]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  l.setAttribute("data-todo-css", "");
  document.head.appendChild(l);
}

const alePaginii = () => toate.filter((t) => t.path === cheiaPaginii());
const deFacutAici = () => alePaginii().filter((t) => !t.done).length;

function notaHtml(t, cuPagina = false) {
  return `<div class="todo-nota${t.done ? " e-facuta" : ""}" data-id="${esc(t.id)}">
      <input type="checkbox" data-todo="bifa"${t.done ? " checked" : ""}
        aria-label="Gata: ${esc(t.body.slice(0, 40))}">
      <span class="todo-nota__t" data-todo="scrie" contenteditable="false"
        role="textbox" tabindex="0">${esc(t.body)}</span>
      <button type="button" class="todo-nota__x" data-todo="sterge"
        title="Șterge notița" aria-label="Șterge notița">×</button>
    </div>`;
}

function listaHtml() {
  if (fila === "aici") {
    const ale = alePaginii();
    if (!ale.length) {
      return `<p class="todo-gol">Nicio notiță pe pagina asta.
        Scrie una sus: rămâne legată de pagină și te așteaptă aici data viitoare.</p>`;
    }
    return ale.map((t) => notaHtml(t)).join("");
  }
  if (!toate.length) return `<p class="todo-gol">N-ai nicio notiță nicăieri.</p>`;
  return pePagini(toate).map((p) => `<div class="todo-pag">
      <a class="todo-pag__cap" href="${esc(p.path)}">
        ${esc(p.title || "Pagină")}
        ${p.deFacut ? `<span class="todo-pag__n">${p.deFacut}</span>` : ""}
        <span class="todo-pag__cale">${esc(p.path)}</span>
      </a>
      ${p.note.map((t) => notaHtml(t, true)).join("")}
    </div>`).join("");
}

/** O notiță s-a schimbat de aici și serverul a primit-o: o află și tabloul profesorului. Pleacă
 *  numai ea, nu toată lista: tabloul poate avea notițe pe care butonul încă nu le știe. */
function vesteste(id) {
  inMemorie(toate);
  const nota = toate.find((t) => t.id === id);  // lipsește = a fost ștearsă
  window.dispatchEvent(new CustomEvent("atelier:todo", { detail: { din: "buton", id, nota: nota ? { ...nota } : null } }));
}

function deseneaza(oricum = false) {
  if (!radacina) return;
  // Cât scrii într-o notiță, panoul nu se reface sub mâna ta. Se redesenează când pleci din ea.
  if (!oricum && radacina.querySelector('.todo-nota__t[contenteditable="true"]')) return;
  cheiaDeAcum = cheiaPaginii();
  const n = deFacutAici();
  /* Ce ai început să scrii rămâne în câmp: se redesenează și când treci la altă
     unealtă din tablou, și când vin notițele de la server. */
  const vechi = radacina.querySelector('[data-todo="camp"]');
  const scris = vechi?.value || "", cursor = vechi && vechi === document.activeElement ? [vechi.selectionStart, vechi.selectionEnd] : null;
  radacina.innerHTML = `
    <div class="todo-panel"${deschis ? "" : " hidden"}>
      <div class="todo-panel__cap">
        <b>TO-DO</b>
        <span class="todo-panel__unde">${esc(numelePaginii())}</span>
        <button type="button" class="todo-panel__x" data-todo="inchide"
          title="Închide" aria-label="Închide">×</button>
      </div>
      <div class="todo-file">
        <button type="button" class="${fila === "aici" ? "on" : ""}" data-todo="fila" data-val="aici">Aici</button>
        <button type="button" class="${fila === "toate" ? "on" : ""}" data-todo="fila" data-val="toate">Toate</button>
      </div>
      ${motiv ? `<p class="todo-motiv" role="alert">${esc(motiv)}</p>` : ""}
      <div class="todo-scris">
        <textarea data-todo="camp" rows="1" placeholder="Ce ai de făcut aici?"
          aria-label="Notiță nouă"></textarea>
        <button type="button" data-todo="adauga">Adaugă</button>
      </div>
      <div class="todo-lista">${listaHtml()}</div>
    </div>
    <button type="button" class="todo-fab" data-todo="deschide"
      aria-expanded="${deschis}" title="Notițele tale pentru pagina asta">
      TO-DO${n ? `<span class="todo-fab__n">${n}</span>` : ""}
    </button>`;
  const camp = radacina.querySelector('[data-todo="camp"]');
  if (scris) camp.value = scris;
  if (cursor && deschis) { camp.focus({ preventScroll: true }); camp.setSelectionRange(...cursor); }
}

/** Adaugă ce s-a scris în câmp. */
async function adauga() {
  const camp = radacina.querySelector('[data-todo="camp"]');
  const text = camp ? camp.value.trim() : "";
  camp?.focus();
  if (!text) return;
  // Câmpul se golește de la apăsare: a doua apăsare nu mai pune notița de două ori, iar tu poți scrie alta.
  camp.value = "";
  const { rand, motiv: rau } = await addTodo(text, cheiaPaginii(), numelePaginii());
  if (!rand) {
    // Textul NU se pierde: se întoarce în câmp, ca să-l poți încerca din nou.
    motiv = rau || "n-am putut salva";
    deseneaza();
    const c = radacina.querySelector('[data-todo="camp"]');
    if (c) { c.value = c.value ? `${text}\n${c.value}` : text; c.focus(); }
    return;
  }
  motiv = "";
  toate = [rand, ...toate];
  vesteste(rand.id);
  deseneaza();
}

function leagaEvenimente() {
  radacina.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-todo]");
    if (!el) return;
    const ce = el.dataset.todo;

    if (ce === "deschide") { deschis = !deschis; deseneaza();
      if (deschis) radacina.querySelector('[data-todo="camp"]')?.focus(); return; }
    if (ce === "inchide") { deschis = false; return deseneaza(); }
    if (ce === "fila") { fila = el.dataset.val; return deseneaza(); }
    if (ce === "adauga") return adauga();

    const nota = el.closest(".todo-nota");
    if (!nota) return;
    const id = nota.dataset.id;
    if (ce === "sterge") {
      const rau = await removeTodo(id);
      if (rau) { motiv = rau; return deseneaza(); }
      motiv = "";
      toate = toate.filter((t) => t.id !== id);
      vesteste(id);
      return deseneaza();
    }
  });

  /* Bifa se face din `change`, nu din `click`: așa merge și de la tastatură. */
  radacina.addEventListener("change", async (e) => {
    const el = e.target;
    if (el.dataset.todo !== "bifa") return;
    const id = el.closest(".todo-nota")?.dataset.id;
    if (!id) return;
    const gata = el.checked;
    toate = toate.map((t) => (t.id === id ? { ...t, done: gata } : t));
    motiv = "";
    deseneaza();
    const rau = await setTodoDone(id, gata);
    if (!rau) { vesteste(id); return; }
    // N-a mers: punem bifa înapoi cum era și spunem de ce.
    toate = toate.map((t) => (t.id === id ? { ...t, done: !gata } : t));
    motiv = rau;
    deseneaza();
  });

  /* Textul se schimbă pe loc: dublu-click îl face scriibil, iar plecarea de pe
     el îl salvează. Fără fereastră aparte, fiindcă o notiță e un rând, nu un
     document. */
  radacina.addEventListener("dblclick", (e) => {
    const t = e.target.closest('[data-todo="scrie"]');
    if (!t) return;
    t.setAttribute("contenteditable", "true");
    t.focus();
  });
  radacina.addEventListener("focusout", async (e) => {
    const t = e.target.closest?.('[data-todo="scrie"][contenteditable="true"]');
    if (!t) return;
    t.setAttribute("contenteditable", "false");
    const id = t.closest(".todo-nota")?.dataset.id;
    const text = t.textContent.trim();
    const vechi = toate.find((x) => x.id === id);
    if (!id || !text || !vechi || text === vechi.body) { deseneaza(); return; }
    toate = toate.map((x) => (x.id === id ? { ...x, body: text } : x));
    const rau = await setTodoBody(id, text);
    if (rau) {
      toate = toate.map((x) => (x.id === id ? { ...x, body: vechi.body } : x));
      motiv = rau;
    } else vesteste(id);
    deseneaza();
  });

  /* Ctrl+Enter adaugă, ca să nu iei mâna de pe tastatură. Escape închide. */
  radacina.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && deschis) { deschis = false; deseneaza(true); return; }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.dataset?.todo === "camp") {
      e.preventDefault();
      adauga();
    }
  });

  /* CÂND SE SCHIMBĂ PAGINA, SE SCHIMBĂ ȘI NUMĂRUL DE PE BUTON.
     Aici era o scăpare care se vedea: `hashchange` NU se aprinde când adresa se
     schimbă din cod, prin `history.replaceState`, iar exact așa umblă hubul
     între uneltele de administrare. Ieșea că treceai de la „Moderare" la
     „Tablă" și butonul rămânea cu numărul de la moderare.

     De-aia îmbrăcăm cele două porunci de istoric o singură dată și scoatem din
     ele un semn al nostru. Îmbrăcarea doar cheamă porunca adevărată și dă de
     veste; nu schimbă nimic pentru ceilalți. */
  imbracaIstoricul();
  const laSchimbare = () => { if (cheiaPaginii() !== cheiaDeAcum) deseneaza(); };
  window.addEventListener("hashchange", laSchimbare);
  window.addEventListener("popstate", laSchimbare);
  window.addEventListener("atelier:locchange", laSchimbare);
}

/** Îmbracă `pushState` și `replaceState` o singură dată, ca schimbările de
 *  adresă făcute din cod să dea de veste. */
function imbracaIstoricul() {
  if (window.__atelierLocChange) return;
  window.__atelierLocChange = true;
  for (const nume of ["pushState", "replaceState"]) {
    const veche = history[nume];
    if (typeof veche !== "function") continue;
    history[nume] = function (...args) {
      const r = veche.apply(this, args);
      window.dispatchEvent(new Event("atelier:locchange"));
      return r;
    };
  }
}

/**
 * Pune butonul în pagină. `basePath` e drumul până la rădăcina site-ului, același
 * pe care îl primește și bara site-ului („", „../", „../../../../").
 */
export async function initTodo(basePath = "") {
  if (!isAdmin()) return;
  if (document.querySelector(".todo-fab-wrap")) return;
  bazaSitului = basePath;
  aduStilurile(basePath);

  radacina = document.createElement("div");
  radacina.className = "todo-fab-wrap";
  fabDock(basePath).appendChild(radacina);   // rândul comun, nu direct în pagină
  leagaEvenimente();

  /* Desenăm ÎNTÂI cu ce știam de data trecută, ca numărul să fie acolo din
     prima clipă, și abia pe urmă cerem adevărul de la server. */
  toate = dinMemorie();
  deseneaza();

  await adu();
  // Notițele se schimbă și din tabloul profesorului; de acolo vine vestea, uneori cu lista proaspătă.
  window.addEventListener("atelier:todo", (e) => {
    if (e.detail?.din === "buton") return;
    if (!e.detail?.note) return void adu();
    toate = e.detail.note;
    inMemorie(toate);
    deseneaza();
  });
}

async function adu() {
  const { note, motiv: rau } = await listTodos();
  if (!rau) { toate = note; inMemorie(note); }
  motiv = rau || "";
  deseneaza();
}
