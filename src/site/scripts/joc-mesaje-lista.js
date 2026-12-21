// =========================================================
// MESAJELE: [ce scrie, subiectul, replica]. Vezi joc-mesaje.js.
//
// Reguli: fără adjective despre cine joacă (nici „rapid”, nici „deșteaptă”), fără cuvinte cu gen pentru
// jucător (campion, primul, maestre); supărarea e blândă, iar ironia râde de întâmplare, nu de om.
// Niciun mesaj nu spune ceva despre răspuns. Subiectele cu `timp` vin numai când a trecut timpul.
// =========================================================
export const BUCURIE = [
  // ---------- treapta 1: primul răspuns bun ----------
  [
    // ștampila
    ["Ștampilat!", "stampila"], ["Aprobat!", "stampila"], ["Validat!", "stampila"], ["Cu ștampilă și semnătură!", "stampila"],
    ["Corect, cu acte în regulă!", "stampila", "Oficial"], ["Înregistrat la dosar!", "stampila"], ["Avizat favorabil!", "stampila"], ["Pus pe hârtie oficială!", "stampila"],
    ["Bifat!", "stampila.zece"], ["De nota 10!", "stampila.zece"], ["Zece pe linie!", "stampila.zece"], ["Nota 10, cu cerc!", "stampila.zece"],
    ["Zece, fără discuție!", "stampila.zece"], ["Un 10 ca la carte!", "stampila.zece"], ["Zece cu felicitări!", "stampila.zece"], ["Nota maximă!", "stampila.zece"],
    // abțibildul
    ["Abțibild!", "abtibild"], ["Încă o steluță!", "abtibild"], ["Lipit în album!", "abtibild"], ["Un abțibild nou!", "abtibild"],
    ["Colecția crește!", "abtibild"], ["Steluță de aur!", "abtibild"], ["Merită un abțibild!", "abtibild", "Din partea clasei"],
    // clopoțelul
    ["Ding-ding!", "clopotel"], ["Sună a corect!", "clopotel"], ["Clinc!", "clopotel"], ["A sunat clopoțelul!", "clopotel"],
    ["Cling-cling!", "clopotel"], ["Ding! Răspuns bun!", "clopotel"], ["Se aude frumos!", "clopotel"],
    ["Sună de pauză!", "clopotel.scoala"], ["Clopoțelul de la școală!", "clopotel.scoala"], ["Pauza e meritată!", "clopotel.scoala"], ["Sună a bine!", "clopotel.scoala"], ["Clopoțelul sună pentru tine!", "clopotel.scoala"], ["Recreație binemeritată!", "clopotel.scoala"],
    // becul
    ["S-a aprins beculețul!", "bec"], ["Idee luminoasă!", "bec"], ["Eureka!", "bec"], ["Lumină!", "bec"],
    ["Ți-a venit ideea!", "bec"], ["Clic! Lumină!", "bec"], ["Gând luminos!", "bec"], ["Becul s-a aprins!", "bec"],
    // puzzle-ul
    ["Piesa care lipsea!", "puzzle"], ["Se potrivește perfect!", "puzzle"], ["Fix la locul ei!", "puzzle"], ["Clic! Se leagă!", "puzzle"],
    ["Puzzle complet!", "puzzle"], ["Totul se leagă!", "puzzle"], ["Piesa potrivită!", "puzzle"],
    // lacătul
    ["Descuiat!", "lacat"], ["Cheia potrivită!", "lacat"], ["Lacătul a cedat!", "lacat"], ["Ușa se deschide!", "lacat"],
    ["Cod corect!", "lacat"], ["Clic! Deschis!", "lacat"], ["Ai găsit cheia!", "lacat"],
    // bifa
    ["Bifă!", "bifa"], ["Corect!", "bifa"], ["Exact așa!", "bifa"], ["Așa e!", "bifa"], ["Bifă mare!", "bifa"], ["Întocmai!", "bifa"], ["Bine zis!", "bifa"],
    ["Văzut și bifat!", "bifa.doua"], ["Primit și confirmat!", "bifa.doua"], ["Mesaj recepționat!", "bifa.doua"], ["Dublu bifat!", "bifa.doua"], ["Citit și aprobat!", "bifa.doua"], ["Două bife albastre!", "bifa.doua"], ["Livrat și citit!", "bifa.doua"],
    // like
    ["Apreciat!", "like"], ["Încă un like!", "like"], ["Pentru asta, like!", "like"], ["Un deget mare!", "like"],
    ["Ne place!", "like"], ["Like de la toată clasa!", "like"], ["Ce reușită!", "like"],
    // pușculița
    ["Încă un bănuț!", "pusculita"], ["Punctul intră în pușculiță!", "pusculita"], ["Ding! Economii!", "pusculita"], ["Pușculița se umple!", "pusculita"],
    ["Puncte puse deoparte!", "pusculita"], ["Investiție bună!", "pusculita"], ["Clinc, în pușculiță!", "pusculita"],
    // inimioarele
    ["Cu drag!", "inimioare"], ["Inimioare!", "inimioare"], ["Ne-a mers la suflet!", "inimioare"], ["Drag de citit!", "inimioare"],
    ["Cu toată inima!", "inimioare"], ["Frumos răspuns!", "inimioare"], ["Răspuns de suflet!", "inimioare"],
    // broasca
    ["Oac-oac!", "broasca"], ["Sărit drept la țintă!", "broasca"], ["Hop, pe nufăr!", "broasca"], ["Broscuța e de acord!", "broasca"],
    ["Salt reușit!", "broasca"], ["Oac! Corect!", "broasca"], ["Oac-oac, bravo!", "broasca"], ["Broscuța sare de bucurie!", "broasca"],
    // floricelele
    ["Pop!", "floricele"], ["Pop-pop-pop!", "floricele"], ["Floricele pentru asta!", "floricele"], ["Ca la film!", "floricele"],
    ["Merită floricele!", "floricele"], ["Pocnește de bine!", "floricele"], ["Pocnesc de bucurie!", "floricele"], ["Punga de floricele e plină!", "floricele"],
    // bulele
    ["Ce bule!", "bule"], ["Plutește!", "bule"], ["Ușor ca o bulă!", "bule"], ["Bule de bucurie!", "bule"], ["Pac, pac, bule!", "bule"], ["Merge strună!", "bule"], ["Bule colorate!", "bule"], ["Spumă de bucurie!", "bule"],
    // floarea
    ["A înflorit!", "floare"], ["Înflorește frumos!", "floare"], ["Răsare ceva frumos!", "floare"], ["Ca o floare!", "floare"],
    ["Floare la ureche!", "floare"], ["Crește și înflorește!", "floare"], ["Primăvară în răspuns!", "floare"],
    // pana
    ["Caligrafic!", "pana"], ["Scris frumos!", "pana"], ["Ca din condei!", "pana"], ["Cu peniță de aur!", "pana"],
    ["Semnat frumos!", "pana"], ["Scris ca la carte!", "pana"], ["Cu cerneală de sărbătoare!", "pana"],
    // soarele
    ["A răsărit soarele!", "soare"], ["Luminos!", "soare"], ["Zi însorită!", "soare"], ["Senin de tot!", "soare"],
    ["Rază de soare!", "soare"], ["Strălucește!", "soare"], ["Ca o zi de vară!", "soare"],
  ],
  // ---------- treapta 2: două-trei la rând ----------
  [
    // baschetul
    ["Coș!", "cos"], ["Două puncte!", "cos"], ["Fâșș! Prin plasă!", "cos"], ["A intrat curat!", "cos"], ["Aruncare reușită!", "cos"],
    ["Direct în coș!", "cos"], ["Nici n-a atins inelul!", "cos"], ["Coș curat!", "cos"], ["Mingea știe drumul!", "cos"],
    ["Din panou!", "cos.panou"], ["Panou și coș!", "cos.panou"], ["Cu ajutorul panoului!", "cos.panou"], ["Bang, panou, coș!", "cos.panou"], ["Unghi perfect!", "cos.panou"], ["Ricoșeu reușit!", "cos.panou"], ["Din panou, cu stil!", "cos.panou"],
    // fotbalul
    ["Gol!", "gol"], ["Gol, gol, gol!", "gol"], ["În poartă!", "gol"], ["Mingea e în plasă!", "gol"], ["Portarul n-a avut nicio șansă!", "gol"],
    ["Gol de la marginea careului!", "gol"], ["Șut și gol!", "gol"], ["Ce șut!", "gol"], ["Ce gol frumos!", "gol"],
    // popicele
    ["Toate popicele!", "popice"], ["Zece din zece popice!", "popice"], ["Le-ai dărâmat pe toate!", "popice"], ["Bilă perfectă!", "popice"],
    ["Pistă curată!", "popice"], ["Popicele s-au predat!", "popice"], ["Bum! Toate jos!", "popice"], ["Bila a mers drept!", "popice"],
    // ținta
    ["În plin!", "tinta"], ["Fix în mijloc!", "tinta"], ["Țintă atinsă!", "tinta"], ["Ochit, nimerit!", "tinta"],
    ["Drept la țintă!", "tinta"], ["Centru!", "tinta"], ["Săgeata știe drumul!", "tinta"], ["Fix în inima țintei!", "tinta"],
    // tenisul
    ["As!", "tenis"], ["Serviciu câștigător!", "tenis"], ["Punct direct!", "tenis"], ["15-0!", "tenis"], ["Pe linie!", "tenis"],
    ["Lovitură de rever!", "tenis"], ["Fără replică!", "tenis"], ["Ghem câștigat!", "tenis"], ["Joc, set și meci!", "tenis"],
    // voleiul
    ["Atac câștigător!", "volei"], ["Lovitură de atac!", "volei"], ["Blocaj depășit!", "volei"], ["Punct în teren!", "volei"],
    ["Peste fileu, punct!", "volei"], ["Ridicare și atac!", "volei"], ["Bum, în teren!", "volei"], ["Punct de la fileu!", "volei"],
    // golful
    ["Din prima lovitură!", "golf"], ["Din prima, în gaură!", "golf"], ["Pe gazon, în gaură!", "golf"], ["Lovitură de precizie!", "golf"],
    ["Lin, pe gazon!", "golf"], ["Cu calm și precizie!", "golf"], ["Rostogolire perfectă!", "golf"],
    // skateboardul
    ["Salt perfect!", "skate"], ["Aterizare curată!", "skate"], ["Placa s-a întors perfect!", "skate"], ["Pe placă!", "skate"],
    ["Truc reușit!", "skate"], ["Echilibru perfect!", "skate"], ["Rampă și salt!", "skate"],
    // ping-pongul
    ["Ping! Pong!", "pingpong"], ["Ping-pong!", "pingpong"], ["Minge pe masă!", "pingpong"], ["Efect câștigător!", "pingpong"],
    ["Lovitură scurtă, punct!", "pingpong"], ["Mingea nu se mai întoarce!", "pingpong"], ["Un punct fulger!", "pingpong"],
    // șahul
    ["Șah mat!", "sah"], ["Mutare genială!", "sah"], ["Regele s-a predat!", "sah"], ["Mutare câștigătoare!", "sah"],
    ["Calul sare, punctul vine!", "sah"], ["Gândit cu trei mutări înainte!", "sah"], ["Șah! Și mat!", "sah"], ["Pionul a ajuns regină!", "sah"],
    ["Regina a câștigat partida!", "sah"],
    // cubul
    ["Rezolvat!", "rubik"], ["Cubul e gata!", "rubik"], ["Fiecare culoare la locul ei!", "rubik"], ["Clic-clic, rezolvat!", "rubik"],
    ["Toate fețele potrivite!", "rubik"], ["Cub aranjat!", "rubik"], ["Cubul a cedat!", "rubik"],
    // zmeul
    ["Sus de tot!", "zmeu"], ["Zboară zmeul!", "zmeu"], ["Prinde vânt!", "zmeu"], ["Tot mai sus!", "zmeu"], ["Până la nori!", "zmeu"],
    ["Vânt din spate!", "zmeu"], ["Plutește pe vânt!", "zmeu"],
    // pianul
    ["Glissando!", "pian"], ["Do-re-mi-corect!", "pian"], ["Pe clapele potrivite!", "pian"], ["Sună a concert!", "pian"],
    ["Notă perfectă!", "pian"], ["Melodios!", "pian"], ["Acord perfect!", "pian"], ["Aplauze după concert!", "pian"],
    // toba
    ["Ba-dum-țss!", "toba"], ["Tobele, vă rog!", "toba"], ["Rapăi de tobe!", "toba"], ["Bum-bum, corect!", "toba"],
    ["În ritm!", "toba"], ["Ritm perfect!", "toba"], ["Solo de tobe!", "toba"],
    // yo-yo
    ["Ocolul lumii!", "yoyo", "Truc de yo-yo"], ["Sus și jos, corect!", "yoyo"], ["Yo-yo, perfect!", "yoyo"], ["Se întoarce mereu!", "yoyo"],
    ["Truc de yo-yo!", "yoyo"], ["Revine ca un yo-yo!", "yoyo"], ["Sfoara n-a încurcat nimic!", "yoyo"],
  ],
  // ---------- treapta 3: patru-cinci la rând ----------
  [
    ["Coș din săritură!", "cos.dunk"], ["Pe sus, la coș!", "cos.dunk"], ["Din zbor, în coș!", "cos.dunk"], ["Inelul încă vibrează!", "cos.dunk"],
    ["Ce săritură!", "cos.dunk"], ["Coșul s-a cutremurat!", "cos.dunk"], ["Coș de senzație!", "cos.dunk"], ["Agățat de inel!", "cos.dunk"],
    ["La vinclu!", "gol.vinclu"], ["Sub bară!", "gol.vinclu"], ["În colțul porții!", "gol.vinclu"], ["Gol de colecție!", "gol.vinclu"],
    ["Unde nu ajunge portarul!", "gol.vinclu"], ["A scos păianjenul din vinclu!", "gol.vinclu"], ["Ce execuție!", "gol.vinclu"],
    ["Săgeată în săgeată!", "tinta.dublu"], ["Din nou, în centru!", "tinta.dublu"], ["Dublu, în mijloc!", "tinta.dublu"],
    ["Robin Hood ar aplauda!", "tinta.dublu"], ["A doua tot acolo!", "tinta.dublu"], ["Precizie dublă!", "tinta.dublu"], ["Două din două!", "tinta.dublu"], ["Fix în aceeași gaură!", "tinta.dublu"],
    ["Din trei puncte!", "cos.trei"], ["Trei puncte!", "cos.trei"], ["De dincolo de linie!", "cos.trei"], ["Aruncare de departe!", "cos.trei"],
    ["Coș de la mare distanță!", "cos.trei"], ["Trei puncte, cu stil!", "cos.trei"], ["Trei, din colț!", "cos.trei"], ["Arcul perfect!", "cos.trei"],
    // racheta
    ["Decolare!", "racheta"], ["3, 2, 1… start!", "racheta"], ["Spre stele!", "racheta"], ["Lansare reușită!", "racheta"],
    ["Motoarele pornite!", "racheta"], ["Pe orbită!", "racheta"], ["Houston, totul e bine!", "racheta"],
    // seiful
    ["Seiful s-a deschis!", "seif"], ["Combinația corectă!", "seif"], ["Cifrul, ghicit!", "seif"], ["Clic-clic… deschis!", "seif"],
    ["Comoara din seif!", "seif"], ["Codul secret, aflat!", "seif"], ["Zăvorul a cedat!", "seif"], ["Ușa grea s-a deschis!", "seif"],
    // cufărul
    ["Comoara e aici!", "cufar"], ["Cufărul cu aur!", "cufar"], ["Ai găsit comoara!", "cufar"], ["Aur și diamante!", "cufar"],
    ["Harta a avut dreptate!", "cufar"], ["X marchează locul!", "cufar"], ["Cufărul plin!", "cufar"],
    // cortina
    ["Cortina sus!", "cortina"], ["Spectacolul începe!", "cortina"], ["Aplauze în sală!", "cortina"], ["Pe scenă!", "cortina"],
    ["Rol jucat perfect!", "cortina"], ["Lumini pe scenă!", "cortina"], ["Bis! Bis!", "cortina"],
    // cadoul
    ["Surpriză!", "cadou"], ["Un cadou pentru tine!", "cadou"], ["Ce-o fi în cutie?", "cadou"], ["Funda s-a desfăcut!", "cadou"],
    ["Cadou meritat!", "cadou"], ["Pachet cu bucurie!", "cadou"], ["Cutie cu surprize!", "cadou"], ["Cadou cu fundă!", "cadou"],
    // tortul
    ["Lumânări aprinse!", "tort"], ["Tort de sărbătoare!", "tort"], ["Sărbătoare!", "tort"], ["Ca de ziua ta!", "tort"],
    ["Cu frișcă!", "tort"], ["Felie de bucurie!", "tort"], ["La mulți ani, răspunsule!", "tort"], ["Încă o felie!", "tort"],
    // nivelul (desenul scrie singur „NIVEL NOU!”)
    ["Ai urcat un nivel!", "nivel"], ["Experiență câștigată!", "nivel"], ["Bara e plină!", "nivel"], ["Mai sus cu o treaptă!", "nivel"],
    ["Putere nouă deblocată!", "nivel"], ["Punctaj în creștere!", "nivel"], ["Nivel atins!", "nivel"], ["Mai sus pe hartă!", "nivel"],
    // tabela (desenul scrie singur câte sunt la rând)
    ["Tabela a vorbit!", "tabela"], ["Scrie pe tabelă!", "tabela"], ["Zbor confirmat!", "tabela"], ["Plecare la timp!", "tabela"],
    ["Destinația: corect!", "tabela"], ["Scor afișat!", "tabela"], ["Scrie mare pe tabelă!", "tabela"], ["Plăcuțele s-au așezat!", "tabela"],
    // vulcanul
    ["Erupție de bucurie!", "vulcan"], ["Bucurie fierbinte!", "vulcan"], ["Vulcan de energie!", "vulcan"], ["Explodează de bine!", "vulcan"],
    ["Lavă de confetti!", "vulcan"], ["A erupt!", "vulcan"], ["Fierbe de bucurie!", "vulcan"], ["Vulcanul aplaudă!", "vulcan"],
    // curcubeul
    ["Curcubeu!", "curcubeu"], ["Toate culorile!", "curcubeu"], ["După ploaie, curcubeu!", "curcubeu"], ["Oala cu aur!", "curcubeu"],
    ["Colorat de tot!", "curcubeu"], ["La capătul curcubeului!", "curcubeu"], ["Șapte culori de bucurie!", "curcubeu"], ["Curcubeu dublu!", "curcubeu"],
  ],
  // ---------- treapta 4: șase-opt la rând ----------
  [
    ["Medalia de aur!", "medalie"], ["Aur la gât!", "medalie"], ["Medalie olimpică!", "medalie"], ["Medalie meritată!", "medalie"],
    ["Aur strălucitor!", "medalie"], ["Imnul, vă rog!", "medalie"], ["Strălucește medalia!", "medalie"], ["Aurul, pe piept!", "medalie"],
    ["Dang-dang!", "clopotel.mare"], ["Bat clopotele!", "clopotel.mare"], ["Clopotul cel mare!", "clopotel.mare"], ["Se aude în tot orașul!", "clopotel.mare"],
    ["Dong! Dong!", "clopotel.mare"], ["Clopote de sărbătoare!", "clopotel.mare"], ["Clopotele bat pentru tine!", "clopotel.mare"], ["Dang! Sărbătoare!", "clopotel.mare"],
    // podiumul
    ["Pe locul întâi!", "podium"], ["Treapta cea mai înaltă!", "podium"], ["Locul 1!", "podium"], ["Sus pe podium!", "podium"],
    ["Pe podium, la mijloc!", "podium"], ["Locul întâi, fără emoții!", "podium"], ["Podiumul e al tău!", "podium"],
    // valul din tribune
    ["Valul din tribune!", "ola"], ["Tribunele fac valul!", "ola"], ["Stadionul e în picioare!", "ola"], ["Ola!", "ola"],
    ["Tot stadionul aplaudă!", "ola"], ["Galeria e cu tine!", "ola"], ["Valul trece prin tribune!", "ola"],
    // steaua căzătoare
    ["Pune o dorință!", "stea"], ["Stea căzătoare!", "stea"], ["Dorința se împlinește!", "stea"], ["Noroc cu stea!", "stea"],
    ["O stea trece pe cer!", "stea"], ["Steaua norocoasă!", "stea"], ["Ți s-a împlinit dorința!", "stea"],
    // OZN-ul
    ["Venit din altă galaxie!", "ozn"], ["Extratereștrii aplaudă!", "ozn"], ["Nivel extraterestru!", "ozn"], ["Răspuns de pe altă planetă!", "ozn"],
    ["Raza verde aprobă!", "ozn"], ["OZN-ul a aterizat!", "ozn"], ["Contact reușit!", "ozn", "Mesaj din spațiu"],
    // avionul cu banner
    ["Bravo de la înălțime!", "avion"], ["Mesaj de pe cer!", "avion"], ["Scris pe cer!", "avion"], ["Banner special!", "avion"],
    ["Anunț aerian!", "avion"], ["Felicitări din zbor!", "avion"], ["Pe toate cerurile!", "avion"],
    // coroana
    ["Coroana ți se potrivește!", "coroana"], ["Încoronare!", "coroana"], ["Cu coroană pe cap!", "coroana"], ["Răspuns regal!", "coroana"],
    ["Majestuos!", "coroana"], ["Pe tron!", "coroana"], ["Domnie lungă!", "coroana"],
    // globul disco
    ["Lumini, muzică!", "disco"], ["Pe ringul de dans!", "disco"], ["Petrecere!", "disco"], ["Dansăm!", "disco"],
    ["Globul disco se învârte!", "disco"], ["Toată lumea la dans!", "disco"], ["Ritm de petrecere!", "disco"],
    // orchestra
    ["Muzica, vă rog!", "orchestra"], ["Acordul final!", "orchestra"], ["Simfonie!", "orchestra"], ["Orchestra cântă!", "orchestra"],
    ["Crescendo!", "orchestra"], ["Fanfara pornește!", "orchestra"], ["Partitură perfectă!", "orchestra"],
  ],
  // ---------- treapta 5: nouă și peste ----------
  [
    ["Trofeul e aici!", "cupa"], ["Cupa e a ta!", "cupa"], ["Ridică trofeul!", "cupa"], ["Trofeu meritat!", "cupa"],
    ["Cupa campionatului!", "cupa"], ["Cupa strălucește!", "cupa"], ["Turul de onoare!", "cupa"],
    // galaxia
    ["Printre stele!", "galaxie"], ["Galactic de bine!", "galaxie"], ["Dincolo de stele!", "galaxie"], ["Pe orbita succesului!", "galaxie"],
    ["Universul aplaudă!", "galaxie"], ["Spre infinit!", "galaxie"], ["Nivel cosmic!", "galaxie"],
    // aleea vedetelor
    ["O stea pe alee!", "aleea"], ["Steaua ta pe alee!", "aleea"], ["Blițuri peste tot!", "aleea"], ["Covorul roșu!", "aleea"],
    ["Vedeta răspunsurilor!", "aleea"], ["Fotografii, vă rog!", "aleea"], ["Autografe!", "aleea"],
    // recordul
    ["Record!", "record"], ["Record personal!", "record"], ["Nou record!", "record"], ["Cronometrul s-a oprit!", "record"],
    ["Record doborât!", "record"], ["În cartea recordurilor!", "record"], ["Nimeni nu oprește șirul!", "record"],
    // parada
    ["Paradă!", "parada"], ["Defilare de sărbătoare!", "parada"], ["Paradă în cinstea ta!", "parada"], ["Baloane și fanfară!", "parada"],
    ["Tot orașul sărbătorește!", "parada"], ["Carnaval!", "parada"], ["Paradă cu confetti!", "parada"],
    // flacăra
    ["Flacăra aprinsă!", "flacara"], ["Flacăra olimpică!", "flacara"], ["Torța a ajuns!", "flacara"], ["Arde de bine!", "flacara"],
    ["Focul sacru!", "flacara"], ["Flacăra nu se stinge!", "flacara"], ["Șir în flăcări!", "flacara"],
    // aurora
    ["Aurora!", "aurora"], ["Aurora boreală!", "aurora"], ["Cerul dansează!", "aurora"], ["Lumini polare!", "aurora"],
    ["Spectacol pe cer!", "aurora"], ["Ca în nordul îndepărtat!", "aurora"], ["Cer de poveste!", "aurora"],
    // artificiile peste oraș
    ["Artificii!", "oras"], ["Orașul e în sărbătoare!", "oras"], ["Focuri de artificii!", "oras"], ["Cer plin de culori!", "oras"],
    ["Revelion de răspunsuri!", "oras"], ["Bum! Artificii!", "oras"], ["Noaptea se luminează!", "oras"],
  ],
];

