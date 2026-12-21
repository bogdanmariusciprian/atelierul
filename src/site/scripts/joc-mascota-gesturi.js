// =========================================================
// GESTURILE mascotelor: ce se întâmplă, clipă de clipă, în fiecare gest. Mișcarea dintre două poziții o fac
// arcurile din joc-mascota.js, deci aici se scriu numai pozițiile-cheie, ca într-un desen animat:
// pregătirea, gestul, revenirea. Pozițiile mâinilor sunt în joc-mascota-maini.js, expresiile în
// joc-mascota-fata.js.
//
// UN GEST: `ms` cât ține, `k` cheile: [clipa, poziția]. O cheie schimbă numai ce scrie în ea, în afară de `b`
// (trupul) și `x` (mușchii feței, peste expresie), care se scriu mereu întregi.
//   f expresia · st, dr, am mâinile (stânga ecranului, dreapta, amândouă) · b trupul, față de repaus
//   x mușchi ai feței · v iuțeala arcurilor · o ce se clatină: canal: [cât, de câte ori pe secundă, faza]
//   em semnele din jur · ochi unde se uită: „tu”, „tinta”, „citeste” sau [x, y] · imp un ghiont: canal: viteză
// Trupul: tx aplecat în față, ty întors, tz înclinat, cy/cp/cr capul (întors, plecat, înclinat), us/uf umerii
// (ridicați, aduși în față), sq turtit, y mai sus, bz șoldul. Fără cifră la coadă, la amândouă părțile.
// `salt`: [clipa, înălțimea, durata] · `rot`: [clipa, axa, câte ture, durata] · `bucla`: clipa de la care se reia
// `calm`: cheia pe care o vede cine a cerut mai puțină mișcare · `numai`: gestul e al unei singure mascote
// `intreg`: are nevoie să se vadă toată · `laFoaie`: numai când se uită de după foaie · `muzica`: numai cu ea
// `oglinda: false`: nu se face niciodată în oglindă (ceasul e numai la mâna stângă)
// =========================================================

const opt = [0, 1, 2, 3, 4, 5, 6, 7];

