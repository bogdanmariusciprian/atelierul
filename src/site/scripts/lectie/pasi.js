// =========================================================
// Scena „pe viu”: un enunț se analizează pas cu pas, ca pe tablă. Fiecare pas pune semne peste cuvinte
// (linie, cerc, pătrat, fond, tăietură, bară, săgeată) și le explică. Semnele se desenează într-un strat
// aparte, măsurat după așezarea cuvintelor, deci enunțul poate curge pe oricâte rânduri.
//
// Tabla nu se șterge între pași: semnul rămas stă pe loc (ori alunecă odată cu cuvântul lui), cel nou se
// desenează, cel plecat se stinge. La fel și cuvintele: cele împinse de o schimbare alunecă la locul nou.
// =========================================================
import { aluneca, anima, apare, curge, dateleScenei, el, gata, iveste, locuri, miscare, opreste, umbra } from "./comun.js";

const NS = "http://www.w3.org/2000/svg";
const VARF = 620; // vârful săgeții apare când linia a ajuns la capăt

/** Același traseu? Măsurătorile diferă cu a mia parte de pixel de la un pas la altul (după cât e derulată pagina). */
const NUMAR = /-?\d+(?:\.\d+)?(?:e-?\d+)?/g;
function acelasi(a, b) {
  if (!a || !b || a.replace(NUMAR, "") !== b.replace(NUMAR, "")) return false;
  const x = a.match(NUMAR), y = b.match(NUMAR);
  return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 0.6);
}

