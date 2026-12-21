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
  salutMana: { ms: 2750, calm: 2, k: [ // te recunoaște (sprâncenele sar o clipă, ca la oameni), ridică mâna și flutură; fluturatul se domolește încet
    [0, { f: "zambet", dr: "fluturaMic", b: { tx: 0.07, cp: 0.12, cr: 0.04, us1: 0.2 }, ochi: "tu" }],
    [110, { x: { si0: 0.95, si1: 0.95, se0: 0.85, se1: 0.85, ps0: 1.18, ps1: 1.18 }, b: { tx: 0.03, cp: -0.04, cr: 0.06, us1: 0.3 }, v: 1.6 }],
    [300, { f: "bucuros", x: {}, dr: "flutura", st: "usor", b: { tx: -0.06, tz: 0.08, cr: 0.17, cp: -0.06, us1: 0.8, bz: -0.06 }, o: { dx1: [0.6, 2.6], mx1: [0.05, 2.6, 0.5] }, v: 1.35 }],
    [1050, { b: { tx: -0.04, tz: 0.06, cr: 0.12, cp: -0.03, us1: 0.72, bz: -0.05 }, o: { dx1: [0.42, 2.6], mx1: [0.034, 2.6, 0.5] } }],
    [1500, { f: "incurajare", dr: "fluturaMic", b: { tx: 0.02, cr: 0.1, cp: 0.04 }, o: { dx1: [0.18, 2.4] } }],
    [1900, { f: "zambet", dr: "sold", st: "usor", o: {}, b: { tz: -0.05, bz: 0.07, cr: -0.06 } }]] },
  salutDegete: { ms: 2300, calm: 2, k: [ // două degete la tâmplă, o mică plecăciune din cap, apoi le zvâcnește spre tine
    [0, { f: "atent", dr: "salutOstas", st: "sold", b: { cp: 0.1, cr: -0.08, us1: 0.5 }, v: 1.3, ochi: "tu" }],
    [330, { b: { cp: 0.18, cr: -0.06, us1: 0.55, tx: 0.04 }, v: 1.5 }],
    [500, { f: "cuochiul", dr: "victorie", b: { cp: -0.1, cr: 0.16, tz: 0.06, ty: -0.1, us1: 0.7 }, v: 2, imp: { cp: -2 } }],
    [800, { b: { cp: -0.06, cr: 0.13, tz: 0.05, ty: -0.08, us1: 0.6 }, v: 1.4 }],
    [1300, { f: "zambet", dr: "fluturaMic", b: { cr: 0.06 } }],
    [1700, { dr: "sold", b: { tz: -0.05, bz: 0.07 } }]] },
  salutErou: { ms: 2700, numai: "flash", calm: 2, k: [ // trage aer în piept, mâna la mască, bărbia sus, mantia tot mai în vânt
    [0, { f: "hotarat", dr: "pumnGata", st: "soldPumn", b: { tx: 0.12, cp: 0.14, sq: -0.05 }, ochi: "tu" }],
    [150, { b: { tx: 0.06, cp: 0.04, sq: 0.02, us: 0.3 }, v: 1.4 }],
    [300, { f: "mandru", dr: "salutOstas", b: { tx: -0.12, cp: -0.12, us1: 0.6, sq: 0.03, vant: 0.7 }, v: 1.6 }],
    [800, { b: { tx: -0.13, cp: -0.16, us1: 0.6, sq: 0.04, vant: 0.95 }, v: 1.1 }],
    [1300, { f: "cuochiul", dr: "victorie", b: { tx: -0.04, cr: 0.14, cp: -0.04, vant: 0.5 }, v: 1.6 }],
    [2000, { f: "zambet", dr: "soldPumn", b: { vant: 0.3 } }]] },

  // ——— un răspuns bun ———
  pumnul: { ms: 1650, calm: 2, k: [ // „da!”: își dă seama, adună pumnul jos, îl aruncă sus cu un salt mic, îl trage înapoi tare, un ecou mai mic, apoi răsuflă
    [0, { f: "incantat", dr: "pumnGata", st: "usor", b: { tx: -0.04, cp: -0.06, us: 0.25 }, v: 1.8, ochi: "tu" }],
    [110, { f: "hotarat", dr: "pumnJos", st: "pumnGata", b: { tx: 0.24, cp: 0.22, sq: -0.1, us: -0.22, ty: 0.16, tz: -0.04 }, v: 1.7 }],
    [250, { f: "rade", dr: "pumnSus", st: "pumnJos", b: { tx: -0.14, tz: 0.1, cp: -0.26, cr: 0.1, us1: 1.25, sq: 0.05, ty: -0.2 }, v: 2.3, em: ["linii"] }],
    [520, { f: "ranjet", dr: "pumnGata", st: "pumnGata", b: { tx: 0.16, cp: 0.1, sq: -0.08, us: 0.45, ty: 0.06 }, v: 2.4 }],
    [700, { b: { tx: 0.05, cp: -0.02, us: 0.35 }, v: 1.6 }],
    [800, { f: "bucuros", b: { tx: 0.12, cp: 0.06, sq: -0.04, us: 0.42 }, v: 2.2 }],
    [1000, { dr: "pumnGata", st: "usor", b: { tx: -0.02, cp: -0.05, us: 0.2, ty: 0.03 }, v: 1.3 }],
    [1330, { f: "zambet", dr: "sold", st: "usor", b: { tz: -0.05, bz: 0.07, cp: 0.02 }, v: 1 }]], salt: [[260, 0.2, 320]] },
  degetul: { ms: 1800, calm: 2, k: [ // degetul mare sus și cu ochiul: îl ridică dintr-un avânt mic, îl ține, face cu ochiul, îl mai saltă o dată
    [0, { f: "zambet", dr: "pumnGata", st: "sold", b: { cp: 0.12, tx: 0.08, ty: 0.06 }, v: 1.5, ochi: "tu" }],
    [120, { dr: "pumnJos", b: { cp: 0.06, tx: 0.1, ty: 0.12, us1: -0.1 }, v: 1.8 }],
    [230, { f: "incurajare", dr: "degetMare", b: { ty: -0.27, tx: -0.06, tz: 0.04, cr: 0.17, cy: 0.12, us1: 0.38, uf1: 0.75, bz: 0.07 }, v: 2.1, imp: { my1: 2.2 } }],
    [620, { f: "cuochiul", b: { ty: -0.25, tx: -0.03, tz: 0.04, cr: 0.21, cy: 0.13, cp: 0.08, us1: 0.36, uf1: 0.72, bz: 0.07 }, v: 1.4 }],
    [980, { f: "incurajare", b: { ty: -0.22, cr: 0.13, cy: 0.1, uf1: 0.6, bz: 0.07, us1: 0.42 }, v: 1.6, imp: { my1: 1.2 } }],
    [1180, { b: { ty: -0.2, cr: 0.1, cy: 0.08, uf1: 0.55, bz: 0.06, us1: 0.3 } }],
    [1450, { f: "zambet", dr: "usor", b: { tz: -0.04, bz: 0.06 }, v: 1 }]] },
  arcul: { ms: 1650, calm: 2, k: [ // două degete spre tine: „tu ești!”, cu un pas mic de dans și o clătinare din cap
    [0, { f: "mandru", am: "pumnGata", b: { tx: -0.1, cp: -0.04, us: 0.5 }, v: 1.5, ochi: "tu" }],
    [110, { b: { tx: -0.14, cp: 0.04, us: 0.3, ty: -0.08, bz: 0.04 }, v: 1.7 }],
    [230, { f: "cuochiul", am: "tuEsti", b: { tx: 0.13, cp: -0.06, cr: 0.16, ty: 0.15, uf: 0.85, bz: -0.06 }, v: 2.4, em: ["scantei"] }],
    [470, { b: { tx: -0.06, cp: -0.12, cr: 0.15, us: 0.5, bz: -0.06, ty: 0.06 }, v: 2 }],
    [640, { f: "bucuros", b: { tx: 0.09, cr: 0.11, uf: 0.55, ty: -0.05 }, v: 1.8 }],
    [820, { b: { tx: 0.04, cr: -0.06, uf: 0.5, ty: -0.08, cp: -0.04 }, v: 1.6 }],
    [1250, { f: "zambet", dr: "usor", st: "sold", b: { bz: 0.06 }, v: 1 }]] },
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
  dadada: { ms: 1450, calm: 0, k: [ // dă din cap, mulțumit: trei dături, tot mai mici, cu capul puțin aplecat într-o parte
    [0, { f: "zambet", am: "usor", b: { cp: 0.17, tx: 0.03, us: 0.08 }, v: 1.7, ochi: "tu" }], [165, { b: { cp: -0.09, us: 0.14 } }],
    [330, { f: "incurajare", b: { cp: 0.14, cr: 0.07 } }], [490, { b: { cp: -0.06, cr: 0.09, us: 0.1 } }], [640, { b: { cp: 0.09, cr: 0.1 } }],
    [800, { f: "zambet", b: { cp: -0.02, cr: 0.09, us: 0.04 } }], [1050, { b: { cr: 0.06 }, v: 1.1 }]] },
  ok: { ms: 1700, calm: 2, k: [ // „perfect!”: ridică mâna în dreptul umărului, face cerc din arătător și degetul mare, dă o dată din cap, apoi o lasă
    [0, { f: "zambet", dr: "pumnGata", st: "usor", b: { tx: 0.05, cp: 0.08, us1: 0.15 }, v: 1.4, ochi: "tu" }],
    [190, { f: "incantat", dr: "ok", b: { tx: -0.04, cp: -0.06, cr: 0.12, cy: 0.1, ty: -0.12, us1: 0.35, uf1: 0.3, bz: 0.05 }, v: 2, imp: { my1: 1.4 } }],
    [520, { f: "cuochiul", b: { tx: -0.02, cp: 0.1, cr: 0.14, cy: 0.1, ty: -0.12, us1: 0.32, uf1: 0.3, bz: 0.05 }, v: 1.5 }],
    [740, { f: "zambet", b: { tx: -0.03, cp: -0.02, cr: 0.12, cy: 0.08, ty: -0.1, us1: 0.3, uf1: 0.28, bz: 0.05 }, v: 1.3 }],
    [1150, { dr: "usor", b: { cr: 0.04, bz: 0.04 }, v: 1.1 }],
    [1450, { f: "zambet", b: {} }]] },
  palma: { ms: 1750, calm: 2, k: [ // „bate palma!”, spre ecran: își ia avânt, lovește, palma sare înapoi, o scutură (a usturat!), apoi degetul mare
    [0, { f: "bucuros", dr: "flutura", st: "pumnGata", b: { tx: -0.14, ty: 0.25, us1: 0.85, cr: 0.06 }, v: 1.6, ochi: "tu" }],
    [140, { b: { tx: -0.18, ty: 0.32, us1: 0.95, cr: 0.08, cp: 0.04 }, v: 1.8 }],
    [260, { f: "rade", dr: "stop", b: { tx: 0.17, ty: -0.23, uf1: 1.25, us1: 0.4, cp: -0.08, cr: 0.1 }, v: 2.8, em: ["linii"] }],
    [400, { b: { tx: -0.06, ty: -0.04, us1: 0.62, uf1: 0.6 }, v: 2.2 }],
    [560, { f: "ranjet", dr: "scutur", b: { tx: 0.02, cr: 0.12, us1: 0.4 }, o: { mx1: [0.03, 9], my1: [0.015, 9, 1.6] }, v: 1.8 }],
    [900, { f: "bucuros", dr: "degetMare", st: "sold", o: {}, b: { cr: 0.12, uf1: 0.5 }, v: 1.6 }],
    [1380, { f: "zambet", dr: "usor", b: {}, v: 1 }]] },
  sufla: { ms: 1700, numai: "flash", calm: 2, k: [ // suflă în deget, ca după o împușcătură
    [0, { f: "hotarat", dr: "arata", st: "soldPumn", b: { tx: -0.1, us1: 0.4 }, v: 2 }],
    [220, { f: "mandru", dr: "arataSus", b: { ty: -0.14, cr: -0.06 }, v: 1.5 }],
    [470, { f: "usurat", dr: "unghii", x: { ps0: 0.6, ps1: 0.6 }, b: { ty: -0.14, cp: 0.1, cr: -0.12 }, v: 1.5, em: ["abur"] }],
    [1000, { f: "cuochiul", dr: "victorie", x: {}, b: { cr: 0.14, tz: 0.05, cp: -0.08 }, v: 1.7, ochi: "tu" }], [1450, { f: "zambet", dr: "soldPumn", b: {} }]] },

  // ——— mai multe la rând ———
  saritura: { ms: 1800, calm: 2, k: [ // își dă seama, se ghemuiește cu brațele în spate, sare cu brațele sus, strânge genunchii în aer, aterizează moale, pumnii
    [0, { f: "incantat", am: "usor", b: { tx: 0.06, us: 0.2 }, v: 1.8 }],
    [100, { f: "hotarat", am: "inapoi", b: { tx: 0.36, cp: -0.1, sq: -0.17, us: -0.32 }, v: 1.8 }],
    [290, { f: "rade", am: "palmeSus", b: { tx: -0.13, cp: -0.24, us: 1.25, sq: 0.1, pt: 0.5, pz0: -0.14, pz1: 0.1, py0: 0.17, py1: 0.05, px0: -0.06, px1: 0.06 }, v: 2.3, em: ["scantei"] }],
    [560, { b: { tx: -0.08, cp: -0.18, us: 1.1, sq: 0.06, pt: 0.6, pz0: -0.2, pz1: 0.16, py0: 0.24, py1: 0.12 }, v: 1.8 }],
    [850, { f: "bucuros", am: "ridic", b: { tx: 0.2, sq: -0.13, cp: -0.04 }, v: 1.9 }],
    [1050, { am: "pumnGata", b: { tx: -0.05, us: 0.6, cp: -0.1 }, o: { my0: [0.04, 5.5], my1: [0.04, 5.5] }, v: 1.6 }],
    [1500, { f: "zambet", am: "usor", o: {}, b: {} }]], salt: [[290, 0.42, 560]] },
  tumba: { ms: 2000, numai: "verb", calm: 3, k: [ // salt pe spate, cum se poate numai în spațiu: brațele sus la desprindere, strânse în rotire (se rotește mai iute), deschise la aterizare
    [0, { f: "hotarat", am: "inapoi", b: { tx: 0.4, cp: 0.1, sq: -0.08 }, v: 1.5 }],
    [160, { f: "rade", am: "palmeSus", b: { tx: 0.12, cp: 0.06, us: 0.8, flacara: 1 }, v: 2.2 }],
    [290, { am: "subCot", b: { tx: 0.5, cp: 0.3, py: 0.24, pz: 0.12, flacara: 1 }, v: 2.4 }],
    [740, { f: "bucuros", am: "palmeSus", b: { tx: -0.16, cp: -0.16, us: 1, pe: 0.5, flacara: 0.8 }, v: 2, em: ["scantei"] }], [1450, { f: "ranjet", dr: "degetMare", st: "sold", b: { cr: 0.14, uf1: 0.5 }, ochi: "tu" }], [1800, { f: "zambet", dr: "usor", b: {} }]], salt: [[160, 0.3, 760]], rot: [[200, "rx", -1, 680]] },
  piruieta: { ms: 2000, calm: 3, k: [ // ca patinatorii: pornește cu brațele desfăcute, le strânge la piept și se rotește tot mai iute, apoi le deschide și se oprește moale
    [0, { f: "zambet", st: "plutesc", dr: "ridic", b: { ty: 0.5, sq: -0.07, tx: 0.06 }, v: 1.6 }],
    [170, { f: "bucuros", am: "plutesc", b: { sq: 0.05, us: 0.3, vant: 1 }, v: 2 }],
    [290, { am: "incrucisate", b: { sq: 0.06, us: 0.45, tx: -0.03, vant: 1 }, v: 2.6 }],
    [650, { f: "rade", am: "ridic", b: { tx: -0.1, cp: -0.12, sq: -0.06, us: 0.7, tz: 0.06, cr: 0.12 }, v: 2, em: ["scantei"], ochi: "tu" }], [1350, { f: "mandru", am: "soldPumn", b: { tx: -0.06, cp: -0.08 } }], [1800, { f: "zambet", b: {} }]], salt: [[170, 0.16, 620]], rot: [[160, "ry", 1, 680]] },
  rucsac: { ms: 2400, numai: "verb", calm: 2, k: [ // pornește rucsacul: se ghemuiește, flacăra izbucnește și urcă drept, cu pumnul sus ca un supererou; plutește o clipă, apoi coboară moale
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.26, cp: 0.16, sq: -0.14, us: -0.25, flacara: 0.4 }, v: 1.6 }],
    [240, { f: "rade", dr: "zbor", st: "inapoi", b: { tx: -0.1, cp: -0.22, sq: 0.08, us1: 1.1, flacara: 1.8, vant: 1, pt: 0.35, pz0: -0.06, pz1: 0.04 }, v: 2.2, em: ["linii"] }],
    [900, { f: "bucuros", b: { tx: -0.06, cp: -0.14, us1: 1, flacara: 1.2, vant: 0.8, pt: 0.3 }, v: 1.2, em: ["scantei"] }],
    [1450, { f: "incantat", am: "ridic", b: { tx: 0.04, flacara: 0.8, pt: 0.1 }, v: 1.3 }],
    [1900, { f: "zambet", dr: "degetMare", st: "sold", b: { cr: 0.1, uf1: 0.4, flacara: 0.2 }, v: 1.3, ochi: "tu" }],
    [2200, { f: "zambet", am: "usor", b: {} }]], salt: [[240, 0.55, 1500]] },
  victorie: { ms: 2600, calm: 2, k: [ // victoria: se adună, apoi amândoi pumnii sus, capul pe spate, cât ține ovația; doi pumni trași în jos („da!”), apoi semnul victoriei, cu ochiul
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.2, cp: 0.18, sq: -0.1, us: -0.2 }, v: 1.6 }],
    [230, { f: "rade", am: "pumnSus", b: { tx: -0.18, cp: -0.36, sq: 0.06, us: 1.15, vant: 1, flacara: 1 }, v: 2.1, em: ["scantei"] }],
    [700, { f: "incantat", b: { tx: -0.2, cp: -0.4, cr: 0.05, sq: 0.05, us: 1.2, vant: 1, flacara: 0.9 }, v: 0.8 }],
    [1450, { f: "ranjet", am: "pumnGata", b: { tx: 0.16, cp: 0.12, sq: -0.08, us: 0.5 }, v: 2.2 }],
    [1640, { b: { tx: 0.1, cp: 0.06, sq: -0.04, us: 0.6 }, v: 1.6 }],
    [2000, { f: "cuochiul", dr: "victorie", st: "sold", b: { tx: -0.06, cp: -0.04, cr: 0.12, us1: 0.4, vant: 0.7 }, v: 1.3, ochi: "tu" }],
    [2400, { f: "zambet", am: "usor", b: {} }]], salt: [[240, 0.16, 460]] },
  dublaTumba: { ms: 2700, numai: "verb", calm: 3, k: [ // două salturi pe spate, legate, cu rucsacul aprins: se adună, se desprinde cu brațele sus, se strânge ghem (se rotește mai iute), se deschide la aterizare
    [0, { f: "hotarat", am: "inapoi", b: { tx: 0.42, cp: 0.12, sq: -0.1 }, v: 1.5 }],
    [170, { f: "rade", am: "palmeSus", b: { tx: 0.1, cp: 0.06, us: 0.8, flacara: 1.4 }, v: 2.2 }],
    [300, { am: "subCot", b: { tx: 0.55, cp: 0.32, py: 0.26, pz: 0.14, flacara: 1.4 }, v: 2.6 }],
    [1260, { f: "bucuros", am: "palmeSus", b: { tx: -0.16, cp: -0.16, us: 1, pe: 0.5, flacara: 0.8 }, v: 2, em: ["scantei"] }],
    [1880, { f: "incantat", am: "ridic", b: { tx: -0.1, cp: -0.12, us: 0.6, vant: 0.8 }, ochi: "tu" }],
    [2350, { f: "zambet", am: "usor", b: {} }]], salt: [[170, 0.55, 1240]], rot: [[210, "rx", -2, 1150]] },
  biceps: { ms: 2000, calm: 2, k: [ // își arată mușchii: se adună, ridică brațele, se uită la unul, apoi la celălalt, îi strânge de două ori, face cu ochiul
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.14, sq: -0.06, cp: 0.1, us: -0.1 }, v: 1.5 }],
    [120, { b: { tx: 0.18, sq: -0.08, cp: 0.14, us: -0.2 }, v: 1.6 }],
    [260, { f: "ranjet", am: "biceps", b: { tx: -0.12, us: 0.82, cp: -0.06, cy: 0.42, cr: -0.06 }, v: 2, ochi: [0.8, 0.2] }],
    [560, { b: { tx: -0.1, us: 0.95, cp: -0.08, cy: 0.4, cr: -0.07 }, v: 2.2, imp: { my1: 1.4 } }],
    [780, { f: "mandru", b: { tx: -0.12, us: 0.9, cp: -0.06, cy: -0.42, cr: 0.06 }, ochi: [-0.8, 0.2], v: 1.8 }],
    [1010, { b: { tx: -0.1, us: 1, cp: -0.08, cy: -0.4, cr: 0.07 }, v: 2.2, imp: { my0: 1.4 } }],
    [1260, { f: "cuochiul", b: { tx: -0.1, us: 0.8, cr: 0.12 }, ochi: "tu", v: 1.6 }],
    [1700, { f: "zambet", am: "usor", b: {}, v: 1 }]] },
  pumniMarunti: { ms: 1700, calm: 1, k: [ // pumnii strânși la gură, tremurând de bucurie; apoi îi ridică pe amândoi, cu un salt mic
    [0, { f: "incantat", am: "gura", b: { tx: 0.06, cp: 0.04, us: 0.6 }, v: 1.6, ochi: "tu" }],
    [300, { f: "rade", am: "pumnGata", b: { tx: 0.1, cp: -0.1, us: 1, sq: -0.03 }, o: { my0: [0.035, 7.5], my1: [0.035, 7.5, 3.1], sq: [0.018, 7.5] }, v: 1.8 }],
    [760, { b: { tx: 0.12, cp: -0.06, us: 1.05, sq: -0.04, cr: 0.06 }, o: { my0: [0.03, 8.2], my1: [0.03, 8.2, 2.6], sq: [0.015, 8.2] } }],
    [1120, { f: "bucuros", am: "pumnSus", o: {}, b: { tx: -0.1, cp: -0.16, us: 1.1 }, v: 2, em: ["scantei"] }],
    [1500, { f: "zambet", am: "usor", b: {}, v: 1.1 }]], salt: [[1120, 0.16, 300]] },
  dab: { ms: 1800, calm: 2, k: [ // își ia avânt, „dab” cu capul în cot, ține o clipă, se ridică râzând
    [0, { f: "mandru", am: "pumnGata", b: { tx: 0.08, us: 0.3 }, v: 1.6 }],
    [110, { b: { tx: -0.06, us: 0.45, ty: 0.12, tz: -0.06, cr: -0.06 }, v: 1.8 }],
    [230, { f: "asculta", dr: "intinsSus", st: "dab", b: { tx: 0.2, tz: 0.2, cp: 0.36, cy: -0.4, cr: 0.16, us1: 0.8, us0: 0.9, bz: -0.1, pe1: 0.5 }, v: 2.7, em: ["linii"] }],
    [620, { b: { tx: 0.22, tz: 0.21, cp: 0.38, cy: -0.42, cr: 0.17, us1: 0.82, us0: 0.92, bz: -0.1, pe1: 0.5 }, v: 1.2 }],
    [880, { f: "ranjet", am: "pumnGata", b: { tx: -0.02, cr: 0.12, us: 0.4 }, v: 1.7, ochi: "tu" }],
    [1100, { f: "rade", b: { tx: -0.04, cr: 0.06, us: 0.45, cp: -0.06 }, v: 1.6 }],
    [1450, { f: "zambet", dr: "sold", st: "usor", b: { bz: 0.06 }, v: 1 }]] },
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
  mirare: { ms: 2500, calm: 3, k: [ // „privirea dublă”: vede, își ia ochii, apoi se întoarce brusc, cu sprâncenele sus
    [0, { f: "bine", x: { ps0: 0, ps1: 0 }, am: "usor", b: { cp: 0.06 }, v: 1.5 }],
    [110, { f: "atent", x: {}, b: { cp: 0.02, cy: 0.12, tx: 0.03 }, v: 1.6, ochi: "tinta" }],
    [300, { f: "bine", b: { cp: 0.04, cy: -0.1, tx: 0.02 }, v: 1.4, ochi: [-0.6, 0.1] }],
    [470, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, cp: -0.06, us: 1, sq: 0.05, cz: -0.02, cy: 0.08 }, v: 2.6, em: ["exclama"], ochi: "tinta" }],
    [760, { f: "uimit", am: "obrajii", b: { tx: 0.04, cp: -0.04, cr: 0.08, us: 0.9, cz: 0.02 }, v: 1.5 }],
    [1250, { f: "incantat", am: "impreunate", b: { tx: 0.05, cr: -0.12, cp: -0.06, us: 0.7 }, o: { sq: [0.012, 5] }, em: ["scantei"], ochi: "tu" }],
    [2000, { f: "hotarat", am: "pumnGata", o: {}, b: { tx: 0.1, cp: 0.06, us: 0.2 }, v: 1.5 }]] },
  mirareMare: { ms: 2400, calm: 2, k: [ // se apleacă să vadă mai bine, îi cade falca, se trage înapoi, apoi arată și strânge pumnii
    [0, { f: "atent", am: "usor", b: { tx: 0.1, cp: 0.02, cz: 0.03 }, ochi: "tinta" }],
    [260, { b: { tx: 0.14, cp: 0.06, cz: 0.05 }, v: 0.9 }],
    [420, { f: "uimit", dr: "gura", st: "usor", b: { tx: -0.1, cp: -0.05, us1: 0.6 }, v: 2, em: ["exclama"] }],
    [700, { b: { tx: -0.15, cp: -0.1, us1: 0.7, us0: 0.3 }, v: 1.4 }],
    [1000, { f: "incantat", dr: "arata", st: "pumnGata", b: { tx: 0.06, ty: -0.14, cr: 0.1, uf1: 0.5 }, v: 1.7 }],
    [1500, { f: "bucuros", am: "pumnGata", b: { us: 0.8, cp: -0.08 }, o: { my0: [0.03, 7], my1: [0.03, 7] }, ochi: "tu" }],
    [2050, { f: "hotarat", o: {}, b: { tx: 0.08, cp: 0.05 } }]] },

  // ——— o greșeală: tresare, strânge din dinți, se uită ———
  au: { ms: 1650, calm: 1, k: [ // tresare, strânge din dinți (de două ori, a doua oară mai încet), trage cu ochiul, apoi clatină din cap
    [0, { f: "tresarit", am: "stop", b: { tx: -0.26, cp: -0.06, us: 1.1, sq: 0.05, cz: -0.02 }, v: 2.6, em: ["linii"] }],
    [200, { f: "au", am: "strans", b: { tx: 0.12, cp: 0.12, cr: 0.16, us: 1.3, uf: 0.7, sq: -0.05, tz: 0.06 }, v: 2 }],
    [430, { b: { tx: 0.15, cp: 0.15, cr: 0.1, us: 1.2, uf: 0.75, sq: -0.06, tz: 0.04 }, v: 2.2 }],
    [760, { f: "au", x: { ps1: 0.9, si1: 0.7, pi1: 0.2, gx: 0.2 }, b: { tx: 0.06, cp: 0.06, cr: 0.12, us: 1, uf: 0.5, sq: -0.03 }, v: 1.3, ochi: "tinta" }],
    [1080, { f: "necaz", x: {}, am: "josMoale", b: { tx: 0.1, cp: 0.12, us: -0.1, cy: 0.1 }, v: 1.2 }],
    [1230, { b: { tx: 0.1, cp: 0.12, us: -0.15, cy: -0.1 } }], [1390, { b: { tx: 0.12, cp: 0.13, us: -0.2, cy: 0.03 } }]] },
  acopera: { ms: 2000, calm: 2, k: [ // își pune mâinile la ochi, tremură puțin, apoi se uită printre degete
    [0, { f: "tresarit", am: "stop", b: { tx: -0.2, us: 0.9, sq: 0.04 }, v: 2.4 }],
    [190, { f: "au", x: { ps1: 0, pi1: 0.9 }, am: "ochi", b: { tx: 0.16, cp: 0.22, us: 0.9, uf: 0.6, sq: -0.04 }, v: 2.1 }],
    [480, { b: { tx: 0.18, cp: 0.25, us: 1, uf: 0.65, sq: -0.05 }, o: { cy: [0.035, 6.5], us: [0.04, 6.5] }, v: 1.6 }],
    [950, { f: "tresarit", x: { desc: 0.1, co0: -0.5, co1: -0.5, pal: 0 }, am: "ochiPrintre", o: {}, b: { tx: 0.08, cp: 0.06, us: 0.7, uf: 0.5 }, v: 1.4, ochi: "tinta" }],
    [1300, { b: { tx: 0.07, cp: 0.04, us: 0.65, uf: 0.45, cr: 0.05 }, v: 1.1 }],
    [1600, { f: "necaz", x: {}, am: "obrajii", b: { tx: 0.06, cp: 0.08, cr: 0.08, us: 0.4 } }]] },
  fruntea: { ms: 1850, calm: 1, k: [ // palma la frunte: „cum de n-am văzut?”; oftează cu ochii închiși, clatină din cap, apoi se scarpină la ceafă
    [0, { f: "tresarit", dr: "fluturaMic", st: "usor", b: { tx: -0.14, cp: -0.08, us1: 0.7 }, v: 2.3 }],
    [230, { f: "au", x: { ps0: 0, ps1: 0, pi0: 0.6, pi1: 0.6, nas: 0.4 }, dr: "frunte", b: { tx: 0.14, cp: 0.3, cr: -0.06, us1: 0.9, uf1: 0.4 }, v: 2.4, em: ["linii"] }],
    [400, { b: { tx: 0.17, cp: 0.34, cr: -0.08, us1: 0.95, uf1: 0.45 }, v: 1.8 }],
    [640, { f: "ofteaza", x: {}, b: { tx: 0.14, cp: 0.28, cr: -0.06, us1: 0.8 }, o: { cy: [0.16, 1.7] }, v: 1, em: ["abur"] }],
    [1200, { o: {}, b: { tx: 0.1, cp: 0.18, cr: -0.02, us1: 0.7 }, v: 1.1 }],
    [1450, { f: "necaz", dr: "ceafa", b: { tx: 0.05, cp: 0.08, cr: 0.14, us1: 0.6 }, ochi: "tu" }]] },
  mainiInCap: { ms: 1750, calm: 1, k: [ // mâinile în cap, se clatină, apoi le lasă jos încet, cu umerii căzuți
    [0, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, us: 0.8 }, v: 2.4, em: ["exclama"] }],
    [220, { f: "panica", am: "crestetAmandoua", b: { tx: -0.1, cp: -0.1, us: 1, sq: 0.03 }, o: { tz: [0.05, 2.4], cr: [0.06, 2.4, 1] }, v: 1.9 }],
    [950, { f: "au", o: {}, b: { tx: 0.12, cp: 0.16, us: 0.8 } }],
    [1200, { f: "necaz", b: { tx: 0.14, cp: 0.18, us: 0.6, cr: 0.05 }, v: 1.1 }],
    [1420, { am: "josMoale", b: { tx: 0.1, cp: 0.12, us: -0.15 }, v: 0.9 }]] },

  hopa: { ms: 1750, calm: 2, k: [ // „hopa!”: umerii sar la urechi, mâna la gură, ochii mari; apoi un zâmbet stânjenit și mâna la ceafă
    [0, { f: "tresarit", dr: "fluturaMic", st: "usor", b: { tx: -0.16, cp: -0.06, us: 1.1, sq: 0.04 }, v: 2.6, em: ["exclama"] }],
    [170, { f: "au", dr: "gura", b: { tx: 0.06, cp: 0.08, us: 1.25, uf: 0.5, sq: -0.03 }, v: 2.1 }],
    [520, { b: { tx: 0.08, cp: 0.1, cr: 0.08, us: 1.15, uf: 0.5 }, v: 1.4, ochi: "tinta" }],
    [900, { f: "ranjet", dr: "ceafa", b: { tx: 0.04, cp: 0.12, cr: 0.16, us: 0.5, uf: 0.2 }, v: 1.4, ochi: "tu" }],
    [1150, { b: { tx: 0.04, cp: 0.1, cr: 0.12, us: 0.45 }, v: 1.1 }],
    [1450, { f: "zambet", dr: "usor", b: { cr: 0.05 }, v: 1 }]] },
  pacat: { ms: 1900, calm: 2, k: [ // „ah, păcat!”: pocnește o dată din degete, cu mâna aruncată în jos, își lasă capul pe spate și oftează, apoi se adună
    [0, { f: "tresarit", dr: "pocnesteSus", st: "usor", b: { tx: -0.08, cp: -0.06, us1: 0.6, ty: -0.08 }, v: 2.2 }],
    [210, { f: "necaz", dr: "pocneste", b: { tx: 0.14, cp: 0.12, us1: 0.3, ty: 0.1, sq: -0.04 }, v: 2.6, em: ["linii"] }],
    [440, { dr: "josStrans", b: { tx: 0.08, cp: 0.06, us1: 0.1, ty: 0.06 }, v: 1.6 }],
    [700, { f: "ofteaza", dr: "usor", b: { tx: -0.1, cp: -0.3, cr: -0.06, us: 0.4 }, v: 0.9, em: ["abur"] }],
    [1250, { f: "necaz", b: { tx: 0.08, cp: 0.12, cr: 0.06, us: -0.2 }, v: 0.9, ochi: "tu" }],
    [1600, { f: "incurajare", b: { cr: 0.04 }, v: 1 }]] },
  genunchi: { ms: 3200, calm: 2, k: [ // cade în genunchi, cu pumnii spre cer („de ce, univers?!”, ca în filme); apoi oftează, se ridică și zâmbește strâmb, cu mâna la ceafă
    [0, { f: "tresarit", am: "stop", b: { tx: -0.2, us: 0.9, sq: 0.04 }, v: 2.2, em: ["exclama"] }],
    [260, { f: "panica", am: "pumnGata", b: { tx: 0.25, cp: 0.15, us: 0.4, y: -0.12, sq: -0.06, pz0: -0.05, pz1: 0.05 }, v: 1.6 }],
    [560, { f: "au", am: "pumnSus", b: { ry: 0.5, tx: -0.2, cp: -0.42, cy: -0.3, y: -0.28, us: 1.2, pz0: -0.27, pz1: -0.25, px0: -0.03, px1: 0.03, pt: 1.1 }, v: 1.5 }],
    [1400, { f: "necaz", am: "josMoale", b: { ry: 0.45, tx: 0.3, cp: 0.3, cy: -0.25, y: -0.29, us: -0.5, pz0: -0.27, pz1: -0.25, px0: -0.03, px1: 0.03, pt: 1.1 }, v: 1, em: ["abur"] }],
    [2100, { f: "hotarat", am: "pumnGata", b: { ry: 0.2, tx: 0.2, cp: 0.05, y: -0.1, us: 0.2, pz0: -0.06, pz1: 0.02 }, v: 1.2 }],
    [2450, { f: "ranjet", dr: "ceafa", st: "usor", b: { tx: 0.02, cr: 0.12, us: 0.3 }, v: 1.2, ochi: "tu" }],
    [2900, { f: "zambet", am: "usor", b: {} }]] },
  deriva: { ms: 3600, numai: "verb", calm: 2, k: [ // i se desprind cizmele de podea: se ridică încet, se dă peste cap în gol și dă din mâini ca înotând; pornește rucsacul, aterizează și își potrivește casca
    [0, { f: "tresarit", am: "stop", b: { tx: -0.12, us: 0.8 }, v: 2, em: ["exclama"] }],
    [300, { f: "uimit", am: "plutesc", b: { tx: -0.05, us: 0.6, pz0: 0.06, pz1: -0.08, pt: 0.2 }, v: 0.9, o: { dz0: [0.35, 1.6], dz1: [0.35, 1.6, 2.4], my0: [0.05, 1.6], my1: [0.05, 1.6, 2.4], py0: [0.04, 1.3], py1: [0.04, 1.3, 1.5] } }],
    [1500, { f: "panica", b: { tx: 0.1, cp: 0.1, us: 0.8, pz0: 0.1, pz1: -0.1, pt: 0.3 }, v: 1 }],
    [2300, { f: "hotarat", am: "pumnJos", o: {}, b: { tx: 0.15, cp: 0.08, us: 0.3, flacara: 1.2 }, v: 1.6, em: ["linii"] }],
    [2800, { f: "usurat", am: "casca", b: { cp: 0.04, us: 0.4, flacara: 0.3 }, v: 1.2 }],
    [3300, { f: "zambet", am: "usor", b: {} }]], salt: [[260, 0.5, 2400]], rot: [[500, "rz", 1, 1800]] },
  ascuns: { ms: 2300, laFoaie: true, calm: 2, k: [ // se pitește, apoi scoate numai ochii
    [0, { f: "tresarit", am: "stop", b: { tx: -0.16, us: 1, y: 0.12, sq: 0.04 }, v: 2.4, em: ["exclama"] }], [170, { f: "au", x: { ps0: 0, ps1: 0 }, am: "margine", b: { y: -1.05, cp: 0.2, us: 1, sq: -0.05 }, v: 1.9 }], [950, { f: "tresarit", x: { pal: 0, desc: 0 }, am: "margine", b: { y: -0.5, cp: -0.05, us: 0.9 }, v: 0.8, ochi: "tinta" }],
    [1450, { ochi: "tu" }], [1800, { f: "necaz", x: {}, am: "margine", b: { y: -0.16, cr: 0.1, us: 0.5 }, v: 0.9 }]] },

  // ——— după greșeală: oftează, apoi te încurajează ———
  consolare: { ms: 4200, calm: 3, k: [
    [0, { f: "trist", am: "josMoale", b: { tx: 0.2, cp: 0.24, cr: 0.07, us: -0.9, uf: 0.9, sq: -0.03, pe: -0.3 }, v: 0.8 }],
    [700, { f: "ofteaza", b: { tx: 0.08, cp: 0.1, us: 0.5, uf: 0.4 }, v: 0.7, em: ["abur"] }], [1150, { f: "necaz", b: { tx: 0.14, cp: 0.16, us: -0.8, uf: 0.7 }, v: 0.7, ochi: "tu" }],
    [1750, { f: "cald", dr: "inima", b: { tx: 0.02, cp: 0.04, cr: -0.15, us: -0.1, bz: 0.05 }, v: 0.9, ochi: "tu", em: ["inimi"] }], [2650, { f: "incurajare", dr: "pumnGata", b: { tx: 0.06, cp: 0.1, cr: -0.06, us1: 0.3 }, v: 1.4 }], [2830, { b: { tx: 0.02, cp: -0.05, us1: 0.3 } }], [3000, { b: { tx: 0.06, cp: 0.1, us1: 0.3 } }],
    [3180, { dr: "degetMare", b: { cr: 0.1, cp: -0.02, uf1: 0.4 } }], [3900, { f: "zambet", dr: "usor", b: {} }]] },
  ridicaUmerii: { ms: 3700, calm: 2, k: [ // „se mai întâmplă!”: oftează, ridică din umeri cu palmele în sus, îi lasă să cadă, apoi degetul mare
    [0, { f: "trist", am: "josMoale", b: { tx: 0.16, cp: 0.2, us: -0.8, uf: 0.7 }, v: 0.9 }],
    [600, { f: "ofteaza", b: { tx: 0.1, cp: 0.12, us: 0.2, uf: 0.4 }, v: 0.9, em: ["abur"] }],
    [800, { f: "necaz", x: { si0: 0.9, si1: 0.9, co0: -0.1, co1: -0.1, lat: 0.35, bot: 0.5 }, am: "ridic", b: { tx: -0.05, cp: 0.02, cr: 0.18, us: 1.4 }, v: 1.5, ochi: "tu" }],
    [1250, { b: { tx: -0.05, cp: 0.03, cr: 0.2, us: 1.5 }, v: 0.9 }],
    [1450, { f: "cald", x: {}, am: "josMoale", b: { cr: 0.1, us: -0.35, tx: 0.03 }, v: 1.9 }],
    [1750, { am: "usor", b: { cr: 0.08, us: -0.1 }, v: 1 }],
    [2300, { f: "incurajare", dr: "degetMare", st: "sold", b: { cr: 0.12, uf1: 0.5, us1: 0.2, bz: 0.06 }, v: 1.4 }],
    [3250, { f: "zambet", dr: "usor", b: {} }]] },

  // ——— timpul fuge ———
  unghii: { ms: 1900, bucla: 0, calm: 0, k: [
    [0, { f: "frica", am: "unghii", b: { tx: 0.12, cp: 0.08, us: 1.2, uf: 0.8, sq: -0.04, pe: -0.3, bz: 0.04 }, o: { tx: [0.012, 11], mx0: [0.008, 12], mx1: [0.008, 12, 2], sq: [0.006, 9] }, v: 1.4, ochi: "tinta", em: ["sudoare"] }],
    [520, { ochi: [0.1, 0.9], b: { tx: 0.1, cp: 0.0, us: 1.2, uf: 0.8, sq: -0.04, pe: -0.3 } }], [820, { ochi: "tinta", f: "panica", x: { desc: 0.3, cl: 1 } }], [1350, { f: "frica", x: {}, ochi: "tu", em: ["sudoare"] }]] },
  agitat: { ms: 1600, bucla: 0, calm: 0, k: [ // dă din mâini și tropăie
    [0, { f: "panica", am: "scutur", b: { tx: -0.06, us: 0.9, cp: -0.06, tz: 0.05 }, o: { dz0: [0.5, 5.2], dz1: [0.5, 5.2, 3.1], my0: [0.05, 5.2], my1: [0.05, 5.2, 3.1], py0: [0.05, 5.2], py1: [0.05, 5.2, 3.1] }, v: 1.6, em: ["picaturi"] }],
    [520, { b: { tx: -0.02, us: 0.9, cy: 0.3, tz: -0.05 }, ochi: "tinta" }], [1050, { b: { tx: -0.06, us: 1, cy: -0.25, cp: -0.08, tz: 0.05 }, ochi: [0, 0.8], em: ["sudoare"] }]] },

  // ——— cât aștepți ———
  citeste: { ms: 2600, calm: 0, k: [ // citește întrebarea: se apleacă puțin, buzele se mișcă abia văzut, capul coboară câte un pic la fiecare rând
    [0, { f: "atent", am: "usor", b: { tx: 0.07, cp: 0.04, cz: 0.02 }, ochi: "citeste" }],
    [380, { b: { tx: 0.08, cp: 0.06, cz: 0.025 }, o: { desc: [0.025, 4.6], lat: [0.04, 2.3] } }],
    [900, { b: { tx: 0.085, cp: 0.08, cz: 0.025, cr: 0.02 } }],
    [1500, { f: "incordat", x: { lc: 0, asim: 0 }, o: {}, b: { tx: 0.08, cp: 0.05, cr: 0.06, cz: 0.02 } }],
    [2300, { f: "atent", x: {}, b: { cr: 0.04 } }]] },
  ganditor: { ms: 5200, calm: 1, k: [ // mâna la bărbie, bate cu degetul, ochii fug în sus, buzele se țuguie („hmm”), capul se înclină când într-o parte, când în alta
    [0, { f: "atent", dr: "subCot", st: "usor", b: { cp: 0.05 } }],
    [260, { f: "gandeste", dr: "barbie", st: "subCot", b: { tx: -0.02, cp: -0.07, cr: -0.14, ty: 0.1, bz: 0.07, tz: -0.03 }, v: 0.9, o: { g01: [0.22, 1.5] } }],
    [1100, { x: { bot: 0.35, lat: -0.25 }, b: { tx: -0.02, cp: -0.09, cr: -0.16, ty: 0.1, bz: 0.07, tz: -0.03 } }],
    [1900, { f: "incordat", x: {}, b: { tx: 0.05, cp: 0.08, cr: 0.08, bz: 0.07 }, ochi: "tinta" }],
    [2600, { b: { tx: 0.05, cp: 0.06, cr: 0.1, bz: 0.07 }, o: {} }],
    [3300, { f: "gandeste", x: { gx: -0.75, si0: -0.35, si1: 0.75, se0: -0.1, se1: 0.85, ps0: 0.78, ps1: 1.02 }, b: { tx: -0.02, cp: -0.06, cr: 0.12, bz: 0.07 }, o: { g01: [0.2, 1.9] } }],
    [4100, { x: { gx: -0.55, si0: -0.2, si1: 0.55, bot: 0.25 }, b: { tx: -0.01, cp: -0.05, cr: 0.09, bz: 0.06 } }],
    [4700, { f: "atent", x: {}, o: {}, dr: "usor", st: "usor", b: {} }]] },
  scarpina: { ms: 2600, calm: 1, k: [ // se scarpină în cap în două reprize, cu o pauză între ele; ochii în sus, gura strâmbă
    [0, { f: "indoiala", dr: "crestetLa", b: { cr: -0.06, us1: 0.6 }, v: 1.1 }],
    [300, { dr: "ceafa", b: { cr: -0.16, cp: 0.08, us1: 0.9, tz: 0.05 }, o: { mx1: [0.028, 5.5], g01: [0.2, 5.5], g11: [0.2, 5.5] }, ochi: "tinta" }],
    [850, { o: {}, b: { cr: -0.14, cp: 0.06, us1: 0.85, tz: 0.05 }, x: { asim: 0.6, bot: 0.3 }, ochi: [0.4, 0.7] }],
    [1150, { o: { mx1: [0.024, 6.2], g01: [0.18, 6.2], g11: [0.18, 6.2, 0.6] }, x: {}, ochi: "tinta" }],
    [1550, { o: {}, f: "gandeste", b: { cr: -0.1, us1: 0.8 } }],
    [2100, { f: "atent", dr: "usor", b: {} }]] },
  seLeagana: { ms: 3400, calm: 0, k: [[0, { am: "inauntru", f: "bine", b: { tz: 0.07, bz: -0.09, cr: -0.07, pt: 0.1 }, v: 0.6 }], [900, { b: { tz: -0.07, bz: 0.09, cr: 0.07 }, ochi: [0.5, 0.5] }], [1800, { b: { tz: 0.07, bz: -0.09, cr: -0.07 }, ochi: [-0.4, 0.2] }], [2700, { am: "usor", b: {} }]] },
  brateIncrucisate: { ms: 4200, calm: 0, k: [[0, { st: "incrucisate", dr: "incrucisateSus", f: "bine", b: { tx: -0.05, cr: 0.08, bz: 0.09, tz: -0.05 }, v: 0.9 }], [1500, { f: "indoiala", b: { tx: -0.04, cr: -0.1, cp: 0.05, bz: 0.09, tz: -0.05 }, o: { g01: [0.25, 2.2] }, ochi: "tinta" }], [3000, { f: "atent", o: {}, b: { bz: 0.06, cr: 0.04 } }], [3700, { am: "usor", b: {} }]] },
  inRitm: { ms: 4200, calm: 0, muzica: true, k: opt.map((i) => [i * 525, { // dă din cap după muzică și pocnește din degete
    f: i % 4 === 3 ? "zambet" : "asculta", st: "usor", dr: i % 2 ? "pocneste" : "pocnesteSus", b: { cp: i % 2 ? -0.04 : 0.1, cr: i % 4 < 2 ? 0.08 : -0.08, bz: i % 2 ? 0.08 : -0.08, tz: i % 2 ? -0.04 : 0.04, us1: 0.3 }, v: 1.3, em: i % 4 ? [] : ["nota"] }]) },
  aranjeazaManusa: { ms: 2300, calm: 1, k: [[0, { dr: "palmaPalma", st: "impreunate", f: "bine", b: { cp: 0.16, tx: 0.04 }, ochi: [0.1, -0.8] }], [500, { o: { my1: [0.03, 3], dx1: [0.2, 3] } }], [1300, { o: {}, dr: "arataSus", f: "zambet", b: { cp: -0.02 }, ochi: "tu" }], [1800, { dr: "usor", st: "usor", b: {} }]] },
  mantia: { ms: 2200, numai: "flash", calm: 1, k: [[0, { dr: "inapoi", st: "soldPumn", f: "mandru", b: { ty: -0.3, cy: 0.3, tx: 0.04 }, v: 1.3 }], [330, { dr: "ridic", b: { ty: 0.22, cy: -0.1, tx: -0.08, cp: -0.1, vant: 1 }, v: 2.1 }], [1200, { dr: "soldPumn", b: { tx: -0.06, cp: -0.08, vant: 0.7 } }], [1900, { am: "usor", f: "zambet", b: {} }]] },
  antenaAtinsa: { ms: 2100, numai: "verb", calm: 1, k: [[0, { f: "gandeste", dr: "antena", b: { cr: 0.1, us1: 0.6 }, v: 1.1 }], [520, { f: "cuochiul", dr: "antena", imp: { ax: 5 }, b: { cr: 0.12, us1: 0.6 } }], [900, { f: "zambet", dr: "fluturaMic", b: { cr: 0.04 } }], [1500, { dr: "usor", b: {} }]] },

  // ——— plictiseala și somnul ———
  ochiPesteCap: { ms: 3100, calm: 0, k: [ // dă ochii peste cap: privirea face un arc, capul o urmează puțin; apoi oftează lung
    [0, { f: "plictisit", dr: "sold", st: "josMoale", b: { tz: -0.08, bz: 0.14, cr: 0.1, us: -0.4 }, v: 0.8 }],
    [450, { x: { gx: -0.8, gy: 0.3 }, b: { tz: -0.08, bz: 0.14, cr: 0.06, us: -0.4, cy: -0.05 } }],
    [700, { x: { gx: 0, gy: 1, ps0: 0.7, ps1: 0.7 }, b: { tz: -0.08, bz: 0.14, cr: 0.1, us: -0.35, cp: -0.06 } }],
    [950, { x: { gx: 0.8, gy: 0.4 }, b: { tz: -0.08, bz: 0.14, cr: 0.14, us: -0.4, cy: 0.05 } }],
    [1250, { x: {}, f: "ofteaza", b: { tz: -0.08, bz: 0.14, cr: 0.12, us: 0.5, cp: -0.04 }, em: ["abur"], v: 0.8 }],
    [1700, { f: "plictisit", b: { tz: -0.08, bz: 0.14, cr: 0.14, us: -0.7, cp: 0.1 }, v: 1.2 }],
    [2400, { b: { tz: -0.07, bz: 0.13, cr: 0.12, us: -0.6, cp: 0.08 }, ochi: "tinta" }]] },
  tropaie: { ms: 3300, intreg: true, calm: 0, k: [ // bate din picior și tamburinează cu degetele pe braț, în alt ritm decât piciorul
    [0, { f: "plictisit", st: "incrucisate", dr: "incrucisateSus", b: { tx: -0.04, cr: -0.08, bz: 0.1 }, o: { pt1: [0.3, 2.3, 1.5], g01: [0.24, 4.4], g11: [0.22, 4.4, 1.2], g21: [0.2, 4.4, 2.4] }, v: 0.9, ochi: "tinta" }],
    [1000, { o: { pt1: [0.3, 2.3, 1.5] } }],
    [1450, { o: { pt1: [0.3, 2.3, 1.5], g01: [0.24, 4.4], g11: [0.22, 4.4, 1.2], g21: [0.2, 4.4, 2.4] } }],
    [1800, { ochi: "tu", f: "plictisit", x: { se0: 0.5, gx: 0, gy: 0 }, b: { tx: -0.04, cr: 0.1, bz: 0.1 } }],
    [2800, { x: {}, o: {}, am: "usor", b: {} }]] },
  casca: { ms: 3000, calm: 2, k: [ // trage aer încet, gura se deschide tot mai larg, capul pe spate, tremură puțin la vârf, se închide repede; ochii rămân umezi
    [0, { f: "somnoros", st: "josMoale", dr: "usor", b: { cp: 0.05, us: -0.3 }, v: 0.8 }],
    [300, { f: "casca", x: { desc: 0.55 }, dr: "cascat", b: { tx: -0.06, cp: -0.1, cr: 0.05, us: 0.5 }, v: 0.7 }],
    [800, { x: {}, b: { tx: -0.12, cp: -0.22, cr: 0.1, us: 0.9, sq: 0.03 }, v: 0.75 }],
    [1300, { x: { desc: 1.0 }, b: { tx: -0.13, cp: -0.24, cr: 0.12, us: 1, sq: 0.03 }, o: { cp: [0.012, 6.5], us: [0.03, 6.5] } }],
    [1650, { f: "somnoros", x: { lac: 0.6 }, o: {}, dr: "usor", b: { tx: 0.06, cp: 0.12, us: -0.7 }, v: 1.3 }],
    [2000, { x: { lac: 0.5, ps0: 0.3, ps1: 0.3 }, b: { tx: 0.04, cp: 0.1, us: -0.6 }, v: 0.9 }],
    [2400, { f: "bine", x: { ps0: 0.55, ps1: 0.55, lac: 0.35 }, b: { cp: 0.05 } }]] },
  seIntinde: { ms: 2900, calm: 1, k: [ // brațele sus, tremură de efort la vârf, se răsucește într-o parte și în alta, apoi se lasă cu un „ah”
    [0, { f: "somnoros", am: "josStrans", b: { tx: 0.12, cp: 0.12 }, v: 0.8 }],
    [350, { f: "casca", x: { desc: 0.5 }, am: "palmeSus", b: { tx: -0.2, cp: -0.2, us: 1.2, sq: 0.07, tz: 0.06 }, v: 0.75 }],
    [1000, { b: { tx: -0.21, cp: -0.21, us: 1.25, sq: 0.08, tz: 0.02 }, o: { us: [0.03, 8], mx0: [0.006, 8], mx1: [0.006, 8, 1.4] } }],
    [1400, { o: {}, b: { tx: -0.2, cp: -0.2, us: 1.2, sq: 0.07, tz: -0.08 } }],
    [1950, { f: "usurat", x: {}, am: "josMoale", b: { tx: 0.1, cp: 0.1, us: -0.6, sq: -0.02 }, v: 1.1, em: ["abur"] }],
    [2450, { f: "zambet", am: "usor", b: {} }]] },
  atipeste: { ms: 9000, bucla: 4200, calm: 4, k: [
    [0, { f: "somnoros", am: "josMoale", b: { tx: 0.08, cp: 0.16, us: -0.6, cr: 0.05 }, v: 0.45 }], [1100, { f: "doarme", x: { desc: 0 }, b: { tx: 0.14, cp: 0.42, us: -0.9, cr: 0.1 }, v: 0.4 }], [2100, { f: "tresarit", x: { desc: 0, pal: 0, ps0: 0.9, ps1: 0.9 }, b: { tx: -0.02, cp: -0.06, us: 0.3 }, v: 1.8 }], [2500, { f: "somnoros", x: {}, b: { tx: 0.06, cp: 0.1, us: -0.5 }, v: 0.5 }],
    [3300, { f: "doarme", b: { tx: 0.16, cp: 0.3, us: -0.9, cr: 0.26, tz: 0.08, bz: 0.04 }, v: 0.35 }], [4200, { em: ["zzz"], b: { tx: 0.16, cp: 0.3, us: -0.9, cr: 0.26, tz: 0.08, bz: 0.04 } }], [6600, { em: ["zzz"], x: { co0: 0.6, co1: 0.6 } }], [7800, { x: {}, b: { tx: 0.17, cp: 0.32, us: -0.9, cr: 0.22, tz: 0.06, bz: 0.04 } }]] },
  trezire: { ms: 2400, calm: 2, k: [ // tresare din somn, clipește, se freacă la ochi, scutură capul, apoi râde stânjenit și se scarpină la ceafă
    [0, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, cp: -0.14, us: 1.1, sq: 0.06 }, v: 2.6, em: ["exclama"] }],
    [260, { x: { ps0: 0.1, ps1: 0.1 }, b: { tx: -0.1, cp: -0.08, us: 0.8 }, v: 1.8 }],
    [340, { x: {}, f: "somnoros", am: "frecOchi", b: { tx: 0.06, cp: 0.12, us: 0.5 }, o: { mx0: [0.018, 4], mx1: [0.018, 4, 3.1] }, v: 1.6 }],
    [900, { o: { cy: [0.08, 3.2] }, am: "usor", b: { tx: 0.02, cp: 0.04, us: 0.2 }, v: 1.5 }],
    [1150, { f: "ranjet", o: {}, dr: "ceafa", st: "usor", b: { cr: -0.14, cp: 0.06, us1: 0.8 }, v: 1.4, ochi: "tu" }],
    [1900, { f: "zambet", dr: "usor", b: {} }]] },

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
  bucurie: { gesturi: ["pumnul", "degetul", "arcul", "aplauze", "palma", "sufla", "dadada"], tare: ["saritura", "tumba", "piruieta", "biceps", "pumniMarunti", "dab", "pumnul", "palma", "arcul"],
    // pe șapte trepte, după câte răspunsuri bune sunt la rând (le spune jocul): de la degetul mare, la un salt dublu pe spate
    trepte: [["degetul", "dadada", "ok"], ["arcul", "palma", "pumnul"], ["aplauze", "pumniMarunti", "biceps", "sufla"], ["dab", "saritura", "dansUmeri"],
      ["piruieta", "dansTwist", "dansSus"], ["tumba", "rucsac", "dansFloss", "piruieta"], ["victorie", "dublaTumba", "victorie", "dansFloss"]] },
  dans: { gesturi: ["dansUmeri", "dansFloss", "dansSus", "dansTwist"] }, mandru: { gesturi: ["mandrie"] },
  uimit: { gesturi: ["mirare", "mirareMare"] }, tinteste: { gesturi: ["tinteste"] }, zbor: { gesturi: ["zbor"] },
  frica: { gesturi: ["au", "acopera", "fruntea", "mainiInCap", "ascuns"],
    // pe șapte trepte, după câte greșeli sunt la rând: de la un „hopa!”, la cizmele desprinse de podea
    trepte: [["hopa", "au", "scarpina"], ["pacat", "fruntea"], ["fruntea", "acopera"], ["acopera", "mainiInCap"], ["mainiInCap", "agitat", "ascuns"], ["genunchi", "ametit"], ["deriva", "genunchi"]] },
  // după supărare: „se mai întâmplă!” la început, apoi tot mai multă consolare
  trist: { gesturi: ["consolare", "ridicaUmerii"], trepte: [["ridicaUmerii"], ["ridicaUmerii"], ["ridicaUmerii", "consolare"], ["consolare", "ridicaUmerii"], ["consolare"], ["consolare"], ["consolare"]] },
  panica: { gesturi: ["unghii", "agitat"] },
  gandeste: { gesturi: ["ganditor", "scarpina", "brateIncrucisate"] }, plictisit: { gesturi: ["ochiPesteCap", "casca", "tropaie", "seIntinde"] }, somn: { gesturi: ["atipeste"] },
  trezit: { gesturi: ["trezire"] }, frig: { gesturi: ["frig"] }, scut: { gesturi: ["scut"] }, lansare: { gesturi: ["lansare"] }, parasuta: { gesturi: ["parasuta"] }, gata: { gesturi: ["lesin", "lesinFulger"] }, gadilat: { gesturi: ["gadilat", "palma", "piruieta", "ametit"] },
};
/** Ce mai face când nu i se cere nimic. */
export const MARUNTE = ["seLeagana", "inRitm", "aranjeazaManusa", "mantia", "antenaAtinsa", "brateIncrucisate", "scarpina", "potrivesteCasca", "ceasul"];