export const GESTURI = {
  // ——— salutul ———
  salutMana: { ms: 2700, calm: 1, k: [
    [0, { f: "zambet", dr: "fluturaMic", b: { tx: 0.07, cp: 0.12, cr: 0.04, us1: 0.2 }, ochi: "tu" }],
    [170, { f: "bucuros", dr: "flutura", st: "usor", b: { tx: -0.06, tz: 0.08, cr: 0.17, cp: -0.06, us1: 0.8, bz: -0.06 }, o: { dx1: [0.6, 2.6], mx1: [0.05, 2.6, 0.5] }, v: 1.35 }],
    [1450, { f: "incurajare", dr: "fluturaMic", b: { tx: 0.02, cr: 0.1, cp: 0.04 }, o: {} }],
    [1850, { f: "zambet", dr: "sold", st: "usor", b: { tz: -0.05, bz: 0.07, cr: -0.06 } }]] },
  salutDegete: { ms: 2200, calm: 1, k: [ // două degete la tâmplă, apoi spre tine
    [0, { f: "atent", dr: "salutOstas", st: "sold", b: { cp: 0.1, cr: -0.08, us1: 0.5 }, v: 1.3, ochi: "tu" }],
    [420, { f: "cuochiul", dr: "victorie", b: { cp: -0.1, cr: 0.16, tz: 0.06, ty: -0.1, us1: 0.7 }, v: 1.9, imp: { cp: -2 } }],
    [1250, { f: "zambet", dr: "fluturaMic", b: { cr: 0.06 } }], [1600, { dr: "sold", b: { tz: -0.05, bz: 0.07 } }]] },
  salutErou: { ms: 2600, numai: "flash", calm: 1, k: [ // mâna la mască, pieptul înainte, mantia în vânt
    [0, { f: "hotarat", dr: "pumnGata", st: "soldPumn", b: { tx: 0.12, cp: 0.14, sq: -0.05 }, ochi: "tu" }],
    [200, { f: "mandru", dr: "salutOstas", b: { tx: -0.12, cp: -0.12, us1: 0.6, sq: 0.03, vant: 0.7 }, v: 1.6 }],
    [1250, { f: "cuochiul", dr: "victorie", b: { tx: -0.04, cr: 0.14, cp: -0.04, vant: 0.5 }, v: 1.6 }], [1950, { f: "zambet", dr: "soldPumn", b: { vant: 0.3 } }]] },

  // ——— un răspuns bun ———
  pumnul: { ms: 1500, calm: 1, k: [ // „da!”: adună, aruncă pumnul în sus, îl trage înapoi
    [0, { f: "hotarat", dr: "pumnJos", st: "pumnGata", b: { tx: 0.22, cp: 0.2, sq: -0.09, us: -0.2, ty: 0.15 }, v: 1.5 }],
    [150, { f: "bucuros", dr: "pumnSus", st: "pumnJos", b: { tx: -0.12, tz: 0.1, cp: -0.24, cr: 0.1, us1: 1.2, sq: 0.04, ty: -0.18 }, v: 2.1, em: ["linii"] }],
    [560, { f: "ranjet", dr: "pumnGata", b: { tx: 0.12, cp: 0.06, sq: -0.06, us: 0.5 }, v: 1.9 }],
    [900, { f: "bucuros", dr: "pumnGata", st: "pumnGata", b: { tx: -0.02, cp: -0.06, us: 0.3 } }], [1200, { f: "zambet", dr: "sold", st: "usor", b: { tz: -0.05, bz: 0.07 } }]], salt: [[160, 0.2, 330]] },
  degetul: { ms: 1700, calm: 1, k: [ // degetul mare sus și cu ochiul
    [0, { f: "zambet", dr: "pumnGata", st: "sold", b: { cp: 0.14, tx: 0.06 }, v: 1.4, ochi: "tu" }],
    [140, { f: "incurajare", dr: "degetMare", b: { ty: -0.26, tx: -0.05, tz: 0.04, cr: 0.16, cy: 0.12, us1: 0.35, uf1: 0.7, bz: 0.07 }, v: 1.8, imp: { my1: 2 } }],
    [540, { f: "cuochiul", b: { ty: -0.26, tx: -0.02, tz: 0.04, cr: 0.2, cy: 0.12, cp: 0.08, us1: 0.35, uf1: 0.7, bz: 0.07 }, v: 1.4 }],
    [960, { f: "incurajare", b: { ty: -0.22, cr: 0.12, cy: 0.1, uf1: 0.6, bz: 0.07 } }], [1350, { f: "zambet", dr: "usor", b: { tz: -0.04, bz: 0.06 } }]] },
  arcul: { ms: 1500, calm: 1, k: [ // două degete spre tine: „tu ești!”
    [0, { f: "mandru", am: "pumnGata", b: { tx: -0.1, cp: -0.04, us: 0.5 }, v: 1.5, ochi: "tu" }],
    [150, { f: "cuochiul", am: "tuEsti", b: { tx: 0.12, cp: -0.06, cr: 0.15, ty: 0.14, uf: 0.8, bz: -0.06 }, v: 2.2, em: ["scantei"] }],
    [430, { am: "tuEsti", b: { tx: -0.06, cp: -0.12, cr: 0.15, us: 0.5, bz: -0.06 }, v: 2 }], [620, { f: "bucuros", am: "tuEsti", b: { tx: 0.08, cr: 0.1, uf: 0.5 } }], [1120, { f: "zambet", dr: "usor", st: "sold", b: { bz: 0.06 } }]] },
  aplauze: { ms: 1980, calm: 1, k: [ // bate din palme ca un om: întâi rar și larg, apoi se aprinde (mai des, mai mic, mai sus), apoi se domolește;
    // mâna dominantă lovește, cealaltă abia se mișcă (uneori stă pe loc, ca o țintă)
    [0, { f: "bucuros", am: "palmaLarg", b: { tx: 0.05, cp: -0.04, us: 0.3 }, v: 1.9, ochi: "tu" }],
    [175, { am: "palmaPalma", v: 3, b: { tx: 0.045, cp: -0.08, cr: 0.03, us: 0.36 } }], [335, { dr: "palmaLarg", st: "palmaMijloc", v: 1.9 }],
    [480, { am: "palmaPalma", v: 3.1, b: { tx: 0.035, cp: -0.1, cr: 0.08, us: 0.4 } }], [610, { dr: "palmaMijloc", st: "palmaMijloc", v: 2.1, f: "rade" }],
    [722, { am: "palmaPalmaSus", v: 3.4, b: { tx: 0.02, cp: -0.13, cr: -0.05, us: 0.5, uf: 0.15 } }], [826, { dr: "palmaMijlocSus", st: "palmaPalmaSus", v: 2.5 }],
    [928, { am: "palmaPalmaSus", v: 3.4, b: { tx: 0.025, cp: -0.09, cr: 0.07, us: 0.52, uf: 0.15 } }], [1030, { dr: "palmaMijlocSus", st: "palmaMijlocSus", v: 2.5, ochi: [0.2, 0.25] }],
    [1132, { am: "palmaPalmaSus", v: 3.4, b: { tx: 0.02, cp: -0.14, cr: -0.06, us: 0.47, uf: 0.12 } }], [1248, { dr: "palmaMijloc", st: "palmaPalma", v: 2.2, f: "bucuros", ochi: "tu" }],
    [1390, { am: "palmaPalma", v: 3, b: { tx: 0.035, cp: -0.07, cr: 0.03, us: 0.38 } }], [1565, { dr: "palmaLarg", st: "palmaMijloc", v: 1.7 }],
    [1725, { am: "palmaPalma", v: 2.8, b: { tx: 0.025, cp: -0.05, us: 0.3 } }], [1850, { f: "zambet", am: "usor", b: {}, v: 1 }]] },
  dadada: { ms: 1300, calm: 0, k: [ // dă din cap, mulțumit
    [0, { f: "zambet", am: "usor", b: { cp: 0.16, tx: 0.03 }, v: 1.6, ochi: "tu" }], [170, { b: { cp: -0.08 } }], [340, { f: "incurajare", b: { cp: 0.15, cr: 0.06 } }], [510, { b: { cp: -0.06, cr: 0.08 } }], [680, { b: { cp: 0.1, cr: 0.1 } }], [880, { f: "zambet", b: { cr: 0.08 } }]] },
  palma: { ms: 1600, calm: 1, k: [ // „bate palma!”, spre ecran
    [0, { f: "bucuros", dr: "flutura", st: "pumnGata", b: { tx: -0.14, ty: 0.24, us1: 0.8, cr: 0.06 }, v: 1.5, ochi: "tu" }],
    [230, { f: "rade", dr: "stop", b: { tx: 0.16, ty: -0.22, uf1: 1.2, us1: 0.4, cp: -0.08, cr: 0.1 }, v: 2.6, em: ["linii"] }],
    [380, { dr: "stop", b: { tx: -0.05, ty: -0.05, us1: 0.6 }, v: 2 }], [720, { f: "bucuros", dr: "degetMare", st: "sold", b: { cr: 0.12, uf1: 0.5 } }], [1250, { f: "zambet", dr: "usor", b: {} }]] },
  sufla: { ms: 1700, numai: "flash", calm: 2, k: [ // suflă în deget, ca după o împușcătură
    [0, { f: "hotarat", dr: "arata", st: "soldPumn", b: { tx: -0.1, us1: 0.4 }, v: 2 }],
    [220, { f: "mandru", dr: "arataSus", b: { ty: -0.14, cr: -0.06 }, v: 1.5 }],
    [470, { f: "usurat", dr: "unghii", x: { ps0: 0.6, ps1: 0.6 }, b: { ty: -0.14, cp: 0.1, cr: -0.12 }, v: 1.5, em: ["abur"] }],
    [1000, { f: "cuochiul", dr: "victorie", x: {}, b: { cr: 0.14, tz: 0.05, cp: -0.08 }, v: 1.7, ochi: "tu" }], [1450, { f: "zambet", dr: "soldPumn", b: {} }]] },

  // ——— mai multe la rând ———
  saritura: { ms: 1700, calm: 1, k: [
    [0, { f: "hotarat", am: "inapoi", b: { tx: 0.34, cp: -0.1, sq: -0.16, us: -0.3 }, v: 1.6 }],
    [190, { f: "rade", am: "palmeSus", b: { tx: -0.12, cp: -0.22, us: 1.2, sq: 0.09, pt: 0.5, pz0: -0.14, pz1: 0.1, py0: 0.17, py1: 0.05, px0: -0.06, px1: 0.06 }, v: 2.2, em: ["scantei"] }],
    [740, { f: "bucuros", am: "ridic", b: { tx: 0.18, sq: -0.12, cp: -0.06 }, v: 1.8 }], [980, { am: "pumnGata", b: { tx: -0.05, us: 0.6, cp: -0.1 }, o: { my0: [0.04, 5.5], my1: [0.04, 5.5] } }], [1400, { f: "zambet", am: "usor", o: {}, b: {} }]], salt: [[190, 0.42, 560]] },
  tumba: { ms: 2000, numai: "verb", calm: 2, k: [ // salt pe spate, cum se poate numai în spațiu
    [0, { f: "hotarat", am: "inapoi", b: { tx: 0.4, cp: 0.1, sq: -0.08 }, v: 1.5 }],
    [200, { f: "rade", am: "subCot", b: { tx: 0.5, cp: 0.3, py: 0.24, pz: 0.12, flacara: 1 }, v: 1.9 }],
    [860, { f: "bucuros", am: "palmeSus", b: { tx: -0.16, cp: -0.16, us: 1, pe: 0.5, flacara: 0.8 }, v: 2, em: ["scantei"] }], [1450, { f: "ranjet", dr: "degetMare", st: "sold", b: { cr: 0.14, uf1: 0.5 }, ochi: "tu" }], [1800, { f: "zambet", dr: "usor", b: {} }]], salt: [[160, 0.3, 760]], rot: [[200, "rx", -1, 680]] },
  piruieta: { ms: 1900, calm: 2, k: [
    [0, { f: "zambet", st: "incrucisate", dr: "ridic", b: { ty: 0.5, sq: -0.07, tx: 0.06 }, v: 1.6 }],
    [170, { f: "bucuros", am: "incrucisate", b: { sq: 0.05, us: 0.4, vant: 1 }, v: 2 }],
    [760, { f: "rade", am: "ridic", b: { tx: -0.1, cp: -0.12, sq: -0.06, us: 0.7, tz: 0.06, cr: 0.12 }, v: 2, em: ["scantei"], ochi: "tu" }], [1250, { f: "mandru", am: "soldPumn", b: { tx: -0.06, cp: -0.08 } }], [1700, { f: "zambet", b: {} }]], salt: [[170, 0.16, 560]], rot: [[160, "ry", 1, 600]] },
  biceps: { ms: 1900, calm: 1, k: [
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.14, sq: -0.06, cp: 0.1 }, v: 1.5 }],
    [190, { f: "ranjet", am: "biceps", b: { tx: -0.12, us: 0.8, cp: -0.06, cy: 0.42, cr: -0.06 }, v: 1.9, ochi: [0.8, 0.2] }],
    [720, { f: "mandru", am: "biceps", b: { tx: -0.12, us: 0.9, cp: -0.06, cy: -0.42, cr: 0.06 }, ochi: [-0.8, 0.2], imp: { my0: 1.6, my1: 1.6 } }], [1180, { f: "cuochiul", am: "biceps", b: { tx: -0.1, us: 0.8, cr: 0.12 }, ochi: "tu" }], [1600, { f: "zambet", am: "usor", b: {} }]] },
  pumniMarunti: { ms: 1600, calm: 1, k: [ // pumnii strânși, tremurând de bucurie
    [0, { f: "incantat", am: "gura", b: { tx: 0.06, cp: 0.04, us: 0.6 }, v: 1.6, ochi: "tu" }], [330, { f: "rade", am: "pumnGata", b: { tx: 0.1, cp: -0.1, us: 1, sq: -0.03 }, o: { my0: [0.035, 7.5], my1: [0.035, 7.5, 3.1], sq: [0.018, 7.5] }, v: 1.8 }],
    [1120, { f: "bucuros", am: "pumnSus", o: {}, b: { tx: -0.1, cp: -0.16, us: 1.1 }, v: 2, em: ["scantei"] }], [1450, { f: "zambet", am: "usor", b: {} }]], salt: [[1120, 0.16, 300]] },
  dab: { ms: 1700, calm: 1, k: [
    [0, { f: "mandru", am: "pumnGata", b: { tx: 0.08, us: 0.3 }, v: 1.6 }],
    [170, { f: "asculta", dr: "intinsSus", st: "dab", b: { tx: 0.2, tz: 0.2, cp: 0.36, cy: -0.4, cr: 0.16, us1: 0.8, us0: 0.9, bz: -0.1, pe1: 0.5 }, v: 2.6, em: ["linii"] }],
    [850, { f: "ranjet", am: "pumnGata", b: { tx: -0.02, cr: 0.12, us: 0.4 }, v: 1.6, ochi: "tu" }], [1350, { f: "zambet", dr: "sold", st: "usor", b: { bz: 0.06 } }]] },

  // ——— dansurile (se reiau) ———
  dansUmeri: { ms: 2100, bucla: 0, calm: 4, k: [
    [0, { f: "asculta", am: "pumnGata", b: { tz: 0.12, bz: -0.16, cr: -0.12, us0: 0.9, us1: -0.3, cp: 0.04, ty: 0.14, flacara: 0.5 }, v: 1.5, em: ["nota"] }], [262, { b: { tz: -0.12, bz: 0.16, cr: 0.12, us1: 0.9, us0: -0.3, cp: -0.05, ty: -0.14, flacara: 0.5 } }],
    [525, { b: { tz: 0.12, bz: -0.16, cr: -0.12, us0: 0.9, us1: -0.3, cp: 0.04, ty: 0.14, flacara: 0.5 } }], [787, { b: { tz: -0.12, bz: 0.16, cr: 0.12, us1: 0.9, us0: -0.3, cp: -0.05, ty: -0.14, flacara: 0.5 }, f: "bucuros" }],
    [1050, { dr: "arataSus", st: "sold", b: { tz: 0.16, bz: -0.18, cr: 0.1, us1: 1, cp: -0.1, flacara: 0.7 } }], [1312, { dr: "arata", b: { tz: -0.08, bz: 0.12, cr: -0.06, cp: 0.08, flacara: 0.5 } }], [1575, { st: "arataSus", dr: "sold", b: { tz: -0.16, bz: 0.18, cr: -0.1, us0: 1, cp: -0.1, flacara: 0.7 } }], [1837, { st: "arata", b: { tz: 0.08, bz: -0.12, cr: 0.06, cp: 0.08, flacara: 0.5 } }]] },
  dansFloss: { ms: 2096, intreg: true, bucla: 0, calm: 0, k: opt.map((i) => [i * 262, { // brațele țepene dintr-o parte în alta, șoldurile invers
    f: i < 4 ? "ranjet" : "bucuros", st: i % 2 ? (i % 4 === 1 ? "flossFata" : "flossSpate") : "flossDeparte", dr: i % 2 ? "flossDeparte" : i % 4 === 0 ? "flossFata" : "flossSpate",
    b: { bz: i % 2 ? 0.24 : -0.24, tz: i % 2 ? -0.14 : 0.14, cr: i % 2 ? 0.06 : -0.06, cp: -0.03, flacara: 0.5 }, v: 2, em: i ? [] : ["nota"] }]) },
  dansSus: { ms: 2100, bucla: 0, calm: 0, k: [0, 1, 2, 3].flatMap((i) => [ // „ridică tavanul”
    [i * 525, { f: i % 2 ? "rade" : "bucuros", am: "tavan", b: { tx: -0.06, cp: -0.16, us: 1.1, sq: 0.04, tz: i % 2 ? -0.08 : 0.08, cr: i % 2 ? -0.08 : 0.08, flacara: 0.9 }, v: 2, em: i % 2 ? ["nota"] : [] }],
    [i * 525 + 262, { am: "tavanJos", b: { tx: 0.06, cp: 0.04, sq: -0.07, us: 0.3, tz: i % 2 ? 0.05 : -0.05, flacara: 0.4 } }]]) },
  dansTwist: { ms: 2096, bucla: 0, calm: 0, k: opt.map((i) => [i * 262, {
    f: i > 5 ? "rade" : "bucuros", st: i % 2 ? "pumnGata" : "pumnJos", dr: i % 2 ? "pumnJos" : "pumnGata",
    b: { ty: i % 2 ? -0.45 : 0.45, bz: i % 2 ? 0.1 : -0.1, cy: i % 2 ? 0.3 : -0.3, sq: -0.02 * (i < 4 ? i : 7 - i), tx: 0.06, cr: i % 2 ? 0.08 : -0.08, flacara: 0.5 }, v: 1.7, em: i === 2 ? ["nota"] : [] }]) },

  // ——— mirarea: întrebarea specială, verbul de aur ———
  mirare: { ms: 2300, calm: 2, k: [
    [0, { f: "bine", x: { ps0: 0, ps1: 0 }, am: "usor", b: { cp: 0.06 }, v: 1.5 }],
    [120, { f: "tresarit", x: {}, am: "fluturaMic", b: { tx: -0.2, cp: -0.06, us: 1, sq: 0.05, cz: -0.02 }, v: 2.3, em: ["exclama"] }],
    [430, { f: "uimit", am: "obrajii", b: { tx: 0.04, cp: -0.04, cr: 0.08, us: 0.9, cz: 0.02 }, v: 1.5 }],
    [980, { f: "incantat", am: "impreunate", b: { tx: 0.05, cr: -0.12, cp: -0.06, us: 0.7 }, o: { sq: [0.012, 5] }, em: ["scantei"] }], [1800, { f: "hotarat", am: "pumnGata", o: {}, b: { tx: 0.1, cp: 0.06, us: 0.2 }, v: 1.5 }]] },
  mirareMare: { ms: 2200, calm: 2, k: [
    [0, { f: "atent", am: "usor", b: { tx: 0.1, cp: 0.02, cz: 0.03 }, ochi: "tinta" }],
    [330, { f: "uimit", dr: "gura", st: "usor", b: { tx: -0.1, cp: -0.05, us1: 0.6 }, v: 1.9, em: ["exclama"] }],
    [900, { f: "incantat", dr: "arata", st: "pumnGata", b: { tx: 0.06, ty: -0.14, cr: 0.1, uf1: 0.5 }, v: 1.7 }], [1400, { f: "bucuros", am: "pumnGata", b: { us: 0.8, cp: -0.08 }, o: { my0: [0.03, 7], my1: [0.03, 7] }, ochi: "tu" }], [1900, { f: "hotarat", o: {}, b: { tx: 0.08, cp: 0.05 } }]] },

  // ——— o greșeală: tresare, strânge din dinți, se uită ———
  au: { ms: 1500, calm: 1, k: [
    [0, { f: "tresarit", am: "stop", b: { tx: -0.26, cp: -0.06, us: 1.1, sq: 0.05, cz: -0.02 }, v: 2.6, em: ["linii"] }],
    [210, { f: "au", am: "strans", b: { tx: 0.12, cp: 0.12, cr: 0.16, us: 1.3, uf: 0.7, sq: -0.05, tz: 0.06 }, v: 2 }],
    [760, { f: "au", x: { ps1: 0.9, si1: 0.7, pi1: 0.2, gx: 0.2 }, b: { tx: 0.06, cp: 0.06, cr: 0.12, us: 1, uf: 0.5, sq: -0.03 }, v: 1.3, ochi: "tinta" }], [1150, { f: "necaz", x: {}, am: "josMoale", b: { tx: 0.12, cp: 0.12, us: -0.2 } }]] },
  acopera: { ms: 1900, calm: 2, k: [ // își pune mâinile la ochi, apoi se uită printre degete
    [0, { f: "tresarit", am: "stop", b: { tx: -0.2, us: 0.9, sq: 0.04 }, v: 2.4 }], [190, { f: "au", x: { ps1: 0, pi1: 0.9 }, am: "ochi", b: { tx: 0.16, cp: 0.22, us: 0.9, uf: 0.6, sq: -0.04 }, v: 2.1 }],
    [900, { f: "tresarit", x: { desc: 0.1, co0: -0.5, co1: -0.5, pal: 0 }, am: "ochiPrintre", b: { tx: 0.08, cp: 0.06, us: 0.7, uf: 0.5 }, v: 1.4, ochi: "tinta" }], [1500, { f: "necaz", x: {}, am: "obrajii", b: { tx: 0.06, cp: 0.08, cr: 0.08, us: 0.4 } }]] },
  fruntea: { ms: 1700, calm: 1, k: [ // palma la frunte: „cum de n-am văzut?”
    [0, { f: "tresarit", dr: "fluturaMic", st: "usor", b: { tx: -0.14, cp: -0.08, us1: 0.7 }, v: 2.3 }], [230, { f: "au", x: { ps0: 0, ps1: 0, pi0: 0.6, pi1: 0.6, nas: 0.4 }, dr: "frunte", b: { tx: 0.14, cp: 0.3, cr: -0.06, us1: 0.9, uf1: 0.4 }, v: 2.4, em: ["linii"] }],
    [620, { f: "ofteaza", x: {}, b: { tx: 0.14, cp: 0.28, cr: -0.06, us1: 0.8 }, o: { cy: [0.16, 1.7] }, v: 1 }], [1350, { f: "necaz", dr: "ceafa", o: {}, b: { tx: 0.05, cp: 0.08, cr: 0.14, us1: 0.6 }, ochi: "tu" }]] },
  mainiInCap: { ms: 1600, calm: 1, k: [
    [0, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, us: 0.8 }, v: 2.4, em: ["exclama"] }], [220, { f: "panica", am: "crestetAmandoua", b: { tx: -0.1, cp: -0.1, us: 1, sq: 0.03 }, o: { tz: [0.05, 2.4], cr: [0.06, 2.4, 1] }, v: 1.9 }], [950, { f: "au", o: {}, b: { tx: 0.12, cp: 0.16, us: 0.8 } }], [1350, { f: "necaz", am: "josMoale", b: { tx: 0.1, cp: 0.12 } }]] },

  ascuns: { ms: 2300, laFoaie: true, calm: 2, k: [ // se pitește, apoi scoate numai ochii
    [0, { f: "tresarit", am: "stop", b: { tx: -0.16, us: 1, y: 0.12, sq: 0.04 }, v: 2.4, em: ["exclama"] }], [170, { f: "au", x: { ps0: 0, ps1: 0 }, am: "margine", b: { y: -1.05, cp: 0.2, us: 1, sq: -0.05 }, v: 1.9 }], [950, { f: "tresarit", x: { pal: 0, desc: 0 }, am: "margine", b: { y: -0.5, cp: -0.05, us: 0.9 }, v: 0.8, ochi: "tinta" }],
    [1450, { ochi: "tu" }], [1800, { f: "necaz", x: {}, am: "margine", b: { y: -0.16, cr: 0.1, us: 0.5 }, v: 0.9 }]] },

  // ——— după greșeală: oftează, apoi te încurajează ———
  consolare: { ms: 4200, calm: 3, k: [
    [0, { f: "trist", am: "josMoale", b: { tx: 0.2, cp: 0.24, cr: 0.07, us: -0.9, uf: 0.9, sq: -0.03, pe: -0.3 }, v: 0.8 }],
    [700, { f: "ofteaza", b: { tx: 0.08, cp: 0.1, us: 0.5, uf: 0.4 }, v: 0.7, em: ["abur"] }], [1150, { f: "necaz", b: { tx: 0.14, cp: 0.16, us: -0.8, uf: 0.7 }, v: 0.7, ochi: "tu" }],
    [1750, { f: "cald", dr: "inima", b: { tx: 0.02, cp: 0.04, cr: -0.15, us: -0.1, bz: 0.05 }, v: 0.9, ochi: "tu", em: ["inimi"] }], [2650, { f: "incurajare", dr: "pumnGata", b: { tx: 0.06, cp: 0.1, cr: -0.06, us1: 0.3 }, v: 1.4 }], [2830, { b: { tx: 0.02, cp: -0.05, us1: 0.3 } }], [3000, { b: { tx: 0.06, cp: 0.1, us1: 0.3 } }],
    [3180, { dr: "degetMare", b: { cr: 0.1, cp: -0.02, uf1: 0.4 } }], [3900, { f: "zambet", dr: "usor", b: {} }]] },
  ridicaUmerii: { ms: 3600, calm: 1, k: [ // „se mai întâmplă!”
    [0, { f: "trist", am: "josMoale", b: { tx: 0.16, cp: 0.2, us: -0.8, uf: 0.7 }, v: 0.9 }], [750, { f: "necaz", x: { si0: 0.9, si1: 0.9, co0: -0.1, co1: -0.1, lat: 0.35, bot: 0.5 }, am: "ridic", b: { tx: -0.05, cp: 0.02, cr: 0.18, us: 1.4 }, v: 1.3, ochi: "tu" }],
    [1650, { f: "cald", x: {}, am: "usor", b: { cr: 0.08, us: -0.2 }, v: 1 }], [2250, { f: "incurajare", dr: "degetMare", st: "sold", b: { cr: 0.12, uf1: 0.5, us1: 0.2, bz: 0.06 }, v: 1.4 }], [3200, { f: "zambet", dr: "usor", b: {} }]] },

  // ——— timpul fuge ———
  unghii: { ms: 1900, bucla: 0, calm: 0, k: [
    [0, { f: "frica", am: "unghii", b: { tx: 0.12, cp: 0.08, us: 1.2, uf: 0.8, sq: -0.04, pe: -0.3, bz: 0.04 }, o: { tx: [0.012, 11], mx0: [0.008, 12], mx1: [0.008, 12, 2], sq: [0.006, 9] }, v: 1.4, ochi: "tinta", em: ["sudoare"] }],
    [520, { ochi: [0.1, 0.9], b: { tx: 0.1, cp: 0.0, us: 1.2, uf: 0.8, sq: -0.04, pe: -0.3 } }], [820, { ochi: "tinta", f: "panica", x: { desc: 0.3, cl: 1 } }], [1350, { f: "frica", x: {}, ochi: "tu", em: ["sudoare"] }]] },
  agitat: { ms: 1600, bucla: 0, calm: 0, k: [ // dă din mâini și tropăie
    [0, { f: "panica", am: "scutur", b: { tx: -0.06, us: 0.9, cp: -0.06, tz: 0.05 }, o: { dz0: [0.5, 5.2], dz1: [0.5, 5.2, 3.1], my0: [0.05, 5.2], my1: [0.05, 5.2, 3.1], py0: [0.05, 5.2], py1: [0.05, 5.2, 3.1] }, v: 1.6, em: ["picaturi"] }],
    [520, { b: { tx: -0.02, us: 0.9, cy: 0.3, tz: -0.05 }, ochi: "tinta" }], [1050, { b: { tx: -0.06, us: 1, cy: -0.25, cp: -0.08, tz: 0.05 }, ochi: [0, 0.8], em: ["sudoare"] }]] },

  // ——— cât aștepți ———
  citeste: { ms: 2600, calm: 0, k: [[0, { f: "atent", am: "usor", b: { tx: 0.07, cp: 0.04, cz: 0.02 }, ochi: "citeste" }], [1500, { f: "incordat", x: { lc: 0, asim: 0 }, b: { tx: 0.08, cp: 0.05, cr: 0.06, cz: 0.02 } }], [2300, { f: "atent", x: {}, b: { cr: 0.04 } }]] },
  ganditor: { ms: 5200, calm: 1, k: [
    [0, { f: "atent", dr: "subCot", st: "usor", b: { cp: 0.05 } }], [260, { f: "gandeste", dr: "barbie", st: "subCot", b: { tx: -0.02, cp: -0.07, cr: -0.14, ty: 0.1, bz: 0.07, tz: -0.03 }, v: 0.9, o: { g01: [0.22, 1.5] } }],
    [1900, { f: "incordat", b: { tx: 0.05, cp: 0.08, cr: 0.08, bz: 0.07 }, ochi: "tinta" }], [3300, { f: "gandeste", x: { gx: -0.75, si0: -0.35, si1: 0.75, se0: -0.1, se1: 0.85, ps0: 0.78, ps1: 1.02 }, b: { tx: -0.02, cp: -0.06, cr: 0.12, bz: 0.07 } }], [4700, { f: "atent", x: {}, o: {}, dr: "usor", st: "usor", b: {} }]] },
  scarpina: { ms: 2500, calm: 1, k: [[0, { f: "indoiala", dr: "crestetLa", b: { cr: -0.06, us1: 0.6 }, v: 1.1 }], [300, { dr: "ceafa", b: { cr: -0.16, cp: 0.08, us1: 0.9, tz: 0.05 }, o: { mx1: [0.028, 5.5], g01: [0.2, 5.5], g11: [0.2, 5.5] }, ochi: "tinta" }], [1500, { o: {}, f: "gandeste", b: { cr: -0.1, us1: 0.8 } }], [2050, { f: "atent", dr: "usor", b: {} }]] },
  seLeagana: { ms: 3400, calm: 0, k: [[0, { am: "inauntru", f: "bine", b: { tz: 0.07, bz: -0.09, cr: -0.07, pt: 0.1 }, v: 0.6 }], [900, { b: { tz: -0.07, bz: 0.09, cr: 0.07 }, ochi: [0.5, 0.5] }], [1800, { b: { tz: 0.07, bz: -0.09, cr: -0.07 }, ochi: [-0.4, 0.2] }], [2700, { am: "usor", b: {} }]] },
  brateIncrucisate: { ms: 4200, calm: 0, k: [[0, { st: "incrucisate", dr: "incrucisateSus", f: "bine", b: { tx: -0.05, cr: 0.08, bz: 0.09, tz: -0.05 }, v: 0.9 }], [1500, { f: "indoiala", b: { tx: -0.04, cr: -0.1, cp: 0.05, bz: 0.09, tz: -0.05 }, o: { g01: [0.25, 2.2] }, ochi: "tinta" }], [3000, { f: "atent", o: {}, b: { bz: 0.06, cr: 0.04 } }], [3700, { am: "usor", b: {} }]] },
  inRitm: { ms: 4200, calm: 0, muzica: true, k: opt.map((i) => [i * 525, { // dă din cap după muzică și pocnește din degete
    f: i % 4 === 3 ? "zambet" : "asculta", st: "usor", dr: i % 2 ? "pocneste" : "pocnesteSus", b: { cp: i % 2 ? -0.04 : 0.1, cr: i % 4 < 2 ? 0.08 : -0.08, bz: i % 2 ? 0.08 : -0.08, tz: i % 2 ? -0.04 : 0.04, us1: 0.3 }, v: 1.3, em: i % 4 ? [] : ["nota"] }]) },
  aranjeazaManusa: { ms: 2300, calm: 1, k: [[0, { dr: "palmaPalma", st: "impreunate", f: "bine", b: { cp: 0.16, tx: 0.04 }, ochi: [0.1, -0.8] }], [500, { o: { my1: [0.03, 3], dx1: [0.2, 3] } }], [1300, { o: {}, dr: "arataSus", f: "zambet", b: { cp: -0.02 }, ochi: "tu" }], [1800, { dr: "usor", st: "usor", b: {} }]] },
  mantia: { ms: 2200, numai: "flash", calm: 1, k: [[0, { dr: "inapoi", st: "soldPumn", f: "mandru", b: { ty: -0.3, cy: 0.3, tx: 0.04 }, v: 1.3 }], [330, { dr: "ridic", b: { ty: 0.22, cy: -0.1, tx: -0.08, cp: -0.1, vant: 1 }, v: 2.1 }], [1200, { dr: "soldPumn", b: { tx: -0.06, cp: -0.08, vant: 0.7 } }], [1900, { am: "usor", f: "zambet", b: {} }]] },
  antenaAtinsa: { ms: 2100, numai: "verb", calm: 1, k: [[0, { f: "gandeste", dr: "antena", b: { cr: 0.1, us1: 0.6 }, v: 1.1 }], [520, { f: "cuochiul", dr: "antena", imp: { ax: 5 }, b: { cr: 0.12, us1: 0.6 } }], [900, { f: "zambet", dr: "fluturaMic", b: { cr: 0.04 } }], [1500, { dr: "usor", b: {} }]] },

  // ——— plictiseala și somnul ———
  ochiPesteCap: { ms: 3000, calm: 0, k: [[0, { f: "plictisit", dr: "sold", st: "josMoale", b: { tz: -0.08, bz: 0.14, cr: 0.1, us: -0.4 }, v: 0.8 }], [500, { x: { gx: -0.8, gy: 0.3 } }], [750, { x: { gx: 0, gy: 1, ps0: 0.7, ps1: 0.7 } }], [1000, { x: { gx: 0.8, gy: 0.4 } }],
    [1300, { x: {}, f: "ofteaza", b: { tz: -0.08, bz: 0.14, cr: 0.12, us: 0.5 }, em: ["abur"] }], [1800, { f: "plictisit", b: { tz: -0.08, bz: 0.14, cr: 0.14, us: -0.7, cp: 0.1 } }]] },
  tropaie: { ms: 3200, intreg: true, calm: 0, k: [[0, { f: "plictisit", st: "incrucisate", dr: "incrucisateSus", b: { tx: -0.04, cr: -0.08, bz: 0.1 }, o: { pt1: [0.3, 2.3, 1.5] }, v: 0.9, ochi: "tinta" }], [1700, { ochi: "tu", f: "plictisit", x: { se0: 0.5, gx: 0, gy: 0 }, b: { tx: -0.04, cr: 0.1, bz: 0.1 } }], [2700, { x: {}, o: {}, am: "usor", b: {} }]] },
  casca: { ms: 2900, calm: 1, k: [
    [0, { f: "somnoros", st: "josMoale", dr: "usor", b: { cp: 0.05, us: -0.3 }, v: 0.8 }], [350, { f: "casca", dr: "cascat", b: { tx: -0.12, cp: -0.22, cr: 0.1, us: 0.9, sq: 0.03 }, v: 0.75 }], [1500, { f: "casca", x: { desc: 1.0 }, b: { tx: -0.12, cp: -0.2, cr: 0.12, us: 1, sq: 0.03 } }],
    [1850, { f: "somnoros", x: {}, dr: "usor", b: { tx: 0.06, cp: 0.12, us: -0.7 }, v: 0.8 }], [2300, { f: "bine", x: { ps0: 0.55, ps1: 0.55 }, b: { cp: 0.05 } }]] },
  seIntinde: { ms: 2800, calm: 1, k: [[0, { f: "somnoros", am: "josStrans", b: { tx: 0.12, cp: 0.12 }, v: 0.8 }], [350, { f: "casca", x: { desc: 0.5 }, am: "palmeSus", b: { tx: -0.2, cp: -0.2, us: 1.2, sq: 0.07, tz: 0.06 }, v: 0.75 }], [1400, { b: { tx: -0.2, cp: -0.2, us: 1.2, sq: 0.07, tz: -0.08 } }], [1900, { f: "usurat", x: {}, am: "josMoale", b: { tx: 0.1, cp: 0.1, us: -0.6, sq: -0.02 }, v: 0.9 }], [2400, { f: "zambet", am: "usor", b: {} }]] },
  atipeste: { ms: 9000, bucla: 4200, calm: 4, k: [
    [0, { f: "somnoros", am: "josMoale", b: { tx: 0.08, cp: 0.16, us: -0.6, cr: 0.05 }, v: 0.45 }], [1100, { f: "doarme", x: { desc: 0 }, b: { tx: 0.14, cp: 0.42, us: -0.9, cr: 0.1 }, v: 0.4 }], [2100, { f: "tresarit", x: { desc: 0, pal: 0, ps0: 0.9, ps1: 0.9 }, b: { tx: -0.02, cp: -0.06, us: 0.3 }, v: 1.8 }], [2500, { f: "somnoros", x: {}, b: { tx: 0.06, cp: 0.1, us: -0.5 }, v: 0.5 }],
    [3300, { f: "doarme", b: { tx: 0.16, cp: 0.3, us: -0.9, cr: 0.26, tz: 0.08, bz: 0.04 }, v: 0.35 }], [4200, { em: ["zzz"], b: { tx: 0.16, cp: 0.3, us: -0.9, cr: 0.26, tz: 0.08, bz: 0.04 } }], [6600, { em: ["zzz"], x: { co0: 0.6, co1: 0.6 } }], [7800, { x: {}, b: { tx: 0.17, cp: 0.32, us: -0.9, cr: 0.22, tz: 0.06, bz: 0.04 } }]] },
  trezire: { ms: 2300, calm: 2, k: [
    [0, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, cp: -0.14, us: 1.1, sq: 0.06 }, v: 2.6, em: ["exclama"] }], [380, { f: "somnoros", am: "frecOchi", b: { tx: 0.06, cp: 0.12, us: 0.5 }, o: { mx0: [0.018, 4], mx1: [0.018, 4, 3.1] }, v: 1.6 }], [1050, { f: "ranjet", o: {}, dr: "ceafa", st: "usor", b: { cr: -0.14, cp: 0.06, us1: 0.8 }, v: 1.4, ochi: "tu" }], [1800, { f: "zambet", dr: "usor", b: {} }]] },

  // ——— sfârșitul ———
  mandrie: { ms: 5200, bucla: 900, calm: 1, k: [
    [0, { f: "zambet", am: "pumnGata", b: { tx: 0.06 } }], [220, { f: "mandru", am: "soldPumn", b: { tx: -0.12, cp: -0.1, us: 0.1, vant: 0.8, flacara: 0.5 }, v: 1.3, ochi: "tu" }], [900, { f: "mandru", am: "soldPumn", b: { tx: -0.1, cp: -0.04, cr: 0.06, vant: 0.7, flacara: 0.5 }, v: 0.9 }], [2000, { f: "cuochiul", b: { tx: -0.1, cp: 0.02, cr: 0.14, vant: 0.8 }, v: 1.3 }],
    [2500, { f: "zambet", dr: "degetMare", b: { tx: -0.06, cr: 0.1, uf1: 0.4, vant: 0.6 }, v: 1.4 }], [3500, { f: "mandru", am: "soldPumn", b: { tx: -0.12, cp: -0.1, cr: -0.06, vant: 0.9, flacara: 0.5 }, ochi: [-0.5, 0.5] }], [4500, { ochi: "tu", b: { tx: -0.1, cp: -0.06, vant: 0.7, flacara: 0.5 } }]] },
  lesinFulger: { ms: 7600, numai: "flash", calm: 2, k: [ // cade lat, cu stele în jurul capului, apoi se ridică
    [0, { f: "tresarit", am: "stop", b: { tx: -0.3, us: 1, sq: 0.06 }, v: 2.2 }], [260, { f: "panica", am: "scutur", b: { tx: -0.1, cp: -0.1, us: 0.8 }, o: { dz0: [0.5, 5.5], dz1: [0.5, 5.5, 3.1] } }],
    [760, { f: "lesinat", o: {}, st: "subCot", dr: "lesinate", b: { aer: 1, rz: 1.36, y: -0.52, cp: -0.1, us: -0.4, gri: 0.55, pz0: 0.14, pz1: -0.1, py0: 0.06 }, v: 1.1 }], [1120, { imp: { sq: -1.6, cr: 3 }, em: ["praf", "stele"] }], [1800, { f: "ametit", b: { aer: 1, rz: 1.3, y: -0.5, cp: -0.12, cr: -0.12, us: -0.5, gri: 0.6, pz0: 0.14, pz1: -0.1 }, v: 0.4 }],
    [3500, { f: "somnoros", x: { ps1: 0.7 }, dr: "ceafa", st: "josMoale", b: { tx: 0.2, cp: 0.1, cr: -0.1, sq: -0.1, gri: 0.25 }, v: 1.1 }], [4400, { f: "necaz", x: { co0: 0.2, co1: 0.2 }, am: "ridic", b: { cr: 0.14, us: 1.2, gri: 0 }, v: 1.2, ochi: "tu" }],
    [5300, { f: "incurajare", x: {}, dr: "pumnGata", st: "sold", b: { tx: 0.06, cp: 0.1, us1: 0.3 }, v: 1.4 }], [5500, { b: { cp: -0.05, us1: 0.3 } }], [5700, { b: { cp: 0.1, us1: 0.3 } }], [5900, { dr: "degetMare", b: { cr: 0.12, uf1: 0.5 } }], [7000, { f: "zambet", dr: "usor", b: {} }]] },
  lesin: { ms: 7600, numai: "verb", calm: 2, k: [ // rămas fără vieți: leșină, apoi își revine și te cheamă încă o dată
    [0, { f: "tresarit", am: "stop", b: { tx: -0.3, us: 1, sq: 0.06 }, v: 2.2 }], [260, { f: "panica", am: "scutur", b: { tx: -0.1, cp: -0.1, us: 0.8 }, o: { dz0: [0.5, 5.5], dz1: [0.5, 5.5, 3.1] } }],
    [760, { f: "lesinat", o: {}, am: "lesinate", b: { tx: -0.2, cp: -0.3, cr: 0.3, us: -0.6, rz: 0.9, y: -0.04, gri: 0.55, flacara: 0, pz0: 0.16, pz1: -0.1 }, v: 0.6, em: ["stele"] }],
    [1800, { f: "ametit", b: { tx: -0.1, cp: -0.24, cr: 0.34, us: -0.8, rz: 1.25, y: -0.06, gri: 0.6, flacara: 0 }, v: 0.4 }], [3600, { f: "somnoros", x: { ps1: 0.7 }, dr: "ceafa", b: { tx: 0.05, cp: 0.1, cr: -0.1, rz: 0.12, gri: 0.25 }, v: 0.9 }], [4400, { f: "necaz", x: { co0: 0.2, co1: 0.2 }, am: "ridic", b: { cr: 0.14, us: 1.2, gri: 0 }, v: 1.2, ochi: "tu" }],
    [5300, { f: "incurajare", x: {}, dr: "pumnGata", st: "sold", b: { tx: 0.06, cp: 0.1, us1: 0.3 }, v: 1.4 }], [5500, { b: { cp: -0.05, us1: 0.3 } }], [5700, { b: { cp: 0.1, us1: 0.3 } }], [5900, { dr: "degetMare", b: { cr: 0.12, uf1: 0.5 } }], [7000, { f: "zambet", dr: "usor", b: {} }]] },

  // ——— gâdilat (când apeși pe ea) ———
  gadilat: { ms: 1500, calm: 0, k: [[0, { f: "rade", am: "subCot", b: { tx: 0.18, cp: 0.06, us: 0.9, uf: 0.8, tz: 0.1 }, o: { tz: [0.07, 4.6], cr: [0.07, 4.6, 1], us0: [0.35, 9], us1: [0.35, 9], desc: [0.2, 9] }, v: 1.9 }], [800, { b: { tx: 0.1, cp: -0.08, us: 0.7, tz: -0.1 } }], [1200, { f: "bucuros", o: {}, am: "usor", b: {} }]] },
  ametit: { ms: 3000, calm: 1, k: [[0, { f: "uimit", am: "ridic", b: { tx: -0.1 }, v: 1.8 }], [250, { f: "ametit", am: "usor", b: { tx: 0.04, cr: 0.16 }, o: { tz: [0.12, 0.9], cr: [0.16, 0.9, 1], cy: [0.2, 0.9, 2], bz: [0.1, 0.9, 3] }, em: ["stele"], v: 0.9 }], [2200, { o: {}, f: "ranjet", dr: "ceafa", b: { cr: -0.12 }, ochi: "tu" }], [2700, { f: "zambet", dr: "usor", b: {} }]], rot: [[0, "ry", 2, 700]] },

  // ——— numai la FlashGame: fulgerul din deget · numai la VerbGame: zborul de partea cealaltă ———
  tinteste: { ms: 620, numai: "flash", calm: 0, k: [[0, { f: "hotarat", dr: "soldPumn", st: "tinta", b: { tx: 0.1, ty: -0.12, cp: 0.02, us0: 0.5, sq: -0.02, vant: 0.9 }, v: 5, ochi: "tinta", em: ["fulgere"] }], [150, { f: "ranjet", b: { tx: -0.12, ty: 0.1, us0: 0.8, vant: 1 }, v: 2 }]] },
  // ——— puterile (VerbGame) ———
  frig: { ms: 2400, calm: 1, k: [ // timpul înghețat: tremură și clănțăne, își freacă palmele, apoi se strânge în brațe
    [0, { f: "frig", am: "impreunate", b: { tx: 0.12, cp: 0.1, us: 0.8, uf: 0.4, sq: -0.06 }, o: { mx0: [0.026, 6.5], mx1: [0.026, 6.5, 3.14], tz: [0.016, 11], cr: [0.024, 11, 1], desc: [0.06, 13] }, v: 1.8, em: ["fulgi"] }],
    [1100, { st: "incrucisate", dr: "incrucisateSus", b: { tx: 0.14, cp: 0.14, us: 1, uf: 0.6, sq: -0.07, bz: 0.04 }, o: { tz: [0.02, 12], cr: [0.03, 12, 1], us0: [0.1, 12], us1: [0.1, 12, 2], desc: [0.05, 14] }, v: 1.5 }],
    [1900, { f: "zambet", am: "usor", o: {}, b: {} }]] },
  scut: { ms: 1800, calm: 1, k: [ // scutul: ridică palma ca pe un scut, apoi se îndreaptă mândru
    [0, { f: "hotarat", st: "stop", dr: "pumnGata", b: { tx: -0.1, cp: -0.05, ty: 0.14, us0: 0.5, sq: 0.03 }, v: 2, ochi: "tu", imp: { tx: -1.5 }, em: ["scut"] }],
    [700, { f: "mandru", st: "stop", dr: "degetMare", b: { tx: -0.04, cr: 0.08, ty: 0.06 } }],
    [1350, { f: "zambet", am: "usor", b: {} }]] },
  lansare: { ms: 1900, numai: "verb", calm: 1, k: [ // pleacă cu racheta: se adună, apoi pumnul sus și motoarele la maximum
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.22, cp: 0.2, sq: -0.13, us: -0.3, flacara: 0.5 }, v: 1.7 }],
    [260, { f: "bucuros", dr: "pumnSus", st: "inapoi", b: { tx: -0.12, cp: -0.26, sq: 0.07, us1: 1.1, flacara: 1.7, vant: 1 }, v: 2.2, em: ["linii"] }]] },
  parasuta: { ms: 2600, numai: "verb", calm: 0, k: [ // coboară ținându-se de sforile parașutei
    [0, { f: "bucuros", am: "ridic", b: { tx: -0.06, cp: -0.12, flacara: 0 }, o: { rz: [0.07, 0.55], cr: [0.05, 0.55, 1] }, v: 0.9, ochi: "tu" }],
    [1900, { f: "zambet" }]] },
  potrivesteCasca: { ms: 2400, numai: "verb", calm: 1, k: [ // își potrivește casca, cu amândouă mâinile
    [0, { f: "atent", am: "casca", b: { cp: 0.04, us: 0.4 }, v: 1.1, ochi: "tu" }],
    [500, { f: "incordat", x: { lc: 0, asim: 0.3 }, o: { cy: [0.06, 1.8], cr: [0.05, 1.8, 1] }, b: { cp: 0.02, us: 0.5 } }],
    [1450, { f: "zambet", x: {}, o: {}, b: { cp: -0.03, us: 0.3 } }],
    [1850, { am: "usor", b: {} }]] },
  ceasul: { ms: 2600, numai: "verb", oglinda: false, calm: 1, k: [ // se uită la ceasul de la mâna stângă (în dreapta ecranului)
    [0, { f: "atent", dr: "ceas", b: { cp: 0.26, cy: 0.2, cr: -0.05, us1: 0.3 }, ochi: [0.5, -0.92], v: 1.1 }],
    [1100, { f: "gandeste", x: { gx: 0.5, gy: -0.85 } }],
    [1700, { f: "zambet", x: {}, dr: "usor", b: {}, ochi: "tu" }]] },
  zbor: { ms: 980, numai: "verb", calm: 0, k: [[0, { f: "bucuros", am: "pumnJos", b: { tx: 0.2, sq: -0.06, flacara: 0.6 }, v: 1.8 }], [130, { f: "ranjet", dr: "zbor", st: "inapoi", b: { spre: 1, cp: -0.3, flacara: 1.25, us1: 0.6, pz0: -0.1, pz1: -0.06, pt: 0.7 }, v: 1.7 }], [760, { f: "bucuros", am: "ridic", b: { tx: -0.14, flacara: 0.9 }, v: 1.5, em: ["stelute"] }]] },
};

