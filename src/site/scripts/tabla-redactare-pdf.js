// =========================================================
// TABLA DE REDACTARE: PDF-ul eseului.
//
// „Descarcă PDF” (în cititorul lucrărilor și în capul tablei): eseul de pe o
// treaptă, ca text, pe paragrafe (le face `paragrafele` din
// tabla-redactare-trepte.js). PDF-ul se face chiar în browser, cu pdf-lib;
// literele sunt PT Serif (au ș, ț, ă, î, â, „ ”, –) și intră în fișier doar cu
// semnele folosite. Bibliotecile și literele vin de pe jsDelivr, la versiuni
// fixe, abia la primul click (ca docx-preview de la fișe, care vine de pe esm.sh).
//
// Pagina: A4, margini de 2,5 cm, litere de 12 puncte, rânduri la 1,5; fiecare
// paragraf începe cu alineat și e aliniat la ambele margini (ultimul rând, la stânga).
// PT Serif n-are săgeata „→”: un „→” singur între spații se desenează (o linie și vârful ei).
// =========================================================
const PDFLIB = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm";
const FONTKIT = "https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm";
const LITERE = (fel) => `https://cdn.jsdelivr.net/gh/google/fonts@3be84ecb1cb6f259e6766badc72d86fcb28f5232/ofl/ptserif/PT_Serif-Web-${fel}.ttf`;

let unelte = null;
function incarca() {
  unelte ??= Promise.all([
    import(PDFLIB),
    import(FONTKIT),
    ...["Regular", "Bold"].map((fel) => fetch(LITERE(fel)).then((r) => {
      if (!r.ok) throw new Error(`Literele (${fel}): ${r.status}`);
      return r.arrayBuffer();
    })),
  ]).then(([pdf, fk, obisnuite, groase]) => ({ pdf, fontkit: fk.default ?? fk, obisnuite, groase }))
    .catch((e) => { unelte = null; throw e; });
  return unelte;
}

const MM = 72 / 25.4;
const A4 = [595.28, 841.89];
const MARGINE = 25 * MM;
const CORP = 12, RAND = 18, ALINEAT = 12.5 * MM, INTRE = 3;
const SAGEATA = "→";

/** Câte cuvinte are textul: tot ce stă între spații și are măcar o literă ori o cifră („nu-și”, „Harap-Alb”: un cuvânt). */
export const cateCuvinte = (texte) => [].concat(texte).join(" ").split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
/** „1 cuvânt”, „19 cuvinte”, „20 de cuvinte”, „202 cuvinte”, „220 de cuvinte” (cu „de” când ultimele două cifre fac 20 ori mai mult, ori 00). */
export function cuvinte(n) {
  if (n === 1) return "1 cuvânt";
  const r = n % 100;
  return `${n} ${n >= 20 && (r === 0 || r >= 20) ? "de " : ""}cuvinte`;
}

/** Lățimea unui cuvânt; săgeata desenată are lățimea unei litere „m”. */
const latime = (font, t, m) => (t === SAGEATA ? font.widthOfTextAtSize("m", m) : font.widthOfTextAtSize(t, m));
/** Un cuvânt pe pagină, cu piciorul rândului la `y`; săgeata se desenează. */
function pune(pag, t, x, y, m, font, culoare, LineCapStyle) {
  if (t !== SAGEATA) { pag.drawText(t, { x, y, size: m, font, color: culoare }); return; }
  const w = latime(font, t, m), mij = y + m * 0.3, gros = Math.max(0.5, m * 0.065), varf = m * 0.26;
  const linie = (a, b) => pag.drawLine({ start: a, end: b, thickness: gros, color: culoare, lineCap: LineCapStyle.Round });
  linie({ x: x + m * 0.04, y: mij }, { x: x + w - m * 0.04, y: mij });
  linie({ x: x + w - m * 0.04 - varf, y: mij + varf * 0.75 }, { x: x + w - m * 0.04, y: mij });
  linie({ x: x + w - m * 0.04 - varf, y: mij - varf * 0.75 }, { x: x + w - m * 0.04, y: mij });
}

