// =========================================================
// STRIGĂTELE din FlashGame, unul câte unul: [cuvântul, scena, sunetul, potriveala].
//
// BUNE: zece trepte, câte una de fiecare răspuns bun la rând. Cu cât treapta e mai sus, cu atât e mai
// mare sărbătoarea. GRESITE și EXPIRATE sunt blânde: nimeni nu râde de cine a greșit.
//
// UN STRIGĂT NOU = un rând aici. Scena se scrie cu uneltele U din joc-strigate.js, sunetul cu F din
// joc-fanfare.js, amândouă pe același ceas, în milisecunde de la apariție. Cuvintele sunt strigăte, nu
// vorbe despre jucător: merg la fel și pentru o fată, și pentru un băiat.
//
// POTRIVEALA aduce sunetele la tăria treptei lor (de la −18 dB la prima la −11,6 la a zecea, măsurat pe
// cele mai tari 0,4 secunde), ca fiecare treaptă să se audă puțin mai tare decât cea dinainte. La un
// sunet nou se poate lăsa 1.
// =========================================================

const CURCUBEU = ["#ff5a94", "#ff9d1f", "#ffe34d", "#3ccc5c", "#2f9bff", "#8b5cff"];
const AUR = ["#ffb800", "#ffe34d", "#fff1a6"];
const laFiecare = (cand, f) => cand.forEach(f);

