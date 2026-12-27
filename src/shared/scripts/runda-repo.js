// =========================================================
// Runda din cont, dincolo de răspunsuri (migrarea 0169): cea rămasă neterminată, reluarea ei și pauza; apoi
// răspunsurile date în camerele „Cu colegii” și răspunsul profesorului la o semnalare. Tot aici se traduce ce vine din
// bază (întrebările, verbele, verdictele) în forma cu care lucrează jocurile; flash-repo.js și verb-repo.js o iau de aici.
// =========================================================
import { cere } from "./cerere.js";

/** Ultima rundă începută și neterminată, din ultima zi: { runda, tema, ceas, nivel, raspunse, total, corecte, puncte, la };
 *  null = niciuna. `clasa`: numai la FlashGame (8 ori 12). */
export async function rundaNeterminata(joc, clasa = null) {
  const { data, error } = await cere("joc_neterminata", { p_joc: joc, p_clasa: clasa }, { de: 2 });
  if (error) { console.warn("rundaNeterminata:", error.message); return null; }
  return data || null;
}

/** Reia o rundă: întrebările ei, ce s-a răspuns, câte puteri au rămas și la a câta era. { error: "runda" } = nu se mai
 *  poate; null = n-a mers (netul). */
export async function reiaRunda(runda) {
  const { data, error } = await cere("joc_reia", { p_runda: runda });
  if (error) { console.warn("reiaRunda:", error.message); return null; }
  return data || { error: "runda" };
}

/** Cât a stat pagina ascunsă la întrebarea `loc` (de la 1). Se ține seama de ea o singură dată pe rundă, cel mult un minut.
 *  false = n-a ajuns la bază. */
export async function pauzaRundei(runda, loc, ms, de = 4) {
  const { error } = await cere("joc_pauza", { p_runda: runda, p_loc: loc, p_ms: Math.round(ms) }, { de });
  if (error) console.warn("pauzaRundei:", error.message);
  return !error;
}

/** Răspunsurile dintr-o rundă „Cu colegii”, cu forma celor din revedeRunda. `elev`: numai profesorul poate cere ale altcuiva.
 *  [] = runda e de dinainte să se țină răspunsurile; null = n-a mers. */
export async function revedeCamera(camera, runda, elev = null) {
  const { data, error } = await cere("camera_revede", { p_camera: camera, p_runda: runda, p_elev: elev });
  if (error) { console.warn("revedeCamera:", error.message); return null; }
  return Array.isArray(data) ? data : [];
}

/** Profesorul răspunde la o greșeală semnalată în jocuri: `intemeiata` ori nu, cu o notă. Elevul primește o notificare,
 *  fără puncte. false = n-a mers; una deja rezolvată e tot un „da”. */
export async function raspundeSemnalarii(id, intemeiata, nota = "") {
  const { data, error } = await cere("joc_raspunde_semnalarea", { p_report: id, p_founded: !!intemeiata, p_note: nota || null }, { de: 2 });
  if (error) { console.warn("raspundeSemnalarii:", error.message); return false; }
  return data === true;
}

// ---------- ce vine din bază, cum îl folosesc jocurile ----------

/** Întrebările de FlashGame ale unei runde. */
export const caIntrebari = (lista) => (Array.isArray(lista) ? lista : []).map((r) => ({
  id: r.id, nr: r.nr, tip: r.tip, domeniu: r.domeniu, tema: r.tema || "",
  enunt: r.enunt || "", variante: Array.isArray(r.variante) ? r.variante : null, special: !!r.special, text: r.text || null, opera: r.opera ?? null, revenit: !!r.revenit,
}));

/** Un verdict, cum vine din bază, cu forma din verificaRaspuns (flash-repo.js). */
export const verdictulFlash = (data, trimis = "") => ({
  putere: data.putere || null, scut: !!data.scut, puteri: data.puteri || null,
  bun: !!data.bun, varianta: data.varianta ?? null, aproape: !!data.aproape, forma: data.forma || "", tarziu: !!data.tarziu,
  raspuns: data.raspuns || "", explicatie: data.explicatie || "",
  salvat: !!data.salvat, viteza: data.salvat ? data.z || 0 : null, trimis: data.salvat ? data.r ?? "" : trimis, final: data.final || null,
});

/** Verbele unei runde. */
// `cerinta`: completarea cerinței, scrisă de profesor (0159). Numai la verbele obișnuite: la cel de aur
// forma e chiar răspunsul, iar cerința l-ar putea da (nici baza nu o trimite acolo).
export const caVerbe = (lista) => (Array.isArray(lista) ? lista : []).map((q) => ({
  id: q.id, aur: !!q.aur, revenit: !!q.revenit, forma: q.forma || "", cod: q.cod ?? null,
  variante: Array.isArray(q.variante) ? q.variante : [],
  cerinta: !q.aur && typeof q.cerinta === "string" ? q.cerinta : "",
  afirmatie: typeof q.afirmatie === "string" ? q.afirmatie : "", // „Adevărat sau fals”: variantele sunt [1, 0]
}));

/* Notele profesorului vin abia cu verdictul (0159): `explicatie` nu pleacă niciodată odată cu întrebarea. */
export const caVerdict = (d) => ({
  bun: !!d.bun, cod: d.cod, forma: d.forma || "", infinitiv: d.infinitiv || "", conjugare: d.conjugare || "",
  rand: Array.isArray(d.rand) ? d.rand : [], ales: d.ales || null,
  cerinta: typeof d.cerinta === "string" ? d.cerinta : "", explicatie: typeof d.explicatie === "string" ? d.explicatie : "",
  af: d.af && typeof d.af === "object" ? { adevarat: !!d.af.adevarat, deCe: String(d.af.deCe || "") } : null,
});
/** Verdictul unui verb dintr-o rundă din cont, cum vine din bază, cu forma din verificaVerb (verb-repo.js). */
export const verdictulVerb = (data) => ({ ...caVerdict(data), salvat: true, i: data.r ?? null, puncteAcum: data.p, vitezaAcum: data.z || 0, sir: data.sir,
  vieti: data.vieti, viata: !!data.viata, puncte: data.puncte, final: data.final || null, tarziu: !!data.tarziu,
  putere: data.putere || null, scut: !!data.scut, puteri: data.puteri || null });