/** Rândurile unui text, rupte între cuvinte: [{ cuvinte: [{ t, w }] }]; primul rând e mai scurt cu `alineat`. */
function randuri(text, font, marime, latimeRand, alineat = 0) {
  const sp = font.widthOfTextAtSize(" ", marime);
  const rez = [];
  let rand = [], w = 0, max = latimeRand - alineat;
  for (const t of String(text).split(/\s+/).filter(Boolean)) {
    const cw = latime(font, t, marime);
    if (rand.length && w + sp + cw > max) { rez.push({ cuvinte: rand }); rand = []; w = 0; max = latimeRand; }
    w += (rand.length ? sp : 0) + cw;
    rand.push({ t, w: cw });
  }
  if (rand.length) rez.push({ cuvinte: rand });
  return rez;
}

/**
 * PDF-ul unui eseu: { titlu, sub, despre, paragrafe } → Blob.
 * `sub`: autorul și tipul eseului; `despre`: cine, când, treapta.
 */
export async function eseuPdf({ titlu, sub = "", despre = "", paragrafe = [] }) {
  const { pdf: { PDFDocument, rgb, LineCapStyle }, fontkit, obisnuite, groase } = await incarca();
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const R = await doc.embedFont(obisnuite, { subset: true });
  const B = await doc.embedFont(groase, { subset: true });
  doc.setTitle(titlu, { showInWindowTitleBar: true });
  doc.setLanguage("ro-RO");
  doc.setCreator("Atelierul");
  const [L, H] = A4;
  const lat = L - 2 * MARGINE;
  const cerneala = rgb(0.12, 0.14, 0.19), gri = rgb(0.42, 0.4, 0.37), linie = rgb(0.86, 0.83, 0.79);
  let pag, y;
  const pagina = () => { pag = doc.addPage(A4); y = H - MARGINE; };
  const loc = (h) => { if (y - h < MARGINE) pagina(); };
  pagina();

  // capul: titlul, apoi autorul și eseul, apoi cine, când, treapta și câte cuvinte are eseul
  const scrie = (text, font, m, culoare, pas) => {
    const sp = font.widthOfTextAtSize(" ", m);
    for (const r of randuri(text, font, m, lat)) {
      loc(pas);
      let x = MARGINE;
      for (const c of r.cuvinte) { pune(pag, c.t, x, y - m, m, font, culoare, LineCapStyle); x += c.w + sp; }
      y -= pas;
    }
  };
  scrie(titlu, B, 18, cerneala, 24);
  if (sub) scrie(sub, R, 11.5, gri, 16);
  if (despre) scrie(despre, R, 10, gri, 14);
  y -= 8;
  pag.drawLine({ start: { x: MARGINE, y }, end: { x: L - MARGINE, y }, thickness: 0.6, color: linie });
  y -= 18;

  // eseul: fiecare paragraf cu alineat, aliniat la ambele margini
  const sp = R.widthOfTextAtSize(" ", CORP);
  for (const p of paragrafe) {
    const rs = randuri(p, R, CORP, lat, ALINEAT);
    rs.forEach((r, i) => {
      loc(RAND);
      const x0 = MARGINE + (i === 0 ? ALINEAT : 0);
      const max = lat - (i === 0 ? ALINEAT : 0);
      const plin = r.cuvinte.reduce((s, c) => s + c.w, 0);
      const ultim = i === rs.length - 1;
      const gol = !ultim && r.cuvinte.length > 1 ? (max - plin) / (r.cuvinte.length - 1) : sp;
      const pas = gol > sp * 3 ? sp : gol;   // un rând prea rar (după el vine un cuvânt foarte lung) rămâne la stânga
      let x = x0;
      for (const c of r.cuvinte) {
        pune(pag, c.t, x, y - CORP, CORP, R, cerneala, LineCapStyle);
        x += c.w + pas;
      }
      y -= RAND;
    });
    y -= INTRE;
  }

  // numărul paginii, jos, la mijloc (doar când sunt mai multe)
  const pagini = doc.getPages();
  if (pagini.length > 1) {
    pagini.forEach((pg, i) => {
      const t = `${i + 1} / ${pagini.length}`;
      pg.drawText(t, { x: (L - R.widthOfTextAtSize(t, 9)) / 2, y: MARGINE / 2, size: 9, font: R, color: gri });
    });
  }
  return new Blob([await doc.save()], { type: "application/pdf" });
}

/** Descarcă fișierul cu numele dat (fără semnele pe care Windows nu le primește într-un nume de fișier). */
export function descarca(blob, nume) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: nume.replace(/[\\/:*?"<>|]+/g, "-") });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
