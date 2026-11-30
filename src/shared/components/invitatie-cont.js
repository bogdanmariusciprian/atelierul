// =========================================================
// INVITAȚIA SĂ INTRI ÎN CONT, pentru vizitatori (cerută de Marius pe 30 nov. 2026).
//
// Până acum, la fiecare pagină, Google arăta fereastra lui „One Tap” („Conectează-te la ...
// cu google.com”), în dreapta sus. Pe Chrome o desenează browserul însuși (FedCM): nu i se poate
// schimba nimic, nici culoarea, nici textul. Așa că n-o mai cerem. În locul ei apare un bilet al
// nostru, scris de mână ca biletul din buzunarul de pe Acasă, lipit cu o bucată de scotch în
// dreapta sus, sub antet, cu butonul Google înăuntru („Continuă cu Google”: e butonul oficial,
// deschide alegerea contului Google; după intrare, pagina se reîncarcă, ca până acum).
//
// Apare la câteva secunde după ce s-a încărcat pagina. „Nu acum” (sau Esc) îl ascunde și nu mai
// vine 3 zile (ținut minte în browser). Dacă scriptul Google nu se încarcă (blocat), în locul
// butonului oficial e unul al nostru, care duce la intrarea obișnuită cu Google.
// Cuprins în română, nume în engleză acolo unde vin din Google.
// =========================================================
import { mountGoogleSignIn } from "../scripts/google-onetap.js";
import { signInWithGoogle } from "../scripts/auth.js";
import { isLoggedIn } from "../scripts/session.js";

const CHEIE = "atelier.invitatie";          // când a spus elevul „Nu acum”
const PAUZA = 3 * 24 * 60 * 60 * 1000;      // 3 zile
const INTARZIERE = 2500;                    // după încărcarea paginii

function amanata() {
  try {
    const t = Number(localStorage.getItem(CHEIE));
    return !!t && Date.now() - t < PAUZA;
  } catch {
    return false;
  }
}

function aduStilurile() {
  if (!document.querySelector("link[data-invitatie-css]")) {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = new URL("../styles/invitatie-cont.css", import.meta.url).href;
    l.setAttribute("data-invitatie-css", "");
    document.head.appendChild(l);
  }
  // scrisul de mână (pe Acasă e deja încărcat, pentru biletul din buzunar)
  if (!document.querySelector('link[href*="family=Caveat"]')) {
    const f = document.createElement("link");
    f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap";
    document.head.appendChild(f);
  }
}

/** biletul stă sub antet: sub meniul din dreapta, oricât de înalt e acesta */
function susDeTot() {
  const nav = document.querySelector(".site-header .main-nav");
  const r = (nav && nav.getClientRects().length ? nav : document.querySelector(".site-header__inner"))?.getBoundingClientRect();
  return Math.round((r && r.bottom > 0 ? r.bottom : 56) + 14);
}

export function aratInvitatia() {
  if (isLoggedIn() || amanata()) return;
  aduStilurile();
  setTimeout(() => {
    if (isLoggedIn() || document.querySelector(".invitatie")) return;
    const el = document.createElement("aside");
    el.className = "invitatie";
    el.setAttribute("aria-label", "Intră în cont");
    el.style.top = `${susDeTot()}px`;
    el.innerHTML = `
      <div class="invitatie__bilet">
        <span class="invitatie__scotch" aria-hidden="true"></span>
        <p class="invitatie__scris">Intră în cont și îți țin minte punctele, progresul și locul din clasament.</p>
        <div class="invitatie__jos">
          <div class="invitatie__google"></div>
          <button type="button" class="invitatie__nu">Nu acum</button>
        </div>
      </div>`;
    document.body.appendChild(el);

    const laEsc = (e) => { if (e.key === "Escape") inchide(true); };
    function inchide(amana) {
      if (amana) {
        try { localStorage.setItem(CHEIE, String(Date.now())); } catch { /* fără memorie: revine la pagina următoare */ }
      }
      document.removeEventListener("keydown", laEsc);
      el.classList.remove("invitatie--vine");
      el.classList.add("invitatie--pleaca");
      setTimeout(() => el.remove(), 400);
    }
    el.querySelector(".invitatie__nu").addEventListener("click", () => inchide(true));
    document.addEventListener("keydown", laEsc);
    window.addEventListener("atelier:role", () => { if (isLoggedIn()) inchide(false); });

    // butonul oficial Google; dacă scriptul lui nu merge, unul al nostru, spre intrarea obișnuită
    const loc = el.querySelector(".invitatie__google");
    const rezerva = () => {
      if (loc.querySelector(".invitatie__rezerva")) return;
      loc.innerHTML = `<button type="button" class="invitatie__rezerva">Continuă cu Google</button>`;
      loc.firstElementChild.addEventListener("click", () => signInWithGoogle());
    };
    mountGoogleSignIn(loc, { oneTap: false, onError: rezerva, buton: { width: 210, locale: "ro" } });

    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("invitatie--vine")));
  }, INTARZIERE);
}
