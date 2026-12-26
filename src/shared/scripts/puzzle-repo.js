// =========================================================
// ALBUMUL: imaginile și piesele din bază (migrările 0148 și 0149).
//
// Pagina nu cere niciodată o piesă: le dă serverul, singur, când o rundă se încheie fără nicio
// greșeală. De aici se află ce are elevul și i se spune bazei pe care le-a văzut căzând în album.
//
// Imaginile stau într-un loc privat. Elevul poate aduce numai bucățile pieselor lui, fiecare un
// fișier; imaginea întreagă, titlul și povestea ei, abia când le are pe toate.
// =========================================================
import { supabase } from "./supabase-client.js";

const GALEATA = "puzzle";

/** Câte piese aduce o rundă fără nicio greșeală, după cât de grea e. Hotărăște serverul (_puzzle_cate,
 *  0149); de aici se scrie numai pe ecran. */
export const piesePeRunda = { verb: (nivel) => Math.min(3, nivel), flash: (ceas) => (!ceas ? 1 : ceas <= 25 ? 3 : 2) };

/* `poveste`: la elev, cea de pe nivelul jocului (0173); la profesor, cea de gimnaziu, iar `povesteLiceu`, cealaltă. */
const caImagine = (p) => ({
  poveste: p.poveste || null, povesteLiceu: p.poveste_liceu || null,
  id: p.id, coloane: p.col, randuri: p.rand, cate: p.col * p.rand, latime: p.l, inaltime: p.h, raport: p.h / p.l,
  dosar: p.dosar || null, fisier: p.fisier || null, titlu: p.titlu || null, gata: p.gata ? Date.parse(p.gata) : null,
  piese: (p.piese || []).map(([i, vazuta]) => ({ i, noua: !vazuta })),
});

/* Ce povești se citesc: cele de liceu în FlashGame-ul de liceu, cele de gimnaziu în celelalte jocuri. Nivelul
   îl scrie pe pagină jocuri.js (data-nivel); în afara jocurilor, gimnaziu. */
const eLiceu = () => document.body.dataset.nivel === "liceu";

/** Albumul meu: { total, lista }. În listă: imaginile începute, în ordinea în care au venit, iar dacă
 *  niciuna nu e la jumătate, și următoarea, goală: alta la fiecare elev, la întâmplare (0172). null = n-a mers. */
export async function albumul() {
  const { data, error } = await supabase.rpc("puzzle_mele", { p_liceu: eLiceu() });
  if (error || !data) { console.warn("albumul:", error?.message); return null; }
  return { total: data.total, lista: (data.lista || []).map(caImagine) };
}

/** Elevul le-a văzut căzând la locul lor: [[imaginea, piesa], …]. Dacă nu ajunge la bază, le mai vede o dată. */
export async function amVazut(piese) {
  if (!piese.length) return;
  const { error } = await supabase.rpc("puzzle_vazute", { p_piese: piese });
  if (error) console.warn("amVazut:", error.message);
}

/** Câte piese și câte imagini întregi are un elev: ale mele, ori, pentru profesor, ale altuia. */
export async function pieseleDe(elev, aleMele) {
  if (!aleMele) { const e = (await tabelulPuzzle())?.elevi.find((x) => x.id === elev); return e ? { piese: e.piese, gata: e.gata } : null; }
  const lista = (await albumul())?.lista || [];
  return { piese: lista.reduce((n, p) => n + p.piese.length, 0), gata: lista.filter((p) => p.gata).length };
}

/* Un fișier din galeată, o singură dată. Cel care n-a venit se mai poate cere. */
const aduse = new Map();
function adu(cale) {
  if (!aduse.has(cale)) {
    aduse.set(cale, (async () => {
      const { data, error } = await supabase.storage.from(GALEATA).download(cale);
      if (error || !data) throw new Error(error?.message || "n-a venit");
      return data;
    })().catch((e) => { aduse.delete(cale); console.warn("adu:", e.message); return null; }));
  }
  return aduse.get(cale);
}

/** Bucata unei piese, ca ImageBitmap. null = n-a venit ori încă nu e tăiată. */
export const aduBucata = async (dosar, i) => { const b = dosar && await adu(`${dosar}/${i}`); return b ? createImageBitmap(b).catch(() => null) : null; };