// ---------- cadre pentru obiecte ----------
const RASARE = [{ transform: "scale(0) rotate(90deg)", opacity: 0 }, { transform: "scale(1.35) rotate(-14deg)", opacity: 1, offset: 0.6 }, { transform: "rotate(-5deg)", opacity: 1 }];
const COBOARA = [{ transform: "translateY(-260px) rotate(-18deg)", opacity: 0 }, { transform: "translateY(7px) rotate(3deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }];
const URCA = [{ transform: "translateY(240px) scale(.6)", opacity: 0 }, { transform: "translateY(-12px) scale(1.08)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }];
const JOS = "50% 100%"; // crește din pământ
const INFLORESTE = [{ transform: "scale(.5,0)", transformOrigin: JOS, opacity: 1 }, { transform: "scale(.94,1.14)", transformOrigin: JOS, opacity: 1, offset: 0.65 }, { transform: "none", transformOrigin: JOS, opacity: 1 }];
const INTEAPA = [{ transform: "translate(-520px,70px) rotate(-8deg)", opacity: 1 }, { transform: "translate(8px,-1px) rotate(-8deg)", opacity: 1, offset: 0.66 }, { transform: "rotate(-4deg)", opacity: 1, offset: 0.78 }, { transform: "rotate(-11deg)", opacity: 1, offset: 0.89 }, { transform: "rotate(-8deg)", opacity: 1 }];

export const BUNE = [
  // ---------- 1: un semn că e bine ----------
  [
    ["Haț!", (U) => { U.balon("zimti", "portocaliu", "stampila"); U.scantei(14, { t: 160 }); U.zguduie(3, 150, 200); },
      (F) => { F.clic(90, 0.5); F.clic(170, 0.5, 2400); F.sir(300, "ciupit", "C5 G5", 80, 240, 0.3); }, 1.14],
    ["Zap!", (U) => { U.balon("fulger", "galben", "palpaie", "tremura"); U.fulgerase(9, { t: 120 }); },
      (F) => { F.laser(110, 0.18); F.sir(330, "biti", "C6 G6", 70, 200, 0.26); }, 1.23],
    ["Bum!", (U) => { U.balon("stea", "rosu", "umfla"); U.cerc(1, { t: 130 }); U.fum(9, { t: 130 }); U.zguduie(5, 140); },
      (F) => { F.bubuit(130, 0.6, 480); F.sir(340, "xilofon", "G5 C6", 90, 220, 0.34); }, 0.78],
    ["Poc!", (U) => { U.balon("nor", "albastru", "pocneste", "", "mic"); U.cerc(1, { c: "#fff", gros: 6, t: 110 }); U.arunca("punct", 16, { c: ["#8fd0ff", "#fff", "#2f9bff"], m: [3, 6], t: 110 }); },
      (F) => { F.poc(120, 0.6); F.poc(290, 0.4, 640); F.nota(420, "clopotel", "E6", 300, 0.2); }, 1.41],
    ["Bing!", (U) => { U.balon("bula", "turcoaz", "sare", "val"); U.cerc(3, { c: "#a6f5e6", gros: 5, t: 190, pas: 110 }); },
      (F) => { F.nota(200, "clopotel", "C6", 900, 0.36); F.nota(200, "clopotel", "G6", 700, 0.18); F.nota(470, "clopotel", "E6", 600, 0.2); }, 0.78],
    ["Țac!", (U) => { U.balon("hex", "verde", "aluneca", "", "zbura"); U.viteza({ n: 12, c: ["#fff", "#b9f56b"] }); },
      (F) => { F.fasait(20, 900, 5200, 190, 0.2); F.lemn(210, 1100, 0.6); F.lemn(310, 1460, 0.55); F.nota(430, "xilofon", "C6", 200, 0.28); }, 1.2],
    ["Hop!", (U) => { U.balon("nor", "roz", "sare", "sar", "sus"); U.arunca("punct", 12, { c: ["#ffd6e6", "#fff"], y: U.S.y + U.S.b, u: [-2.9, -0.25], v: [120, 300], t: 330 }); },
      (F) => { F.boing(110, 0.4); F.glis(370, 520, 1050, 190, 0.2); }, 1.33],
    ["Pac!", (U) => { U.balon("stea", "portocaliu", "arc", "", "cade", { n: 12 }); U.stele(10, { t: 330 }); U.zguduie(4, 330); },
      (F) => { F.fasait(60, 300, 2400, 250, 0.16); F.palma(330, 0.6); F.toba(330, 0.45); F.nota(470, "ciupit", "E5", 220, 0.26); }, 1.09],
    ["Da!", (U) => { U.balon("scut", "verde", "stampila"); U.scantei(12, { t: 150, c: ["#b9f56b", "#fff"] }); },
      (F) => { F.toba(150, 0.6); F.sir(250, "alama", "G4 C5", 110, 280, 0.28); }, 0.87],
    // în engleză
    ["Yes!", (U) => { U.balon("stea", "verde", "pocneste", "sar", "sus", { n: 11 }); U.cerc(1, { c: "#b9f56b", gros: 7, t: 150 }); U.arunca("stea", 9, { c: ["#b9f56b", "#ffe34d", "#fff"], m: [5, 9], u: [-2.5, -0.65], v: [320, 620], gr: 700, t: 160 }); },
      (F) => { F.palma(150, 0.32); F.sir(190, "xilofon", "E5 G5 C6", 65, 300, 0.32); F.nota(320, "clopotel", "G6", 260, 0.08); }, 0.9],
    ["Got it!", (U) => { U.balon("bula", "galben", "pocneste", "", "mic"); U.obiect("minge", { la: [1.3, -1.15], m: 38, t: 40, cat: 400, cadre: [{ transform: "translate(-260px,-150px) rotate(-420deg) scale(.7)", opacity: 1 }, { transform: "translate(0,8px) rotate(0deg) scale(1.18,.82)", opacity: 1, offset: 0.78 }, { transform: "none", opacity: 1 }] }); U.cerc(1, { c: "#fff27a", gros: 5, r: 0.6, t: 350 }); U.sclipiri(4, { t: 380 }); },
      (F) => { F.fasait(40, 700, 2600, 300, 0.14); F.lemn(352, 760, 0.55); F.nota(420, "clopotel", "E6+A6", 420, 0.16); }, 1.2],
    ["Correct!", (U) => { U.balon("romb", "turcoaz", "stampila", "", "mic"); U.cerc(2, { c: "#a6f5e6", gros: 6, t: 165, pas: 120 }); U.sclipiri(5, { t: 260 }); },
      (F) => { F.toba(165, 0.4); F.sir(165, "harpa", "C5 E5 G5 C6", 55, 420, 0.24); }, 0.95],
  ],
  // ---------- 2 ----------
  [
    ["Wow!", (U) => { U.balon("nor", "galben", "umfla", "creste"); U.raze({ n: 12, r: 0.42, v: 1.1 }); },
      (F) => { F.vocal(150, 190, 560, 0.5); F.sclipici(480, 6, 0.09, 300); }, 0.98],
    ["Nice!", (U) => { U.balon("hex", "turcoaz", "aluneca", "val"); U.viteza({ n: 8, c: ["#a6f5e6", "#fff"] }); U.sclipiri(8, { t: 360 }); },
      (F) => { F.palma(130, 0.3); F.nota(230, "ciupit", "E4+G4+Bb4+D5", 240, 0.18); F.nota(230, "bas", "C3", 200, 0.26); F.nota(480, "ciupit", "E4+A4+C5+E5", 420, 0.18); F.nota(480, "bas", "F2", 320, 0.26); }, 0.4],
    ["Bravo!", (U) => { U.balon("panglica", "rosu", "desface", "sar"); U.confetti(26, { t: 240 }); },
      (F) => { F.aplauze(80, 1000, 0.4); F.sir(230, "alama", "C5 E5 G5", 85, 320, 0.24); }, 1.04],
    ["Super!", (U) => { U.balon("scut", "albastru", "zbor", "", "sus"); U.viteza({ n: 14 }); U.cerc(1, { t: 430 }); },
      (F) => { F.fasait(20, 250, 3800, 410, 0.3); F.nota(430, "alama", "C4+G4+C5+E5", 420, 0.16); F.timpan(430, "C2", 0.5); }, 0.63],
    ["Exact!", (U) => { U.balon("tinta", "rosu", "zare"); U.obiect("sageata", { la: [-1.2, 0.35], m: 96, t: 280, cadre: INTEAPA }); U.zguduie(4, 560, 200); },
      (F) => { F.fasait(290, 3000, 700, 250, 0.2); F.lemn(560, 420, 0.6); F.toba(560, 0.4); F.nota(640, "clopotel", "C6+E6", 560, 0.2); }, 1.03],
    ["Așa da!", (U) => { U.balon("bula", "verde", "pocneste"); U.obiect("deget", { la: [1.1, -0.8], m: 78, t: 200, cadre: RASARE }); U.scantei(8, { t: 400 }); },
      (F) => { F.poc(100, 0.4); F.sir(230, "xilofon", "G5 . C6", 70, 300, 0.38); F.palma(370, 0.3); }, 0.94],
    ["Cool!", (U) => { U.balon("hex", "gheata", "pocneste"); U.obiect("ochelari", { la: [-0.16, 0], lat: 0.5, t: 330, cadre: COBOARA, cat: 340 }); U.sclipiri(5, { t: 640 }); },
      (F) => { F.sir(130, "bas", "C3 . Eb3 F3", 80, 240, 0.36); laFiecare([230, 550], (t) => F.palma(t, 0.28)); F.nota(640, "clopotel", "Bb6", 400, 0.14); }, 0.34],
    ["La fix!", (U) => { U.balon("romb", "mov", "desface", "blocuri"); U.cerc(1, { t: 700, c: "#c3a6ff" }); },
      (F) => { laFiecare([220, 298, 376, 532, 610], (t, i) => F.lemn(t, 500 + i * 130, 0.5)); F.nota(700, "clopotel", "G5+C6", 520, 0.24); }, 1.03],
    ["Ura!", (U) => { U.balon("nor", "portocaliu", "sare", "sar"); U.confetti(34, { t: 200 }); },
      (F) => { F.multime(90, 1050, 0.55); F.toba(220, 0.45); F.fluierat(440, 0.12); }, 0.64],
    // în engleză
    ["Sweet!", (U) => { U.balon("soare", "crem", "umfla", "sar", "mic"); U.arunca("punct", 16, { c: ["#ff9fc2", "#a6f5e6", "#ffe34d", "#c3a6ff", "#8fd0ff"], m: [3.5, 6], v: [240, 520], t: 240 }); U.arunca("hartie", 8, { c: ["#ff9fc2", "#a6f5e6", "#ffe34d"], m: [3, 5], gr: 700, t: 260 }); },
      (F) => { F.poc(120, 0.35, 520); F.sir(220, "clopotel", "E6 G6 C7", 80, 520, 0.15); F.nota(220, "harpa", "C5+E5+G5", 420, 0.12); }, 1.02],
    ["Oh yeah!", (U) => { U.balon("zimti", "roz", "stampila", "creste", "sus"); U.note(7, { t: 200, c: ["#1a1033", "#ff5a94", "#8b5cff"] }); U.cerc(1, { c: "#ff9fc2", gros: 8, t: 365 }); },
      (F) => { F.sir(110, "bas", "G2 . Bb2 C3", 85, 300, 0.28); F.nota(365, "alama", "C5+E5+G5+Bb5", 380, 0.13); F.palma(365, 0.3); F.toba(365, 0.45); }, 0.38],
    ["Well done!", (U) => { U.balon("scut", "galben", "umfla", "val", "topeste"); U.cerc(1, { c: "#ffe34d", t: 260 }); U.stele(9, { t: 300 }); },
      (F) => { F.palma(130, 0.22); F.nota(150, "coarde", "G3+B3+D4", 230, 0.14); F.nota(400, "coarde", "C4+E4+G4+C5", 520, 0.14); F.nota(400, "clopotel", "E6", 520, 0.13); }, 1.22],
  ],
  // ---------- 3 ----------
  [
    ["Impresionant!", (U) => { U.balon("stea", "mov", "zare", "", "topeste", { n: 20 }); U.linii({ t: 320 }); U.zguduie(5, 340); },
      (F) => { F.fasait(60, 400, 3000, 280, 0.18); F.nota(340, "alama", "C4+Eb4+G4+C5", 440, 0.15); F.nota(340, "coarde", "C3+G3+C4", 640, 0.2); F.timpan(340, "C2", 0.6); }, 0.6],
    ["Excelent!", (U) => { U.balon("scut", "auriu", "stampila", "", "topeste", { aur: true }); U.obiect("medalie", { la: [1.12, 0.1], m: 78, t: 260, cadre: COBOARA }); U.stele(14, { t: 200 }); },
      (F) => { F.ropot(170, 0.25); F.sir(170, "alama", "G4 C5 E5 G5", 95, 500, 0.24); F.talger(455, 0.14, 700); }, 0.97],
    ["Minunat!", (U) => { U.raze({ n: 15, c: CURCUBEU, r: 0.5 }); U.balon("soare", "galben", "roteste", "curcubeu"); },
      (F) => { F.harpa(130, "C4", 15, 34, 0.2); F.nota(650, "clopotel", "C6+E6+G6", 700, 0.16); }, 0.66],
    ["Perfect!", (U) => { U.balon("hex", "roz", "desface", "rotesc"); U.cerc(4, { t: 200, c: "#ff9fc2", gros: 7, pas: 120 }); U.sclipiri(8, { t: 500 }); },
      (F) => { F.nota(210, "clopot", "C5", 1000, 0.24); F.nota(420, "clopot", "G5", 1000, 0.2); F.nota(630, "clopot", "C6", 1000, 0.18); }, 0.87],
    ["Splendid!", (U) => { U.balon("romb", "gheata", "umfla", "", "mic"); U.sclipiri(16); U.obiect("diamant", { la: [-1.16, -1.3], m: 66, t: 260, cadre: RASARE }); },
      (F) => { F.sclipici(130, 14, 0.11, 760); F.sir(230, "harpa", "C5 E5 G5 B5 D6 G6", 60, 500, 0.2); }, 0.69],
    ["Great!", (U) => { U.balon("stea", "galben", "pocneste", "tremura", "topeste", { n: 18 }); U.puncte({ c: "#ff9d1f", t: 120 }); },
      (F) => { F.nota(200, "chitara", "C3", 200, 0.3); F.nota(420, "chitara", "F3", 190, 0.3); F.nota(630, "chitara", "C3", 440, 0.3); F.toba(200); F.ropot(420); F.toba(630); }, 0.85],
    ["Zbârnâie!", (U) => { U.balon("fulger", "albastru", "clatina", "tremura"); U.fulgere(4, { t: 160, c: "#8fd0ff", v: 0.7 }); },
      (F) => { F.coarda(150, 98, 460, 0.36); F.coarda(390, 196, 540, 0.28); F.nota(630, "clopotel", "D6", 500, 0.22); }, 1.4],
    ["Ca la carte!", (U) => { U.balon("carte", "hartie", "pagina", "scrie"); U.foi(14, { t: 260 }); },
      (F) => { laFiecare([90, 200, 310], (t) => F.fasait(t, 1800, 5200, 90, 0.26)); F.nota(430, "clopot", "E5", 900, 0.22); F.nota(580, "clopot", "C5", 900, 0.22); }, 0.85],
    ["Grozav!", (U) => { U.balon("pata", "verde", "cade"); U.crapaturi({ t: 300, n: 7, m: 0.7 }); U.fum(10, { t: 300 }); U.zguduie(8, 300); },
      (F) => { F.glis(40, 900, 160, 250, 0.16); F.timpan(300, "G1", 0.8); F.nota(480, "alama", "G4+B4+D5", 130, 0.17); F.nota(620, "alama", "C5+E5+G5", 420, 0.17); }, 0.6],
    // în engleză
    ["Nailed it!", (U) => { U.balon("hex", "rosu", "stampila", "cad", "topeste"); laFiecare([165, 400, 640], (t, i) => { U.zguduie(3 + i * 2, t, 170); U.scantei(6 + i * 5, { t, c: ["#fff27a", "#fff", "#cfc9dd"] }); }); U.cerc(1, { c: "#ff8a5c", gros: 10, t: 640 }); },
      (F) => { laFiecare([165, 400, 640], (t, i) => { F.lemn(t, 520 + i * 110, 0.5); F.toba(t, 0.3 + i * 0.12); }); F.nota(640, "alama", "C5+E5+G5", 380, 0.15); F.nota(640, "clopotel", "C7", 320, 0.07); }, 0.94],
    ["Hat trick!", (U) => { U.balon("bula", "verde", "umfla", "sar", "topeste"); laFiecare([-1.2, 0, 1.2], (x, i) => { const y = x ? -1.55 : -2.05, t = 260 + i * 160; U.obiect("minge", { la: [x, y], m: 34, t, cat: 300, cadre: RASARE }); U.aici(U.S.x + x * U.S.a, U.S.y + y * U.S.b, 18, 18).cerc(1, { c: "#b9f56b", gros: 4, r: 0.3, t: t + 120 }); }); U.confetti(26, { t: 840 }); },
      (F) => { laFiecare(["C5", "E5", "G5"], (n, i) => { F.toba(380 + i * 160, 0.45); F.nota(380 + i * 160, "xilofon", n, 200, 0.34); }); F.multime(820, 360, 0.3); F.nota(840, "alama", "C5+E5+G5+C6", 240, 0.13); }, 0.85],
    ["Bullseye!", (U) => { U.balon("tinta", "turcoaz", "pocneste", "", "mic"); U.obiect("sageata", { la: [1.2, 0.35], m: 96, t: 150, cat: 300, cadre: [{ transform: "translate(520px,70px) scaleX(-1) rotate(-8deg)", opacity: 1 }, { transform: "translate(-8px,-1px) scaleX(-1) rotate(-8deg)", opacity: 1, offset: 0.66 }, { transform: "translate(0,0) scaleX(-1) rotate(-4deg)", opacity: 1, offset: 0.78 }, { transform: "translate(0,0) scaleX(-1) rotate(-11deg)", opacity: 1, offset: 0.89 }, { transform: "translate(0,0) scaleX(-1) rotate(-8deg)", opacity: 1 }] }); U.cerc(3, { c: "#a6f5e6", gros: 6, t: 350, pas: 120 }); U.zguduie(4, 350, 200); U.sclipiri(6, { t: 420 }); },
      (F) => { F.coarda(40, 147, 260, 0.22); F.fasait(150, 2600, 800, 200, 0.18); F.lemn(350, 380, 0.6); F.toba(350, 0.4); F.sir(450, "clopotel", "G5 C6 E6", 70, 520, 0.18); }, 0.99],
  ],
  // ---------- 4: de aici strigătul trece în mijlocul ecranului ----------
  [
    ["Fantastic!", (U) => { U.spirala({ c: ["#ff5a94", "#ffe34d"] }); U.balon("nor", "roz", "vartej", "val"); U.stele(22, { t: 520 }); },
      (F) => { F.sclipici(60, 12, 0.08, 500); F.glis(60, 400, 2400, 500, 0.1); F.nota(600, "coarde", "C4+E4+G4+B4", 620, 0.16); F.nota(600, "clopotel", "E6+B6", 700, 0.14); }, 0.89],
    ["Senzațional!", (U) => { U.reflectoare({ v: 1.6 }); U.balon("panglica", "rosu", "desface", "sar"); U.obiect("aparat", { la: [-1.05, 1.1], m: 92, t: 160, cadre: URCA }); U.blit("#fff", 0.5, 160, 420); U.blit("#fff", 0.45, 160, 1000); },
      (F) => { laFiecare([420, 1000], (t) => { F.clic(t, 0.5, 5200); F.clic(t + 70, 0.4, 3000); }); F.sir(180, "alama", "E4+G4+C5 . E4+G4+C5 F4+A4+D5 . G4+B4+E5", 95, 520, 0.14); F.talger(660, 0.16); }, 1.04],
    ["Beton!", (U) => { U.balon("hex", "gri", "cade", "", "cade"); U.crapaturi({ t: 300, n: 11, m: 1.2 }); U.fum(20, { t: 300, c: ["#cfc9dd", "#e8e4f0", "#b9b0c9"] }); U.zguduie(14, 300); },
      (F) => { F.glis(40, 700, 90, 250, 0.16); F.bubuit(300, 0.8, 800); F.lemn(305, 180, 0.6); F.nota(620, "chitara", "C3", 580, 0.3); F.toba(620, 0.5); }, 0.78],
    ["Uluitor!", (U) => { U.linii({ v: 1.2, t: 260 }); U.balon("gol", "galben", "umfla", "aduna"); U.cerc(2, { t: 480 }); },
      (F) => { F.rapaiala(60, 420, 0.28); F.timpan(480, "C2", 0.7); F.nota(480, "alama", "C4+F4+Bb4+D5", 560, 0.14); F.talger(480, 0.18); }, 0.65],
    ["Amazing!", (U) => { U.puncte({ c: "#19c9c0" }); U.puncte({ c: "#ff5a94", t: 260 }); U.balon("stea", "turcoaz", "umfla", "rotesc", "mic", { n: 16 }); },
      (F) => { F.sir(150, "biti", "C5 E5 G5 C6 E6 G6 C7", 58, 440, 0.28); F.sir(150, "biti", "C4 . G4 . C5 . E5", 58, 440, 0.18); }, 0.74],
    ["Strașnic!", (U) => { U.balon("scut", "rosu", "stampila"); U.obiect("sabii", { la: [0, -2.5], m: 110, t: 40, cat: 260, cadre: [{ transform: "scale(3) rotate(40deg)", opacity: 0 }, { transform: "scale(.9)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }] }); U.scantei(36, { t: 190 }); U.zguduie(9, 180); },
      (F) => { F.fasait(40, 2000, 7000, 140, 0.2); F.nota(190, "clopotel", "F#6+G6", 520, 0.22); F.clic(190, 0.5, 6000); F.toba(340, 0.6); F.nota(440, "alama", "D4+A4+D5", 130, 0.17); F.nota(580, "alama", "E4+B4+E5", 520, 0.17); }, 0.8],
    ["Briliant!", (U) => { U.umbra("#0c0626", 0.5, 1500); U.balon("romb", "auriu", "zare", "", "topeste", { aur: true }); U.obiect("bec", { la: [0, -2.3], m: 96, t: 60, cadre: COBOARA }); U.raze({ t: 430, r: 0.7 }); U.blit("#fff6c2", 0.5, 280, 430); },
      (F) => { F.urca(100, 300, 0.14); F.clic(420, 0.5); F.nota(430, "clopotel", "G5+C6+E6", 900, 0.22); F.nota(430, "orga", "C4+E4+G4", 640, 0.16); }, 0.76],
    ["Merge ceas!", (U) => { U.balon("tinta", "albastru", "clatina", "val"); U.obiect("ceas", { la: [0.96, -1.5], m: 92, t: 180, cadre: RASARE }); U.cerc(4, { t: 130, pas: 210, c: "#8fd0ff", gros: 6 }); },
      (F) => { laFiecare([130, 340, 550, 760], (t, i) => F.tic(t, i % 2 ? 1500 : 2100, 0.45)); F.sir(235, "ciupit", "C4 G4 E4 G4 C5", 105, 300, 0.24); F.alarma(900, 280, 0.2); }, 1.05],
    ["Trăsnet!", (U) => { U.nori({ v: 1.5 }); U.balon("fulger", "noapte", "palpaie", "", "topeste", { d: 400 }); U.fulgere(3, { unde: "cer", t: 380, pas: 130, gros: 8 }); U.blit("#fff", 0.55, 240, 390); U.zguduie(12, 400); },
      (F) => { F.clic(390, 0.6, 6000); F.tunet(400, 0.9, 1200); F.nota(840, "alama", "C4+G4+C5", 440, 0.16); }, 0.55],
    // în engleză
    ["Level up!", (U) => { U.balon("romb", "verde", "erupe", "rotesc", "sus"); U.arunca("stea", 22, { c: ["#b9f56b", "#ffe34d", "#fff"], m: [6, 11], u: [-2.1, -1.05], v: [480, 980], gr: -140, fr: 1.4, imp: 0.9, t: 300 }); U.cerc(2, { c: "#b9f56b", gros: 10, t: 320, pas: 170 }); U.baterie(360); },
      (F) => { F.urca(40, 380, 0.13); F.sir(300, "biti", "G4 C5 E5 G5 . C6", 62, 420, 0.2); F.nota(610, "sint", "C4+G4+C5+E5", 640, 0.18); F.timpan(610, "C2", 0.6); F.sclipici(640, 8, 0.08, 500); }, 0.61],
    ["Let's go!", (U) => { U.balon("stea", "portocaliu", "sare", "sar", "zbura", { n: 14 }); laFiecare([120, 290, 520, 640, 760], (t) => U.cerc(1, { t, c: "#ffd23f", gros: 7, r: 0.55 })); U.confetti(44, { t: 900 }); U.zguduie(6, 900, 300); },
      (F) => { laFiecare([120, 290, 520, 640, 760], (t, i) => { F.palma(t, 0.34); F.toba(t, i === 1 || i === 4 ? 0.55 : 0.25); }); F.nota(900, "alama", "D4+F#4+A4+D5", 520, 0.15); F.timpan(900, "D2", 0.7); F.talger(900, 0.2); F.toba(900, 0.7); }, 0.68],
    ["Outstanding!", (U) => { U.raze({ n: 16, c: ["#ffe34d", "#fff1a6"], r: 0.62, v: 1.5 }); U.balon("soare", "auriu", "umfla", "", "topeste", { aur: true }); U.stele(16, { t: 420 }); U.cerc(1, { t: 420, c: "#ffe34d" }); },
      (F) => { F.rapaiala(30, 360, 0.24); laFiecare([["C4+E4+G4+C5", 420, 150], ["D4+F4+A4+D5", 600, 150], ["E4+G4+C5+E5", 780, 640]], ([n, t, cat]) => F.nota(t, "alama", n, cat, 0.14)); F.timpan(420, "C2", 0.5); F.timpan(780, "C2", 0.75); F.talger(780, 0.18); }, 0.64],
  ],
  // ---------- 5 ----------
  [
    ["Extraordinar!", (U) => { U.balon("stea", "portocaliu", "creste", "", "topeste", { n: 22 }); U.raze({ t: 700 }); U.confetti(70, { t: 780 }); U.cerc(2, { t: 780 }); },
      (F) => { F.rapaiala(60, 680, 0.3); F.urca(60, 700, 0.16); F.talger(780, 0.26); F.toba(780, 0.7); F.nota(780, "alama", "C4+E4+G4+C5+E5", 600, 0.13); }, 0.85],
    ["Fabulos!", (U) => { U.raze({ c: ["#ff8fa6", "#ffe34d", "#a6f5e6", "#8fd0ff", "#c3a6ff"], n: 15, r: 0.8 }); U.balon("nor", "crem", "arc", "curcubeu"); U.inimi(16, { t: 440 }); U.sclipiri(14, { t: 400 }); },
      (F) => { F.sir(170, "clopotel", "C6 E6 G6 B6 C7 B6 G6 E6", 62, 600, 0.17); F.nota(170, "coarde", "C4+E4+G4", 500, 0.16); F.nota(680, "coarde", "F4+A4+C5+E5", 640, 0.16); }, 0.67],
    ["Ești pe val!", (U) => { U.val({ v: 1.65 }); U.balon("unda", "albastru", "aluneca", "plutesc"); U.stropi(30, { t: 420, c: ["#8fd0ff", "#fff", "#2f9bff"] }); },
      (F) => { F.val(40, 1500, 0.55); F.sir(420, "ciupit", "A4 C5 D5 . E5 D5 C5 . G5", 82, 420, 0.26); F.stropi(640, 8, 0.14); }, 0.79],
    ["Incredibil!", (U) => { U.bezna(1250); U.balon("gol", "noapte", "pocneste", "cad", "topeste", { t: "#ffe34d", d: 260 }); U.linii({ t: 900, c: "#ffe34d" }); U.cerc(2, { t: 900 }); U.zguduie(9, 900); },
      (F) => { F.nota(60, "corn", "C3+Gb3", 620, 0.24); for (let i = 0; i < 11; i++) F.lemn(440 + i * 52, 380 + i * 60, 0.3); F.nota(980, "alama", "C4+E4+G4+Bb4+D5", 560, 0.13); F.timpan(980, "C2", 0.8); F.talger(980, 0.2); }, 0.68],
    ["Awesome!", (U) => { U.balon("stea", "mov", "stampila", "tremura", "topeste", { n: 17 }); U.obiect("chitara", { la: [0.95, -2.3], m: 112, t: 120, cadre: RASARE }); U.fulgerase(18, { t: 180 }); U.zguduie(9, 180); },
      (F) => { laFiecare([["E3", 180, 220], ["G3", 420, 220], ["A3", 660, 720]], ([n, t, cat]) => F.nota(t, "chitara", n, cat, 0.32)); F.toba(180, 0.7); F.ropot(420, 0.35); F.toba(660, 0.7); F.talger(660, 0.18); }, 0.8],
    ["Foc și pară!", (U) => { U.flacari({ v: 1.5 }); U.balon("flacara", "rosu", "erupe", "val"); U.scantei(30, { u: [-2.4, -0.7], t: 300 }); },
      (F) => { F.fasait(30, 200, 2600, 400, 0.34, 0.8); F.foc(60, 1500, 0.45); F.nota(430, "chitara", "A2", 220, 0.3); F.nota(660, "chitara", "C3", 600, 0.3); F.toba(430, 0.7); F.ropot(660, 0.35); }, 0.9],
    ["Epic!", (U) => { U.umbra("#12082e", 0.66, 1600); U.raze({ c: ["#ffb800", "#ff9d1f"], n: 18, a: 0.6 }); U.balon("scut", "noapte", "cade", "", "topeste", { aur: true }); U.fum(16, { t: 300 }); U.zguduie(13, 300); },
      (F) => { laFiecare([[300, 0.9], [560, 0.5], [690, 0.6]], ([t, v]) => F.timpan(t, "C2", v)); F.nota(300, "corn", "C3+G3+C4", 240, 0.28); F.timpan(830, "F1", 0.9); F.nota(830, "corn", "F3+C4+F4+A4", 660, 0.24); F.nota(830, "voci", "F4+A4+C5", 660, 0.12); }, 0.54],
    ["Dinamită!", (U) => { U.obiect("dinamita", { la: [0, -0.6], m: 170, cat: 220, pana: 540, cadre: RASARE }); U.scantei(16, { t: 200, x: U.S.x + U.S.a * 0.3, y: U.S.y - U.S.b * 1.6, imp: 0 }); U.explozie({ t: 540 }); U.balon("stea", "rosu", "umfla", "", "topeste", { d: 540, n: 18 }); U.zguduie(18, 540, 560); },
      (F) => { F.fasait(40, 6500, 3800, 500, 0.2, 0.8); F.bubuit(540, 1, 1000); F.nota(840, "alama", "G4+B4+D5+G5", 480, 0.15); }, 0.73],
    ["Goool!", (U) => { U.obiect("minge", { la: [0.1, -2.9], m: 84, cat: 420, cadre: [{ transform: "translate(-560px,520px) rotate(-900deg) scale(1.8)", opacity: 1 }, { transform: "none", opacity: 1 }] }); U.balon("nor", "verde", "umfla", "creste", "topeste", { d: 420 }); U.cerc(2, { t: 430, c: "#b9f56b" }); U.confetti(60, { t: 470 }); },
      (F) => { F.toba(40, 0.7); F.fasait(40, 400, 2600, 370, 0.2); F.fasait(420, 5200, 2400, 200, 0.26); F.multime(450, 1500, 0.8); F.arbitru(660, 400, 0.12); }, 0.58],
    // în engleză
    ["High five!", (U) => { U.balon("zimti", "turcoaz", "pocneste", "", "topeste"); U.zguduie(7, 190, 260); U.scantei(20, { t: 190 }); laFiecare(["#ff5a94", "#ff9d1f", "#ffe34d", "#3ccc5c", "#2f9bff"], (c, i) => U.cerc(1, { c, gros: 10, t: 200 + i * 120 })); U.confetti(50, { t: 800 }); },
      (F) => { F.palma(190, 0.6); F.toba(190, 0.6); laFiecare(["C5", "D5", "E5", "G5", "C6"], (n, i) => F.nota(200 + i * 120, "xilofon", n, 200, 0.34)); F.nota(800, "alama", "C4+E4+G4+C5", 560, 0.15); F.timpan(800, "C2", 0.7); F.talger(800, 0.2); F.palma(800, 0.4); }, 0.7],
    ["Unbelievable!", (U) => { U.balon("nor", "mov", "pulsuri", "rotesc", "topeste"); U.linii({ n: 28, t: 650, v: 0.75, c: "#8b5cff" }); U.cerc(2, { t: 715, c: "#c3a6ff", gros: 14 }); U.stele(18, { t: 720 }); U.sclipiri(14, { t: 760, v: 1.4 }); },
      (F) => { F.timpan(130, "G1", 0.45); F.timpan(395, "G1", 0.55); F.glis(420, 400, 1500, 290, 0.07); F.nota(715, "alama", "C4+E4+G4+B4+D5", 640, 0.13); F.timpan(715, "C2", 0.8); F.talger(715, 0.22); F.sclipici(760, 10, 0.08, 600); }, 0.65],
    ["Yes, yes, yes!", (U) => { U.balon("panglica", "roz", "sare", "sar", "topeste"); laFiecare([[-0.9, 180], [0.9, 420], [0, 660]], ([x, t]) => { U.aici(U.S.x + x * U.S.a, U.S.y - U.S.b * 1.4).scantei(16, { t }); U.zguduie(4, t, 150); }); U.confetti(44, { t: 660, imp: 1.1 }); U.cerc(2, { t: 660, c: "#ff9fc2" }); },
      (F) => { laFiecare([["C5+E5", 180], ["D5+F5", 420], ["E5+G5+C6", 660]], ([n, t], i) => { F.nota(t, "alama", n, i < 2 ? 160 : 620, 0.15); F.toba(t, 0.5 + i * 0.1); }); F.palma(180, 0.3); F.palma(420, 0.3); F.timpan(660, "C2", 0.75); F.talger(660, 0.2); F.sclipici(700, 10, 0.08, 600); }, 0.69],
  ],
  // ---------- 6 ----------
  [
    ["De neoprit!", (U) => { U.viteza({ n: 40, v: 0.9 }); U.balon("panglica", "verde", "aluneca", "", "zbura"); U.obiect("tren", { la: [0, -2.5], m: 150, cat: 520, cadre: [{ transform: "translateX(-900px)", opacity: 1 }, { transform: "translateX(26px)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }] }); U.fum(26, { t: 260, y: U.S.y - U.S.b * 2.6, u: [-2.6, -1.6] }); U.zguduie(5, 0, 1000); },
      (F) => { F.nota(240, "fluier", "F#5+A5+C#6", 560, 0.16); laFiecare([60, 270, 450, 610, 750, 875, 985, 1080, 1165, 1240], (t, i) => F.fasait(t, i % 2 ? 900 : 1300, 500, 110, 0.4, 0.7)); F.nota(900, "alama", "F#4+A4+D5", 620, 0.15); }, 0.65],
    ["Spectaculos!", (U) => { U.reflectoare({ v: 1.8 }); U.balon("stea", "roz", "umfla", "sar", "topeste", { n: 24 }); U.artificii(3, { t: 420 }); },
      (F) => { F.rapaiala(0, 400, 0.3); F.talger(420, 0.3); laFiecare([["F4+A4+C5+F5", 420, 190], ["G4+B4+D5+G5", 660, 190], ["C5+E5+G5+C6", 900, 660]], ([n, t, cat]) => { F.nota(t, "alama", n, cat, 0.14); F.toba(t, 0.6); }); F.bubuit(1180, 0.35, 500); }, 0.8],
    ["Fenomenal!", (U) => { U.cerc(5, { t: 140, pas: 210, c: "#ffd23f" }); U.puncte({ c: "#ff9d1f", t: 700 }); U.balon("soare", "portocaliu", "pulsuri"); },
      (F) => { laFiecare([["C4+G4", 130, 130], ["D4+A4", 390, 130], ["E4+G4+C5+G5", 710, 800]], ([n, t, cat]) => { F.nota(t, "sint", n, cat, 0.26); F.toba(t, 0.6); }); F.urca(400, 300, 0.12); F.talger(710, 0.22); }, 0.73],
    ["Unstoppable!", (U) => { U.viteza({ n: 34, c: ["#ff4b4b", "#ffe34d", "#fff"] }); U.balon("zimti", "rosu", "zbor", "", "zbura"); U.obiect("racheta", { la: [0.95, -2], m: 70, cat: 620, cadre: [{ transform: "translate(-900px,420px) rotate(58deg)", opacity: 1 }, { transform: "translate(20px,-14px) rotate(48deg)", opacity: 1, offset: 0.8 }, { transform: "rotate(42deg)", opacity: 1 }] }); U.fum(22, { t: 480 }); },
      (F) => { F.motor(0, 55, 240, 600, 0.35); F.fasait(0, 250, 4200, 600, 0.26); F.nota(620, "chitara", "D3", 280, 0.32); F.nota(900, "chitara", "G3", 700, 0.32); F.toba(620, 0.7); F.ropot(900, 0.4); }, 0.58],
    ["Turbo!", (U) => { U.viteza({ n: 44, v: 0.55 }); U.viteza({ n: 26, v: 0.5, t: 560 }); U.balon("hex", "portocaliu", "aluneca", "tremura", "zbura"); U.obiect("steag", { la: [1.05, -2.6], m: 96, t: 260, cadre: RASARE }); },
      (F) => { laFiecare([[20, 60, 230, 360], [400, 110, 290, 320], [750, 140, 340, 640]], ([t, de, pana, cat]) => F.motor(t, de, pana, cat, 0.42)); laFiecare([380, 730], (t) => F.fasait(t, 6800, 3000, 110, 0.3)); F.nota(900, "sint", "E4+B4+E5", 620, 0.16); }, 0.55],
    ["Magnific!", (U) => { U.raze({ c: ["#ffe34d", "#fff1a6"], n: 20, v: 1.8 }); U.balon("panglica", "mov", "desface", "", "topeste", { aur: true }); U.obiect("coroana", { la: [0, -2.6], m: 124, t: 420, cadre: COBOARA }); U.sclipiri(14, { t: 640 }); },
      (F) => { F.sir(160, "alama", "G4+C5 G4+C5 G4+C5 C5+E5 - G4+C5 E5+G5", 82, 700, 0.17); F.timpan(160, "G1", 0.5); F.timpan(406, "C2", 0.6); F.timpan(652, "C2", 0.8); F.talger(652, 0.2); }, 0.61],
    ["Furtună!", (U) => { U.nori({ v: 1.75 }); U.vant({ n: 26 }); U.fulgere(4, { unde: "cer", t: 300, pas: 260 }); U.balon("nor", "ploaie", "pendul", "tremura"); U.blit("#cfe0ff", 0.45, 200, 310); U.blit("#cfe0ff", 0.45, 200, 840); U.zguduie(9, 300, 900); },
      (F) => { F.vant(20, 1650, 0.55); F.tunet(300, 0.8, 800); F.tunet(830, 0.75, 900, 1.2); F.nota(1010, "alama", "A3+E4+A4+C5", 560, 0.15); F.timpan(1010, "A1", 0.7); }, 0.65],
    ["Vrăjitorie!", (U) => { U.umbra("#1d0b4a", 0.6, 1700); U.balon("gol", "mov", "bland", "aduna", "mic", { t: "#ffe34d" }); U.obiect("palarie", { la: [-0.95, -2.8], m: 110, t: 160, cadre: COBOARA }); U.obiect("bagheta", { la: [1.3, -2.1], m: 92, t: 320, cadre: RASARE }); U.orbite(12); U.stele(24, { t: 540, gr: -60 }); },
      (F) => { F.harpa(40, "C4", 18, 28, 0.16, [0, 2, 4, 6, 8, 10]); F.glis(480, 700, 3000, 420, 0.08); F.gong(540, 0.34, 131); F.sclipici(560, 12, 0.1, 700); }, 0.73],
    // în engleză
    ["On fire!", (U) => { U.flacari({ v: 1.7, n: 40 }); laFiecare([-1, 1], (s) => U.aici(U.S.x + s * U.S.a * 1.3, U.S.y, U.S.a * 0.3, U.S.b).flacari({ v: 1.7, n: 16 })); U.balon("flacara", "portocaliu", "umfla", "tremura", "topeste"); U.scantei(28, { u: [-2.5, -0.65], v: [520, 1100], t: 260 }); U.zguduie(6, 240, 360); U.fum(14, { t: 1000, y: U.S.y - U.S.b * 1.3, c: ["#8a7fb0", "#cfc9dd", "#e8e4f0"] }); },
      (F) => { F.fasait(20, 180, 2400, 380, 0.3, 0.8); F.foc(60, 1600, 0.4); F.rapaiala(260, 300, 0.24); laFiecare([["D4+F#4+A4+D5", 560, 180, "D2"], ["E4+G#4+B4+E5", 780, 760, "E2"]], ([n, t, cat, jos]) => { F.nota(t, "alama", n, cat, 0.15); F.timpan(t, jos, 0.7); F.toba(t, 0.7); }); F.talger(780, 0.22); }, 0.69],
    ["Next level!", (U) => { U.balon("hex", "noapte", "erupe", "aduna", "sus", { t: "#a6f5e6" }); U.arunca("linie", 30, { c: ["#8fd0ff", "#fff", "#c3a6ff"], u: [-2.5, -0.64], v: [900, 1500], m: [2.5, 4.5], gr: 0, fr: 0.6, viata: [0.35, 0.7], imp: 1.1, t: 600 }); U.cerc(3, { c: "#8fd0ff", gros: 12, t: 600, pas: 150 }); U.stele(22, { t: 640, c: ["#a6f5e6", "#fff", "#c3a6ff"] }); U.zguduie(7, 600, 300); },
      (F) => { F.warp(20, 560, 0.15); F.nota(600, "sint", "C4+E4+G4+C5", 280, 0.2); F.toba(600, 0.6); F.timpan(600, "C2", 0.6); F.nota(900, "sint", "D4+F#4+A4+D5", 820, 0.22); F.toba(900, 0.7); F.timpan(900, "D2", 0.85); F.talger(900, 0.22); F.sclipici(940, 10, 0.08, 700); }, 0.68],
  ],
  // ---------- 7 ----------
  [
    ["Colosal!", (U) => { U.balon("hex", "albastru", "cade", "", "cade"); U.crapaturi({ t: 300, n: 14, m: 1.7 }); U.cerc(2, { t: 300, c: "#8fd0ff", gros: 18 }); U.fum(28, { t: 300 }); U.zguduie(19, 300, 700); },
      (F) => { F.bubuit(300, 0.9, 900); F.nota(300, "corn", "C2+G2+C3", 460, 0.34); F.timpan(840, "C2", 0.9); F.nota(840, "alama", "C3+G3+C4+E4+G4", 820, 0.16); F.talger(840, 0.24); }, 0.63],
    ["Monumental!", (U) => { U.balon("panglica", "gri", "desface", "blocuri", "cade"); laFiecare([0, 2, 4, 6, 8, 10], (i) => U.zguduie(5, 220 + i * 78, 130)); U.obiect("coloane", { la: [0, -2.7], m: 190, t: 260, cadre: INFLORESTE }); U.fum(30, { t: 400, y: U.S.y + U.S.b, c: ["#cfc9dd", "#e8e4f0", "#b9b0c9"] }); U.crapaturi({ t: 1050, n: 10, m: 1.3 }); },
      (F) => { for (let i = 0; i < 11; i++) { F.toba(220 + i * 78, 0.4); F.lemn(220 + i * 78, 190 + i * 22, 0.3); } F.nota(1090, "orga", "C3+G3+C4+E4+G4+C5", 780, 0.2); F.gong(1090, 0.34); }, 0.72],
    ["Geniu!", (U) => { U.umbra("#0c0626", 0.55, 1800); U.raze({ t: 520, v: 1.4 }); U.balon("soare", "galben", "zare"); U.obiect("toca", { la: [0, -2.7], m: 136, t: 320, cadre: COBOARA }); U.fulgere(6, { t: 420 }); U.note(14, { t: 560, c: ["#fff", "#ffe34d", "#8fd0ff"] }); },
      (F) => { F.sir(100, "sint", "C4 E4 G4 C5 E5 G5", 70, 240, 0.18); F.nota(540, "voci", "C4+E4+G4+C5", 1000, 0.14); F.nota(540, "clopot", "C5", 1200, 0.24); F.toba(540, 0.7); F.nota(900, "clopot", "G5", 900, 0.18); }, 0.96],
    ["Mind-blowing!", (U) => { U.spirala({ v: 0.7, c: ["#ff5a94", "#19c9c0"] }); U.explozie({ t: 640, c: ["#ff5a94", "#19c9c0", "#ffe34d"], m: 1.2 }); U.balon("stea", "roz", "umfla", "", "topeste", { d: 620, n: 24 }); U.zguduie(19, 640, 600); },
      (F) => { F.urca(20, 600, 0.3); F.bubuit(640, 1, 1100); F.nota(640, "sint", "A3+E4+A4+C5+G5", 800, 0.24); }, 0.68],
    ["Cutremur!", (U) => { U.zguduie(18, 0, 1500); U.crapaturi({ n: 16, m: 2, t: 120 }); U.crapaturi({ n: 10, m: 1.4, t: 520 }); U.balon("pata", "portocaliu", "clatina", "tremura", "cade"); U.fum(24, { t: 200 }); },
      (F) => { F.tunet(40, 0.9, 1400, 0.55); laFiecare([100, 260, 400, 520, 640], (t) => F.timpan(t, "C1", 0.6)); F.nota(760, "corn", "Eb3+Bb3", 220, 0.28); F.nota(1000, "alama", "F3+C4+F4+A4", 720, 0.17); F.timpan(1000, "F1", 0.9); }, 0.57],
    ["Uragan!", (U) => { U.spirala({ v: 1.8, c: ["#8fa3c4", "#fffdf3"] }); U.vant({ n: 46, v: 1.4 }); U.viteza({ n: 30, sens: -1, t: 200 }); U.balon("nor", "albastru", "vartej", "val"); U.foi(14, { t: 520 }); },
      (F) => { F.vant(0, 1850, 0.7, 300, 2400); F.vant(300, 1300, 0.4, 700, 3200); F.gong(740, 0.42); F.nota(790, "alama", "D4+A4+D5+F#5", 740, 0.15); F.timpan(790, "D2", 0.8); }, 0.66],
    ["Supernovă!", (U) => { U.cosmos({ v: 1.95 }); U.balon("stea", "galben", "zare", "", "topeste", { n: 26, d: 300 }); U.explozie({ t: 720, c: ["#fff", "#ffe34d", "#8fd0ff"], m: 1.3 }); U.raze({ t: 720, c: ["#fff", "#8fd0ff"] }); },
      (F) => { F.glis(20, 180, 1400, 690, 0.1, "sawtooth"); F.urca(80, 630, 0.22); F.bubuit(720, 0.9, 1000); F.nota(720, "sint", "E4+G4+B4+D5+E5", 900, 0.24); F.sclipici(780, 14, 0.09, 900); }, 0.7],
    ["Fulminant!", (U) => { U.balon("fulger", "galben", "palpaie", "tremura"); U.fulgere(9, { t: 140, pas: 60, gros: 6 }); U.blit("#fff27a", 0.5, 280, 150); U.fulgerase(24, { t: 200 }); U.zguduie(13, 150, 600); },
      (F) => { F.laser(70, 0.22, 3600, 120, 260); F.tunet(150, 0.6, 600, 1.5); laFiecare([["E3", 430, 190], ["G3", 650, 180], ["E3", 850, 820]], ([n, t, cat]) => { F.nota(t, "chitara", n, cat, 0.34); F.toba(t, 0.7); }); F.talger(850, 0.24); }, 0.72],
    // în engleză
    ["World class!", (U) => { U.raze({ n: 20, c: ["#2f9bff", "#3ccc5c", "#ffe34d", "#ff4b4b", "#fff"], v: 1.9, a: 0.55 }); U.balon("scut", "mov", "zare", "", "topeste", { aur: true }); U.obiect("cupa", { la: [0, -2.8], m: 112, t: 380, cadre: URCA }); U.orbite(9, { f: "punct", c: ["#2f9bff", "#3ccc5c", "#ffe34d", "#ff4b4b"], m: 11, v: 1.8, w: 3, t: 300 }); U.tunuri(70, 970); U.zguduie(9, 970, 400); },
      (F) => { F.nota(80, "coarde", "C3+G3+C4", 560, 0.2); F.timpan(80, "C2", 0.6); F.sir(420, "alama", "G4 C5 D5 E5 - G5", 110, 700, 0.18); F.nota(970, "coarde", "C4+E4+G4+C5", 880, 0.16); F.timpan(970, "C2", 0.85); F.talger(970, 0.22); F.aplauze(1000, 950, 0.3); }, 0.68],
    ["Phenomenal!", (U) => { U.umbra("#0b1f4a", 0.45, 1900); U.raze({ c: ["#3ccc5c", "#19c9c0", "#8b5cff", "#a6f5e6"], n: 16, v: 1.9, vr: 0.35, a: 0.5, r: 0.9 }); U.balon("unda", "turcoaz", "umfla", "plutesc", "topeste"); U.sclipiri(18, { t: 500, c: "#eefaff" }); U.zguduie(8, 760, 360); U.stele(22, { t: 760, c: ["#a6f5e6", "#fff", "#c3a6ff"], gr: -40 }); },
      (F) => { F.pad(40, "C4+G4+D5", 1300, 0.1); F.harpa(300, "C5", 14, 36, 0.14); F.nota(760, "voci", "C4+E4+G4+B4", 1000, 0.13); F.nota(760, "clopotel", "E6+B6", 900, 0.16); F.timpan(760, "C2", 0.6); F.toba(760, 0.7); F.talger(760, 0.2); F.sclipici(800, 12, 0.09, 900); }, 0.67],
  ],
  // ---------- 8 ----------
  [
    ["Legendar!", (U) => { U.reflectoare({ v: 2.05 }); U.raze({ c: ["#ffb800", "#fff1a6"], n: 22, v: 2, a: 0.55 }); U.balon("scut", "auriu", "cade", "", "topeste", { aur: true }); U.obiect("lauri", { la: [0, -2.6], m: 130, t: 420, cadre: URCA }); U.stele(30, { t: 320 }); U.zguduie(12, 300); },
      (F) => { F.timpan(300, "C2", 0.9); F.sir(300, "corn", "C3+G3+C4 - G3+D4 - C4+E4+G4", 190, 420, 0.3); F.timpan(680, "C2", 0.6); F.timpan(1110, "F1", 0.9); F.nota(1110, "corn", "F3+C4+F4+A4", 900, 0.26); F.nota(1110, "voci", "F4+A4+C5+F5", 900, 0.14); F.talger(1110, 0.22); }, 0.67],
    ["Cosmic!", (U) => { U.cosmos({ v: 2.05 }); U.balon("gol", "galben", "zare", "plutesc", "topeste", { aur: true }); U.orbite(9, { f: "punct", c: ["#ff9d1f", "#8fd0ff", "#ff5a94", "#a6f5e6"], m: 13, v: 1.9, w: 2.6 }); U.obiect("racheta", { la: [0, -2.9], m: 60, t: 200, cat: 1500, cadre: [{ transform: "translate(-700px,300px) rotate(60deg)", opacity: 1 }, { transform: "rotate(88deg)", opacity: 1, offset: 0.5 }, { transform: "translate(800px,-260px) rotate(58deg)", opacity: 1 }] }); },
      (F) => { F.sir(100, "sint", "C4 G4 C5 E5 G5 C6 E6 G6", 78, 300, 0.18); F.nota(760, "voci", "C4+G4+D5+E5", 1150, 0.15); F.nota(760, "bas", "C2", 1100, 0.3); F.sclipici(760, 18, 0.1, 1100); }, 0.49],
    ["Galactic!", (U) => { U.cosmos({ v: 2.05, c: ["#ff9fc2", "#c3a6ff", "#fff"] }); U.balon("hex", "noapte", "roteste"); U.obiect("planeta", { la: [-1, -2.3], m: 150, t: 240, cadre: RASARE }); U.arunca("linie", 26, { c: ["#3ccc5c", "#ff4b4b"], m: [5, 8], v: [1400, 2200], fr: 0, gr: 0, viata: [0.4, 0.7], t: 300 }); U.stele(20, { t: 720 }); },
      (F) => { laFiecare([210, 340, 470, 600], (t, i) => F.laser(t, 0.2, 3400 - i * 400, 200)); F.toba(740, 0.8); F.bubuit(740, 0.5, 700); F.nota(740, "sint", "D4+A4+D5+F#5+A5", 1000, 0.25); }, 0.78],
    ["Erupție!", (U) => { U.flacari({ v: 1.9 }); U.fum(30, { t: 200, c: ["#4b4470", "#8a7fb0"] }); U.balon("flacara", "rosu", "erupe"); U.obiect("vulcan", { la: [0, 2.8], m: 250, t: 0, cat: 260, cadre: INFLORESTE }); U.scantei(54, { t: 260, y: U.S.y + U.S.b * 1.3, u: [-2.1, -1.04], v: [700, 1500], gr: 1100, viata: [0.6, 1.2] }); U.zguduie(15, 0, 1300); },
      (F) => { F.tunet(20, 0.7, 600, 0.6); F.bubuit(290, 1, 1200); F.foc(300, 1600, 0.45); F.timpan(560, "E2", 0.8); F.nota(560, "alama", "E3+B3+E4+G4", 280, 0.18); F.timpan(900, "G1", 0.9); F.nota(900, "alama", "G3+D4+G4+B4+D5", 980, 0.18); }, 0.65],
    ["Aur olimpic!", (U) => { U.raze({ c: ["#ffe34d", "#fff"], v: 2 }); U.balon("panglica", "albastru", "desface", "sar", "topeste", { aur: true }); U.obiect("cupa", { la: [0, -2.9], m: 120, t: 300, cadre: URCA }); U.tunuri(80, 300); U.tunuri(50, 950); },
      (F) => { F.multime(220, 1850, 0.55); F.aplauze(300, 1800, 0.35); F.sir(220, "alama", "C4+E4 - C4+E4 E4+G4 - - G4+C5 - E5+G5+C6", 98, 880, 0.18); F.timpan(220, "C2", 0.7); F.timpan(1004, "C2", 0.9); F.talger(1004, 0.24); }, 0.73],
    ["Absolut genial!", (U) => { U.puncte({ c: "#8b5cff", t: 180 }); U.raze({ c: CURCUBEU, n: 18, v: 1.9, a: 0.7 }); U.balon("soare", "roz", "pocneste", "curcubeu"); U.artificii(4, { t: 260 }); },
      (F) => { F.sir(190, "alama", "C5+E5 . C5+E5 D5+F5 . E5+G5 . G5+C6", 96, 820, 0.17); F.sir(190, "bas", "C3 E3 G3 A3 Bb3 A3 G3 C3", 96, 640, 0.3); laFiecare([190, 382, 574], (t) => F.toba(t, 0.6)); laFiecare([286, 478, 670], (t) => F.ropot(t, 0.3)); F.talger(862, 0.28); F.toba(862, 0.8); }, 0.53],
    ["Triumfal!", (U) => { U.reflectoare({ v: 2.05 }); U.balon("panglica", "auriu", "desface", "val", "topeste", { aur: true }); U.obiect("lauri", { la: [0, -2.7], m: 130, t: 260, cadre: COBOARA }); U.tunuri(70, 260); U.ploaie("hartie", 44, { t: 500 }); },
      (F) => { F.sir(200, "alama", "G4 . G4 G4 C5+E5 - - E5+G5 - - G5+C6", 84, 860, 0.22); F.rapaiala(200, 330, 0.22); laFiecare([536, 788, 1040], (t) => { F.timpan(t, "C2", 0.8); F.talger(t, 0.16, 700); }); F.nota(1040, "corn", "C3+G3+C4+E4", 860, 0.22); }, 0.66],
    ["De neînvins!", (U) => { U.balon("scut", "albastru", "stampila"); laFiecare([200, 520, 840], (t) => { U.cerc(1, { t, c: "#8fd0ff", gros: 16 }); U.scantei(26, { t }); U.zguduie(9, t, 220); }); U.raze({ t: 840, c: ["#8fd0ff", "#fff"], v: 1.2 }); },
      (F) => { laFiecare([["E5+F5", 200], ["G5+G#5", 520], ["B5+C6", 840]], ([n, t]) => { F.nota(t, "clopotel", n, 520, 0.28); F.clic(t, 0.5, 5600); F.toba(t, 0.7); }); F.nota(840, "chitara", "C3", 1000, 0.32); F.nota(840, "alama", "C4+E4+G4+C5", 960, 0.14); F.talger(840, 0.22); }, 0.79],
    // în engleză
    ["Legendary!", (U) => { U.umbra("#1d0b4a", 0.55, 2000); U.raze({ c: ["#ff9d1f", "#ffb800", "#fff1a6"], n: 18, v: 2.1, a: 0.6 }); U.balon("stea", "portocaliu", "zare", "rotesc", "topeste", { aur: true, n: 20 }); U.orbite(10, { c: ["#ffb800", "#fff1a6"], v: 1.6, t: 500 }); U.artificii(3, { t: 900, pas: 240, c: ["#ffb800", "#ff9d1f", "#fff1a6"], tip: "salcie" }); U.zguduie(10, 900, 420); },
      (F) => { laFiecare([["D3+A3+D4", 100, 380, "D2"], ["C3+G3+C4", 520, 340, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "corn", n, cat, 0.26); F.timpan(t, jos, 0.7); }); F.timpan(900, "D2", 0.95); F.nota(900, "corn", "D3+A3+D4+F#4", 1000, 0.22); F.nota(900, "voci", "D4+F#4+A4+D5", 1000, 0.13); F.talger(900, 0.24); F.sclipici(940, 14, 0.09, 1000); }, 0.69],
    ["Grand slam!", (U) => { U.balon("romb", "rosu", "cade", "sar", "topeste"); U.zguduie(14, 300, 500); U.cerc(4, { t: 300, pas: 140, c: "#ff8a5c", gros: 14 }); U.fum(18, { t: 300, y: U.S.y + U.S.b }); U.tunuri(80, 560); U.ploaie("hartie", 40, { t: 900 }); },
      (F) => { F.glis(40, 700, 120, 260, 0.14); F.bubuit(300, 0.9, 900); F.timpan(300, "C2", 0.9); laFiecare([["C4+E4+G4", 560], ["E4+G4+C5", 700], ["G4+C5+E5", 840]], ([n, t]) => { F.nota(t, "alama", n, 120, 0.16); F.toba(t, 0.6); }); F.nota(1000, "alama", "C5+E5+G5+C6", 900, 0.15); F.timpan(1000, "C2", 0.95); F.talger(1000, 0.26); F.multime(1050, 1000, 0.45); }, 0.71],
  ],
  // ---------- 9 ----------
  [
    ["Istoric!", (U) => { U.umbra("#0c0626", 0.5, 2000); U.balon("zimti", "hartie", "vartej"); U.obiect("ziar", { la: [0.95, -2.2], m: 130, t: 560, cat: 520, cadre: [{ transform: "rotate(900deg) scale(0)", opacity: 1 }, { transform: "rotate(8deg) scale(1)", opacity: 1 }] }); U.blit("#fff", 0.55, 220, 800); U.blit("#fff", 0.45, 200, 1300); U.foi(26, { t: 780 }); U.tunuri(50, 1000); },
      (F) => { for (let i = 0; i < 9; i++) F.clic(60 + i * 62, 0.4, i % 3 ? 4200 : 3200); F.nota(640, "clopotel", "E7", 300, 0.22); F.sir(800, "alama", "C5+E5 C5+E5 C5+E5 F5+A5 - E5+G5+C6", 90, 880, 0.17); F.rapaiala(800, 420, 0.24); F.timpan(1250, "C2", 0.9); F.talger(1250, 0.24); }, 0.79],
    ["De poveste!", (U) => { U.umbra("#2a1470", 0.6, 2100); U.balon("carte", "hartie", "pagina", "scrie"); U.obiect("castel", { la: [0, -3], m: 150, t: 520, cadre: INFLORESTE }); U.orbite(14, { v: 2, c: ["#ffe34d", "#ff9fc2", "#fff"], t: 500 }); U.stele(36, { t: 620, gr: -40 }); U.sclipiri(20, { t: 500 }); },
      (F) => { F.sir(130, "clopotel", "G5 C6 E6 G6 - E6 C6 - D6 F6 A6 C7", 94, 900, 0.19); F.nota(130, "coarde", "C4+E4+G4", 700, 0.13); F.nota(880, "coarde", "F3+C4+F4+A4+C5", 1150, 0.19); F.harpa(900, "C4", 18, 30, 0.12); F.nota(1500, "clopot", "C5", 900, 0.16); }, 0.74],
    ["Premiul Nobel!", (U) => { U.reflectoare({ v: 2.15 }); U.raze({ c: AUR, n: 24, v: 2.1, a: 0.6 }); U.balon("scut", "auriu", "desface", "", "topeste", { aur: true }); U.obiect("medalie", { la: [0, -2.9], m: 128, t: 300, cadre: COBOARA }); U.tunuri(90, 420); U.sclipiri(18, { t: 500 }); },
      (F) => { F.rapaiala(0, 380, 0.3); laFiecare([["C4+E4+G4+C5", 400, 280, "C2"], ["F4+A4+C5+F5", 740, 280, "F1"], ["G4+C5+E5+G5+C6", 1080, 1050, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "coarde", n, cat, 0.16); F.nota(t, "alama", n, cat, 0.11); F.timpan(t, jos, 0.8); }); F.talger(400, 0.2); F.talger(1080, 0.28); F.aplauze(1000, 1150, 0.35); }, 0.76],
    ["Mitic!", (U) => { U.nori({ v: 2.1, ploua: false }); U.raze({ t: 700, c: ["#fff27a", "#fff"], v: 1.4 }); U.fulgere(7, { unde: "cer", t: 300, pas: 150, gros: 9 }); U.blit("#fff", 0.5, 240, 310); U.blit("#fff", 0.5, 240, 940); U.balon("scut", "noapte", "cade", "", "topeste", { aur: true }); U.zguduie(16, 300, 900); },
      (F) => { F.tunet(300, 1, 1700); laFiecare([["C4+G4+C5", 420, 460, "C2"], ["Ab3+Eb4+Ab4+C5", 940, 440, "Ab1"], ["C4+E4+G4+C5+E5", 1430, 820, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "voci", n, cat, 0.17); F.nota(t, "corn", n, cat, 0.16); F.timpan(t, jos, 0.9); }); F.talger(1430, 0.24); }, 0.72],
    ["Ovații!", (U) => { U.reflectoare({ v: 2.15 }); U.balon("panglica", "rosu", "pendul", "sar"); U.ploaie("inima", 26, { c: ["#ff5a94", "#ff4b4b"], t: 300 }); U.ploaie("hartie", 40, { t: 300 }); U.tunuri(60, 420); U.zguduie(4, 0, 1800); },
      (F) => { F.aplauze(20, 2200, 0.6); F.multime(260, 1950, 0.6); F.fluierat(520, 0.13); F.fluierat(1180, 0.13); F.sir(330, "alama", "C5+E5 . E5+G5 . G5+C6", 135, 1000, 0.18); F.timpan(870, "C2", 0.8); F.talger(870, 0.22); }, 0.76],
    ["Apoteoză!", (U) => { U.raze({ n: 24, c: CURCUBEU, v: 2.1, a: 0.65 }); U.raze({ n: 12, vr: -0.9, v: 2.1, a: 0.5 }); U.balon("soare", "auriu", "pulsuri", "", "topeste", { aur: true, n: 24 }); U.cerc(5, { t: 130, pas: 260 }); U.artificii(6, { t: 300, pas: 230 }); },
      (F) => { laFiecare([["C4+G4+C5", 130, 180, "C2"], ["F4+A4+D5", 390, 180, "F1"], ["G4+B4+F5", 700, 420, "G1"], ["E4+G4+C5+E5+G5+C6", 1190, 1000, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "alama", n, cat, 0.14); F.nota(t, "coarde", n, cat, 0.14); F.timpan(t, jos, 0.9); F.talger(t, t > 1000 ? 0.32 : 0.14, t > 1000 ? 1100 : 400); }); F.nota(1190, "voci", "C4+E4+G4+C5", 950, 0.14); F.bubuit(1450, 0.3, 500); }, 0.7],
    ["Record mondial!", (U) => { U.baterie(100); U.balon("hex", "verde", "umfla", "rotesc"); U.obiect("cupa", { la: [0, -2.9], m: 130, t: 380, cadre: COBOARA }); U.tunuri(110, 320); U.ploaie("stea", 30, { t: 600, c: ["#ffe34d", "#fff"] }); U.cerc(3, { t: 420, c: "#b9f56b" }); },
      (F) => { for (let i = 0; i < 10; i++) F.nota(90 + i * 55, "biti", 523 * 2 ** (i / 12), 50, 0.16); F.multime(420, 1750, 0.65); F.sir(660, "alama", "G4+C5 - C5+E5 - E5+G5 . G5+C6", 92, 1000, 0.18); F.timpan(660, "C2", 0.8); F.timpan(1212, "C2", 0.9); F.talger(1212, 0.28); F.fluierat(1000, 0.12); }, 0.75],
    ["Capodoperă!", (U) => { U.arunca("picatura", 60, { c: CURCUBEU, m: [7, 16], v: [300, 900], t: 180, viata: [0.9, 1.5] }); U.arunca("punct", 40, { c: CURCUBEU, m: [8, 22], v: [200, 760], gr: 200, fr: 2.4, t: 180, viata: [1, 1.9], peste: false }); U.balon("pata", "mov", "pocneste", "curcubeu"); U.obiect("tablou", { la: [0, -2.9], m: 132, t: 340, cadre: RASARE }); U.sclipiri(18, { t: 900 }); },
      (F) => { laFiecare([["F4+A4+C5+F5", 190, 290], ["G4+B4+D5+F5", 520, 290], ["E4+G4+C5+E5+G5", 860, 1200]], ([n, t, cat]) => F.nota(t, "coarde", n, cat, 0.2)); F.sir(190, "bas", "F2 - - - G2 - - - C2", 84, 900, 0.22); F.harpa(860, "C4", 20, 34, 0.14); F.sir(1200, "clopotel", "G5 C6 E6 G6", 110, 700, 0.14); F.timpan(860, "C2", 0.7); }, 0.57],
    // în engleză
    ["Masterpiece!", (U) => { U.raze({ c: ["#fff1a6", "#ffe9b8"], n: 22, v: 2.1, a: 0.5 }); U.balon("romb", "crem", "zare", "rotesc", "topeste"); U.orbite(12, { f: "nota", c: ["#1a1033", "#8b5cff", "#ff5a94"], m: 15, v: 2.1, t: 300 }); U.sclipiri(16, { t: 900 }); U.note(20, { t: 1500 }); U.tunuri(70, 1500); },
      (F) => { F.harpa(60, "C4", 16, 32, 0.14); laFiecare([["C4+E4+G4+C5", 600, 300, "C2"], ["F4+A4+C5+F5", 920, 300, "F1"], ["G4+B4+D5+G5", 1240, 260, "G1"], ["C4+E4+G4+C5+E5", 1520, 800, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "coarde", n, cat, 0.16); F.timpan(t, jos, 0.8); }); F.nota(1520, "voci", "C4+E4+G4+C5", 800, 0.13); F.talger(1520, 0.26); F.aplauze(1540, 700, 0.35); }, 0.71],
    ["Out of this world!", (U) => { U.cosmos({ v: 2.2, n: 110, c: ["#fff", "#a6f5e6", "#c3a6ff"] }); U.balon("nor", "noapte", "zbor", "plutesc", "sus", { t: "#a6f5e6" }); U.obiect("planeta", { la: [-1.1, -2.6], m: 120, t: 420, cadre: URCA }); U.orbite(8, { f: "punct", c: ["#a6f5e6", "#ff9fc2", "#ffe34d"], m: 10, v: 1.5, t: 700 }); U.stele(26, { t: 900, gr: -50 }); },
      (F) => { F.warp(0, 700, 0.14); F.theremin(450, 520, 880, 1100, 0.1); F.nota(700, "voci", "C4+E4+G4+B4", 1300, 0.13); F.nota(700, "bas", "C2", 1200, 0.26); F.timpan(700, "C2", 0.8); F.talger(700, 0.2); F.sclipici(760, 16, 0.09, 1200); }, 0.56],
  ],
  // ---------- 10: zece din zece, și atât ----------
  [
    ["Perfecțiune!", (U) => { U.cosmos({ v: 2.3 }); U.raze({ c: AUR, n: 26, v: 2.3, a: 0.6 }); U.balon("stea", "auriu", "pulsuri", "", "topeste", { aur: true, n: 28 }); U.artificii(7, { t: 420, pas: 220, m: 1.2 }); U.tunuri(110, 760); U.orbite(14, { t: 700, v: 1.6 }); U.zguduie(10, 720, 500); },
      (F) => { F.rapaiala(0, 700, 0.3); laFiecare([["C4+G4", 130, 180], ["D4+A4", 400, 200]], ([n, t, cat]) => F.nota(t, "corn", n, cat, 0.26)); laFiecare([["C4+E4+G4+C5+E5", 720, 420, "C2"], ["F4+A4+C5+F5", 1180, 340, "F1"], ["G4+C5+E5+G5+C6", 1560, 900, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "alama", n, cat, 0.14); F.nota(t, "coarde", n, cat, 0.13); F.nota(t, "voci", n.split("+").slice(0, 3).join("+"), cat, 0.13); F.timpan(t, jos, 1); F.talger(t, 0.26); }); F.aplauze(1500, 1000, 0.3); }, 0.78],
    ["Nota zece!", (U) => { U.raze({ c: CURCUBEU, n: 24, v: 2.3, a: 0.7 }); U.balon("tinta", "rosu", "stampila", "creste"); U.obiect("zece", { la: [0, -2.7], m: 130, t: 460, cat: 380, cadre: [{ transform: "scale(4) rotate(-30deg)", opacity: 0 }, { transform: "scale(.88) rotate(-9deg)", opacity: 1, offset: 0.6 }, { transform: "rotate(-9deg)", opacity: 1 }] }); U.tunuri(120, 680); U.ploaie("stea", 40, { t: 700, c: ["#ffe34d", "#fff"] }); U.puncte({ c: "#ff5a94", t: 690 }); U.zguduie(12, 190, 260); U.zguduie(14, 690, 420); },
      (F) => { F.toba(190, 0.9); F.nota(190, "alama", "G4+B4+D5", 360, 0.18); F.toba(690, 1); F.bubuit(690, 0.5, 600); F.sir(690, "clopot", "C5 E5 G5 C6", 120, 1100, 0.24); F.sir(690, "alama", "C4+E4+G4 - C4+E4+G4 E4+G4+C5 - G4+C5+E5+G5", 118, 1050, 0.18); F.timpan(690, "C2", 0.9); F.timpan(1280, "C2", 1); F.talger(1280, 0.3); F.multime(1000, 1400, 0.5); }, 0.8],
    ["Big Bang!", (U) => { U.bezna(1400); U.arunca("punct", 1, { c: "#fff", m: [7, 7], v: [0, 0], gr: 0, imp: 0, viata: [0.62, 0.62], t: 60 }); U.explozie({ t: 700, m: 1.7, c: ["#fff", "#ffe34d", "#ff5a94"] }); U.cosmos({ t: 700, v: 1.6, n: 160 }); U.balon("stea", "noapte", "zare", "", "topeste", { d: 620, n: 26 }); U.orbite(12, { f: "punct", c: ["#ff9d1f", "#8fd0ff", "#a6f5e6"], m: 14, t: 900, w: 2.4 }); U.zguduie(22, 700, 800); },
      (F) => { F.nota(60, "clopotel", "C7", 500, 0.1); F.urca(260, 420, 0.3); F.bubuit(700, 1, 1500); F.gong(700, 0.5, 65); F.nota(700, "sint", "C3+G3+C4+G4+D5+E5", 1500, 0.26); F.nota(1080, "voci", "C4+G4+E5", 1250, 0.18); F.sclipici(900, 20, 0.1, 1400); }, 0.79],
    ["Nemaipomenit!", (U) => { U.raze({ c: ["#ff9fc2", "#ffe34d", "#a6f5e6"], n: 21, v: 2.3 }); U.balon("nor", "roz", "pendul", "curcubeu"); U.ploaie("hartie", 70, { t: 200 }); U.artificii(5, { t: 500, pas: 260 }); U.tunuri(90, 900); U.inimi(20, { t: 900 }); },
      (F) => { // carnaval
        F.sir(120, "alama", "G4+C5 . E5 G4+C5 . E5 G5 . F5+A5 G5 . E5 . C5+E5+G5", 96, 900, 0.18); F.sir(120, "bas", "C3 . G2 . C3 . G2 . F2 . G2 . C3 C3", 96, 800, 0.3); for (let i = 0; i < 14; i++) F.clic(120 + i * 96, i % 2 ? 0.22 : 0.4, 5200); laFiecare([120, 504, 888, 1368], (t) => F.toba(t, 0.7)); laFiecare([312, 696, 1080], (t) => F.ropot(t, 0.34)); F.talger(1368, 0.3); F.fluierat(700, 0.12); F.multime(1250, 1150, 0.5); }, 0.62],
    ["Zece din zece!", (U) => { U.baterie(120); U.balon("hex", "turcoaz", "desface", "blocuri", "topeste", { aur: true }); U.monede(60, { t: 900 }); U.ploaie("moneda", 40, { t: 700, m: [10, 17] }); U.artificii(5, { t: 1150, pas: 170 }); U.cerc(4, { t: 1230, pas: 120 }); U.zguduie(12, 1230, 420); },
      (F) => { ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5"].forEach((n, i) => { F.nota(220 + i * 100, "xilofon", n, 120, 0.4); F.toba(220 + i * 100, 0.3 + i * 0.05); }); F.nota(1230, "alama", "C4+E4+G4+C5+E5+G5", 1000, 0.15); F.timpan(1230, "C2", 1); F.talger(1230, 0.32); F.monede(1230, 26, 0.12, 1000); F.multime(1230, 1150, 0.45); }, 0.85],
    ["Coroana e a ta!", (U) => { U.umbra("#1d0b4a", 0.6, 2300); U.raze({ c: AUR, n: 24, v: 2.3 }); U.balon("panglica", "mov", "desface", "", "topeste", { aur: true }); U.obiect("coroana", { la: [0, -2.8], m: 170, t: 620, cadre: COBOARA, cat: 520 }); U.sclipiri(26, { t: 900, v: 1.4, c: "#fff6c2" }); U.tunuri(120, 1000); U.ploaie("stea", 26, { t: 1000, c: AUR }); },
      (F) => { F.sir(140, "alama", "G4 - G4 G4 C5 - - G4 C5+E5", 92, 340, 0.22); F.rapaiala(140, 700, 0.24); laFiecare([["F4+A4+C5+F5", 1010, 300, "F1"], ["E4+G4+C5+E5+G5+C6", 1380, 1050, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "alama", n, cat, 0.15); F.nota(t, "coarde", n, cat, 0.13); F.timpan(t, jos, 1); F.talger(t, 0.26); }); F.nota(1380, "voci", "C4+E4+G4+C5", 1000, 0.15); F.sclipici(1000, 14, 0.09, 900); }, 0.75],
    ["Nemurire!", (U) => { U.reflectoare({ v: 2.3 }); U.flacari({ v: 2, c: ["#ffb800", "#ffe34d", "#fff1a6"] }); U.balon("scut", "noapte", "erupe", "", "topeste", { aur: true }); U.obiect("lauri", { la: [0, -2.9], m: 170, t: 400, cadre: COBOARA }); U.raze({ t: 600, c: AUR, n: 20, v: 1.7, a: 0.6 }); U.stele(44, { t: 640 }); U.artificii(5, { t: 900, pas: 220 }); U.zguduie(12, 560, 400); },
      (F) => { laFiecare([["C4+E4+G4", 200, 320, "C2"], ["D4+G4+B4", 560, 320, "G1"], ["E4+A4+C5", 920, 320, "A1"], ["F4+A4+C5+F5", 1280, 260, "F1"], ["E4+G4+C5+G5", 1590, 880, "C2"]], ([n, t, cat, jos]) => { F.nota(t, "voci", n, cat, 0.2); F.nota(t, "corn", n, cat, 0.17); F.timpan(t, jos, 0.9); }); F.nota(1590, "alama", "C5+E5+G5+C6", 860, 0.14); F.talger(1590, 0.32); F.gong(1590, 0.3); }, 0.73],
    // în engleză
    ["Flawless!", (U) => { U.raze({ c: ["#fff", "#bfeaff", "#eefaff"], n: 24, v: 2.3, a: 0.6 }); U.balon("romb", "noapte", "roteste", "", "topeste", { t: "#eefaff" }); U.obiect("diamant", { la: [0, -2.9], m: 140, t: 560, cadre: COBOARA }); U.sclipiri(30, { t: 700, v: 1.8 }); U.zguduie(10, 860, 400); U.artificii(5, { t: 1000, pas: 200, c: ["#bfeaff", "#fff", "#8fd0ff"], tip: "stea" }); U.tunuri(100, 1250); },
      (F) => { F.sclipici(100, 18, 0.1, 800); F.sir(140, "clopotel", "E5 B5 E6 G#6 B6", 80, 600, 0.16); F.nota(860, "coarde", "E4+G#4+B4+E5", 1200, 0.15); F.nota(860, "alama", "E4+G#4+B4+E5+G#5", 1100, 0.13); F.nota(860, "voci", "E4+G#4+B4", 1100, 0.13); F.timpan(860, "E2", 1); F.talger(860, 0.3); F.sclipici(1300, 16, 0.09, 900); }, 0.85],
    ["Perfect ten!", (U) => { U.raze({ c: CURCUBEU, n: 20, v: 2.3, a: 0.55 }); U.balon("panglica", "roz", "arc", "val", "topeste"); U.zguduie(10, 560, 400); U.scris("10.00", { la: [0, -2.75], m: 50, t: 700, cat: 360, cadre: [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1, offset: 0.6 }, { transform: "scale(1)", opacity: 1 }] }); U.cerc(3, { t: 700, pas: 150 }); U.tunuri(110, 900); U.ploaie("stea", 30, { t: 1000, c: AUR }); U.artificii(5, { t: 1100, pas: 200 }); },
      (F) => { F.rapaiala(40, 500, 0.28); F.toba(560, 0.8); F.timpan(560, "C2", 0.8); F.nota(700, "clopotel", "C6+E6+G6", 900, 0.2); F.sir(820, "alama", "G4+C5+E5 - G4+C5+E5 A4+D5+F5 - B4+D5+G5 - C5+E5+G5+C6", 100, 900, 0.16); F.aplauze(900, 1400, 0.45); F.multime(950, 1300, 0.45); F.timpan(1520, "C2", 1); F.talger(1520, 0.3); }, 0.81],
    ["Victory!", (U) => { U.raze({ c: AUR, n: 22, v: 2.3, a: 0.6 }); U.balon("zimti", "auriu", "stampila", "sar", "topeste", { aur: true }); U.zguduie(12, 165, 300); U.obiect("steag", { la: [-1.3, -1.7], m: 100, t: 260, cadre: RASARE }); U.obiect("steag", { la: [1.3, -1.7], m: 100, t: 380, cadre: [{ transform: "scaleX(-1) scale(0) rotate(90deg)", opacity: 0 }, { transform: "scaleX(-1) scale(1.35) rotate(-14deg)", opacity: 1, offset: 0.6 }, { transform: "scaleX(-1) scale(1) rotate(-5deg)", opacity: 1 }] }); U.tunuri(120, 500); U.artificii(6, { t: 800, pas: 210 }); U.ploaie("hartie", 50, { t: 900 }); },
      (F) => { F.rapaiala(150, 240, 0.2); F.sir(150, "alama", "G4 G4 G4 C5+E5 - - D5+F5 - E5+G5 - - C5+E5+G5+C6", 80, 900, 0.18); laFiecare([390, 630, 790], (t) => F.toba(t, 0.7)); F.timpan(1030, "C2", 1); F.talger(1030, 0.3); F.multime(1050, 1300, 0.5); }, 0.8],
  ],
];

/* O întrebare specială nimerită: aurul, comorile. */
export const SPECIALE = [
  ["Jackpot!", (U) => { U.raze({ c: AUR, n: 20, v: 1.9 }); U.balon("stea", "auriu", "umfla", "rotesc", "topeste", { aur: true, n: 22 }); U.monede(60, { t: 420 }); U.ploaie("moneda", 30, { t: 600, m: [10, 17] }); U.zguduie(8, 420, 600); },
    (F) => { laFiecare([60, 180, 300], (t) => F.lemn(t, 760, 0.5)); F.alarma(420, 620, 0.26); F.sir(420, "biti", "C5 E5 G5 C6 E5 G5 C6 E6 G5 C6 E6 G6", 66, 500, 0.26); F.monede(460, 34, 0.16, 1300); F.toba(420, 0.8); F.talger(420, 0.22); }, 0.87],
  ["Comoară!", (U) => { U.balon("panglica", "portocaliu", "desface", "", "topeste", { aur: true }); U.obiect("cufar", { la: [0, -2.9], m: 140, cadre: URCA }); U.monede(54, { t: 460, y: U.S.y - U.S.b * 2.6, imp: 0.2 }); U.raze({ t: 440, c: AUR, v: 1.5 }); U.sclipiri(18, { t: 500 }); },
    (F) => { F.coarda(60, 70, 320, 0.26); F.harpa(420, "C5", 16, 30, 0.2); F.monede(460, 26, 0.16, 1000); F.nota(900, "alama", "F4+A4+C5+F5", 240, 0.16); F.nota(1180, "alama", "G4+C5+E5+G5", 700, 0.16); F.timpan(1180, "C2", 0.7); }, 0.69],
  ["Aur curat!", (U) => { U.umbra("#1d0b4a", 0.5, 1800); U.balon("hex", "auriu", "cade", "val", "topeste", { aur: true }); U.ploaie("moneda", 64, { t: 200, m: [9, 18] }); U.sclipiri(24, { t: 400 }); U.zguduie(9, 300); },
    (F) => { F.toba(300, 0.8); F.nota(300, "clopot", "C5", 1300, 0.28); F.nota(520, "clopot", "E5", 1200, 0.24); F.nota(740, "clopot", "G5", 1200, 0.24); F.nota(960, "clopot", "C6", 1200, 0.22); F.monede(340, 30, 0.14, 1300); }, 0.9],
  ["Bingo!", (U) => { U.balon("tinta", "roz", "rostogol", "sar"); U.arunca("punct", 46, { m: [9, 16], t: 480, v: [300, 900], gr: 1100, viata: [1, 1.7] }); U.cerc(3, { t: 500, c: "#ff9fc2" }); U.confetti(50, { t: 560 }); },
    (F) => { for (let i = 0; i < 9; i++) F.lemn(60 + i * 48, 900 + (i % 3) * 260, 0.4); F.alarma(520, 420, 0.26); F.sir(520, "xilofon", "C5 E5 G5 C6 G5 C6 E6 G6", 78, 400, 0.4); F.toba(520, 0.7); F.ropot(676, 0.3); F.toba(832, 0.7); F.ropot(988, 0.34); F.talger(1066, 0.2); }, 0.85],
  ["Diamant!", (U) => { U.umbra("#0b1f4a", 0.6, 1800); U.raze({ c: ["#bfeaff", "#fff"], n: 20, v: 1.9 }); U.balon("romb", "gheata", "zare"); U.obiect("diamant", { la: [0, -2.8], m: 120, t: 380, cadre: RASARE }); U.sclipiri(30, { v: 1.6, t: 300 }); U.arunca("stea", 24, { c: ["#bfeaff", "#fff"], m: [6, 13], t: 460, gr: 200 }); },
    (F) => { F.sclipici(160, 26, 0.12, 1300); F.nota(380, "clopotel", "E5+B5+E6", 1200, 0.24); F.nota(380, "voci", "E4+G#4+B4", 1000, 0.13); F.sir(700, "harpa", "E5 G#5 B5 E6 G#6 B6", 70, 800, 0.2); }, 0.76],
  ["Bonus!", (U) => { U.puncte({ c: "#3ccc5c", t: 100 }); U.balon("hex", "verde", "sare", "blocuri", "sus"); U.arunca("stea", 30, { c: ["#ffe34d", "#b9f56b", "#fff"], t: 640 }); U.monede(20, { t: 640 }); U.cerc(3, { t: 640, c: "#b9f56b" }); },
    (F) => { laFiecare([220, 298, 376, 454, 532, 610], (t) => F.moneda(t, 0.16)); F.sir(690, "biti", "G5 C6 E6 G6 C7 . G6 C7", 72, 560, 0.28); F.sir(690, "biti", "C4 G4 C5 E5 G5 . E5 G5", 72, 560, 0.2); F.toba(690, 0.6); }, 0.82],
  ["Minte de aur!", (U) => { U.umbra("#0c0626", 0.55, 1900); U.balon("soare", "auriu", "pulsuri", "", "topeste", { aur: true }); U.obiect("bec", { la: [0, -3], m: 116, t: 100, cadre: COBOARA }); U.fulgere(6, { t: 700, c: "#ffe34d" }); U.raze({ t: 700, c: AUR, v: 1.3 }); U.monede(26, { t: 720 }); },
    (F) => { F.sir(120, "harpa", "C4 E4 G4 C5 E5 G5 C6", 80, 300, 0.22); F.clic(690, 0.5); F.nota(700, "voci", "F4+A4+C5+F5", 520, 0.15); F.nota(1240, "voci", "G4+C5+E5+G5", 780, 0.16); F.nota(700, "clopotel", "C6+F6", 900, 0.22); F.nota(1240, "clopotel", "E6+G6+C7", 900, 0.2); F.monede(720, 18, 0.13, 900); F.timpan(1240, "C2", 0.7); }, 0.73],
  ["Sclipitor!", (U) => { U.balon("stea", "galben", "roteste", "curcubeu", "mic", { n: 20 }); U.sclipiri(34, { v: 1.7 }); U.orbite(16, { v: 1.7, c: ["#ffe34d", "#fff", "#ff9fc2"], t: 300 }); U.stele(40, { t: 620 }); },
    (F) => { F.harpa(60, "C5", 20, 28, 0.18); F.sclipici(300, 22, 0.12, 1200); F.nota(660, "coarde", "C4+E4+G4+C5", 900, 0.18); F.nota(660, "clopotel", "G6+C7", 900, 0.2); }, 0.63],
  // în engleză
  ["Pure gold!", (U) => { U.raze({ c: AUR, n: 24, v: 1.9, a: 0.65 }); U.balon("gol", "auriu", "umfla", "creste", "topeste", { aur: true }); U.cerc(2, { t: 400, c: "#ffe34d" }); U.sclipiri(28, { t: 300, v: 1.7, c: "#fff6c2" }); U.ploaie("stea", 30, { t: 500, c: AUR, m: [7, 13] }); },
    (F) => { F.harpa(100, "C5", 18, 30, 0.16, [0, 4, 7]); F.nota(700, "clopotel", "C6+E6+G6+C7", 1100, 0.15); F.nota(700, "coarde", "C4+E4+G4+C5", 1100, 0.15); F.timpan(700, "C2", 0.7); F.monede(720, 16, 0.12, 900); }, 0.74],
  ["Treasure!", (U) => { const x = U.S.x, y = U.S.y - U.S.b * 2.8; U.balon("romb", "turcoaz", "sare", "sar", "topeste", { aur: true }); U.obiect("cufar", { la: [0, -2.8], m: 120, cadre: COBOARA }); U.zguduie(7, 300, 260); U.aici(x, y, 40, 30).raze({ c: AUR, n: 14, r: 0.5, v: 1.3, t: 460 }); U.aici(x, y, 40, 20).monede(34, { t: 480, imp: 0.3 }); U.sclipiri(16, { t: 600 }); },
    (F) => { F.glis(20, 600, 200, 260, 0.1); F.lemn(294, 220, 0.5); F.toba(294, 0.7); F.glis(400, 300, 900, 280, 0.1, "triangle"); F.monede(480, 24, 0.13, 900); F.harpa(700, "C5", 14, 34, 0.18); F.nota(1100, "alama", "C4+E4+G4+C5", 700, 0.15); F.timpan(1100, "C2", 0.7); }, 0.73],
  ["Gold star!", (U) => { U.umbra("#12073a", 0.5, 1900); U.raze({ c: AUR, n: 20, v: 1.9 }); U.balon("stea", "noapte", "stampila", "val", "topeste", { aur: true, n: 18 }); U.obiect("medalie", { la: [0, -2.9], m: 110, t: 350, cadre: RASARE }); U.stele(30, { t: 520, c: ["#ffe34d", "#ffb800", "#fff"] }); U.orbite(10, { f: "stea", c: ["#ffe34d", "#fff1a6"], t: 600 }); },
    (F) => { F.sir(80, "clopotel", "C6 G6 E6 C7", 90, 500, 0.16); F.nota(560, "harpa", "C4+E4+G4+C5", 600, 0.18); F.nota(760, "alama", "C4+E4+G4+C5", 900, 0.14); F.timpan(760, "C2", 0.7); F.talger(760, 0.2); F.sclipici(780, 14, 0.09, 1000); }, 0.8],
];

/* Un răspuns greșit: scurt și blând. */
export const GRESITE = [
  ["Of!", (U) => { U.balon("nor", "gri", "bland", "", "cade"); U.fum(5); },
    (F) => { F.glis(40, 260, 92, 400, 0.34, "triangle"); F.nota(60, "bas", "C2", 260, 0.2); }, 0.39],
  ["Ups!", (U) => { U.balon("bula", "roz", "poticneste", "stricate", "cade"); },
    (F) => { F.glis(40, 900, 300, 330, 0.24); F.boing(400, 0.3, 110, 420); }, 1.33],
  ["Oops!", (U) => { U.balon("nor", "galben", "poticneste", "stricate", "cade"); U.obiect("banana", { la: [0.9, 1.1], m: 74, cadre: RASARE, cat: 260 }); U.stele(5, { t: 420, v: [120, 260] }); },
    (F) => { F.glis(60, 420, 1300, 220, 0.2); F.glis(290, 1300, 180, 320, 0.22); F.timpan(600, "G1", 0.5); }, 0.56],
  ["Hopa!", (U) => { U.balon("nor", "albastru", "clatina", "", "cade"); },
    (F) => { laFiecare([60, 210, 360], (t, i) => F.glis(t, 520 - i * 110, 330 - i * 70, 130, 0.3, "triangle")); }, 1.42],
  ["Vai!", (U) => { U.balon("bula", "ploaie", "clatina", "curg", "cade"); },
    (F) => { F.sir(60, "xilofon", "E5 . C5 . A4", 100, 300, 0.36); }, 0.77],
  ["Aproape!", (U) => { U.balon("tinta", "albastru", "pocneste", "", "cade"); U.obiect("sageata", { la: [-1.5, 0.9], m: 110, t: 160, cadre: INTEAPA }); },
    (F) => { F.fasait(170, 3000, 700, 250, 0.2); F.lemn(440, 300, 0.5); F.sir(560, "alama", "F4 E4", 170, 360, 0.16); }, 1.26],
  ["Pleosc!", (U) => { U.balon("pata", "ploaie", "umfla", "curg", "topeste"); U.stropi(22, { t: 160, c: ["#8fa3c4", "#8fd0ff", "#fff"] }); },
    (F) => { F.fasait(150, 900, 3600, 300, 0.4, 0.6); F.stropi(260, 9, 0.2); }, 1.39],
  ["Bâldâbâc!", (U) => { U.balon("unda", "ploaie", "cade", "plutesc", "cade"); U.stropi(26, { t: 300, u: [-2.6, -0.5], c: ["#8fd0ff", "#fff"] }); },
    (F) => { F.glis(40, 900, 200, 260, 0.2); F.fasait(300, 500, 3000, 420, 0.42, 0.6); F.stropi(520, 8, 0.2); }, 1.54],
  ["Zdup!", (U) => { U.balon("hex", "gri", "cade", "stricate", "cade"); U.fum(8, { t: 300 }); U.zguduie(4, 300, 220); },
    (F) => { F.glis(40, 700, 120, 250, 0.2); F.timpan(300, "E1", 0.8); F.lemn(300, 160, 0.5); F.lemn(460, 200, 0.3); }, 0.46],
  ["Fâs!", (U) => { U.balon("nor", "roz", "umfla", "", "dezumfla"); },
    (F) => { F.poc(100, 0.3); const n = [0, 1, 2, 3, 4, 5]; n.forEach((i) => F.glis(560 + i * 100, 700 - i * 80, 520 - i * 70, 90, 0.2, "sawtooth")); F.fasait(560, 3200, 900, 640, 0.2); }, 1.82],
  ["Aoleu!", (U) => { U.balon("stea", "portocaliu", "clatina", "tremura", "cade", { n: 12 }); U.intrebari(4, { t: 120 }); },
    (F) => { F.vocal(60, 230, 420, 0.3); F.glis(480, 420, 160, 320, 0.26, "triangle"); }, 1.12],
  ["Ghinion!", (U) => { U.balon("bula", "gri", "bland", "curg", "cade"); U.obiect("norisor", { la: [0, -2.6], m: 92, cadre: COBOARA }); U.arunca("picatura", 16, { c: "#2f9bff", m: [3, 5], y: U.S.y - U.S.b * 1.3, u: [1.3, 1.8], v: [120, 260], gr: 700, t: 380, imp: 0.8 }); },
    (F) => { laFiecare([["Bb3", 80, 200], ["A3", 320, 200], ["Ab3", 560, 200], ["G3", 800, 420]], ([n, t, cat]) => F.nota(t, "alama", n, cat, 0.18)); }, 1.04],
  ["Hait!", (U) => { U.balon("zimti", "rosu", "pocneste", "", "cade"); U.linii({ n: 22, t: 60, v: 0.4 }); },
    (F) => { F.nota(60, "coarde", "C4+Db4+Gb4", 160, 0.2); F.timpan(60, "C2", 0.5); F.glis(300, 400, 170, 340, 0.24, "triangle"); }, 0.53],
  ["Nu chiar!", (U) => { U.balon("bula", "albastru", "clatina", "", "topeste"); },
    (F) => { F.sir(60, "ciupit", "E4 . Eb4 . D4", 95, 320, 0.28); F.nota(440, "bas", "G2", 240, 0.2); }, 0.43],
  // în engleză
  ["So close!", (U) => { U.balon("hex", "turcoaz", "umfla", "", "topeste"); U.arunca("stea", 5, { c: ["#ffe34d", "#fff"], m: [5, 8], u: [-1.9, -1.25], v: [300, 420], gr: 1000, fr: 0.6, viata: [0.8, 1.1], t: 120 }); },
    (F) => { F.sir(60, "xilofon", "C5 E5 G5 B5", 85, 360, 0.3); F.glis(480, 494, 415, 280, 0.12, "triangle"); }, 0.65],
  ["Not quite!", (U) => { U.balon("nor", "mov", "pocneste", "stricate", "topeste"); U.fum(4, { t: 320, c: ["#e8e4f0", "#c3a6ff"] }); },
    (F) => { F.sir(60, "harpa", "A4 G#4", 160, 420, 0.24); F.nota(380, "bas", "E2", 260, 0.18); }, 0.46],
  ["Whoops!", (U) => { U.balon("stea", "crem", "rostogol", "stricate", "topeste", { n: 11 }); U.stele(4, { t: 600, c: ["#fff", "#ffe34d"], v: [100, 200], gr: 200 }); },
    (F) => { F.fasait(40, 3000, 900, 300, 0.12); F.glis(320, 900, 300, 260, 0.16, "triangle"); F.lemn(580, 260, 0.45); F.nota(640, "xilofon", "C5", 160, 0.18); }, 1.49],
  ["Uh-oh!", (U) => { U.balon("pata", "gri", "clatina", "plutesc", "cade"); U.stropi(6, { c: ["#8fd0ff", "#fff"], m: [3, 5], u: [-2.5, -0.65], v: [140, 280], gr: 700, t: 250 }); },
    (F) => { F.nota(60, "fluier", "G5", 170, 0.12); F.nota(270, "fluier", "E5", 420, 0.12); }, 0.99],
  ["Next time!", (U) => { U.balon("unda", "albastru", "bland", "val", "sus"); U.sclipiri(4, { t: 520 }); },
    (F) => { F.nota(60, "ciupit", "A4", 200, 0.22); F.nota(260, "ciupit", "G4", 200, 0.22); F.nota(460, "harpa", "C5+E5", 520, 0.15); }, 1.11],
];

/* A trecut timpul. */
export const EXPIRATE = [
  ["Drrr!", (U) => { U.balon("stea", "rosu", "clatina", "tremura", "topeste", { n: 14 }); U.obiect("ceas", { la: [0, -2.9], m: 84, cat: 1000, cadre: Array.from({ length: 14 }, (_, i) => ({ transform: `rotate(${i % 2 ? 14 : -14}deg)`, opacity: 1 })) }); },
    (F) => F.alarma(40, 760, 0.34), 1.17],
  ["Tic-tac!", (U) => { U.balon("bula", "gri", "clatina", "sar", "cade"); },
    (F) => { laFiecare([40, 260, 480], (t, i) => F.tic(t, i % 2 ? 1300 : 1800, 0.5)); F.nota(720, "clopot", "A4", 700, 0.22); }, 1.06],
  ["Gata timpul!", (U) => { U.balon("panglica", "portocaliu", "desface", "", "cade"); U.obiect("fluier", { la: [-1, -2], m: 80, cadre: RASARE, cat: 260 }); },
    (F) => { F.arbitru(60, 180, 0.2); F.arbitru(300, 520, 0.2); }, 0.35],
  ["Fâsss!", (U) => { U.balon("nor", "gri", "bland", "plutesc", "topeste"); U.fum(16, { c: ["#cfc9dd", "#fffdf3"], peste: true, gr: -160 }); },
    (F) => { F.fasait(30, 6200, 1400, 820, 0.3, 0.7); F.nota(620, "bas", "C2", 240, 0.2); }, 0.51],
  // în engleză
  ["Time's up!", (U) => { U.balon("zimti", "galben", "clatina", "", "cade"); U.arunca("punct", 22, { c: ["#ffd23f", "#ffe9b8", "#c98a4b"], m: [2, 3.5], u: [1.35, 1.8], v: [50, 150], gr: 520, fr: 0.8, imp: 0.6, viata: [0.8, 1.2], t: 120 }); },
    (F) => { F.cuc(60, 0.16, 1); F.nota(640, "bas", "C2", 240, 0.16); }, 0.63],
  ["Out of time!", (U) => { U.balon("tinta", "gri", "roteste", "", "topeste"); U.fum(6, { t: 520, c: ["#cfc9dd", "#fffdf3"] }); },
    (F) => { laFiecare([40, 180, 360, 600], (t, i) => F.tic(t, 1700 - i * 160, 0.55 - i * 0.06)); F.nota(760, "harpa", "C4+G4", 500, 0.3); }, 1.34],
];

/* O întrebare specială greșită: nu se pierde nimic. */
/* Înaintea unei întrebări speciale. */
export const ANUNTURI = [
  ["Întrebare specială!", (U) => { U.reflectoare({ v: 1.45 }); U.balon("panglica", "auriu", "desface", "", "sus", { aur: true }); U.stele(22, { t: 260 }); U.sclipiri(10, { t: 420 }); },
    (F) => { F.rapaiala(0, 330, 0.34); F.nota(340, "alama", "G4+C5+E5", 150, 0.16); F.nota(520, "alama", "G4+C5+E5+G5", 620, 0.17); F.timpan(340, "G2", 0.6); F.timpan(520, "C2", 0.7); F.talger(520, 0.2); }, 0.61],
  ["Specială, cu bonus!", (U) => { U.umbra("#0c0626", 0.6, 1450); U.balon("scut", "noapte", "cade", "", "mic", { aur: true }); U.obiect("cufar", { la: [0, -2.7], m: 112, t: 260, cadre: RASARE }); U.monede(20, { t: 460, y: U.S.y - U.S.b * 2.4, imp: 0.2 }); U.zguduie(6, 290); },
    (F) => { F.gong(290, 0.34, 130); F.harpa(420, "C5", 12, 34, 0.2); F.monede(520, 12, 0.13, 560); F.nota(860, "clopotel", "E6+G6+C7", 600, 0.2); }, 0.63],
  ["Atenție: specială!", (U) => { U.umbra("#12073a", 0.62, 1450); U.raze({ c: ["#8b5cff", "#ffe34d"], n: 16, v: 1.4 }); U.balon("stea", "mov", "stampila", "val", "topeste", { t: "#fff1a6", n: 20 }); U.fulgere(4, { t: 320, c: "#ffe34d" }); U.zguduie(7, 170); },
    (F) => { F.arbitru(0, 150, 0.14); F.toba(170, 0.7); F.sir(250, "biti", "C5 E5 G5 C6", 62, 420, 0.24); F.nota(600, "alama", "F4+A4+C5+F5", 160, 0.15); F.nota(790, "alama", "G4+B4+D5+G5", 500, 0.16); F.ropot(600, 0.3); F.talger(790, 0.18); }, 0.83],
  // în engleză
  ["Bonus question!", (U) => { U.raze({ c: ["#c3a6ff", "#fff1a6"], n: 12, v: 1.4, r: 0.7, a: 0.6 }); U.balon("romb", "mov", "zare", "rotesc", "mic", { t: "#fff1a6" }); U.intrebari(10, { c: ["#ffe34d", "#fff1a6", "#fff"], m: [12, 20], imp: 0.95, peste: false, t: 360 }); U.stele(14, { t: 380 }); },
    (F) => { F.harpa(60, "C5", 12, 32, 0.18); F.nota(460, "clopotel", "E6+A6", 500, 0.2); F.timpan(460, "A1", 0.5); F.nota(700, "clopotel", "D6+G6+B6", 700, 0.18); F.nota(700, "coarde", "G3+B3+D4", 700, 0.14); F.timpan(700, "G1", 0.6); }, 0.65],
  ["Get ready!", (U) => { U.balon("bula", "noapte", "umfla", "sar", "sus"); laFiecare([150, 450, 750], (t, i) => U.cerc(1, { t, c: ["#c3a6ff", "#ffe34d", "#fff"][i], gros: 10 })); U.stele(16, { t: 750 }); U.zguduie(5, 750, 260); },
    (F) => { F.nota(150, "biti", "E5", 120, 0.24); F.nota(450, "biti", "E5", 120, 0.24); F.nota(750, "biti", "E6", 320, 0.24); F.toba(750, 0.6); F.nota(750, "alama", "C5+E5+G5", 500, 0.14); F.talger(750, 0.16); }, 0.84],
];
export const SPECIALE_GRESITE = [
  ["Nicio pagubă!", (U) => { U.balon("scut", "albastru", "stampila", "", "topeste"); U.cerc(1, { t: 160, c: "#8fd0ff" }); },
    (F) => { F.nota(170, "clopotel", "E5+A5", 600, 0.22); F.toba(170, 0.4); F.sir(420, "ciupit", "E4 G4", 110, 260, 0.22); }, 0.84],
  ["Scor neatins!", (U) => { U.balon("scut", "turcoaz", "sare", "", "topeste"); U.sclipiri(6, { t: 300 }); },
    (F) => { F.boing(90, 0.24, 180, 360); F.sir(380, "xilofon", "G4 C5", 110, 300, 0.32); }, 1.01],
  ["Data viitoare!", (U) => { U.balon("bula", "mov", "clatina", "val", "sus"); },
    (F) => F.sir(90, "ciupit", "C5 A4 F4 G4", 110, 360, 0.26), 0.76],
  // în engleză
  ["No worries!", (U) => { U.balon("nor", "turcoaz", "bland", "plutesc", "sus"); U.sclipiri(5, { t: 300 }); },
    (F) => { F.sir(80, "harpa", "F4 A4 C5", 110, 420, 0.2); F.nota(400, "clopotel", "F5+A5", 500, 0.14); }, 1.08],
  ["All good!", (U) => { U.balon("hex", "verde", "pocneste", "", "topeste"); U.obiect("deget", { la: [1.15, -0.9], m: 50, t: 200, cadre: RASARE }); },
    (F) => { F.poc(100, 0.3); F.sir(220, "ciupit", "G4 C5 E5", 95, 380, 0.22); }, 0.94],
];

// ---------- obiectele ----------

const svg = (cutie, miez) => `<svg viewBox="${cutie}"><g fill="none" stroke="#1a1033" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${miez}</g></svg>`;
const frunze = [[17, 22, -68], [10, 38, -40], [26, 36, -100], [8, 56, -12], [24, 52, -70], [12, 74, 14], [28, 68, -40], [24, 90, 38], [38, 82, -6], [44, 102, 62]]
  .flatMap(([x, y, u]) => [`<ellipse cx="${x}" cy="${y}" rx="10" ry="5" transform="rotate(${u} ${x} ${y})"/>`, `<ellipse cx="${120 - x}" cy="${y}" rx="10" ry="5" transform="rotate(${-u} ${120 - x} ${y})"/>`]).join("");
export const OBIECTE = {
  sageata: svg("0 0 120 40", `<path d="M18 20h80" stroke-width="13"/><path d="M18 20h80" stroke="#c98a4b" stroke-width="5"/><path d="m92 7 24 13-24 13 5-13z" fill="#cfc9dd"/><path d="M4 5h15l9 15-9 15H4l8-15z" fill="#ff4b4b"/>`),
  deget: svg("0 0 100 100", `<path d="M34 46 50 12c10-2 15 6 12 16l-4 14h24c8 0 10 9 5 13 5 4 4 11-2 13 3 5 1 10-5 12 1 6-3 9-9 9H50c-8 0-10-4-16-6z" fill="#ffd23f"/><path d="M10 44h24v42H10z" fill="#2f9bff"/><path d="M68 55h17M66 68h17M64 80h14" stroke-width="3.5"/>`),
  ochelari: svg("0 0 120 46", `<path d="M4 6h112v8h-6c0 18-8 27-23 27S67 31 64 18h-8c-3 13-8 23-23 23S10 32 10 14H4z" fill="#1a1033" stroke="#fff" stroke-width="3"/><path d="m20 16 13 18m-3-20 12 16m33-14 13 18m-3-20 12 16" stroke="#fff" stroke-width="4" opacity=".85"/>`),
  medalie: svg("0 0 100 96", `<path d="M22 3h20l14 36-14 7z" fill="#2f9bff"/><path d="M78 3H58L44 39l14 7z" fill="#ff4b4b"/><circle cx="50" cy="65" r="27" fill="#ffb800"/><circle cx="50" cy="65" r="18.5" fill="#ffe98a" stroke-width="3"/><path d="m50 52 3.9 8 8.8 1.2-6.4 6.1 1.6 8.7-7.9-4.2-7.9 4.2 1.6-8.7-6.4-6.1 8.8-1.2z" fill="#ff9d1f" stroke-width="3"/>`),
  bec: svg("0 0 100 100", `<path d="M50 5C30 5 16 19 16 37c0 13 7 21 13 28 3 4 4 8 4 12h34c0-4 1-8 4-12 6-7 13-15 13-28C84 19 70 5 50 5z" fill="#ffe34d"/><path d="m38 43 6 8 6-9 6 9 6-8M44 51v24m12-24v24" stroke-width="3.5"/><path d="M34 78h32v9H34zm4 9h24l-4 9H42z" fill="#cfc9dd"/><path d="M28 34c1-8 7-13 14-15" stroke="#fff"/>`),
  ceas: svg("0 0 100 100", `<path d="m27 80-10 15m56-15 10 15M50 14V5"/><circle cx="25" cy="21" r="14" fill="#ffd23f"/><circle cx="75" cy="21" r="14" fill="#ffd23f"/><circle cx="50" cy="55" r="36" fill="#ff4b4b"/><circle cx="50" cy="55" r="26" fill="#fffdf3"/><path d="M50 55V38m0 17 12 8"/>`),
  cupa: svg("0 0 100 96", `<path d="M26 13H7c0 20 8 31 23 33m44-33h19c0 20-8 31-23 33"/><path d="M24 6h52c0 32-4 52-26 54C28 58 24 38 24 6z" fill="#ffb800"/><path d="M34 15c0 16 2 26 8 34" stroke="#fff6c2"/><path d="M44 60h12v14H44z" fill="#ffb800"/><path d="M29 74h42v19H29z" fill="#8b5cff"/>`),
  coroana: svg("0 0 120 84", `<path d="M11 76 5 24l27 20L60 9l28 35 27-20-6 52z" fill="#ffb800"/><path d="M11 61h98v16H11z" fill="#ffe98a"/><path d="M34 69h.1m25.9 0h.1m25.9 0h.1" stroke="#ff4b4b" stroke-width="10"/><circle cx="6" cy="22" r="6" fill="#ff5a94" stroke-width="4"/><circle cx="60" cy="9" r="7" fill="#19c9c0" stroke-width="4"/><circle cx="114" cy="22" r="6" fill="#ff5a94" stroke-width="4"/>`),
  racheta: svg("0 0 80 122", `<path d="M28 90c2 12 7 20 12 28 5-8 10-16 12-28z" fill="#ffc21a"/><path d="M24 84 8 104V72l14-14zm32 0 16 20V72L58 58z" fill="#ff4b4b"/><path d="M40 4c18 16 23 44 16 86H24C17 48 22 20 40 4z" fill="#fffdf3"/><path d="M40 4c8 7 13 16 16 26H24C27 20 32 11 40 4z" fill="#ff4b4b"/><circle cx="40" cy="49" r="10" fill="#8fd0ff"/>`),
  dinamita: svg("0 0 124 92", `<path d="M98 40c18-2 14-22 4-28" stroke-width="4"/><path d="M26 30h72v19H26zm-8 19h74v19H18zm10 19h70v18H28z" fill="#ff4b4b"/><path d="M54 27h13v62H54z" fill="#1a1033"/><path d="m100 0 3 7 7-2-3 7 7 4-8 2 1 7-7-4-5 6-1-8-8-1 6-5-3-7 7 2z" fill="#ffe34d" stroke-width="2.5"/>`),
  minge: svg("0 0 100 100", `<circle cx="50" cy="50" r="43" fill="#fff"/><path d="m50 32 17 12-6 20H39l-6-20z" fill="#1a1033"/><path d="M50 32V9m17 35 22-7M61 64l12 19M39 64 27 83m6-39-22-7" stroke-width="4"/>`),
  chitara: svg("0 0 110 100", `<path d="M57 44c-9-9-19-3-19 8-11 0-27 6-29 24-2 15 11 22 25 18 14-4 16-14 22-20 9 2 17-8 10-18z" fill="#ff4b4b"/><path d="m54 56 37-43 7 6-36 42z" fill="#c98a4b"/><path d="m88 8 15-4 2 13-9 8z" fill="#fffdf3"/><path d="m31 66 15 12" stroke-width="7"/>`),
  sabii: svg("0 0 100 92", `<path d="m7 5 14 3 55 60-8 8L10 19zm86 0-14 3-55 60 8 8 58-57z" fill="#e8e4f0"/><path d="m61 83 23-22M39 83 16 61" stroke-width="7"/><path d="m75 74 13 13M25 74 12 87" stroke-width="11"/><path d="m75 74 13 13M25 74 12 87" stroke="#c98a4b" stroke-width="4"/>`),
  aparat: svg("0 0 100 90", `<path d="M7 26h22l7-13h28l7 13h22v56H7z" fill="#8b5cff"/><circle cx="50" cy="53" r="20" fill="#fffdf3"/><circle cx="50" cy="53" r="10" fill="#2f9bff"/><path d="M17 37h8" stroke="#ffe34d" stroke-width="6"/>`),
  steag: svg("0 0 100 100", `<path d="M14 5v90" stroke-width="8"/><path d="M14 10c24-9 46 9 78 0v46c-32 9-54-9-78 0z" fill="#fff"/><path d="M14 10c7-3 13-3 20-2v15c-7-1-13-1-20 2zm39 1c7 2 13 3 20 3v15c-7 0-13-1-20-3zM34 23c7 0 13 2 19 3v16c-6-1-12-3-19-3zm39 6c7 0 13-1 19-3v15c-6 2-12 3-19 3zM14 41c7-3 13-3 20-2v14c-7 0-13 0-20 3zm39 1c7 2 13 3 20 2v15c-7 1-13-1-20-3z" fill="#1a1033" stroke="none"/><path d="M14 10c24-9 46 9 78 0v46c-32 9-54-9-78 0z"/>`),
  tren: svg("0 0 144 100", `<path d="M52 40h68v34H52z" fill="#3ccc5c"/><path d="M92 40V17h-6V8h24v9h-6v23z" fill="#1a1033"/><path d="M12 22h40v52H12z" fill="#ff4b4b"/><path d="M6 14h52v9H6z" fill="#1a1033"/><path d="M22 33h20v17H22z" fill="#8fd0ff"/><path d="m120 72 18 16h-32z" fill="#ffb800"/><circle cx="33" cy="80" r="14" fill="#ffe34d"/><circle cx="70" cy="83" r="11" fill="#ffe34d"/><circle cx="97" cy="83" r="11" fill="#ffe34d"/>`),
  palarie: svg("0 0 104 96", `<path d="M28 74C32 50 46 24 67 5c-2 10 2 16 8 22-6 2-8 4-8 9 2 14 6 26 10 38z" fill="#8b5cff"/><path d="M5 79c13-11 80-13 94 0-15 15-79 15-94 0z" fill="#5a2fd0"/><path d="m51 40 2.4 5 5.4.6-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.6z" fill="#ffe34d" stroke-width="2.5"/>`),
  bagheta: svg("0 0 100 100", `<path d="m10 90 48-48" stroke-width="14"/><path d="m10 90 48-48" stroke="#fffdf3" stroke-width="4"/><path d="m67 5 8 18 20 1-16 13 6 19-18-11-17 11 5-19-15-13 19-1z" fill="#ffe34d"/>`),
  coloane: svg("0 0 160 92", `<path d="M80 5 152 32H8z" fill="#fffdf3"/><path d="M12 32h136v11H12z" fill="#e8e4f0"/><path d="M22 43h16v36H22zm34 0h16v36H56zm34 0h16v36H90zm34 0h16v36h-16z" fill="#fffdf3"/><path d="M6 79h148v10H6z" fill="#e8e4f0"/><circle cx="80" cy="21" r="5" fill="#ffb800" stroke-width="3"/>`),
  toca: svg("0 0 124 90", `<path d="M32 42v24c10 13 46 13 56 0V42" fill="#2a1470"/><path d="m60 6 56 25-56 25L4 31z" fill="#5a2fd0"/><path d="m60 31 43 10v22" stroke="#ffb800"/><path d="M99 61h8l3 19H96z" fill="#ffb800" stroke-width="3"/>`),
  lauri: svg("0 0 120 112", `<path d="M56 106C20 98 6 60 20 14m44 92c36-8 50-46 36-92" stroke-width="4"/><g fill="#3ccc5c" stroke-width="3">${frunze}</g><path d="m60 34 6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#ffb800" stroke-width="4"/>`),
  planeta: svg("0 0 124 100", `<circle cx="60" cy="50" r="33" fill="#ff9d1f"/><path d="M36 34c16 6 34 6 48-2M32 56c20 8 40 6 57-4" stroke="#ffd23f" stroke-width="6"/><path d="M30 60C8 74 2 84 14 85c22 0 88-36 96-55 3-8-6-9-20-3" stroke-width="13"/><path d="M30 60C8 74 2 84 14 85c22 0 88-36 96-55 3-8-6-9-20-3" stroke="#8fd0ff"/>`),
  vulcan: svg("0 0 140 92", `<path d="m5 88 43-64c4 6 10 6 14 0s12-6 16 0 10 4 14 0l43 64z" fill="#8a5a44"/><path d="M48 24c4 6 10 6 14 0s12-6 16 0 10 4 14 0l11 17c-6 12-10-3-16 7-4 10-10 14-14 2-4-10-10 6-16-2-4-6-9 0-20-7z" fill="#ff4b4b"/>`),
  castel: svg("0 0 100 98", `<path d="M12 95V45h15v11h13V41h20v15h13V45h15v50z" fill="#ffd6e6"/><path d="m10 45 9-23 10 23zm28-4 12-31 12 31zm33 4 10-23 9 23z" fill="#8b5cff"/><path d="M42 95V79a8 8 0 0 1 16 0v16z" fill="#5a2fd0"/><path d="M50 12V3l10 4-10 4" fill="#ff5a94" stroke-width="3"/>`),
  ziar: svg("0 0 100 98", `<path d="m8 13 79-7 6 81-79 7z" fill="#fffdf3"/><path d="m20 26 60-5" stroke-width="10"/><path d="m21 41 27-2 2 22-27 2z" fill="#8fd0ff" stroke-width="4"/><path d="m57 39 25-2m-24 12 25-2m-24 12 25-2M25 73l60-5m-59 14 60-5" stroke-width="3.5"/>`),
  tablou: svg("0 0 120 100", `<path d="M6 6h108v88H6z" fill="#ffb800"/><path d="M18 18h84v64H18z" fill="#8fd0ff"/><path d="M18 82 44 46l18 22 12-14 28 28z" fill="#3ccc5c" stroke-width="4"/><circle cx="82" cy="34" r="8" fill="#ffe34d" stroke-width="4"/><path d="M6 6l12 12m96-12-12 12M6 94l12-12m96 12-12-12" stroke-width="4"/>`),
  cufar: svg("0 0 120 100", `<path d="M14 42 22 8h76l8 34z" fill="#a8623a"/><path d="M18 42c6-14 14-9 20-11s10-10 20-6 13 1 19 5 18 1 25 12z" fill="#ffe34d"/><path d="M10 42h100v52H10z" fill="#c9783f"/><path d="M10 57h100M28 42v52m64-52v52" stroke-width="4"/><path d="M49 49h22v21H49z" fill="#ffb800"/><circle cx="60" cy="59" r="2.5" fill="#1a1033"/>`),
  diamant: svg("0 0 100 92", `<path d="M26 8h48l21 26-45 54L5 34z" fill="#bfeaff"/><path d="M5 34h90M26 8l8 26 16 54 16-54 8-26M34 34 50 8l16 26" stroke-width="3.5"/><path d="m18 27 8-10" stroke="#fff"/>`),
  banana: svg("0 0 100 90", `<path d="M50 18c4 14 20 24 42 27 4 8-7 14-17 13 8 8 4 19-7 21-8-8-14-18-18-28-4 10-10 20-18 28-11-2-15-13-7-21-10 1-21-5-17-13 22-3 38-13 42-27z" fill="#ffe34d"/><path d="M46 6h8v14h-8z" fill="#8a5a44" stroke-width="4"/>`),
  norisor: svg("0 0 104 90", `<path d="M27 60a18 18 0 0 1-2-36 26 26 0 0 1 48-8 20 20 0 0 1 22 22 12 12 0 0 1-6 22z" fill="#8fa3c4"/><path d="m35 71-4 12m21-12-4 12m21-12-4 12" stroke="#2f9bff"/>`),
  fluier: svg("0 0 100 90", `<path d="M5 27h63c16 0 28 12 28 28S84 83 68 83 40 71 40 55v-6H5z" fill="#19c9c0"/><circle cx="68" cy="55" r="9" fill="#1a1033"/><path d="M22 14 17 4m19 10 2-10m12 11 9-9" stroke-width="4"/>`),
  zece: svg("0 0 110 100", `<ellipse cx="55" cy="50" rx="50" ry="45" stroke="#e01146" stroke-width="7"/><path d="M28 30 38 22v54m-11 0h22" stroke="#e01146" stroke-width="9"/><ellipse cx="72" cy="49" rx="13" ry="26" stroke="#e01146" stroke-width="9"/>`),
};
