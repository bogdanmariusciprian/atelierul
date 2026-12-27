// =========================================================
// LĂMURIRILE din explicații, la FlashGame (joc-flash.js) și la „Cu colegii” (joc-camera-flash.js): un termen subliniat cu
// puncte care, la hover, la atingere ori cu tastatura, arată mai multe despre el.
//
// Textele stau aici, nu în bază: o lămurire apare sub orice explicație în care se găsește termenul ei, nu numai la o
// întrebare. Se văd abia după răspuns, deci pot spune și ce cerea întrebarea.
//
// O singură bulă pe pagină, în stratul de sus al browserului (popover), ca să se vadă și pe ecranul complet. Rămâne în
// ecran, se deschide sub cuvânt ori, dacă jos nu încape, deasupra lui. Când se deschide, cuvântul trimite „lamurire”:
// jocul oprește atunci trecerea singură la întrebarea următoare.
// =========================================================

const LAMURIRI = [
  { cand: /Horațiu/, termen: "Arta poetică", titlu: "Artă poetică",
    nota: "Un text în care autorul spune ce este poezia și cum se scrie. La Horațiu, sunt sfaturi pentru cine vrea să scrie: opera să fie unitară, lucrată îndelung și să îmbine utilul cu plăcutul. La poeții moderni, este o poezie în care își mărturisesc crezul artistic, ca „Testament”, de Tudor Arghezi." },
];

/** Explicația (deja HTML), cu termenii care au o lămurire făcuți butoane. Se ia ultima apariție: prima poate fi titlul altcuiva. */
export function cuLamuriri(html) {
  LAMURIRI.forEach((l, k) => {
    const loc = l.cand.test(html) ? html.lastIndexOf(`„${l.termen}”`) : -1;
    if (loc < 0) return;
    html = `${html.slice(0, loc + 1)}<button type="button" class="lam" data-lam="${k}" aria-expanded="false">${l.termen}</button>${html.slice(loc + 1 + l.termen.length)}`;
  });
  return html;
}

let bula = null, activ = null, fixat = false, pleaca = 0, paza = 0;

function faBula() {
  bula = Object.assign(document.createElement("div"), { className: "lam-bula", id: "lam-bula" });
  bula.setAttribute("role", "tooltip");
  bula.setAttribute("popover", "manual");
  bula.addEventListener("pointerenter", () => clearTimeout(pleaca));
  bula.addEventListener("pointerleave", incet);
  document.body.append(bula);
}

function aseaza() {
  if (!activ) return;
  const MARGINE = 10, randuri = activ.getClientRects(), r = randuri[randuri.length - 1] || activ.getBoundingClientRect(); // un termen rupt pe două rânduri: după ultimul
  const lat = bula.offsetWidth, inalt = bula.offsetHeight;
  const jos = r.bottom + 8 + inalt <= innerHeight - MARGINE || r.top - 8 - inalt < MARGINE;
  bula.style.left = `${Math.max(MARGINE, Math.min(r.left + r.width / 2 - lat / 2, innerWidth - lat - MARGINE))}px`;
  bula.style.top = `${Math.max(MARGINE, jos ? Math.min(r.bottom + 8, innerHeight - inalt - MARGINE) : r.top - 8 - inalt)}px`;
}

function arata(b, prinApasare) {
  clearTimeout(pleaca);
  fixat = prinApasare || (fixat && activ === b);
  if (activ === b) return;
  ascunde();
  fixat = prinApasare;
  const l = LAMURIRI[b.dataset.lam];
  if (!l) return;
  if (!bula) faBula();
  bula.replaceChildren(Object.assign(document.createElement("b"), { textContent: l.titlu }), Object.assign(document.createElement("p"), { textContent: l.nota }));
  activ = b;
  b.setAttribute("aria-expanded", "true");
  b.setAttribute("aria-describedby", bula.id);
  b.dispatchEvent(new CustomEvent("lamurire", { bubbles: true }));
  bula.showPopover?.();
  aseaza();
  requestAnimationFrame(() => { aseaza(); bula.classList.add("se-vede"); }); // jocul își poate reașeza foaia când se oprește
  paza = setInterval(() => (activ?.isConnected ? aseaza() : ascunde()), 250); // foaia s-a schimbat sub bulă
}

function ascunde() {
  clearTimeout(pleaca);
  clearInterval(paza);
  if (!activ) return;
  activ.setAttribute("aria-expanded", "false");
  activ.removeAttribute("aria-describedby");
  activ = null;
  fixat = false;
  bula.classList.remove("se-vede");
  setTimeout(() => { if (!activ && bula.matches(":popover-open")) bula.hidePopover(); }, 200); // după ce s-a stins
}

function incet() { if (!fixat) { clearTimeout(pleaca); pleaca = setTimeout(ascunde, 180); } }

const termenul = (e) => e.target.closest?.(".lam");
document.addEventListener("pointerover", (e) => { const b = termenul(e); if (b && e.pointerType === "mouse") arata(b, false); });
document.addEventListener("pointerout", (e) => { if (termenul(e) && e.pointerType === "mouse") incet(); });
document.addEventListener("click", (e) => {
  const b = termenul(e);
  if (b) return void (activ === b && fixat ? ascunde() : arata(b, true));
  if (!e.target.closest?.(".lam-bula")) ascunde();
});
document.addEventListener("focusin", (e) => { const b = termenul(e); if (b?.matches(":focus-visible")) arata(b, false); });
document.addEventListener("focusout", (e) => { if (termenul(e)) incet(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && activ) { e.stopPropagation(); e.preventDefault(); ascunde(); } }, true);
