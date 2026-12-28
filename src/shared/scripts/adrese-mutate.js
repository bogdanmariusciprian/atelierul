// =========================================================
// LECȚIILE S-AU MUTAT (28 dec. 2026): două foldere mari, gimnaziu și liceu.
//
//   lectii/gimnaziu/<domeniul>/<lecția>/     lecțiile pentru clasele V–VIII
//   lectii/liceu/literatura/<lecția>/        Luceafărul, Simbolismul, lecțiile PDF (pdf/#adresa)
//   lectii/liceu/sintaxa-frazei/<fișa>/      fișele pentru admiterea la Drept
//   lectii/propuse/#adresa                   lecțiile scrise de elevi, de orice clasă
//
// Adresele vechi trăiesc mai departe: în linkuri trimise, în notițele elevilor și ale profesorului, în fișele
// de la liceu. Toate trec pe aici, deci în bază nu se rescrie nimic. O adresă deja nouă rămâne neatinsă.
// =========================================================
const GIMNAZIU = /^lectii\/(fonetica|lectura|morfologie|redactare|sintaxa-frazei|sintaxa-propozitiei|vocabular)(?=[/#?]|$)/;
const DOAR_DREPT = /^lectii\/sintaxa-frazei\/(apozitiva|consecutiva|constructiile-incidente|predicativa|predicativa-suplimentara|subiectiva)(?=[/#?]|$)/;

/** Adresa de acum a unei lecții: „/lectii/morfologie/verbul/" → „/lectii/gimnaziu/morfologie/verbul/".
 *  Merge cu bară în față ori fără, cu „index.html", „fisa.pdf", „?…" ori „#…" la coadă. */
export function adresaDeAcum(adresa) {
  if (!adresa) return adresa;
  const [, bara, cale] = String(adresa).match(/^(\/?)([\s\S]*)$/);
  return bara + cale
    .replace(/^lectii\/literatura-liceu(?=[/#?]|$)/, "lectii/liceu/literatura")
    .replace(/^lectii\/lectura\/luceafarul(?=[/#?]|$)/, "lectii/liceu/literatura/luceafarul")
    .replace(/^lectii\/pdf(?=[/#?]|$)/, "lectii/liceu/literatura/pdf")
    .replace(/^lectii\/sintaxa-frazei\/([\w-]+)\/drept(?=[/#?]|$)/, "lectii/liceu/sintaxa-frazei/$1")
    .replace(DOAR_DREPT, "lectii/liceu/sintaxa-frazei/$1")
    .replace(GIMNAZIU, "lectii/gimnaziu/$1");
}