export function pasi(scena) {
  const d = dateleScenei(scena);
  const stage = scena.querySelector(".lc-stage"), p = stage.querySelector(".lc-stage__p");
  const lista = [...scena.querySelectorAll(".lc-pasi__l button")];
  const inapoi = scena.querySelector("[data-inapoi]"), inainte = scena.querySelector("[data-inainte]");
  const progres = scena.querySelector(".lc-pasi__p"), expl = scena.querySelector(".lc-pasi__e");
  const contor = scena.querySelector(".lc-contor"), schema = scena.querySelector(".lc-schema");
  const corp = expl.lastElementChild;
  const start = { t: expl.querySelector("h3").innerHTML, d: expl.querySelector("p").innerHTML };

  /* ---------- cuvintele ---------- */
  p.textContent = "";
  const textul = (c) => (typeof c === "string" ? c : c?.t ?? "");
  let grup = p; // cuvântul și ce e lipit de el (virgulă, desinență) nu se despart la capăt de rând
  const cuvinte = d.cuvinte.map((c, i) => {
    const t = textul(c);
    const lipit = t.startsWith("~");
    const bara = t === "/" && i > 0; // bara dintre versuri rămâne la capătul versului
    if (bara && grup !== p) grup.append("\u00a0");
    else if (!lipit || !i) {
      if (i) p.append(" ");
      grup = p;
      if (/^(~|\/$)/.test(textul(d.cuvinte[i + 1]))) p.append(grup = el("span", "lc-tok__n"));
    }
    const e = el("span", "lc-tok");
    e.dataset.t = lipit ? t.slice(1) : t;
    e.textContent = e.dataset.t;
    grup.append(e);
    return e;
  });
  const strat = el("div", "lc-stage__semne");
  strat.setAttribute("aria-hidden", "true");
  stage.append(strat);
  const svg = document.createElementNS(NS, "svg");
  strat.append(svg);
  const semne = new Map(); // ce e acum pe tablă, după cheie (pasul, semnul, rândul)

  /* Locul de sus și de jos al fiecărui rând: destul pentru cele mai multe semne din toți pașii, ca enunțul să nu sară. */
  const toate = d.pasi.flatMap((x) => x.m);
  const cuSageti = toate.some((m) => m.de != null);
  const sus = cuSageti ? 46 : toate.some((m) => m.eticheta && /cerc|patrat|bara/.test(m.fel)) ? 26 : 10;
  const etJos = toate.filter((m) => m.eticheta && !/cerc|patrat|bara/.test(m.fel));
  const jos = etJos.length > 2 ? 44 : etJos.length || (cuSageti && toate.some((m) => m.eticheta)) ? 32 : 12;
  stage.style.setProperty("--sus", `${sus}px`);
  stage.style.setProperty("--jos", `${jos}px`);

  const tinute = new Map(); // bucățile numărătorii ori ale schemei plecate înainte să se fi văzut de tot
  let k = -1, maxim = -1, incuiat = false, jeton = 0, plus = 0, benzi = 0;

  const legat = (i) => i > 0 && cuvinte[i]?.parentElement !== p && cuvinte[i]?.previousSibling === cuvinte[i - 1] && /^[\p{L}-]/u.test(cuvinte[i].textContent) && /[\p{L}-]$/u.test(cuvinte[i - 1]?.textContent || "");

  /** Enunțul de două-trei rânduri se împarte egal: niciun cuvânt rămas singur jos. */
  function egal() {
    p.style.maxWidth = "";
    stage.style.setProperty("--sus", `${sus}px`);
    stage.style.setProperty("--jos", `${jos}px`);
    const nr = () => new Set(cuvinte.filter((e) => e.textContent).map((e) => Math.round(e.getBoundingClientRect().top / 8))).size;
    const n = nr();
    /* un text întreg, pe patru rânduri ori mai multe, se citește legat: rândurile stau mai aproape */
    if (n > 3) { stage.style.setProperty("--sus", `${Math.min(sus, cuSageti ? 26 : 8)}px`); stage.style.setProperty("--jos", `${Math.min(jos, 22)}px`); }
    if (n < 2 || n > 3) return;
    let a = p.clientWidth / 2, b = p.clientWidth;
    for (let i = 0; i < 7; i++) { const m = (a + b) / 2; p.style.maxWidth = `${m}px`; if (nr() > n) a = m; else b = m; }
    p.style.maxWidth = `${Math.ceil(b)}px`;
  }

  function randuri(la) {
    const b = strat.getBoundingClientRect(), out = [];
    for (const i of la) {
      const e = cuvinte[i];
      if (!e || !e.textContent) continue;
      const r = e.getBoundingClientRect(), x = { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top };
      const u = out.at(-1);
      if (u && Math.abs(u.t - x.t) < 6 && i - u.i === 1) { u.r = x.r; u.i = i; } else out.push({ ...x, i, i0: i });
    }
    return out;
  }

  /** mod: „nou” = pasul se vede întâia oară, „iar” = ne-am întors la el, "" = doar se reașază (altă lățime a paginii). */
  function deseneaza(mod) {
    const lin = !!mod && miscare(), noul = mod === "nou";
    strat.classList.toggle("is-fix", !lin);
    /* semnele adunate până la pasul curent (un pas cu „șterge” o ia de la tablă curată) */
    let de = 0;
    for (let i = 0; i <= k; i++) if (d.pasi[i].x) de = i;
    const texte = {}, stinse = new Set();
    for (let i = 0; i <= k; i++) Object.assign(texte, d.pasi[i].s || {});
    for (let i = de; i <= k; i++) for (const m of d.pasi[i].m) if (m.fel === "stins") m.la.forEach((x) => stinse.add(x));
    /* umbrele întâi, cât cuvintele sunt încă unde le vede ochiul; stau pe tablă, fiindcă enunțul își schimbă lățimea */
    if (lin) cuvinte.forEach((e, i) => { if (e.textContent && e.textContent !== (texte[i] ?? e.dataset.t)) umbra(e, { ms: 260, loc: stage }); });
    const vechi = locuri(cuvinte), schimbate = new Set();
    const semneVechi = locuri([...semne.values()].map((x) => x.e).filter((e) => e.parentNode === strat));
    cuvinte.forEach((e, i) => {
      const nou = texte[i] ?? e.dataset.t;
      if (e.textContent !== nou) { e.textContent = nou; schimbate.add(e); }
      const clasa = `lc-tok${nou !== e.dataset.t ? " is-schimbat" : ""}${stinse.has(i) ? " is-stins" : ""}`;
      if (e.className !== clasa) e.className = clasa;
    });

    if (schimbate.size) egal(); // enunțul s-a lungit ori s-a scurtat: rândurile se împart din nou
    const puseAcum = new Set();
    const stinge = (e, o = getComputedStyle(e).opacity) => { if (lin) anima(e, [{ opacity: o }, { opacity: 0 }], { duration: 260, easing: "ease-out", fill: "forwards" }).then(() => e.remove()); else e.remove(); };
    /** Semnul cu cheia dată: cel de pe tablă, dacă e acolo, altfel unul nou. */
    const semn = (cheie, fa, loc, clasa, nou, intarziere) => {
      let x = semne.get(cheie);
      puseAcum.add(cheie);
      if (!x) {
        x = { e: fa(), stare: nou ? " is-nou" : lin ? " is-iar" : "" };
        x.e.style.setProperty("--d", `${intarziere}ms`);
        semne.set(cheie, x);
        loc.append(x.e);
      }
      x.e.setAttribute("class", clasa + x.stare);
      return x.e;
    };
    const trase = [], bare = [];
    const cale = (cheie, clasa, traseu, nou, intarziere) => {
      const e = semn(cheie, () => document.createElementNS(NS, "path"), svg, `lc-m__${clasa}`, nou, intarziere), era = e.getAttribute("d");
      if (clasa === "sag") { e.setAttribute("pathLength", "1"); trase.push(e); }
      if (acelasi(era, traseu)) return;
      if (era && lin) { /* cuvintele s-au mutat: săgeata veche se stinge, cea nouă se limpezește la locul ei */
        const u = e.cloneNode(), acum = getComputedStyle(e), o = acum.opacity;
        u.style.strokeDashoffset = acum.strokeDashoffset; // poate era desenată doar pe jumătate
        u.setAttribute("class", `lc-m__${clasa}`);
        svg.append(u);
        stinge(u, o);
        anima(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 200, fill: "backwards" });
      }
      e.setAttribute("d", traseu);
    };
    const etichete = [], sageti = [];
    benzi = 0;
    let ordine = 0;
    /* semnele noi încep după ce tabla s-a liniștit: cuvintele la locul lor, semnele vechi stinse */
    const inceput = schimbate.size ? 380 : d.pasi[k]?.x && semne.size ? 260 : 0;
    for (let i = de; i <= k; i++) {
      d.pasi[i].m.forEach((m, j) => {
        const cheie = `${i}.${j}`, nou = lin && noul && i === k, intarziere = nou ? inceput + ordine++ * 220 : 0;
        const pune = (clasa, r, nr = 0) => {
          const e = semn(`m${cheie}.${nr}`, () => el("i"), strat, `lc-m ${clasa}`, nou, intarziere);
          Object.assign(e.style, { left: `${r.l}px`, top: `${r.t}px`, width: `${r.r - r.l}px`, height: `${r.b - r.t}px` });
        };
        if (m.de != null) { sageti.push([m, nou, intarziere, cheie]); return; }
        if (m.fel === "stins") return;
        const rr = randuri(m.la);
        if (!rr.length) return;
        if (m.fel === "bara") {
          const u = rr.at(-1), semn = cuvinte[u.i + 1];
          /* bara vine după virgula ori punctul lipit de cuvânt, nu peste ele */
          if (semn && /^[.,;:!?…”»)]+$/.test(semn.textContent)) { const q = randuri([u.i + 1])[0]; if (q && Math.abs(q.t - u.t) < 6) u.r = q.r; }
          pune("lc-m--bara", { l: u.r + 3, r: u.r + 9, t: u.t - 6, b: u.b + 6 });
          bare.push({ l: u.r + 2, t: u.t - 6, w: 8, h: u.b - u.t + 12 });
          if (m.eticheta) etichete.push({ cheie, x: u.r + 8, y: u.t - 9, jos: u.b + 9, sus: 1, t: m.eticheta, nou, d: intarziere + 260, c: "bara" });
          return;
        }
        /* o parte de cuvânt (scăun|el): marginea nu calcă pe litera vecină */
        rr.forEach((r, nr) => pune(`lc-m--${m.fel}${legat(r.i0) ? " lc-m--st" : ""}${legat(r.i + 1) ? " lc-m--dr" : ""}`, r, nr));
        if (m.eticheta) {
          const r = rr[0], eSus = /cerc|patrat/.test(m.fel) || m.sus;
          etichete.push({ cheie, x: (r.l + r.r) / 2, y: eSus ? r.t - 10 : r.b + 7, jos: r.b + 7, sus: eSus, t: m.eticheta, nou, d: intarziere + 260, c: m.fel, alt: rr.slice(1).map((q) => ({ x: (q.l + q.r) / 2, y: q.b + 7 })) });
        }
      });
    }
    /* săgețile se desenează la urmă: pot porni de sub eticheta cuvântului */
    for (const [m, nou, intarziere, cheie] of sageti) sageata(cale, m, nou, intarziere, etichete, cheie);
    /* pe unde trece o săgeată, celelalte etichete coboară sub cuvânt */
    const arcuri = etichete.flatMap((x) => x.arc || []);
    for (const x of etichete) if (x.sus && !x.arc && arcuri.some(([l, r, y]) => x.x > l - 30 && x.x < r + 30 && Math.abs(x.y - y) < 24)) { x.sus = 0; x.y = x.jos; }
    /* etichetele: fiecare își caută cel mai apropiat loc liber, fără să acopere un cuvânt ori altă etichetă */
    const puse = [], lat = strat.clientWidth, z = strat.getBoundingClientRect();
    const cuv = cuvinte.filter((e) => e.textContent).map((e) => { const q = e.getBoundingClientRect(); return { l: q.left - z.left, t: q.top - z.top + 3, w: q.width, h: q.height - 6 }; });
    const linii = trase.flatMap((e) => { const n = e.getTotalLength(); return [0.1, 0.3, 0.5, 0.7, 0.9].map((q) => e.getPointAtLength(n * q)); });
    const peste = (a, b, g = 0) => Math.max(0, Math.min(a.l + a.w, b.l + b.w + g) - Math.max(a.l, b.l - g)) * Math.max(0, Math.min(a.t + a.h, b.t + b.h) - Math.max(a.t, b.t));
    let capat = 0;
    for (const x of etichete.filter((y) => y.t)) {
      const e = semn(`e${x.cheie}`, () => el("span"), strat, `lc-m__et lc-m__et--${x.c}`, x.nou, x.d);
      if (e.textContent !== x.t) e.textContent = x.t;
      const w = e.offsetWidth, h = e.offsetHeight, sag = x.c === "sag";
      const candidati = [{ x: x.x, y: x.y, sus: x.sus }, ...(x.alt || []).map((q) => ({ ...q, sus: 0 })), ...(x.sus && x.jos ? [{ x: x.x, y: x.jos, sus: 0 }] : [])];
      let bun = null;
      candidati.forEach((q, i) => {
        for (let n = 0; n < 3; n++) for (const dx of [0, 10, -10, 22, -22, 36, -36, 54, -54, 74, -74]) {
          const l = Math.max(0, Math.min(lat - w, q.x - w / 2 + dx)), t = q.sus ? q.y - h - n * (h + 2) : q.y + n * (h + 2), b = { l, t, w, h };
          let pret = i * 9 + n * 16 + Math.abs(l - (q.x - w / 2)) * 0.45 + (t < -14 ? 400 : 0);
          for (const o of puse) if (peste(b, o, 3)) pret += 900;
          for (const o of cuv) pret += peste(b, o) * 1.5;
          for (const o of bare) if (peste(b, o)) pret += 60;
          if (!sag) for (const o of linii) if (o.x > l - 2 && o.x < l + w + 2 && o.y > t && o.y < t + h) pret += 14;
          if (!bun || pret < bun.pret) bun = { ...b, pret };
        }
      });
      e.style.left = `${bun.l}px`;
      e.style.top = `${bun.t}px`;
      puse.push(bun);
      capat = Math.max(capat, bun.t + h + 5);
    }
    /* o etichetă ajunsă sub enunț lărgește tabla (și tabla rămâne așa, ca să nu sară) */
    const inalt = strat.clientHeight - plus;
    if (capat > inalt + plus) { plus = Math.ceil(capat - inalt); stage.style.setProperty("--plus", `${plus}px`); }

    for (const [cheie, x] of [...semne]) if (!puseAcum.has(cheie)) { semne.delete(cheie); stinge(x.e); }
    if (!lin) return;
    aluneca([...vechi.filter(([e]) => !schimbate.has(e)), ...semneVechi]);
    for (const e of schimbate) if (e.textContent) iveste(e);
  }

  /** Săgeata dintre două rânduri: urcă deasupra cuvântului, merge pe margine și coboară la țintă, fără să taie cuvinte. */
  function peMargine(ax, ay, bx, by) {
    const b = strat.getBoundingClientRect(), rr = cuvinte.filter((e) => e.textContent).map((e) => e.getBoundingClientRect());
    const st = Math.max(2, Math.min(...rr.map((r) => r.left - b.left)) - 10), dr = Math.min(strat.clientWidth - 2, Math.max(...rr.map((r) => r.right - b.left)) + 10);
    const pas = benzi++ * 5; /* a doua săgeată merge pe banda ei */
    const xm = Math.abs(ax - st) + Math.abs(bx - st) <= Math.abs(ax - dr) + Math.abs(bx - dr) ? Math.max(1, st - pas) : Math.min(strat.clientWidth - 1, dr + pas);
    const y1 = ay - 9 - pas, y2 = by - 12 - pas, s = xm < ax ? -1 : 1, z = xm < bx ? 1 : -1, v = y2 < y1 ? -1 : 1;
    const r1 = Math.min(7, Math.abs(xm - ax) / 2), r2 = Math.min(7, Math.abs(xm - bx) / 2);
    return { xm, y2, d: `M${ax},${ay} V${y1 + r1} Q${ax},${y1} ${ax + s * r1},${y1} H${xm - s * r1} Q${xm},${y1} ${xm},${y1 + v * r1} V${y2 - v * r2} Q${xm},${y2} ${xm + z * r2},${y2} H${bx - z * r2} Q${bx},${y2} ${bx},${y2 + r2} V${by}` };
  }

  /** Două rânduri vecine: săgeata trece prin locul dintre ele, de sub un cuvânt până deasupra celuilalt. */
  function printre(a, b, etichete) {
    const tr = [...new Set(cuvinte.filter((e) => e.textContent).map((e) => Math.round(e.getBoundingClientRect().top / 8)))].sort((x, y) => x - y);
    const z = strat.getBoundingClientRect().top, al = (r) => tr.reduce((q, x, i) => (Math.abs(x - (r.t + z) / 8) < Math.abs(tr[q] - (r.t + z) / 8) ? i : q), 0);
    if (Math.abs(al(a) - al(b)) !== 1) return null;
    const jos = b.t > a.t, sub = (r) => { const e = etichete.find((x) => !x.sus && x.t && x.x > r.l - 4 && x.x < r.r + 4 && x.y > r.b && x.y < r.b + 14); return r.b + (e ? 27 : 4); };
    const ax = (a.l + a.r) / 2, bx = (b.l + b.r) / 2, ay = jos ? sub(a) : a.t - 3, by = jos ? b.t - 4 : sub(b) + 3;
    const h = Math.max(8, Math.abs(by - ay) * 0.55), s = jos ? 1 : -1;
    return { ax, bx, ay, by, s, d: `M${ax},${ay} C${ax},${ay + s * h} ${bx},${by - s * h} ${bx},${by}` };
  }

  function sageata(cale, m, nou, intarziere, etichete, cheie) {
    const a = randuri([m.de].flat())[0], b = randuri([m.spre].flat())[0];
    if (!a || !b) return;
    const p2 = Math.abs(a.t - b.t) < 6 ? null : printre(a, b, etichete);
    if (p2) {
      cale(`s${cheie}`, "sag", p2.d, nou, intarziere);
      cale(`v${cheie}`, "varf", `M${p2.bx - 4.5},${p2.by - p2.s * 6} L${p2.bx},${p2.by + p2.s} L${p2.bx + 4.5},${p2.by - p2.s * 6}`, nou, intarziere + VARF);
      if (m.text) etichete.push({ cheie, x: (p2.ax + p2.bx) / 2, y: (p2.ay + p2.by) / 2 + 9, sus: 1, t: m.text, nou, d: intarziere + 420, c: "sag" });
      return;
    }
    const ax = (a.l + a.r) / 2, bx = (b.l + b.r) / 2, acelasi = Math.abs(a.t - b.t) < 6;
    const h = Math.min(24, 13 + Math.abs(ax - bx) * 0.06);
    const ay = a.t - 3, by = b.t - 4, ocol = acelasi ? null : peMargine(ax, ay, bx, by);
    cale(`s${cheie}`, "sag", ocol?.d || `M${ax},${ay} C${ax},${ay - h * 1.25} ${bx},${by - h * 1.25} ${bx},${by}`, nou, intarziere);
    cale(`v${cheie}`, "varf", `M${bx - 4.5},${by - 6} L${bx},${by + 1} L${bx + 4.5},${by - 6}`, nou, intarziere + VARF);
    const x2 = ocol ? ocol.xm : bx, arc = [[Math.min(ax, x2), Math.max(ax, x2), ay]];
    if (ocol) arc.push([Math.min(bx, x2), Math.max(bx, x2), by]);
    /* eticheta stă deasupra liniei, nu peste ea */
    etichete.push({ cheie, x: ((ocol ? bx : ax) + x2) / 2, y: ocol ? ocol.y2 - 2 : Math.min(ay, by) - h * 0.94 - 1, sus: 1, t: m.text || "", nou, d: intarziere + 420, c: "sag", arc });
  }

  function arata(mod) {
    const pornit = k >= 0, s = pornit ? d.pasi[k] : start, ultimul = k === d.pasi.length - 1;
    const scrie = () => {
      expl.querySelector(".lc-pasi__nr").textContent = k + 1;
      corp.querySelector("h3").innerHTML = s.t;
      corp.querySelector("p").innerHTML = s.d;
    };
    /* numărătoarea și schema: bucățile lor vin pe rând doar prima dată */
    const cutii = [[contor, k + 1 < d.contor], [schema, !ultimul]].filter(([x]) => x);
    const fa = () => {
      scrie();
      deseneaza(mod);
      for (const [x, ascunsa] of cutii) if (x.hidden !== ascunsa) { x.classList.toggle("is-nou", mod === "nou" && !ascunsa); x.hidden = ascunsa; }
    };
    if (mod) {
      /* ce pleacă înainte să fi venit de tot rămâne pe jumătate văzut, nu se aprinde */
      const revin = cutii.filter(([x, ascunsa]) => !ascunsa && x.hidden).flatMap(([x]) => [...tinute.keys()].filter((e) => x.contains(e))).map((e) => [e, getComputedStyle(e).opacity]);
      const abia = cutii.filter(([x, ascunsa]) => ascunsa && !x.hidden).flatMap(([x]) => [...x.querySelectorAll(":scope > *, li")]).map((e) => [e, +getComputedStyle(e).opacity]).filter(([, o]) => o < 0.98);
      umbra(corp);
      curge([stage, expl, ...cutii.map(([x]) => x)], fa);
      apare(corp, 130);
      if (miscare()) for (const [e, o] of abia) tinute.set(e, e.animate([{ opacity: o }, { opacity: o }], { duration: 1, fill: "forwards" }));
      for (const [e, o] of revin) { tinute.get(e).cancel(); tinute.delete(e); anima(e, [{ opacity: o }, { opacity: 1 }], { duration: 380 }); }
    } else fa();
    progres.textContent = pornit ? `Pasul ${k + 1} din ${d.pasi.length}` : "Start";
    inapoi.disabled = !pornit;
    inainte.disabled = ultimul;
    inainte.textContent = !pornit ? "Începe ›" : ultimul ? "Gata ✓" : "Înainte ›";
    lista.forEach((b, i) => {
      b.disabled = i > maxim + 1;
      b.classList.toggle("is-on", i === k);
      b.classList.toggle("is-facut", i < k || (i <= maxim && i !== k));
    });
    if (ultimul) gata(scena);
  }

  function mergi(n) {
    n = Math.max(-1, Math.min(d.pasi.length - 1, n));
    if (n === k || (incuiat && n > k)) return;
    const nou = n > maxim;
    if (nou) maxim = n;
    k = n;
    const j = ++jeton;
    incuiat = false;
    inainte.classList.remove("is-asteapta");
    arata(nou ? "nou" : "iar");
    if (!nou || !miscare()) return;
    /* pasul nou: „Înainte” așteaptă până se termină de desenat semnele */
    incuiat = true;
    inainte.classList.add("is-asteapta");
    const descuie = () => { if (j === jeton) { incuiat = false; inainte.classList.remove("is-asteapta"); } };
    requestAnimationFrame(() => {
      const a = stage.getAnimations?.({ subtree: true }) || [];
      Promise.race([Promise.all(a.map((x) => x.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1000))]).then(descuie);
    });
  }

  inainte.addEventListener("click", () => mergi(k + 1));
  inapoi.addEventListener("click", () => mergi(k - 1));
  lista.forEach((b, i) => b.addEventListener("click", () => mergi(i)));
  scena.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); mergi(k + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); mergi(k - 1); }
  });
  let lat = 0;
  const reaseaza = () => { opreste(stage); locuri(cuvinte); egal(); deseneaza(""); };
  new ResizeObserver(() => { if (stage.clientWidth !== lat) { lat = stage.clientWidth; reaseaza(); } }).observe(stage);
  document.fonts?.ready.then(reaseaza);
  arata("");
}