/** Imaginea întreagă, pentru un <img>: adresa ei, ori null. Elevului i-o dă numai dacă are toate piesele. */
const adrese = new Map();
export async function aduPoza(fisier) {
  const b = await adu(fisier);
  if (b && !adrese.has(fisier)) adrese.set(fisier, URL.createObjectURL(b));
  return adrese.get(fisier) || null;
}

/** Aceeași, ca ImageBitmap, pentru desen și tăiat. Nu se ține minte: câteva zeci, desfăcute, ar umple memoria. */
export const aduHarta = async (fisier) => { const b = await adu(fisier); return b ? createImageBitmap(b).catch(() => null) : null; };

// ---------- numai profesorul (baza refuză pe oricine altcineva) ----------

/** { imagini, elevi }: toate imaginile, cu câți elevi lucrează la ele și câți le au întregi, și ce a
 *  strâns fiecare elev. null = n-a mers. */
export async function tabelulPuzzle() {
  const { data, error } = await supabase.rpc("puzzle_tabel");
  if (error || !data) { console.warn("tabelulPuzzle:", error?.message); return null; }
  return {
    imagini: data.imagini.map((i) => ({ ...caImagine({ ...i, col: i.coloane, rand: i.randuri, l: i.latime, h: i.inaltime, piese: [], gata: null }), ordine: i.ordine, activ: i.activ, taiata: i.taiata, lucreaza: i.lucreaza, terminat: i.gata })),
    elevi: data.elevi.map((e) => ({ ...e, ultima: Date.parse(e.ultima) })),
  };
}

const galeata = () => supabase.storage.from(GALEATA);
const dosarul = (fisier, coloane, randuri) => `${fisier.split(".")[0]}/${coloane}x${randuri}`;

/** Urcă o imagine și o adaugă la sfârșit. Întoarce rândul ei ({ id, fisier, … }), ori null. */
export async function adaugaPuzzle({ blob, latime, inaltime, titlu, coloane, randuri, ordine, poveste = null, poveste_liceu = null }) {
  const fisier = `${crypto.randomUUID()}.${{ "image/png": "png", "image/webp": "webp" }[blob.type] || "jpg"}`;
  const urcat = await galeata().upload(fisier, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (urcat.error) { console.warn("adaugaPuzzle:", urcat.error.message); return null; }
  const { data, error } = await supabase.from("puzzle_imagini").insert({ titlu, fisier, latime, inaltime, coloane, randuri, ordine, poveste, poveste_liceu }).select("id").single();
  if (!error && data) return { id: data.id, fisier, latime, inaltime, coloane, randuri };
  console.warn("adaugaPuzzle:", error?.message);
  await galeata().remove([fisier]);
  return null;
}

/** Urcă bucățile unei imagini, tăiată pe grila ei: [{ i, blob }]. Întoarce dacă au ajuns toate. */
export async function urcaBucatile(im, bucati) {
  const dosar = dosarul(im.fisier, im.coloane, im.randuri);
  const bune = await Promise.all(bucati.map(({ i, blob }) => galeata().upload(`${dosar}/${i}`, blob, { contentType: blob.type, cacheControl: "31536000", upsert: true })
    .then(({ error }) => { if (error) console.warn("urcaBucatile:", error.message); return !error; })));
  return bune.every(Boolean);
}

/** Titlul, poveștile, grila (numai cât nu s-a dat nicio piesă), dacă e în joc ori dacă e tăiată. */
export async function schimbaPuzzle(id, campuri) {
  const { data, error } = await supabase.from("puzzle_imagini").update(campuri).eq("id", id).select("id");
  if (error) console.warn("schimbaPuzzle:", error.message);
  return !error && data?.length === 1;
}

/** Șterge o imagine din care nu s-a dat nicio piesă (altfel baza refuză), cu tot cu bucățile ei. */
export async function stergePuzzle(im) {
  const { data, error } = await supabase.from("puzzle_imagini").delete().eq("id", im.id).select("id");
  if (error || data?.length !== 1) { console.warn("stergePuzzle:", error?.message); return false; }
  await galeata().remove([im.fisier]);
  await stergeBucatile(im);
  return true;
}
export const stergeBucatile = ({ fisier, coloane, randuri }) =>
  galeata().remove(Array.from({ length: coloane * randuri }, (_, i) => `${dosarul(fisier, coloane, randuri)}/${i}`)).catch(() => {});
