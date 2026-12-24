// =========================================================
// SEMNELE din jurul mascotelor, ca în benzile desenate: steluțe, linii, „!”, note muzicale, picături,
// zzz, stelele care se învârt după un leșin. Se desenează pe o pânză simplă, peste cea 3D, numai cât
// trăiește vreunul. Când apare fiecare scrie în joc-mascota-gesturi.js, la `em`.
// =========================================================

const TAU = Math.PI * 2;
const prins = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const la = (a, b) => a + Math.random() * (b - a);
const iesire = (x) => 1 - (1 - x) ** 3;
/* Crește, trece puțin peste și se așază. */
const pocneste = (x) => (x >= 1 ? 1 : Math.max(0, 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2));

const CULORI = {
  verb: { tus: "#2b0b66", scantei: ["#ffe27a", "#8ef6ff", "#ff8ad0", "#ffffff"], linii: "#ffe27a", nota: ["#8ef6ff", "#ff8ad0", "#ffe27a"], zzz: "#8ef6ff", exclama: "#ff5c9e", stele: "#ffe27a", abur: "#d9ceff" },
  flash: { tus: "#1a1033", scantei: ["#ffffff", "#ff3d7f", "#4fd8ff", "#fff27a"], linii: "#ffffff", nota: ["#ff3d7f", "#7a3fe0", "#ffffff"], zzz: "#7a3fe0", exclama: "#ff3d7f", stele: "#fff27a", abur: "#ffffff" },
};
/** Cât trăiește fiecare, în secunde. */
const CAT = { fulgi: 2.3, scut: 1.05, stelute: 0.95, linii: 0.34, scantei: 0.95, exclama: 0.85, abur: 1, nota: 1.5, sudoare: 1.15, picaturi: 0.65, zzz: 3, stele: 3.2, fulgere: 0.34, praf: 0.55, inimi: 1.5 };

