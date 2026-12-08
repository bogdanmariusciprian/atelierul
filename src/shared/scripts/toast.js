// =========================================================
// Tiny site-wide toast (single source of truth, DRY). Use it whenever an
// action needs lightweight confirmation the UI doesn't otherwise show
// (reshare, copy, save…). Bottom-center pill, auto-dismiss, stacks up to
// three, respects prefers-reduced-motion (no slide, just fade).
//
//   import { showToast } from ".../toast.js";
//   showToast("Postare redistribuită pe pagina ta ↪");
//   showToast("Nu s-a putut copia", { kind: "error" });
//   showToast("Am scos citatul", { duration: 9000, action: { label: "Anulează", onClick: readu } });
// =========================================================

let host = null;

function ensureHost() {
  if (host && document.body.contains(host)) return host;
  host = document.createElement("div");
  host.className = "toasts";
  host.setAttribute("aria-live", "polite");
  document.body.appendChild(host);
  return host;
}

/** Show a toast. kind: "info" (default) | "success" | "error".
 *  action: { label, onClick } adds a small button (e.g. „Anulează”) that runs onClick and closes it. */
export function showToast(message, { kind = "info", duration = 2600, action = null } = {}) {
  const h = ensureHost();
  // Keep at most 3 on screen — drop the oldest.
  while (h.children.length >= 3) h.firstElementChild.remove();

  const t = document.createElement("div");
  t.className = `toast toast--${kind}`;
  t.textContent = message;
  h.appendChild(t);
  requestAnimationFrame(() => t.classList.add("is-in"));

  const close = () => {
    t.classList.remove("is-in");
    setTimeout(() => t.remove(), 250);
  };
  if (action) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toast__action";
    b.textContent = action.label;
    b.addEventListener("click", (e) => { e.stopPropagation(); close(); action.onClick(); });
    t.appendChild(b);
  }
  t.addEventListener("click", close);
  setTimeout(close, duration);
  return t;
}
