// =========================================================
// IMAGINILE ALBUMULUI, tăiate în piese. Elevul primește fiecare piesă ca fișier separat, deci cineva
// trebuie să le taie: browserul profesorului, când adaugă o imagine ori îi schimbă grila.
//
// Dacă una a rămas netăiată (netul a căzut la mijloc), se taie singură data viitoare când profesorul
// deschide jocurile (jocuri.js).
// =========================================================
import { tabelulPuzzle, aduHarta, urcaBucatile, schimbaPuzzle } from "../../shared/scripts/puzzle-repo.js";
import { taie, bucatile } from "./puzzle-piese.js";

/** Taie o imagine și îi urcă bucățile. Întoarce dacă a mers până la capăt. */
export async function taieImaginea(im) {
  const poza = await aduHarta(im.fisier);
  if (!poza) return false;
  const t = taie({ coloane: im.coloane, randuri: im.randuri, raport: im.inaltime / im.latime, samanta: im.id });
  const bucati = await bucatile(t, poza).finally(() => poza.close());
  return await urcaBucatile(im, bucati) && schimbaPuzzle(im.id, { taiata: true });
}

let merge = null;
/** Cele rămase netăiate, una după alta. Întoarce { gata, din }. */
export function taieCeARamas() {
  merge ||= (async () => {
    const lista = ((await tabelulPuzzle())?.imagini || []).filter((i) => !i.taiata);
    let gata = 0;
    for (const i of lista) if (await taieImaginea(i).catch((e) => { console.warn("taieImaginea:", e.message); return false; })) gata += 1;
    return { gata, din: lista.length };
  })().finally(() => { merge = null; });
  return merge;
}
