// =========================================================
// „Știai că…” — bilețelul de pe bannerul de pe Acasă.
// Doar fapte verificabile: la etimologii, legătura duce la
// articolul din dexonline, unde se vede sursa.
//   text  — fără „Știai că”, care e scris deasupra
//   sursa — opțională, scurtă, apare jos pe bilet (doar când e precisă)
//   link  — opțional, unde se poate verifica
// =========================================================
const dex = (cuv) => `https://dexonline.ro/definitie/${encodeURIComponent(cuv)}`;

export const STIAI_CA = [
  { text: "„pădure” vine din latinescul „padulem”, care însemna… mlaștină?", sursa: "DEX", link: dex("pădure") },
  { text: "„sat” vine din latinescul „fossatum”, adică șanț de apărare?", sursa: "DEX", link: dex("sat") },
  { text: "„femeie” vine din latinescul „familia”?", sursa: "DEX", link: dex("femeie") },
  { text: "„cuvânt” vine din latinescul „conventum”, adică adunare, înțelegere?", sursa: "DEX", link: dex("cuvânt") },
  { text: "„a învăța” vine din latinescul „invitiare”, înrudit cu „vitium”, viciu?", sursa: "DEX", link: dex("învăța") },
  { text: "„biserică” vine din „basilica”, pe când franceza și italiana au ales „ecclesia”: église, chiesa?", sursa: "DEX", link: dex("biserică") },
  { text: "„bătrân” vine din latinescul „veteranus”?", sursa: "DEX", link: dex("bătrân") },
  { text: "„pământ” vine din latinescul „pavimentum”, adică pardoseală?", sursa: "DEX", link: dex("pământ") },
  { text: "„mire” vine din latinescul „miles”, adică soldat?", sursa: "DEX", link: dex("mire") },
  { text: "cel mai vechi text păstrat scris în română e scrisoarea lui Neacșu din Câmpulung, din 1521?" },
  { text: "până pe la mijlocul secolului al XIX-lea, româna s-a scris cu litere chirilice?" },
  { text: "litera „â” a revenit în scrierea românei abia în 1993, printr-o hotărâre a Academiei Române?", sursa: "Academia Română" },
  { text: "„ș” și „ț” românești au virgulă dedesubt, iar „ş” cu sedilă e o literă a limbii turce?", sursa: "DOOM3" },
  { text: "româna a păstrat din latină vocativul: „Ioane!”, „Doamne!”, „prietene!”?" },
  { text: "româna pune articolul la sfârșitul cuvântului („lupul”), pe când franceza îl pune înainte („le loup”)?" },
  { text: "Ziua Limbii Române se sărbătorește pe 31 august?", sursa: "Legea 53/2013" },
  { text: "Ziua Culturii Naționale, 15 ianuarie, e ziua în care s-a născut Eminescu?", sursa: "Legea 238/2010" },
  { text: "„Luceafărul” a apărut prima dată la Viena, în 1883, într-un almanah al studenților români?" },
  { text: "Eminescu se numea Eminovici, iar numele i l-a schimbat Iosif Vulcan, care i-a publicat prima poezie, în 1866?", sursa: "revista „Familia”" },
  { text: "Eminescu și Creangă s-au cunoscut la Iași, în 1875, când Eminescu era revizor școlar, iar Creangă, învățător?" },
  { text: "Lucian Blaga n-a vorbit până pe la patru ani? Povestește chiar el, în „Hronicul și cântecul vârstelor”.", sursa: "L. Blaga, „Hronicul…”" },
  { text: "poetul Ion Barbu era matematicianul Dan Barbilian? În geometrie există „spațiile Barbilian”." },
  { text: "„Pădurea spânzuraților” pornește de la povestea fratelui lui Rebreanu, Emil, executat în 1917?" },
  { text: "George Bacovia se numea, de fapt, George Vasiliu?" },
  { text: "Dicționarul Academiei (DLR), început în 1906, a fost terminat abia în 2010?", sursa: "Academia Română" },
  { text: "„abecedar” are în nume primele litere ale alfabetului: a, be, ce, de?", sursa: "DEX", link: dex("abecedar") },
  { text: "literele „k”, „q”, „w” și „y” apar în română doar în cuvinte și nume străine?", sursa: "DOOM3" },
  { text: "„fiii” are trei „i”: unul al rădăcinii, unul al pluralului și unul al articolului?", sursa: "DOOM3" },
  { text: "„Ciocoii vechi și noi” (1863), de Nicolae Filimon, e considerat primul roman realist românesc?" },
  { text: "zilele săptămânii poartă nume de zei romani: marți (Marte), miercuri (Mercur), joi (Jupiter), vineri (Venus)?", sursa: "DEX", link: dex("joi") },
  { text: "„duminică” vine din latinescul „dominica”, adică ziua Domnului?", sursa: "DEX", link: dex("duminică") },
  { text: "„codru” vine din latinescul „quodrum”, o formă a lui „quadrum”, pătrat?", sursa: "DEX", link: dex("codru") },
  { text: "„zăpadă” vine din slavă, dar „nea”, care înseamnă același lucru, vine din latinescul „nix, nivis”?", sursa: "DEX", link: dex("nea") },
  { text: "„Luceafărul” lui Eminescu are 98 de strofe?" },
  { text: "Eminescu a fost, în tinerețe, sufleur într-o trupă de teatru care cutreiera țara?" },
  { text: "Creangă a scris și un abecedar: „Metodă nouă de scriere și cetire”, în 1868, împreună cu alți învățători?" },
  { text: "Caragiale a fost, pentru scurt timp, directorul Teatrului Național din București, în 1888?" },
  { text: "Nicolae Iorga a numit 1904 „anul Sadoveanu”, pentru că atunci tânărul scriitor a publicat patru cărți?" },
  { text: "Tudor Arghezi a fost, în tinerețe, călugăr la Mănăstirea Cernica?" },
  { text: "„Enigma Otiliei” de G. Călinescu trebuia să se numească „Părinții Otiliei”, dar editorul a schimbat titlul?" },
  { text: "Nichita Stănescu a primit în 1975 Premiul Herder, unul dintre cele mai importante premii europene de literatură?" },
  { text: "„sâmbătă” vine din latinescul „sambata”, înrudit cu „sabat”, ziua de odihnă a evreilor?", sursa: "DEX", link: dex("sâmbătă") },
];
