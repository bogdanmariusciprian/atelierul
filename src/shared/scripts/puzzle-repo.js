// =========================================================
// PUZZLE: imaginile și piesele din bază (migrarea 0148).
//
// Pagina nu cere niciodată o piesă: o dă serverul, singur, când o rundă se încheie fără nicio
// greșeală. De aici se află ce a adus runda, ce piese are elevul și se spune care a fost pusă
// la locul ei.
//
// Imaginile stau într-un loc privat: baza i le dă elevului numai pe cele din care are o piesă.
// =========================================================
import { supabase } from "./supabase-client.js";

const GALEATA = "puzzle";
const somn = (ms) => new Promise((gata) => setTimeout(gata, ms));

const caPuzzle = (p) => ({
  id: p.id, coloane: p.col, randuri: p.rand, cate: p.col * p.rand, raport: p.h / p.l, fisier: p.fisier || null,
  titlu: p.titlu || null, gata: p.gata ? Date.parse(p.gata) : null,
  piese: (p.piese || []).map(([i, pusa]) => ({ i, pusa: !!pusa })),
});

/** Puzzle-urile mele: { total, lista }. În listă: cele începute, în ordinea în care au venit, iar dacă
 *  niciunul nu e la jumătate, și următorul, gol (fără fisier). null = n-a mers. */
export async function puzzleleMele() {
  const { data, error } = await supabase.rpc("puzzle_mele");
  if (error || !data) { console.warn("puzzleleMele:", error?.message); return null; }
  return { total: data.total, lista: (data.lista || []).map(caPuzzle) };
}

/** Câte piese și câte puzzle-uri terminate are un elev: ale mele, ori, pentru profesor, ale altuia. */
export async function pieseleDe(elev, aleMele) {
  if (!aleMele) { const e = (await tabelulPuzzle())?.elevi.find((x) => x.id === elev); return e ? { piese: e.piese, gata: e.gata } : null; }
  const lista = (await puzzleleMele())?.lista || [];
  return { piese: lista.reduce((n, p) => n + p.piese.length, 0), gata: lista.filter((p) => p.gata).length };
}

/** Ce a adus o rundă fără greșeală: { puzzle, piesa, are, din, al }, ori { toate: true } dacă elevul
 *  le are deja pe toate, ori { necunoscut: true } dacă nu s-a putut afla. null = n-a adus nimic. */
export async function piesaDinRunda(runda) {
  for (let i = 0; i < 2; i++) {
    const { data, error } = await supabase.rpc("puzzle_din_runda", { p_runda: runda });
    if (!error) return !data ? null : data.toate ? { toate: true } : { puzzle: caPuzzle(data), piesa: data.piesa, are: data.are, din: data.din, al: data.al };
    console.warn("piesaDinRunda:", error.message);
    if (!i) await somn(1200);
  }
  return { necunoscut: true };
}

/** Piesa a fost pusă la locul ei. { gata, titlu }; titlul se află abia la ultima. null = n-a mers nici a
 *  doua oară: piesa va fi iar în tavă data viitoare. */
export async function asazaPiesa(puzzle, piesa) {
  for (let i = 0; i < 2; i++) {
    const { data, error } = await supabase.rpc("puzzle_asaza", { p_imagine: puzzle, p_piesa: piesa });
    if (!error && data) return { gata: !!data.gata, titlu: data.titlu || null };
    console.warn("asazaPiesa:", error?.message);
    if (!i) await somn(1500);
  }
  return null;
}

/** Imaginea unui puzzle: { url, harta }. `harta` e gata de dat plăcii video. Se aduce o singură dată. */
const aduse = new Map();
export function aduImaginea(fisier) {
  if (!aduse.has(fisier)) {
    aduse.set(fisier, (async () => {
      const { data, error } = await supabase.storage.from(GALEATA).download(fisier);
      if (error || !data) throw new Error(error?.message || "imaginea n-a venit");
      return { url: URL.createObjectURL(data), harta: await createImageBitmap(data) };
    })().catch((e) => { aduse.delete(fisier); console.warn("aduImaginea:", e.message); return null; }));
  }
  return aduse.get(fisier);
}

// ---------- numai profesorul (baza refuză pe oricine altcineva) ----------

/** { imagini, elevi }: toate imaginile, cu câți elevi lucrează la ele și câți le-au terminat, și ce a
 *  strâns fiecare elev. null = n-a mers. */
export async function tabelulPuzzle() {
  const { data, error } = await supabase.rpc("puzzle_tabel");
  if (error || !data) { console.warn("tabelulPuzzle:", error?.message); return null; }
  return {
    imagini: data.imagini.map((i) => ({ ...caPuzzle({ ...i, col: i.coloane, rand: i.randuri, l: i.latime, h: i.inaltime, piese: [], gata: null }), ordine: i.ordine, activ: i.activ, lucreaza: i.lucreaza, terminat: i.gata })),
    elevi: data.elevi.map((e) => ({ ...e, ultima: Date.parse(e.ultima) })),
  };
}

/** Urcă o imagine și o adaugă la coadă. Întoarce dacă a mers. */
export async function adaugaPuzzle({ blob, latime, inaltime, titlu, coloane, randuri, ordine }) {
  const fisier = `${crypto.randomUUID()}.${{ "image/png": "png", "image/webp": "webp" }[blob.type] || "jpg"}`;
  const urcat = await supabase.storage.from(GALEATA).upload(fisier, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (urcat.error) { console.warn("adaugaPuzzle:", urcat.error.message); return false; }
  const { error } = await supabase.from("puzzle_imagini").insert({ titlu, fisier, latime, inaltime, coloane, randuri, ordine });
  if (!error) return true;
  console.warn("adaugaPuzzle:", error.message);
  await supabase.storage.from(GALEATA).remove([fisier]);
  return false;
}

/** Titlul, grila (numai cât nu s-a dat nicio piesă), ordinea ori dacă e în joc. */
export async function schimbaPuzzle(id, campuri) {
  const { data, error } = await supabase.from("puzzle_imagini").update(campuri).eq("id", id).select("id");
  if (error) console.warn("schimbaPuzzle:", error.message);
  return !error && data?.length === 1;
}

/** Șterge o imagine din care nu s-a dat nicio piesă (altfel baza refuză). */
export async function stergePuzzle(id, fisier) {
  const { data, error } = await supabase.from("puzzle_imagini").delete().eq("id", id).select("id");
  if (error || data?.length !== 1) { console.warn("stergePuzzle:", error?.message); return false; }
  await supabase.storage.from(GALEATA).remove([fisier]);
  return true;
}
