// =========================================================
// VORBELE ASTRONAUTULUI din VerbGame, în baloane (joc-verb-baloane.js): din astronomie și din zodii.
//
// Pe trepte, după șirul de răspunsuri bune: întâi vorbe mici, apoi tot mai mari, până la cele de
// legendă, de la zece la rând în sus. Apoi cele pentru prima stea a rundei, verbul de aur, treapta
// nouă a înmulțitorului, o viață câștigată, scut și, blânde, pentru o greșeală. Fiecare listă se ia pe
// rând, amestecată: nimic nu se repetă până nu s-a spus tot. Puterile câștigate (scut, 50:50, timpul înghețat), spuse
// limpede. La pornire, un salut ori, după o rundă, chemarea la încă un zbor. La sfârșit, lângă scor: runda dusă la
// capăt, fără nicio greșeală, cu record ori, blând, fără vieți.
//
// O vorbă e un text ori [text, forma balonului care i se potrivește]. {n}: câte la rând; {n stele}:
// la fel, cu „de” de la 20 în sus; {x}: înmulțitorul. Nicio vorbă nu se acordă cu cine joacă (fără
// „genial”/„genială”): merg la fel pentru oricine.
// =========================================================

export const VORBE = {
  // prima stea a rundei
  primul: [
    ["Lansare reușită!", "racheta"], ["Decolare perfectă!", "racheta"], ["Motoarele au pornit!", "racheta"],
    ["Prima stea s-a aprins!", "stea"], ["Contact cu orbita!", "semnal"], "Plecăm spre stele!",
    ["Am ieșit din atmosferă!", "planeta"], ["Primul pas pe Lună!", "luna"], ["Numărătoarea inversă s-a terminat!", "ecran"],
  ],
  // 1–2 la rând
  t1: [
    "Stelar!", "Cosmic!", "Astral!", "Galactic!", ["Planetar!", "planeta"], "Pe orbită!", ["Contact confirmat!", "semnal"],
    ["Semnal primit!", "semnal"], ["Aterizare lină!", "luna"], ["Telescopul confirmă!", "hublou"], ["Lumină de stea!", "stea"],
    "Exact pe traiectorie!", ["Radarul zice: corect!", "ecran"], ["Ca un ceas atomic!", "ecran"], ["Houston, e corect!", "semnal"],
    ["Am recepționat!", "semnal"], "Navigație perfectă!", ["Încă o stea aprinsă!", "stea"], ["Din spațiu se vede: corect!", "hublou"],
    ["Antena a prins semnalul!", "satelit"], ["Coordonate exacte!", "ecran"], "Țintă atinsă!", ["Calculul de zbor e bun!", "ecran"],
    ["Orbită corectă!", "planeta"], ["Drum drept pe Calea Lactee!", "galaxie"], ["Stelele zâmbesc!", "constelatie"],
    ["Pe lungimea de undă bună!", "semnal"], ["Bilet spre Lună!", "luna"], ["Luna îți face cu ochiul!", "luna"], ["Soarele aprobă!", "soare"],
    "Aliniere perfectă!", "Echipajul aplaudă!", ["Misiune în grafic!", "ecran"], ["Constelația crește!", "constelatie"],
    ["Mai aprindem o stea!", "stea"], ["Un verb, o stea!", "stea"], ["Busola stelară arată drept!", "constelatie"],
    ["Racheta e pe drumul bun!", "racheta"], ["Satelitul transmite: excelent!", "satelit"], ["Și extratereștrii aplaudă!", "ozn"],
  ],
  // 3–4 la rând
  t2: [
    ["{n} stele la rând!", "constelatie"], "{n} la rând, ca planetele aliniate!", ["Orbită stabilă!", "planeta"], ["Propulsie maximă!", "racheta"],
    ["Viteză de evadare!", "racheta"], ["Mercur te aplaudă!", "planeta"], ["Venus strălucește pentru tine!", "planeta"],
    ["Marte e roșu de invidie!", "planeta"], ["Jupiter e impresionat!", "planeta"], ["Saturn își rotește inelele de bucurie!", "planeta"],
    ["Uranus se dă peste cap de bucurie!", "planeta"], ["Neptun trimite valuri de aplauze!", "planeta"], ["Pluto votează cu tine!", "luna"],
    ["Stelele sunt aliniate!", "constelatie"], ["Motoarele merg strună!", "racheta"], "Încă o treaptă spre stele!",
    "Gravitația nu te poate opri!", "Surfezi pe vântul solar!", ["Cerul se luminează!", "soare"], ["Ai harta stelelor în cap!", "constelatie"],
    ["Constelația ta prinde formă!", "constelatie"], ["Ascendent în Gramatică!", "zodiac"], ["Ești în zodia Verbului!", "zodiac"],
    ["Horoscopul zice: corect!", "zodiac"], ["Luna e în faza perfectă!", "luna"], ["Mercur nu e retrograd azi!", "zodiac"],
    ["Conjugare cu planetele aliniate!", "zodiac"], ["Gemenii aplaudă de două ori!", "zodiac"], ["Taurul a pornit în trombă!", "zodiac"],
    ["Berbecul trece prin orice zid!", "zodiac"], ["Leul rage de mândrie!", "zodiac"], ["Azi nici Racul nu dă înapoi!", "zodiac"],
    ["Săgetătorul a nimerit ținta!", "zodiac"], ["Balanța e în echilibru perfect!", "zodiac"], ["Fecioara notează: impecabil!", "zodiac"],
    ["Scorpionul dă din coadă de bucurie!", "zodiac"], ["Capricornul urcă pe vârf!", "zodiac"], ["Vărsătorul toarnă puncte!", "zodiac"],
    ["Peștii fac tumbe printre stele!", "zodiac"], "Zbor fără turbulențe!", ["Orbitezi în jurul succesului!", "planeta"],
  ],
  // 5–9 la rând
  t3: [
    "{n} la rând: ploaie de meteori!", ["Șir de {n}, ca o constelație!", "constelatie"], ["Supernovă!", "stea"],
    ["Aurora boreală, pentru tine!", "aurora"], ["Eclipsă totală de greșeli!", "luna"], ["Pulsar de idei!", "semnal"],
    ["Nebuloasa aplaudă!", "nebuloasa"], ["Explozie stelară!", "stea"], ["Cometa Halley trece doar pentru tine!", "cometa"],
    ["Houston, nu avem nicio problemă!", "semnal"], ["Un pas mic, un salt uriaș!", "luna"], ["Atragi răspunsurile ca o gaură neagră!", "gaura"],
    ["Viteza luminii!", "racheta"], ["Mai iute ca lumina!", "racheta"], ["Salt în hiperspațiu!", "racheta"], ["Motoare warp pornite!", "racheta"],
    ["Ai aprins o galaxie!", "galaxie"], ["Calea Lactee e în delir!", "galaxie"], "Big Bang de răspunsuri!", ["Stea de primă mărime!", "stea"],
    ["Constelație nouă: tu!", "constelatie"], "Universul ia notițe!", ["Telescoapele te urmăresc!", "hublou"], ["Strălucești ca Sirius!", "stea"],
    ["Bați în strălucire până și Venus!", "planeta"], ["Ești steaua polară a verbelor!", "constelatie"], ["Planetele s-au aliniat!", "planeta"],
    ["Zodiacul e de partea ta!", "zodiac"], ["Toate zodiile aplaudă!", "zodiac"], ["Horoscop: zi de neuitat!", "zodiac"],
    ["Saturn ți-a dat un inel!", "planeta"], ["Furtună solară de puncte!", "soare"], ["Ai trecut de centura de asteroizi!", "racheta"],
    "Orbita campionilor!", "Elită cosmică!", ["Ai ajuns dincolo de Lună!", "luna"], ["Lumina ta ajunge în altă galaxie!", "galaxie"],
    ["Farfuriile zburătoare fac coadă la autografe!", "ozn"],
  ],
  // de la 10 la rând în sus
  t4: [
    "{n} la rând: cer plin de stele!", ["{n stele} într-un singur șir!", "constelatie"], "Legendă intergalactică!", ["Ai cucerit galaxia!", "galaxie"],
    ["Big Bang!", "stea"], "Un univers nou, făcut de tine!", ["Steaua ta are nume acum!", "stea"], ["Toată galaxia aplaudă!", "galaxie"],
    "Nici Einstein nu calcula mai bine!", ["Galileo ar fi mândru!", "hublou"], ["Copernic se ridică în picioare!", "soare"],
    ["Kepler notează: orbită perfectă!", "planeta"], ["Răspunsuri cu viteza luminii!", "racheta"], ["Supernovă de puncte!", "stea"],
    ["Ai intrat în constelații!", "constelatie"], ["Numele tău, pe o stea!", "stea"], "Nici gravitația nu te mai ține!",
    "Legendă printre stele!", ["Ai luminat tot cerul!", "aurora"], ["Tot universul e în sărbătoare!", "galaxie"],
    ["Andromeda trimite felicitări!", "galaxie"], ["Până pe Lună se aud aplauzele!", "luna"], ["Cometele îți fac escortă!", "cometa"],
    ["Nicio gaură neagră nu te mai oprește!", "gaura"],
  ],
  // verbul de aur, ghicit
  aur: [
    ["Verb de aur, stea de aur!", "stea"], ["Aur forjat în stele!", "stea"], ["Soarele îți dă medalia!", "soare"],
    ["Strălucire de aur solar!", "soare"], ["Comoară din centura de asteroizi!", "stea"], "Pepită cosmică!",
    ["Aur din ciocnirea a două stele neutronice!", "stea"], ["Coroana Soarelui e a ta!", "soare"], "Lingou de aur galactic!",
    ["Leul de aur rage!", "zodiac"], ["Raze de aur pe orbită!", "soare"], ["Medalie de la Calea Lactee!", "galaxie"],
    ["Aur curat, din stele!", "stea"], ["Steaua de aur e a ta!", "stea"],
  ],
  // înmulțitorul a urcat o treaptă (scena arată deja „puncte ×N!”)
  treapta: [
    ["Treapta ×{x} s-a aprins!", "racheta"], ["Desprindem treapta: ×{x}!", "racheta"], ["Motoarele dau ×{x}!", "racheta"],
    ["Viteză warp!", "racheta"], ["Accelerăm spre stele!", "racheta"], ["Ieșim din atmosferă!", "planeta"],
    ["Propulsie sporită!", "racheta"], ["Pe orbită înaltă!", "planeta"], "Ține-te bine!", ["Pornesc și motoarele de rezervă!", "racheta"],
  ],
  // o viață câștigată
  viata: [
    ["Rezervă nouă de oxigen!", "hublou"], ["O stea nouă: +1 viață!", "stea"], ["Scutul s-a reîncărcat!", "ecran"],
    ["Rezervoarele sunt pline!", "racheta"], ["Panourile solare au prins lumină!", "satelit"],
  ],
  // greșit, dar scutul a ținut
  scut: [
    ["Scutul a ținut, ca atmosfera!", "planeta"], ["Atmosfera ne-a apărat!", "planeta"], ["Meteoroidul s-a ars în atmosferă!", "cometa"],
    ["Magnetosfera a abătut vântul solar!", "planeta"], ["Parbrizul navei a rezistat!", "hublou"], ["Asteroid deviat!", "ecran"],
    ["Scuturi la maximum!", "ecran"], ["Ne-a ocolit cometa!", "cometa"], ["Doar o zgârietură pe carcasă!", "racheta"],
    ["Ne-a apărat scutul!", "ecran"], ["Am trecut prin ploaia de meteori!", "racheta"],
  ],
  // greșit: blând, ca să meargă mai departe
  gresit: [
    ["Houston, avem o mică problemă!", "semnal"], ["Corectăm traiectoria!", "ecran"], "Mică turbulență!", ["Și Luna are faze!", "luna"],
    ["Recalculez orbita…", "ecran"], "Un asteroid în cale, îl ocolim!", ["Eclipsă scurtă, revine lumina!", "luna"],
    ["O stea căzătoare: pune-ți o dorință!", "nebuloasa"], ["Semnal slab, mai încercăm!", "semnal"], "Am ratat orbita, nu și misiunea!",
    ["Și roverul Spirit s-a împotmolit pe Marte!", "planeta"], ["Navigatorul verifică harta!", "ecran"], "Mergem mai departe, spre stele!",
    "Gravitația ne-a tras puțin în jos!", ["Rămânem pe orbită!", "planeta"], ["Doar praf cosmic!", "nebuloasa"],
    ["Racul a dat puțin înapoi!", "zodiac"], ["Mercur e retrograd azi!", "zodiac"], "Hai, ne așteaptă stelele!", ["Busola se reglează!", "ecran"],
  ],

  // o putere câștigată: spune limpede care
  putere_s: [
    ["Ai un scut!", "ecran"], ["Scut nou la bord!", "ecran"], ["Ai câștigat un scut!", "hublou"], ["Scutul e montat pe navă!", "racheta"],
    ["Un scut, ca o atmosferă!", "planeta"], ["Scut de forță la bord!", "ecran"],
  ],
  putere_j: [["Ai un 50:50!", "semnal"], ["50:50 la bord!", "ecran"], ["Putere nouă: 50:50!", "semnal"], ["Radarul îți dă un 50:50!", "ecran"]],
  putere_t: [["Poți îngheța timpul!", "bula"], ["Timp înghețat la bord!", "cometa"], ["Poți opri ceasul o vreme!", "hublou"], ["Ceasul îngheață când vrei tu!", "ecran"]],

  // pe ecranul de pornire: când vine cineva, și când se întoarce după o rundă
  salut: [
    ["Salut!", "semnal"], ["Bine ai venit la bord!", "hublou"], ["Salut, echipaj!", "ecran"], ["Salut! Pornim spre stele?", "racheta"],
    ["Houston, suntem gata!", "semnal"], ["Salut! Cerul e senin azi!", "constelatie"], ["Salutări de pe orbită!", "planeta"],
  ],
  iar: [
    ["Gata de zbor?", "racheta"], ["Mai facem un zbor?", "racheta"], ["Motoarele sunt încă pornite!", "racheta"], ["Alegem altă orbită?", "planeta"],
    ["Stelele ne așteaptă!", "constelatie"], ["Pornim iar?", "semnal"], ["Încă o tură prin galaxie?", "galaxie"],
  ],

  // la sfârșitul rundei, lângă scor: runda dusă la capăt
  final: [
    ["Am aterizat cu bine!", "racheta"], ["Capsula a amerizat în siguranță!", "planeta"], ["Misiune încheiată, echipajul e bine!", "ecran"],
    ["Înapoi pe Pământ, cu jurnalul plin!", "planeta"], ["Am adus mostre de pe Lună!", "luna"], ["Zbor reușit! Mai facem unul?", "racheta"],
    ["Jurnal de bord: misiune reușită!", "ecran"], ["Am adunat o constelație întreagă!", "constelatie"], ["Am atins stelele azi!", "stea"],
    ["Bun venit acasă, pe Terra!", "planeta"], ["Panourile solare sunt pline de lumină!", "satelit"],
  ],
  // fără nicio greșeală
  perfect: [
    ["Misiune îndeplinită!", "stea"], ["Zbor fără nicio greșeală!", "stea"], ["Toate stelele s-au aprins!", "constelatie"],
    ["Constelația e completă!", "constelatie"], ["Aliniere perfectă a planetelor!", "planeta"], ["Strălucești ca o supernovă!", "stea"],
    ["Nicio stea pierdută pe drum!", "stea"], ["Prin toată galaxia, fără greș!", "galaxie"], ["Astrele au fost toate de partea ta!", "zodiac"],
  ],
  // record nou
  record: [
    ["Am doborât recordul!", "soare"], ["Record nou în jurnalul de bord!", "ecran"], ["Mai departe decât Voyager!", "satelit"],
    ["Un record cât Soarele!", "soare"], ["Recordul a ieșit din Sistemul Solar!", "racheta"], ["Steaua ta urcă pe cer!", "stea"],
    ["Astrele au scris un record nou!", "zodiac"],
  ],
  // fără vieți: blând, ca să mai încerce
  pierdut: [
    ["Mai zburăm o dată?", "luna"], ["Combustibil terminat. Mai încercăm?", "racheta"], ["Ne întoarcem la bază și plecăm iar!", "planeta"],
    ["Și Apollo 13 s-a întors acasă!", "luna"], ["Orice astronaut mai repetă zborul!", "ecran"], ["Stelele ne așteaptă și data viitoare!", "nebuloasa"],
    ["Umplem rezervoarele și pornim iar!", "racheta"],
  ],
};