export const SUPARARE = [
  // norul
  ["Of, of…", "nor"], ["Un nor trecător…", "nor"], ["Plouă puțin…", "nor"], ["Vine și soarele!", "nor"], ["După ploaie iese soarele!", "nor"],
  ["Doar o ploaie de vară…", "nor"], ["Picături de supărare…", "nor"], ["Un nor mic, nimic grav!", "nor"], ["Cerul se înseninează curând!", "nor"],
  ["Înnorat, dar trece!", "nor"], ["Ploaia nu ține mult!", "nor"], ["Umbrela, data viitoare!", "nor"], ["Ploicică…", "nor"],
  // vaza
  ["Pac! Cioburi…", "vaza"], ["Ups, vaza!", "vaza"], ["Cioburile aduc noroc!", "vaza", "Așa se zice"], ["Hopa, s-a spart…", "vaza"], ["Se lipește la loc!", "vaza"],
  ["Zdrang!", "vaza"], ["Vaza a alunecat…", "vaza"], ["S-a clătinat…", "vaza"], ["Mai avem o vază!", "vaza"], ["Nicio grijă, se repară!", "vaza"],
  ["Cioburi și noroc!", "vaza"], ["Vaza cerea o pauză…", "vaza"],
  // oul
  ["Pleosc, oul!", "ou"], ["Ochiuri, nu răspuns…", "ou"], ["Oul a căzut…", "ou"], ["Iese o omletă!", "ou"], ["Iese măcar un mic dejun!", "ou"],
  ["Spart, dar gustos!", "ou"], ["Nu chiar ce trebuia…", "ou"], ["Cotcodac…", "ou"], ["Omletă de consolare!", "ou"], ["Coaja a cedat…", "ou"],
  ["Ou de rezervă, vă rog!", "ou"], ["Ou-ps!", "ou"],
  // înghețata
  ["S-a topit…", "inghetata"], ["Ups, înghețata…", "inghetata"], ["Cornetul a rămas gol…", "inghetata"], ["Luăm alta!", "inghetata"],
  ["Mai e o cupă!", "inghetata"], ["Ce păcat de ea…", "inghetata"], ["A alunecat cupa…", "inghetata"], ["Înghețata a fugit…", "inghetata"],
  ["Se mai întâmplă!", "inghetata"], ["Rece, dar nu grav!", "inghetata"], ["Altă aromă, data viitoare!", "inghetata"], ["Cornet gol…", "inghetata"],
  // balonul scăpat
  ["A zburat…", "balon"], ["Baloanele mai scapă…", "balon"], ["Pa, balonule!", "balon"], ["Sfoara a alunecat…", "balon"],
  ["Altul, mai colorat!", "balon"], ["S-a dus în nori…", "balon"], ["Îl prindem pe următorul!", "balon"], ["Zboară departe…", "balon"],
  ["Ne luăm alt balon!", "balon"], ["A plecat în vacanță…", "balon"], ["Spre cer, fără noi…", "balon"], ["Îl vedem pe cer…", "balon"],
  // becul ars
  ["Pfff…", "becars"], ["S-a ars becul…", "becars"], ["Pană de curent…", "becars"], ["Întuneric de o clipă…", "becars"],
  ["Schimbăm becul!", "becars"], ["Pâlpâie…", "becars"], ["Lumina vine imediat!", "becars"], ["Idee pe pauză…", "becars"],
  ["Siguranța a sărit…", "becars"], ["Aprindem din nou!", "becars"], ["Un bec nou și gata!", "becars"], ["Becul cere pauză…", "becars"],
  // bateria
  ["Baterie descărcată…", "baterie"], ["Se reîncarcă…", "baterie"], ["Mai trebuie puțină energie!", "baterie"], ["Bateria cere priză…", "baterie"],
  ["Pe rezervă…", "baterie"], ["Încărcăm și revenim!", "baterie"], ["Energie scăzută…", "baterie"], ["Un pic de odihnă și gata!", "baterie"],
  ["La priză, puțin!", "baterie"], ["1% baterie…", "baterie"], ["Încărcătorul, vă rog!", "baterie"], ["Bateria a obosit…", "baterie"],
  // creionul
  ["Trosc!", "creion"], ["S-a rupt mina…", "creion"], ["Ascuțim creionul!", "creion"], ["Ascuțitoarea, vă rog!", "creion"],
  ["Mina a cedat…", "creion"], ["Se mai rupe…", "creion"], ["Luăm alt creion!", "creion"], ["Ștergem și scriem iar!", "creion"],
  ["Radiera e prietenă!", "creion"], ["Pe ciornă, merge!", "creion"], ["Creion nou, încercare nouă!", "creion"], ["Mina, la ascuțit!", "creion"],
  // trombonul
  ["Wah-wah…", "trombon"], ["Trombonul e trist…", "trombon"], ["Notă falsă…", "trombon"], ["Mai repetăm puțin!", "trombon"],
  ["Wah-wah-waaah…", "trombon"], ["Acordăm instrumentul!", "trombon"], ["O notă pe lângă…", "trombon"], ["Mai exersăm melodia!", "trombon"],
  ["Muzica se oprește puțin…", "trombon"], ["Fals, dar cu suflet!", "trombon"], ["Repetiție generală!", "trombon"], ["Instrumentul a oftat…", "trombon"],
  // greierii
  ["Cri-cri…", "greieri"], ["Liniște în sală…", "greieri"], ["Doar greierii…", "greieri"], ["Tăcere…", "greieri"],
  ["Se aude un greier…", "greieri"], ["Cri-cri, mai încercăm!", "greieri"], ["Liniște de seară…", "greieri"], ["Greierii așteaptă…", "greieri"],
  ["Atâta liniște…", "greieri"], ["Cine a zis cri-cri?", "greieri"], ["Concert de greieri…", "greieri"], ["Cri… cri…", "greieri"],
  // coaja de banană
  ["Hopa, alunecuș!", "banana"], ["Coajă de banană!", "banana"], ["Am alunecat…", "banana"], ["Ne ridicăm!", "banana"],
  ["Atenție la coajă!", "banana"], ["Hop, și în picioare!", "banana"], ["Ca pe gheață…", "banana"], ["Un mic derapaj…", "banana"],
  ["Se mai alunecă!", "banana"], ["Cine a lăsat coaja aici?", "banana"], ["Alunecare de teren…", "banana"], ["Banana a câștigat runda…", "banana"],
  // turnul de cuburi
  ["Bum-bum-bum!", "cuburi"], ["Turnul s-a dărâmat…", "cuburi"], ["Construim din nou!", "cuburi"], ["Cuburile au căzut…", "cuburi"],
  ["Mai punem un cub!", "cuburi"], ["Altă bază, data viitoare!", "cuburi"], ["S-a clătinat turnul…", "cuburi"], ["Reconstrucție!", "cuburi"],
  ["Luăm de la temelie!", "cuburi"], ["Încă un turn, mai înalt!", "cuburi"], ["Turn de încercare…", "cuburi"], ["Turnul cere o pauză…", "cuburi"],
  // avionul de hârtie
  ["Aterizare forțată…", "hartie"], ["Avionul de hârtie a căzut…", "hartie"], ["Împăturim altul!", "hartie"], ["Vânt potrivnic…", "hartie"],
  ["Zbor scurt…", "hartie"], ["Mai încercăm o lansare!", "hartie"], ["Ghemotoc…", "hartie"], ["Aripile s-au îndoit…", "hartie"],
  ["Pliem din nou!", "hartie"], ["Pista a fost scurtă…", "hartie"], ["Zbor anulat…", "hartie"], ["Origami de încercare…", "hartie"],
  // bula de săpun
  ["Poc, bula!", "bula"], ["S-a spart bula…", "bula"], ["Facem alta!", "bula"], ["Pac, s-a dus…", "bula"], ["Mai suflăm o bulă!", "bula"],
  ["Ușoară și trecătoare…", "bula"], ["Spumă și atât…", "bula"], ["Bula a plesnit…", "bula"], ["Alt balon de săpun!", "bula"],
  ["Curcubeul din bulă s-a dus…", "bula"], ["Săpun mai avem!", "bula"], ["Bula s-a evaporat…", "bula"],
  // floarea ofilită
  ["S-a ofilit…", "ofilita"], ["Floarea cere apă…", "ofilita"], ["Udăm și revine!", "ofilita"], ["Petale căzute…", "ofilita"],
  ["Înflorește data viitoare!", "ofilita"], ["Puțină apă și gata!", "ofilita"], ["Floare tristă…", "ofilita"], ["Mai așteptăm primăvara!", "ofilita"],
  ["A obosit floarea…", "ofilita"], ["Revine la soare!", "ofilita"], ["Stropitoarea, vă rog!", "ofilita"],
  // omul de zăpadă (numai iarna)
  ["S-a topit omul de zăpadă…", "omzapada"], ["Morcovul a căzut…", "omzapada"], ["Prea cald pentru el…", "omzapada"], ["Facem altul!", "omzapada"],
  ["Doar o băltoacă…", "omzapada"], ["Mai ninge, nu-i nimic!", "omzapada"], ["Pălăria a rămas…", "omzapada"], ["Iarna e lungă!", "omzapada"], ["Brrr… s-a topit!", "omzapada"], ["Ningea frumos…", "omzapada"],
  // bărcuța
  ["Glu-glu…", "barcuta"], ["Bărcuța s-a scufundat…", "barcuta"], ["Valuri prea mari…", "barcuta"], ["Facem altă bărcuță!", "barcuta"],
  ["A luat apă…", "barcuta"], ["Naufragiu mic…", "barcuta"], ["Se usucă și pleacă iar!", "barcuta"], ["Marea e agitată azi…", "barcuta"],
  ["Plutește data viitoare!", "barcuta"], ["Bul-bul…", "barcuta"], ["Hârtia s-a înmuiat…", "barcuta"],
  // castelul de nisip
  ["L-a luat valul…", "castel"], ["Castelul de nisip s-a dus…", "castel"], ["Construim mai sus!", "castel"], ["Valul a venit primul…", "castel"],
  ["Nisipul e tot acolo!", "castel"], ["Mai facem un castel!", "castel"], ["Turnurile s-au surpat…", "castel"], ["Marea a câștigat runda…", "castel"],
  ["Doar nisip…", "castel"], ["Facem șanț data viitoare!", "castel"], ["Găletușa, vă rog!", "castel"],
  // umbrela
  ["Vânt din față…", "umbrela"], ["Umbrela a fugit…", "umbrela"], ["Rafală neașteptată…", "umbrela"], ["Un pic de ploaie…", "umbrela"],
  ["S-a întors umbrela…", "umbrela"], ["Vremea s-a schimbat…", "umbrela"], ["Ținem umbrela mai strâns!", "umbrela"], ["Ne udăm puțin…", "umbrela"],
  ["Vânt puternic azi…", "umbrela"], ["Și ploaia trece!", "umbrela"], ["Pelerina, data viitoare!", "umbrela"],
  // frunza
  ["Cade o frunză…", "frunza"], ["Toamnă în răspuns…", "frunza"], ["Frunzele mai cad…", "frunza"], ["Vine primăvara!", "frunza"],
  ["Frunză purtată de vânt…", "frunza"], ["Încet, încet…", "frunza"], ["O frunză s-a desprins…", "frunza"], ["Copacul rămâne!", "frunza"],
  ["Doar o frunză…", "frunza"], ["Foșnet trist…", "frunza"], ["Cresc altele!", "frunza"],
  // lacrima
  ["Snif…", "lacrima"], ["O lacrimă mică…", "lacrima"], ["Ștergem lacrima!", "lacrima"], ["Doar o lacrimă…", "lacrima"],
  ["Snif, snif…", "lacrima"], ["Batista, vă rog!", "lacrima"], ["Un zâmbet, data viitoare!", "lacrima"], ["Și lacrimile se usucă!", "lacrima"],
  ["Plânge puțin balonul…", "lacrima"], ["Trist, dar nu prea…", "lacrima"], ["O picătură de supărare…", "lacrima"],
  // mingea dezumflată
  ["Pfsss…", "minge"], ["Mingea s-a dezumflat…", "minge"], ["Umflăm la loc!", "minge"], ["Aer, vă rog!", "minge"],
  ["Țopăie tot mai încet…", "minge"], ["Pompa, vă rog!", "minge"], ["Fără aer…", "minge"], ["Mai umflăm puțin!", "minge"],
  ["S-a turtit…", "minge"], ["Revine imediat în joc!", "minge"], ["Ventilul a cedat…", "minge"],

  // ---------- când a trecut timpul ----------
  ["S-a scurs nisipul…", "clepsidra"], ["Timpul a zburat…", "clepsidra"], ["Clepsidra s-a golit…", "clepsidra"], ["Nisipul nu așteaptă…", "clepsidra"],
  ["Timpul s-a terminat…", "clepsidra"], ["Întoarcem clepsidra!", "clepsidra"], ["Ultimul fir de nisip…", "clepsidra"], ["A trecut timpul…", "clepsidra"],
  ["Secundele au fugit…", "clepsidra"], ["Timpul curge repede…", "clepsidra"], ["Altă clepsidră, altă șansă!", "clepsidra"],
  ["Țârrr!", "desteptator"], ["A sunat alarma!", "desteptator"], ["Timpul e gata!", "desteptator"], ["Deșteptătorul nu iartă!", "desteptator"],
  ["Țârrr! Gata timpul!", "desteptator"], ["Ceasul a sunat…", "desteptator"], ["Trezirea!", "desteptator"], ["Alarma a pornit…", "desteptator"],
  ["Tic-tac, țârrr!", "desteptator"], ["Ora a expirat…", "desteptator"], ["Clopoțelul de final…", "desteptator"],
  ["A plecat trenul…", "tren"], ["Trenul nu așteaptă…", "tren"], ["Ultimul vagon…", "tren"], ["Vine următorul tren!", "tren"],
  ["Peronul e gol…", "tren"], ["Am pierdut trenul…", "tren"], ["Tu-tuuu… plecat!", "tren"], ["Trenul a fluierat…", "tren"],
  ["Mai e un tren curând!", "tren"], ["Biletul, data viitoare!", "tren"], ["Gara s-a golit…", "tren"],
  ["S-a stins lumânarea…", "lumanare"], ["Flacăra s-a stins…", "lumanare"], ["Fum și liniște…", "lumanare"], ["Lumânarea s-a topit…", "lumanare"],
  ["Timpul s-a consumat…", "lumanare"], ["Mai aprindem una!", "lumanare"], ["Fâșș… stinsă!", "lumanare"], ["Ultima pâlpâire…", "lumanare"],
  ["Ceara s-a terminat…", "lumanare"], ["O lumânare nouă!", "lumanare"], ["Arde repede timpul…", "lumanare"],
];