/** Ce gesturi se pot juca în fiecare stare; `tare`: când sunt mai multe răspunsuri bune la rând. */
export const STARI = {
  bine: { gesturi: [] }, atent: { gesturi: ["citeste"] },
  salut: { gesturi: ["salutMana", "salutDegete", "salutErou"] },
  bucurie: { gesturi: ["pumnul", "degetul", "arcul", "aplauze", "palma", "sufla", "dadada"], tare: ["saritura", "tumba", "piruieta", "biceps", "pumniMarunti", "dab", "pumnul", "palma", "arcul"] },
  dans: { gesturi: ["dansUmeri", "dansFloss", "dansSus", "dansTwist"] }, mandru: { gesturi: ["mandrie"] },
  uimit: { gesturi: ["mirare", "mirareMare"] }, tinteste: { gesturi: ["tinteste"] }, zbor: { gesturi: ["zbor"] },
  frica: { gesturi: ["au", "acopera", "fruntea", "mainiInCap", "ascuns"] }, trist: { gesturi: ["consolare", "ridicaUmerii"] }, panica: { gesturi: ["unghii", "agitat"] },
  gandeste: { gesturi: ["ganditor", "scarpina", "brateIncrucisate"] }, plictisit: { gesturi: ["ochiPesteCap", "casca", "tropaie", "seIntinde"] }, somn: { gesturi: ["atipeste"] },
  trezit: { gesturi: ["trezire"] }, frig: { gesturi: ["frig"] }, scut: { gesturi: ["scut"] }, lansare: { gesturi: ["lansare"] }, parasuta: { gesturi: ["parasuta"] }, gata: { gesturi: ["lesin", "lesinFulger"] }, gadilat: { gesturi: ["gadilat", "palma", "piruieta", "ametit"] },
};
/** Ce mai face când nu i se cere nimic. */
export const MARUNTE = ["seLeagana", "inRitm", "aranjeazaManusa", "mantia", "antenaAtinsa", "brateIncrucisate", "scarpina", "potrivesteCasca", "ceasul"];