export function faSemnele(canvas, cine) {
  const g = canvas.getContext("2d"), C = CULORI[cine];
  let lista = [], curat = true, scantei = [], deTras = 0;
  const FOC = ["#fffbe8", "#ffe27a", "#ffb35c", "#ff5c9e"]; // de la alb-fierbinte la roz

  const stea = (x, y, r, varfuri = 4, adanc = 0.34, rot = 0) => {
    g.beginPath();
    for (let k = 0; k < varfuri * 2; k++) { const u = rot + (k * Math.PI) / varfuri - Math.PI / 2, d = k % 2 ? r * adanc : r; g[k ? "lineTo" : "moveTo"](x + Math.cos(u) * d, y + Math.sin(u) * d); }
    g.closePath();
  };
  const umple = (culoare, gros) => { g.lineJoin = g.lineCap = "round"; g.strokeStyle = C.tus; g.lineWidth = gros; g.stroke(); g.fillStyle = culoare; g.fill(); };
  /* Un fulg de nea cu șase brațe ramificate: tuș gros, apoi alb-albăstrui. */
  const fulg = (x, y, r, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a);
      g.moveTo(0, 0); g.lineTo(c * r, s * r);
      for (const [d, l] of [[0.5, 0.34], [0.78, 0.22]]) for (const z of [-1, 1]) { const b = a + z * 0.8; g.moveTo(c * r * d, s * r * d); g.lineTo(c * r * d + Math.cos(b) * r * l, s * r * d + Math.sin(b) * r * l); }
    }
    g.lineCap = g.lineJoin = "round"; g.strokeStyle = C.tus; g.lineWidth = r * 0.36; g.stroke(); g.strokeStyle = "#ecfcff"; g.lineWidth = r * 0.16; g.stroke();
    g.restore();
  };
  const picatura = (x, y, r, u = 0) => { g.save(); g.translate(x, y); g.rotate(u); g.beginPath(); g.moveTo(0, -r * 1.7); g.bezierCurveTo(r * 0.5, -r * 0.8, r, -r * 0.2, r, r * 0.25); g.arc(0, r * 0.25, r, 0, Math.PI); g.bezierCurveTo(-r, -r * 0.2, -r * 0.5, -r * 0.8, 0, -r * 1.7); g.closePath(); };

  /* Fiecare semn: `q` cât a trecut (0–1), `s` semnul, `L` unde e mascota acum; `u` = cât are o zecime din capul ei. */
  const DESEN = {
    linii(q, s, L, u) {
      const a = L.r * (1.28 + 0.5 * iesire(q)), b = a + L.r * 0.42 * Math.sin(prins(q * 1.1) * Math.PI);
      g.lineCap = "round";
      for (const [gros, c] of [[u * 0.85, C.tus], [u * 0.45, C.linii]]) { g.strokeStyle = c; g.lineWidth = gros; g.beginPath(); for (const un of s.raze) { g.moveTo(L.cap[0] + Math.cos(un) * a, L.cap[1] + Math.sin(un) * a); g.lineTo(L.cap[0] + Math.cos(un) * b, L.cap[1] + Math.sin(un) * b); } g.stroke(); }
    },
    scantei(q, s, L, u) {
      for (const p of s.bucati) {
        const d = L.r * (0.95 + p.d * iesire(q)), r = u * 1.35 * p.r * Math.sin(prins(q * 1.15 + 0.1) * Math.PI);
        if (r > 0) { stea(L.cap[0] + Math.cos(p.u) * d, L.cap[1] + Math.sin(p.u) * d + q * q * L.r * 0.5, r, 4, 0.36, p.rot + q * p.w); umple(p.c, u * 0.42); }
      }
    },
    exclama(q, s, L, u) {
      const k = 0.82 * pocneste(prins(q * 4)) * (q > 0.8 ? 1 - (q - 0.8) * 5 : 1);
      g.save(); g.translate(L.cap[0] + L.r * 0.95, L.cap[1] - L.r * 1.02); g.rotate(0.22 + Math.sin(q * 26) * 0.07 * (1 - q)); g.scale(k, k);
      g.beginPath(); g.moveTo(-u * 1.1, -u * 4.6); g.quadraticCurveTo(0, -u * 5.6, u * 1.1, -u * 4.6); g.lineTo(u * 0.5, -u * 0.9); g.quadraticCurveTo(0, -u * 0.4, -u * 0.5, -u * 0.9); g.closePath(); umple(C.exclama, u * 0.8);
      g.beginPath(); g.arc(0, u * 0.9, u * 0.82, 0, TAU); umple(C.exclama, u * 0.8);
      g.restore();
    },
    abur(q, s, L, u) {
      for (const p of s.bucati) {
        const t = prins((q - p.d * 0.22) / 0.78);
        if (t <= 0) continue;
        g.globalAlpha = 0.85 * (1 - t); g.fillStyle = C.abur; g.beginPath(); g.arc(L.gura[0] + s.sg * (L.r * 0.35 + iesire(t) * L.r * 0.95) + p.x * u, L.gura[1] + p.y * u - t * u * 2.2, u * (0.5 + 1.2 * t) * p.r, 0, TAU); g.fill();
      }
    },
    nota(q, s, L, u) {
      const x = L.cap[0] + s.sg * (L.r * 1.16 + Math.sin(q * 7 + s.faza) * L.r * 0.1), y = L.cap[1] + L.r * 0.1 - iesire(q) * L.r * 1.15, k = u * 1.15 * pocneste(prins(q * 5));
      g.globalAlpha = prins((1 - q) * 3.4);
      g.save(); g.translate(x, y); g.rotate(Math.sin(q * 9 + s.faza) * 0.22); g.lineCap = g.lineJoin = "round";
      const trup = () => { g.beginPath(); g.ellipse(-k * 0.9, k * 1.1, k * 0.95, k * 0.7, -0.35, 0, TAU); if (s.dubla) { g.moveTo(k * 2.2, k * 0.7); g.ellipse(k * 1.5, k * 0.7, k * 0.95, k * 0.7, -0.35, 0, TAU); } };
      const coada = () => { g.beginPath(); g.moveTo(-k * 0.1, k * 0.9); g.lineTo(-k * 0.1, -k * 2.3); if (s.dubla) { g.lineTo(k * 2.3, -k * 2.8); g.lineTo(k * 2.3, k * 0.5); } else g.quadraticCurveTo(k * 1.6, -k * 1.7, k * 1.2, -k * 0.2); };
      coada(); g.strokeStyle = C.tus; g.lineWidth = k * 1.1; g.stroke(); trup(); g.lineWidth = k * 0.8; g.stroke();
      coada(); g.strokeStyle = s.c; g.lineWidth = k * 0.5; g.stroke(); trup(); g.fillStyle = s.c; g.fill();
      g.restore();
    },
    sudoare(q, s, L, u) {
      const t = q * q, x = L.cap[0] + s.sg * L.r * (0.74 + 0.1 * Math.sin(t * Math.PI)), y = L.cap[1] - L.r * 0.42 + t * L.r * 1.05;
      g.globalAlpha = prins(q * 8) * prins((1 - q) * 4); picatura(x, y, u * 0.95 * (0.7 + 0.3 * prins(q * 4))); umple("#9be7ff", u * 0.5); g.fillStyle = "#fff"; g.beginPath(); g.arc(-u * 0.3, u * 0.2, u * 0.25, 0, TAU); g.fill(); g.restore();
    },
    picaturi(q, s, L, u) {
      for (const p of s.bucati) { const d = L.r * (1.02 + p.d * iesire(q)); g.globalAlpha = prins((1 - q) * 3); picatura(L.cap[0] + Math.cos(p.u) * d, L.cap[1] + Math.sin(p.u) * d + q * q * L.r * 0.7, u * 0.62 * p.r, p.u + Math.PI / 2); umple("#9be7ff", u * 0.4); g.restore(); }
    },
    zzz(q, s, L, u) {
      for (let k = 0; k < 3; k++) {
        const t = prins((q - k * 0.2) / 0.6);
        if (t <= 0 || t >= 1) continue;
        const m = u * (1.1 + k * 0.5) * pocneste(prins(t * 4)), x = L.cap[0] + s.sg * (L.r * (0.72 + t * 0.62) + Math.sin(t * 5 + k) * u * 0.9), y = L.cap[1] - L.r * (0.62 + t * 0.95);
        g.globalAlpha = prins((1 - t) * 3); g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - m, y - m); g.lineTo(x + m, y - m); g.lineTo(x - m, y + m); g.lineTo(x + m, y + m);
        g.strokeStyle = C.tus; g.lineWidth = m * 0.95; g.stroke(); g.strokeStyle = C.zzz; g.lineWidth = m * 0.48; g.stroke();
      }
    },
    stele(q, s, L, u) {
      const a = prins(q * 6) * prins((1 - q) * 5);
      for (let k = 0; k < 4; k++) {
        const un = q * 15 + (k * TAU) / 4, fata = Math.sin(un), x = L.cap[0] + Math.cos(un) * L.r * 1.08, y = L.cap[1] - L.r * 0.86 + fata * L.r * 0.24;
        g.globalAlpha = a * (fata > -0.2 ? 1 : 0.35); stea(x, y, u * (1.25 + 0.35 * fata), 5, 0.46, un); umple(C.stele, u * 0.42);
      }
    },
    fulgere(q, s, L, u) {
      g.lineJoin = g.lineCap = "round"; g.globalAlpha = 1 - q;
      for (const [gros, c] of [[u * 0.8, C.tus], [u * 0.36, "#eafcff"]]) {
        g.strokeStyle = c; g.lineWidth = gros; g.beginPath();
        for (const p of s.bucati) { let x = L.varf[0], y = L.varf[1]; g.moveTo(x, y); for (let k = 1; k <= 3; k++) { const d = u * 1.5 * k * (0.5 + q); x = L.varf[0] + Math.cos(p.u) * d + (k % 2 ? 1 : -1) * Math.sin(p.u) * u * 0.7; y = L.varf[1] + Math.sin(p.u) * d - (k % 2 ? 1 : -1) * Math.cos(p.u) * u * 0.7; g.lineTo(x, y); } }
        g.stroke();
      }
    },
    stelute(q, s, L, u) { // praful de stele de la aterizare: steluțe care sar în lături și sclipesc
      for (const p of s.bucati) {
        const t = iesire(q), x = L.jos[0] + Math.cos(p.u) * L.r * (0.3 + t * p.d * 1.35), y = L.jos[1] - Math.abs(Math.sin(p.u)) * L.r * 0.55 * t - u * 2.2 * q * p.d;
        const r = u * 0.95 * p.r * Math.sin(prins(q * 1.1 + 0.08) * Math.PI) * (0.72 + 0.28 * Math.sin(q * 34 + p.rot * 3));
        if (r > 0) { g.globalAlpha = prins((1 - q) * 2.4); stea(x, y, r, 4, 0.3, p.rot); g.fillStyle = p.c; g.fill(); }
      }
    },
    fulgi(q, s, L, u) { // timpul înghețat: fulgi care cad încet pe lângă cască, rotindu-se
      for (const p of s.bucati) {
        const t = prins((q - p.d * 0.3) / 0.7);
        if (t <= 0) continue;
        const x = L.cap[0] + p.x * L.r * 1.8 + Math.sin(t * 4.2 + p.u) * u * 1.6, y = L.cap[1] - L.r * (1.25 - p.y * 0.5) + t * L.r * 2.4;
        g.globalAlpha = prins(t * 6) * prins((1 - t) * 3);
        fulg(x, y, u * 1.15 * p.r * pocneste(prins(t * 5)), p.rot + t * p.w * 0.35);
      }
    },
    scut(q, s, L, u) { // scutul: o bulă de lumină în jurul lui, care se umflă la lovitură, sclipește și se stinge
      const cx = (L.cap[0] + L.jos[0]) / 2, cy = (L.cap[1] + L.jos[1]) / 2 - L.r * 0.2, k = 0.6 + 0.4 * pocneste(prins(q * 4.5)), a = prins((1 - q) * 2.4);
      const rx = L.r * 1.62 * k, ry = (Math.abs(L.jos[1] - L.cap[1]) * 0.5 + L.r * 0.6) * k; // încape în pânză și când se umflă
      if (rx < 1 || ry < 1) return;
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
      const f = g.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx); f.addColorStop(0, "rgba(120,240,255,0)"); f.addColorStop(0.8, `rgba(120,240,255,${0.16 * a})`); f.addColorStop(1, `rgba(180,250,255,${0.42 * a})`);
      g.fillStyle = f; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
      g.strokeStyle = `rgba(200,252,255,${0.85 * a})`; g.lineWidth = u * 0.42 * (ry > rx ? rx / ry : 1); g.stroke();
      // o lucire care trece peste bulă
      const un = -2.2 + q * 2.6; g.strokeStyle = `rgba(255,255,255,${0.75 * a})`; g.lineWidth = u * 0.7 * (rx / ry); g.lineCap = "round"; g.beginPath(); g.arc(0, 0, rx * 0.9, un, un + 0.7); g.stroke();
      g.restore();
      // unde a lovit: un cerc care se lărgește, la palma ridicată (gestul o ridică pe cea din stânga ecranului; în oglindă, pe cealaltă)
      const P = L.palme?.[s.og ? 1 : 0] || L.cap, t = prins(q * 1.6);
      g.globalAlpha = prins((1 - t) * 1.6) * 0.9; g.strokeStyle = "#c8fcff"; g.lineWidth = u * 0.5; g.beginPath(); g.arc(P[0], P[1], L.r * (0.2 + 0.9 * iesire(t)), 0, TAU); g.stroke();
    },
    praf(q, s, L, u) {
      g.fillStyle = C.abur;
      for (const p of s.bucati) { g.globalAlpha = 0.75 * (1 - q); g.beginPath(); g.arc(L.jos[0] + Math.cos(p.u) * L.r * (0.5 + iesire(q) * p.d), L.jos[1] - Math.abs(Math.sin(p.u)) * u * 1.6 * iesire(q), u * (0.7 + q) * p.r, 0, TAU); g.fill(); }
    },
    inimi(q, s, L, u) {
      for (const p of s.bucati) {
        const t = prins((q - p.d * 0.16) / 0.8);
        if (t <= 0) continue;
        const m = u * 0.95 * p.r * pocneste(prins(t * 5)), x = L.cap[0] + p.x * L.r * 0.95 + Math.sin(t * 6 + p.u) * u, y = L.cap[1] - L.r * (0.7 + t * 0.75);
        g.globalAlpha = prins((1 - t) * 3); g.beginPath(); g.moveTo(x, y + m * 1.1); g.bezierCurveTo(x - m * 1.9, y - m * 0.2, x - m * 0.95, y - m * 1.5, x, y - m * 0.45); g.bezierCurveTo(x + m * 0.95, y - m * 1.5, x + m * 1.9, y - m * 0.2, x, y + m * 1.1); g.closePath(); umple("#ff6f9f", u * 0.45);
      }
    },
  };

  return {
    get vii() { return lista.length + scantei.length; },
    /** Un semn nou. `og`: gestul care l-a cerut e făcut în oglindă. */
    da(fel, og = false) {
      const sg = fel === "scut" ? -1 : Math.random() < 0.5 ? -1 : 1, bucati = Array.from({ length: { scantei: 8, picaturi: 7, abur: 5, praf: 8, inimi: 3, fulgere: 5, stelute: 11, fulgi: 8 }[fel] || 0 }, (_, i, t = { scantei: 8, picaturi: 7, fulgere: 5, praf: 8, stelute: 11 }[fel] || 5) => ({
        u: fel === "picaturi" ? -Math.PI / 2 + ((i + 0.5) / t - 0.5) * 2.6 + la(-0.15, 0.15) : fel === "praf" || fel === "stelute" ? (i % 2 ? Math.PI : 0) + la(-0.6, 0.6) : (i / t) * TAU + la(-0.25, 0.25),
        d: fel === "abur" || fel === "inimi" ? i : fel === "fulgi" ? i / 8 : la(0.35, 0.95), r: fel === "fulgi" ? la(0.7, 1.25) : la(0.75, 1.5), rot: la(0, 3), w: la(-5, 5), x: fel === "inimi" ? [-0.8, 0.85, 0.2][i] : fel === "fulgi" ? (i % 2 ? 1 : -1) * la(0.62, 1.05) : la(-0.8, 0.8), y: la(-0.5, 0.5), c: C.scantei[i % C.scantei.length],
      }));
      const n = 7, raze = Array.from({ length: n }, (_, i) => -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 3.5 + la(-0.08, 0.08));
      lista.push({ fel, t: 0, sg, og, faza: la(0, 6), dubla: Math.random() < 0.5, c: C.nota[Math.floor(Math.random() * C.nota.length)], bucati, raze });
      if (lista.length > 9) lista.shift();
    },
    /** Un cadru. `L`: { cap, gura, varf, jos, palme: locuri pe pânză, în pixeli CSS; r: raza capului; w, h, kk: pânza }. */
    cadru(dt, L) {
      if (!lista.length && !scantei.length) { if (!curat) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); curat = true; } return; }
      const w = Math.round(L.w * L.kk), h = Math.round(L.h * L.kk);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      g.setTransform(L.kk, 0, 0, L.kk, 0, 0); g.clearRect(0, 0, L.w, L.h); curat = false;
      g.save();
      if (L.taie) { g.beginPath(); g.rect(0, 0, L.w, L.taie); g.clip(); } // ce e după foaie nu se vede
      lista = lista.filter((s) => (s.t += dt) < CAT[s.fel]);
      for (const s of lista) { g.globalAlpha = 1; DESEN[s.fel](s.t / CAT[s.fel], s, L, L.r * 0.165); }
      // scânteile flăcărilor: zboară în jos, încetinesc, urcă puțin ca aerul cald și se sting din alb în roz
      const u = L.r * 0.165;
      scantei = scantei.filter((p) => (p.t += dt) < p.cat);
      g.globalCompositeOperation = "lighter";
      for (const p of scantei) {
        const fr = Math.exp(-dt * 3.2); p.vx *= fr; p.vy = p.vy * fr - u * 5 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const t = p.t / p.cat, c = FOC[Math.min(3, Math.floor(t * 4))], r = u * p.r * (1 - t * t);
        g.globalAlpha = 0.9 * (1 - t);
        if (p.stea) { stea(p.x, p.y, r * 2.1, 4, 0.3, p.rot); g.fillStyle = c; g.fill(); }
        else { g.fillStyle = c; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill(); }
      }
      g.globalCompositeOperation = "source-over";
      g.restore();
    },
    uita() { lista = []; scantei = []; },
    /** Scântei din flăcările rucsacului. `duze`: [[x, y, xv, yv]] gura motorului și vârful flăcării, pe pânză; `cat`: cât de tare arde; `u`: o zecime din cap. */
    foc(dt, duze, cat, u) {
      deTras = Math.min(deTras + dt * cat * 30 * duze.length, 3);
      while (deTras >= 1) {
        deTras -= 1;
        if (scantei.length > 80) continue;
        const [x0, y0, x1, y1] = duze[Math.floor(Math.random() * duze.length)], k = la(0.45, 1), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, v = u * la(7, 17);
        scantei.push({ x: x0 + dx * k + la(-0.5, 0.5) * u, y: y0 + dy * k, vx: (dx / l) * v + la(-1, 1) * u * 2.6, vy: (dy / l) * v, t: 0, cat: la(0.3, 0.62), r: la(0.22, 0.48), stea: Math.random() < 0.22, rot: la(0, 3) });
      }
    },
  };
}