export const IRONIE = [
  // GPS-ul
  ["Recalculez traseul…", "gps"], ["Ați deviat de la rută!", "gps"], ["Întoarceți când e posibil!", "gps"], ["Traseu alternativ găsit!", "gps"],
  ["La următorul, virați corect!", "gps"], ["Semnal slab, revenim!", "gps"], ["Destinația e aproape!", "gps"], ["Ocolul, varianta lungă!", "gps"],
  ["GPS-ul recalculează zâmbind…", "gps"],
  // știrile
  ["Ultima oră!", "stiri"], ["Știrea zilei: se mai întâmplă!", "stiri"], ["Reporterul e la fața locului…", "stiri"], ["Detalii după pauză!", "stiri"],
  ["Știre fierbinte: încercăm iar!", "stiri"], ["Revenim cu amănunte!", "stiri"], ["Știre: răspunsul e încă liber!", "stiri"], ["Revenim după publicitate!", "stiri"],
  // eroarea
  ["Eroare 404", "eroare"], ["Răspuns negăsit", "eroare"], ["Sistemul cere o repornire", "eroare"], ["Eroare de tastare cosmică", "eroare"],
  ["Se încarcă varianta corectă…", "eroare"], ["Eroare simpatică, revenim", "eroare"], ["Cod de eroare: aproape", "eroare"], ["Restart și revenim!", "eroare"],
  // bara de încărcare
  ["Aproape încărcat…", "incarcare"], ["Se încarcă… 99%", "incarcare"], ["Încă puțin…", "incarcare"], ["Bara de progres se gândește…", "incarcare"],
  ["Așteptați, vă rog…", "incarcare"], ["Actualizare în curs…", "incarcare"], ["Descărcăm răspunsul corect…", "incarcare"], ["Mai durează un pic…", "incarcare"],
  // meteo
  ["Înnorat, cu înseninări", "meteo"], ["Prognoza: răspunsuri mai bune!", "meteo"], ["Ceață pe drumul răspunsului", "meteo"], ["Averse locale, trec repede", "meteo"],
  ["Vânt slab, revine soarele", "meteo"], ["Cod galben de aproape!", "meteo"], ["Temperaturi în creștere!", "meteo"], ["Mâine, senin!", "meteo"],
  // VAR-ul
  ["Verificăm la VAR…", "var"], ["Arbitrul se uită pe monitor…", "var"], ["Reluarea arată altceva…", "var"], ["Ofsaid la limită!", "var"],
  ["Faza, din toate unghiurile…", "var"], ["VAR-ul spune: încă o dată!", "var"], ["Fază controversată!", "var"], ["Mai vedem o reluare…", "var"],
  // cartonașele
  ["Galben, doar avertisment!", "cartonas"], ["Doar un avertisment!", "cartonas"], ["Fluier scurt, jocul continuă!", "cartonas"],
  ["Fault mic, nimic grav!", "cartonas"], ["Galben? Mergem mai departe!", "cartonas"], ["Arbitrul zâmbește!", "cartonas"],
  ["Cartonaș pentru curaj!", "cartonas.verde"], ["Verde pentru încercare!", "cartonas.verde"], ["Joc frumos, chiar și așa!", "cartonas.verde"],
  ["Premiu pentru curaj!", "cartonas.verde"], ["Verde ca speranța!", "cartonas.verde"],
  // bara porții
  ["Bară!", "bara"], ["Bară! Cât pe ce!", "bara"], ["La un centimetru!", "bara"], ["Transversala a zis nu!", "bara"],
  ["Poarta s-a îngustat brusc!", "bara"], ["Bara a avut altă părere!", "bara"], ["Ghinion de bară!", "bara"], ["Aproape gol!", "bara"],
  // jonglerul
  ["Era cât pe ce!", "jongler"], ["O minge a scăpat…", "jongler"], ["Prea multe mingi deodată!", "jongler"], ["Jonglerie cu surprize!", "jongler"],
  ["Aplauze pentru încercare!", "jongler"], ["Numărul se reia!", "jongler"], ["Circul continuă!", "jongler"], ["Bila a fugit din mână!", "jongler"],
  // magia
  ["Abracadabra?", "magie"], ["Iepurele n-a ieșit din joben!", "magie"], ["Truc în lucru…", "magie"], ["Bagheta cere baterii noi", "magie"],
  ["Hocus-pocus… aproape!", "magie"], ["Magia se încarcă…", "magie"], ["Porumbelul a întârziat!", "magie"], ["Trucul se repetă!", "magie"],
  // lupa
  ["Cercetăm cazul…", "lupa"], ["Indiciile duc altundeva…", "lupa"], ["Elementar? Nu chiar!", "lupa"], ["Caz încă deschis!", "lupa"],
  ["Mai căutăm indicii…", "lupa"], ["Urmele duc spre răspunsul bun…", "lupa"], ["Ancheta continuă!", "lupa"], ["Un mister de rezolvat!", "lupa"],
  // undița
  ["Ia uite ce-a mușcat!", "undita"], ["O gheată, nu un pește!", "undita"], ["Peștele a scăpat…", "undita"], ["Altă momeală, data viitoare!", "undita"],
  ["Pescuim din nou!", "undita"], ["Captură… interesantă!", "undita"], ["Pluta tremură!", "undita"], ["Răbdare la pescuit!", "undita"],
  // becul lui Edison
  ["A treia oară e cu noroc!", "edison"], ["Becul n-a ieșit din prima!", "edison"], ["Încă o încercare spre lumină!", "edison"],
  ["Inventatorii mai încearcă!", "edison"], ["Prototip în lucru…", "edison"], ["Experimentul continuă!", "edison"],
  ["Încă un filament de încercat!", "edison"], ["Sclipire în pregătire…", "edison"],
  // discul
  ["Încă o dată, de la refren!", "disc"], ["Discul a sărit…", "disc"], ["Reluăm piesa!", "disc"], ["Zgârietură pe disc!", "disc"],
  ["DJ-ul schimbă melodia!", "disc"], ["Pe repetare!", "disc"], ["Melodia se reia…", "disc"], ["Mai pune o dată piesa!", "disc"],
  // sufleul
  ["S-a lăsat sufleul…", "sufleu"], ["Rețeta mai cere un minut!", "sufleu"], ["Cuptorul s-a grăbit…", "sufleu"], ["Mai crește data viitoare!", "sufleu"],
  ["Bucătarii știu: se întâmplă!", "sufleu"], ["Aluatul se odihnește…", "sufleu"], ["Gustos, dar turtit!", "sufleu"], ["Desert în lucru…", "sufleu"],
  // pâinea prăjită
  ["Firește, pe partea cu unt!", "paine"], ["Legea lui Murphy!", "paine", "Mereu cu untul în jos"], ["Pâinea are alte planuri!", "paine"],
  ["Ca de obicei, cu untul în jos!", "paine"], ["Prăjitorul glumește!", "paine"], ["Mic dejun cu peripeții!", "paine"],
  ["Felia a sărit prea sus!", "paine"], ["Untul a ales podeaua!", "paine"],
  // pisica
  ["A trecut pisica pe aici?", "pisica"], ["Pisica a apăsat altceva!", "pisica"], ["Miau? Nu chiar!", "pisica"], ["Tastatura are mustăți!", "pisica"],
  ["Pisica zice: mai încearcă!", "pisica"], ["Lăbuța a greșit tasta!", "pisica"], ["Torcând, încercăm iar!", "pisica"], ["Miau-miau, aproape!", "pisica"],
  // dicționarul
  ["Ne uităm în dicționar…", "dictionar"], ["Răsfoim puțin…", "dictionar"], ["Pagina greșită!", "dictionar"], ["DEX-ul are altă părere!", "dictionar"],
  ["Căutăm la altă literă…", "dictionar"], ["Definiție în căutare…", "dictionar"], ["DEX-ul ridică din sprâncene!", "dictionar"], ["Cuvântul se ascunde!", "dictionar"],
  // robotul
  ["Bip-bop?", "robot"], ["Calcul în curs…", "robot"], ["Robotul cere o actualizare", "robot"], ["Circuite încurcate!", "robot"],
  ["Bip! Altă variantă?", "robot"], ["Algoritmul se gândește…", "robot"], ["Reprogramare în curs!", "robot"], ["Bip-bip, aproape!", "robot"],
  // semaforul
  ["Stop! Ne gândim.", "semafor"], ["Roșu acum, verde curând!", "semafor"], ["Galben de atenție!", "semafor"], ["Așteptăm verdele!", "semafor"],
  ["Oprire scurtă!", "semafor"], ["Trecem după semafor!", "semafor"], ["Semaforul ne dă o pauză!", "semafor"], ["La verde, pornim iar!", "semafor"],
  // zen
  ["Respirăm adânc…", "zen"], ["Calm, liniște, răbdare…", "zen"], ["Ommm…", "zen"], ["Pace interioară!", "zen"],
  ["Inspirăm… expirăm…", "zen"], ["Totul e bine!", "zen"], ["Liniște înainte de răspuns…", "zen"], ["Un moment de calm…", "zen"],

  // ---------- când a trecut timpul ----------
  ["Cucu! Cucu!", "cuc"], ["Cucul anunță ora!", "cuc"], ["Cucul a ieșit la timp, noi nu!", "cuc"], ["E ora… cucului!", "cuc"],
  ["Ceasul cu cuc râde!", "cuc"], ["Cucu! Timpul a zburat!", "cuc"], ["Cucul nu întârzie niciodată!", "cuc"], ["Ora exactă: prea târziu!", "cuc"],
  ["Cucul a numărat secundele…", "cuc"], ["Cucu! S-a terminat timpul!", "cuc"], ["Ceasul bate, cucul cântă!", "cuc"], ["Cucul e mereu la timp…", "cuc"],
  ["Tic-tac, cucu!", "cuc"], ["Cucu, s-a dus ora!", "cuc"],
  ["Melcul a ajuns primul!", "melc"], ["Încet, dar sigur…", "melc"], ["Viteza melcului…", "melc"], ["Melcul face cu mâna!", "melc"],
  ["Melc, melc, codobelc…", "melc"], ["Pe urmele melcului…", "melc"], ["Melcul a terminat cursa!", "melc"], ["Ritm de melc…", "melc"],
  ["Melcul e mândru de el!", "melc"], ["Cu viteza melcului!", "melc"], ["Melcul a trecut linia!", "melc"], ["Grăbește-te încet!", "melc"],
  ["Melcul: ți-am luat-o înainte!", "melc"], ["Și melcii ajung la timp!", "melc"],
];
