// =========================================================
// „Termeni și condiții” și „Confidențialitate”: legăturile către profesor deschid mesageria aici, pe pagină.
// Fără script, legătura duce la ea pe prima pagină.
// =========================================================
document.querySelector("main")?.addEventListener("click", async (ev) => {
  const leg = ev.target.closest("[data-scrie]");
  if (!leg || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  ev.stopPropagation(); // altfel același clic, ajuns la pagină, închide fereastra abia deschisă
  try {
    const { deschide } = await import("../../shared/components/mesagerie.js");
    deschide({ de: "buzunar", catreProf: true, deschizator: leg });
  } catch { location.href = leg.href; }
});
