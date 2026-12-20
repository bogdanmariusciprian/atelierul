-- =========================================================
-- Migrarea 0144: VERBELE pentru VerbGame (Teste → Clasa a 8-a → Jocuri).
--
-- 250 de verbe, fiecare cu conjugarea lui întreagă (75 de căsuțe), și cele 10.000 de
-- forme care se joacă: 40 de fiecare verb, din toate modurile și timpurile. Regulile
-- jocului (runda, variantele greșite, viețile, punctele) sunt în 0145.
--
-- DE UNDE VIN FORMELE. Au fost conjugate din regulile limbii și comparate, căsuță cu
-- căsuță, cu tabelele dexonline (DOOM 3). Unde norma primește două forme, căsuța a
-- rămas goală, deci forma nu apare în joc: perfectul simplu de la „a fi” și „a avea”
-- (fui/fusei), imperativul singular de la „a ajunge”, „a simți” și altele câteva.
--
-- CELE 75 DE CĂSUȚE, aceleași și în pagină (src/shared/scripts/verb-coduri.js):
--    1–6   indicativ prezent        31–36 viitor                55–60 condițional-optativ prezent
--    7–12  imperfect                37–42 viitor anterior       61–66 condițional-optativ perfect
--   13–18  perfect compus           43–48 conjunctiv prezent    67, 68 imperativ (tu, voi)
--   19–24  perfect simplu           49–54 conjunctiv perfect    69, 70 imperativ negativ (tu, voi)
--   25–30  mai-mult-ca-perfect      71, 72 infinitiv prezent și perfect; 73 gerunziu; 74 participiu; 75 supin
-- În fiecare șir de șase: eu, tu, el/ea, noi, voi, ei/ele. Formele stau fără pronume.
--
-- Nu sunt răspunsuri de ascuns: e o conjugare, ca în orice gramatică. Se poate rula de
-- mai multe ori. Nu șterge nimic.
-- =========================================================

create table if not exists public.verb_verbe (
  id         smallint primary key,
  infinitiv  text not null unique,                 -- fără „a”
  conjugare  text not null check (conjugare in ('I', 'II', 'III', 'IV')),
  forme      text[] not null check (cardinality(forme) = 75),   -- null = nu există ori nu intră
  exceptii   integer[] not null default '{}',      -- căsuță*100 + căsuță: vezi _verb_cinstit (0145)
  activ      boolean not null default true
);
comment on table public.verb_verbe is
  'Verbele din VerbGame (Teste → Clasa a 8-a), cu toată conjugarea. Le citește întregi numai profesorul.';

create table if not exists public.verb_forme (
  id       integer primary key,                    -- 1–10000, numărul arătat la semnalări; amestecat dinadins
  verb     smallint not null references public.verb_verbe (id),
  cod      smallint not null check (cod between 1 and 75),
  grup     smallint generated always as (case when cod <= 66 then (cod + 5) / 6 when cod <= 70 then 12 else cod - 58 end) stored,
  activ    boolean not null default true,
  jucate   integer not null default 0,             -- de câte ori a răspuns cineva (fără profesor)
  corecte  integer not null default 0,
  unique (verb, cod)
);
comment on table public.verb_forme is
  'Formele care se joacă la VerbGame. grup: timpul, 1–17, în ordinea căsuțelor.';

create index if not exists verb_forme_alegere on public.verb_forme (grup, verb) where activ;

alter table public.verb_verbe enable row level security;
alter table public.verb_forme enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                   and tablename = 'verb_verbe' and policyname = 'verb_verbe_profesor') then
    create policy verb_verbe_profesor on public.verb_verbe
      for all using (public.is_admin_user()) with check (public.is_admin_user());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                   and tablename = 'verb_forme' and policyname = 'verb_forme_profesor') then
    create policy verb_forme_profesor on public.verb_forme
      for all using (public.is_admin_user()) with check (public.is_admin_user());
  end if;
end $$;
revoke all on public.verb_verbe from anon, authenticated;
revoke all on public.verb_forme from anon, authenticated;
grant select, update (activ) on public.verb_verbe to authenticated;   -- politica lasă doar profesorul
grant select, update (activ) on public.verb_forme to authenticated;

-- ---------------------------------------------------------
-- Un rând de mai jos → cele 75 de forme. Rândul are numai ce nu se poate deduce:
--   infinitiv, conjugarea, prezentul (șase persoane), conjunctivul la persoana a III-a,
--   imperfectul la a III-a singular, perfectul simplu (tema de la singular, persoana a
--   III-a, tema de la plural), participiul, gerunziul, imperativul singular.
--   „-” = nu intră (vezi mai sus).
-- ---------------------------------------------------------
create or replace function public._verb_conjuga(p_rand text)
returns text[]
language plpgsql immutable
set search_path = public
as $$
declare
  x    text[] := string_to_array(p_rand, ' ');
  inf  text := x[1];
  part text := x[14];
  fi   boolean := x[1] = 'fi';
  ps   boolean := x[11] <> '-';
  conj text[] := case when x[1] = 'fi' then '{fiu,fii,fie,fim,fiți,fie}'::text[]
                      else array[x[3], x[4], x[9], x[6], x[7], x[9]] end;
  pl   text := case when x[1] = 'fi' then 'fiți' else x[7] end;        -- imperativul plural
  f    text[] := array_fill(null::text, array[75]);
begin
  for i in 1..6 loop
    f[i]      := x[2 + i];
    f[6 + i]  := case when x[10] <> '-' then x[10] || ('{m,i,"",m,ți,u}'::text[])[i] end;
    f[12 + i] := ('{am,ai,a,am,ați,au}'::text[])[i] || ' ' || part;
    f[18 + i] := case when ps then case i when 1 then x[11] || 'i' when 2 then x[11] || 'și' when 3 then x[12]
                                          else x[13] || ('{"","","",răm,răți,ră}'::text[])[i] end end;
    f[24 + i] := case when ps or fi then case when fi then 'fusese' else x[11] || 'se' end
                                         || ('{m,și,"",răm,răți,ră}'::text[])[i] end;
    f[30 + i] := ('{voi,vei,va,vom,veți,vor}'::text[])[i] || ' ' || inf;
    f[36 + i] := ('{voi,vei,va,vom,veți,vor}'::text[])[i] || ' fi ' || part;
    f[42 + i] := 'să ' || conj[i];
    f[48 + i] := 'să fi ' || part;
    f[54 + i] := ('{aș,ai,ar,am,ați,ar}'::text[])[i] || ' ' || inf;
    f[60 + i] := ('{aș,ai,ar,am,ați,ar}'::text[])[i] || ' fi ' || part;
  end loop;
  if inf not in ('avea', 'putea', 'vrea', 'ști', 'plăcea') then       -- verbe fără imperativ folosit
    f[67] := case when x[16] <> '-' then x[16] || '!' end;
    f[68] := pl || '!';
    f[69] := 'nu ' || inf || '!';
    f[70] := 'nu ' || pl || '!';
  end if;
  f[71] := 'a ' || inf;
  f[72] := 'a fi ' || part;
  f[73] := x[15];
  f[74] := part;
  f[75] := case when inf not in ('fi', 'avea', 'putea', 'vrea') then 'de ' || part end;
  return f;
end $$;
revoke all on function public._verb_conjuga(text) from public, anon, authenticated;

insert into public.verb_verbe (id, infinitiv, conjugare, forme)
select loc, split_part(rand, ' ', 1), split_part(rand, ' ', 2), public._verb_conjuga(rand)
  from regexp_split_to_table(btrim($verbe$
acoperi IV acopăr acoperi acoperă acoperim acoperiți acoperă acopere acoperea acoperi acoperi acoperi acoperit acoperind acoperă
admira I admir admiri admiră admirăm admirați admiră admire admira admira admiră admira admirat admirând admiră
aduce III aduc aduci aduce aducem aduceți aduc aducă aducea aduse aduse aduse adus aducând adu
aduna I adun aduni adună adunăm adunați adună adune aduna aduna adună aduna adunat adunând adună
afla I aflu afli află aflăm aflați află afle afla afla află afla aflat aflând află
ajunge III ajung ajungi ajunge ajungem ajungeți ajung ajungă ajungea ajunse ajunse ajunse ajuns ajungând -
ajuta I ajut ajuți ajută ajutăm ajutați ajută ajute ajuta ajuta ajută ajuta ajutat ajutând ajută
alege III aleg alegi alege alegem alegeți aleg aleagă alegea alese alese alese ales alegând alege
alerga I alerg alergi aleargă alergăm alergați aleargă alerge alerga alerga alergă alerga alergat alergând aleargă
apleca I aplec apleci apleacă aplecăm aplecați apleacă aplece apleca apleca aplecă apleca aplecat aplecând apleacă
aprinde III aprind aprinzi aprinde aprindem aprindeți aprind aprindă aprindea aprinse aprinse aprinse aprins aprinzând aprinde
apropia I apropii apropii apropie apropiem apropiați apropie apropie apropia apropia apropie apropia apropiat apropiind apropie
apuca I apuc apuci apucă apucăm apucați apucă apuce apuca apuca apucă apuca apucat apucând apucă
apăra I apăr aperi apără apărăm apărați apără apere apăra apăra apără apăra apărat apărând apără
apărea II apar apari apare apărem apăreți apar apară apărea apăru apăru apăru apărut apărând apari
arde III ard arzi arde ardem ardeți ard ardă ardea arse arse arse ars arzând -
arunca I arunc arunci aruncă aruncăm aruncați aruncă arunce arunca arunca aruncă arunca aruncat aruncând aruncă
asculta I ascult asculți ascultă ascultăm ascultați ascultă asculte asculta asculta ascultă asculta ascultat ascultând ascultă
ascunde III ascund ascunzi ascunde ascundem ascundeți ascund ascundă ascundea ascunse ascunse ascunse ascuns ascunzând ascunde
atinge III ating atingi atinge atingem atingeți ating atingă atingea atinse atinse atinse atins atingând -
auzi IV aud auzi aude auzim auziți aud audă auzea auzi auzi auzi auzit auzind auzi
avea II am ai are avem aveți au aibă avea - - - avut având -
aștepta I aștept aștepți așteaptă așteptăm așteptați așteaptă aștepte aștepta aștepta așteptă aștepta așteptat așteptând așteaptă
bate III bat bați bate batem bateți bat bată bătea bătu bătu bătu bătut bătând bate
bea II beau bei bea bem beți beau bea bea bău bău bău băut bând bea
bănui IV bănuiesc bănuiești bănuiește bănuim bănuiți bănuiesc bănuiască bănuia bănui bănui bănui bănuit bănuind bănuiește
cerceta I cercetez cercetezi cercetează cercetăm cercetați cercetează cerceteze cerceta cerceta cercetă cerceta cercetat cercetând cercetează
cere III cer ceri cere cerem cereți cer ceară cerea ceru ceru ceru cerut cerând cere
chema I chem chemi cheamă chemăm chemați cheamă cheme chema chema chemă chema chemat chemând cheamă
citi IV citesc citești citește citim citiți citesc citească citea citi citi citi citit citind citește
clădi IV clădesc clădești clădește clădim clădiți clădesc clădească clădea clădi clădi clădi clădit clădind clădește
coace III coc coci coace coacem coaceți coc coacă cocea copse coapse coapse copt cocând coace
coborî IV cobor cobori coboară coborâm coborâți coboară coboare cobora coborâ coborî coborâ coborât coborând coboară
colora I colorez colorezi colorează colorăm colorați colorează coloreze colora colora coloră colora colorat colorând colorează
completa I completez completezi completează completăm completați completează completeze completa completa completă completa completat completând completează
conduce III conduc conduci conduce conducem conduceți conduc conducă conducea conduse conduse conduse condus conducând condu
construi IV construiesc construiești construiește construim construiți construiesc construiască construia construi construi construi construit construind construiește
controla I controlez controlezi controlează controlăm controlați controlează controleze controla controla controlă controla controlat controlând controlează
copia I copiez copiezi copiază copiem copiați copiază copieze copia copia copie copia copiat copiind copiază
corecta I corectez corectezi corectează corectăm corectați corectează corecteze corecta corecta corectă corecta corectat corectând corectează
crea I creez creezi creează creăm creați creează creeze crea crea creă crea creat creând creează
crede III cred crezi crede credem credeți cred creadă credea crezu crezu crezu crezut crezând crede
crește III cresc crești crește creștem creșteți cresc crească creștea crescu crescu crescu crescut crescând -
culca I culc culci culcă culcăm culcați culcă culce culca culca culcă culca culcat culcând culcă
culege III culeg culegi culege culegem culegeți culeg culeagă culegea culese culese culese cules culegând culege
cumpăra I cumpăr cumperi cumpără cumpărăm cumpărați cumpără cumpere cumpăra cumpăra cumpără cumpăra cumpărat cumpărând cumpără
cunoaște III cunosc cunoști cunoaște cunoaștem cunoașteți cunosc cunoască cunoștea cunoscu cunoscu cunoscu cunoscut cunoscând cunoaște
cânta I cânt cânți cântă cântăm cântați cântă cânte cânta cânta cântă cânta cântat cântând cântă
cădea II cad cazi cade cădem cădeți cad cadă cădea căzu căzu căzu căzut căzând cazi
căuta I caut cauți caută căutăm căutați caută caute căuta căuta căută căuta căutat căutând caută
da I dau dai dă dăm dați dau dea dădea dădu dădu dădu dat dând dă
dansa I dansez dansezi dansează dansăm dansați dansează danseze dansa dansa dansă dansa dansat dansând dansează
deschide III deschid deschizi deschide deschidem deschideți deschid deschidă deschidea deschise deschise deschise deschis deschizând deschide
descoperi IV descopăr descoperi descoperă descoperim descoperiți descoperă descopere descoperea descoperi descoperi descoperi descoperit descoperind descoperă
descrie III descriu descrii descrie descriem descrieți descriu descrie descria descrise descrise descrise descris descriind descrie
desena I desenez desenezi desenează desenăm desenați desenează deseneze desena desena desenă desena desenat desenând desenează
despărți IV despart desparți desparte despărțim despărțiți despart despartă despărțea despărți despărți despărți despărțit despărțind desparte
dezbrăca I dezbrac dezbraci dezbracă dezbrăcăm dezbrăcați dezbracă dezbrace dezbrăca dezbrăca dezbrăcă dezbrăca dezbrăcat dezbrăcând dezbracă
dezlega I dezleg dezlegi dezleagă dezlegăm dezlegați dezleagă dezlege dezlega dezlega dezlegă dezlega dezlegat dezlegând dezleagă
dispărea II dispar dispari dispare dispărem dispăreți dispar dispară dispărea dispăru dispăru dispăru dispărut dispărând dispari
distruge III distrug distrugi distruge distrugem distrugeți distrug distrugă distrugea distruse distruse distruse distrus distrugând distruge
doborî IV dobor dobori doboară doborâm doborâți doboară doboare dobora doborâ doborî doborâ doborât doborând doboară
dori IV doresc dorești dorește dorim doriți doresc dorească dorea dori dori dori dorit dorind dorește
dormi IV dorm dormi doarme dormim dormiți dorm doarmă dormea dormi dormi dormi dormit dormind dormi
duce III duc duci duce ducem duceți duc ducă ducea duse duse duse dus ducând du
dărui IV dăruiesc dăruiești dăruiește dăruim dăruiți dăruiesc dăruiască dăruia dărui dărui dărui dăruit dăruind dăruiește
explica I explic explici explică explicăm explicați explică explice explica explica explică explica explicat explicând explică
face III fac faci face facem faceți fac facă făcea făcu făcu făcu făcut făcând fă
felicita I felicit feliciți felicită felicităm felicitați felicită felicite felicita felicita felicită felicita felicitat felicitând felicită
fi IV sunt ești este suntem sunteți sunt fie era - - - fost fiind fii
folosi IV folosesc folosești folosește folosim folosiți folosesc folosească folosea folosi folosi folosi folosit folosind folosește
fotografia I fotografiez fotografiezi fotografiază fotografiem fotografiați fotografiază fotografieze fotografia fotografia fotografie fotografia fotografiat fotografiind fotografiază
fugi IV fug fugi fuge fugim fugiți fug fugă fugea fugi fugi fugi fugit fugind fugi
greși IV greșesc greșești greșește greșim greșiți greșesc greșească greșea greși greși greși greșit greșind greșește
gusta I gust guști gustă gustăm gustați gustă guste gusta gusta gustă gusta gustat gustând gustă
gândi IV gândesc gândești gândește gândim gândiți gândesc gândească gândea gândi gândi gândi gândit gândind gândește
găsi IV găsesc găsești găsește găsim găsiți găsesc găsească găsea găsi găsi găsi găsit găsind găsește
hotărî IV hotărăsc hotărăști hotărăște hotărâm hotărâți hotărăsc hotărască hotăra hotărâ hotărî hotărâ hotărât hotărând hotărăște
hrăni IV hrănesc hrănești hrănește hrănim hrăniți hrănesc hrănească hrănea hrăni hrăni hrăni hrănit hrănind hrănește
ierta I iert ierți iartă iertăm iertați iartă ierte ierta ierta iertă ierta iertat iertând iartă
ieși IV ies ieși iese ieșim ieșiți ies iasă ieșea ieși ieși ieși ieșit ieșind ieși
imita I imit imiți imită imităm imitați imită imite imita imita imită imita imitat imitând imită
intra I intru intri intră intrăm intrați intră intre intra intra intră intra intrat intrând intră
invita I invit inviți invită invităm invitați invită invite invita invita invită invita invitat invitând invită
iubi IV iubesc iubești iubește iubim iubiți iubesc iubească iubea iubi iubi iubi iubit iubind iubește
juca I joc joci joacă jucăm jucați joacă joace juca juca jucă juca jucat jucând joacă
jura I jur juri jură jurăm jurați jură jure jura jura jură jura jurat jurând jură
lega I leg legi leagă legăm legați leagă lege lega lega legă lega legat legând leagă
lipi IV lipesc lipești lipește lipim lipiți lipesc lipească lipea lipi lipi lipi lipit lipind lipește
locui IV locuiesc locuiești locuiește locuim locuiți locuiesc locuiască locuia locui locui locui locuit locuind locuiește
lovi IV lovesc lovești lovește lovim loviți lovesc lovească lovea lovi lovi lovi lovit lovind lovește
lua I iau iei ia luăm luați iau ia lua lua luă lua luat luând ia
lucra I lucrez lucrezi lucrează lucrăm lucrați lucrează lucreze lucra lucra lucră lucra lucrat lucrând lucrează
lumina I luminez luminezi luminează luminăm luminați luminează lumineze lumina lumina lumină lumina luminat luminând luminează
lăsa I las lași lasă lăsăm lăsați lasă lase lăsa lăsa lăsă lăsa lăsat lăsând lasă
lăuda I laud lauzi laudă lăudăm lăudați laudă laude lăuda lăuda lăudă lăuda lăudat lăudând laudă
merge III merg mergi merge mergem mergeți merg meargă mergea merse merse merse mers mergând mergi
minți IV mint minți minte mințim mințiți mint mintă mințea minți minți minți mințit mințind -
mirosi IV miros miroși miroase mirosim mirosiți miros miroasă mirosea mirosi mirosi mirosi mirosit mirosind miroase
mișca I mișc miști mișcă mișcăm mișcați mișcă miște mișca mișca mișcă mișca mișcat mișcând mișcă
mulțumi IV mulțumesc mulțumești mulțumește mulțumim mulțumiți mulțumesc mulțumească mulțumea mulțumi mulțumi mulțumi mulțumit mulțumind mulțumește
munci IV muncesc muncești muncește muncim munciți muncesc muncească muncea munci munci munci muncit muncind muncește
muta I mut muți mută mutăm mutați mută mute muta muta mută muta mutat mutând mută
mușca I mușc muști mușcă mușcăm mușcați mușcă muște mușca mușca mușcă mușca mușcat mușcând mușcă
mânca I mănânc mănânci mănâncă mâncăm mâncați mănâncă mănânce mânca mânca mâncă mânca mâncat mâncând mănâncă
mângâia I mângâi mângâi mângâie mângâiem mângâiați mângâie mângâie mângâia mângâia mângâie mângâia mângâiat mângâind mângâie
mări IV măresc mărești mărește mărim măriți măresc mărească mărea mări mări mări mărit mărind mărește
naște III nasc naști naște naștem nașteți nasc nască năștea născu născu născu născut născând -
numi IV numesc numești numește numim numiți numesc numească numea numi numi numi numit numind numește
număra I număr numeri numără numărăm numărați numără numere număra număra numără număra numărat numărând numără
obosi IV obosesc obosești obosește obosim obosiți obosesc obosească obosea obosi obosi obosi obosit obosind obosește
observa I observ observi observă observăm observați observă observe observa observa observă observa observat observând observă
ocoli IV ocolesc ocolești ocolește ocolim ocoliți ocolesc ocolească ocolea ocoli ocoli ocoli ocolit ocolind ocolește
ocroti IV ocrotesc ocrotești ocrotește ocrotim ocrotiți ocrotesc ocrotească ocrotea ocroti ocroti ocroti ocrotit ocrotind ocrotește
oferi IV ofer oferi oferă oferim oferiți oferă ofere oferea oferi oferi oferi oferit oferind oferă
opri IV opresc oprești oprește oprim opriți opresc oprească oprea opri opri opri oprit oprind oprește
permite III permit permiți permite permitem permiteți permit permită permitea permise permise permise permis permițând permite
petrece III petrec petreci petrece petrecem petreceți petrec petreacă petrecea petrecu petrecu petrecu petrecut petrecând -
picta I pictez pictezi pictează pictăm pictați pictează picteze picta picta pictă picta pictat pictând pictează
pieptăna I pieptăn piepteni piaptănă pieptănăm pieptănați piaptănă pieptene pieptăna pieptăna pieptănă pieptăna pieptănat pieptănând piaptănă
pierde III pierd pierzi pierde pierdem pierdeți pierd piardă pierdea pierdu pierdu pierdu pierdut pierzând pierde
pleca I plec pleci pleacă plecăm plecați pleacă plece pleca pleca plecă pleca plecat plecând pleacă
plimba I plimb plimbi plimbă plimbăm plimbați plimbă plimbe plimba plimba plimbă plimba plimbat plimbând plimbă
pluti IV plutesc plutești plutește plutim plutiți plutesc plutească plutea pluti pluti pluti plutit plutind plutește
plânge III plâng plângi plânge plângem plângeți plâng plângă plângea plânse plânse plânse plâns plângând -
plăcea II plac placi place plăcem plăceți plac placă plăcea plăcu plăcu plăcu plăcut plăcând -
plăti IV plătesc plătești plătește plătim plătiți plătesc plătească plătea plăti plăti plăti plătit plătind plătește
porni IV pornesc pornești pornește pornim porniți pornesc pornească pornea porni porni porni pornit pornind pornește
potrivi IV potrivesc potrivești potrivește potrivim potriviți potrivesc potrivească potrivea potrivi potrivi potrivi potrivit potrivind potrivește
povesti IV povestesc povestești povestește povestim povestiți povestesc povestească povestea povesti povesti povesti povestit povestind povestește
pregăti IV pregătesc pregătești pregătește pregătim pregătiți pregătesc pregătească pregătea pregăti pregăti pregăti pregătit pregătind pregătește
prezenta I prezint prezinți prezintă prezentăm prezentați prezintă prezinte prezenta prezenta prezentă prezenta prezentat prezentând prezintă
primi IV primesc primești primește primim primiți primesc primească primea primi primi primi primit primind primește
prinde III prind prinzi prinde prindem prindeți prind prindă prindea prinse prinse prinse prins prinzând prinde
privi IV privesc privești privește privim priviți privesc privească privea privi privi privi privit privind privește
promite III promit promiți promite promitem promiteți promit promită promitea promise promise promise promis promițând promite
pune III pun pui pune punem puneți pun pună punea puse puse puse pus punând pune
purta I port porți poartă purtăm purtați poartă poarte purta purta purtă purta purtat purtând poartă
putea II pot poți poate putem puteți pot poată putea putu putu putu putut putând -
păstra I păstrez păstrezi păstrează păstrăm păstrați păstrează păstreze păstra păstra păstră păstra păstrat păstrând păstrează
pătrunde III pătrund pătrunzi pătrunde pătrundem pătrundeți pătrund pătrundă pătrundea pătrunse pătrunse pătrunse pătruns pătrunzând pătrunde
păzi IV păzesc păzești păzește păzim păziți păzesc păzească păzea păzi păzi păzi păzit păzind păzește
păși IV pășesc pășești pășește pășim pășiți pășesc pășească pășea păși păși păși pășit pășind pășește
recunoaște III recunosc recunoști recunoaște recunoaștem recunoașteți recunosc recunoască recunoștea recunoscu recunoscu recunoscu recunoscut recunoscând recunoaște
repeta I repet repeți repetă repetăm repetați repetă repete repeta repeta repetă repeta repetat repetând repetă
respecta I respect respecți respectă respectăm respectați respectă respecte respecta respecta respectă respecta respectat respectând respectă
respira I respir respiri respiră respirăm respirați respiră respire respira respira respiră respira respirat respirând respiră
reuși IV reușesc reușești reușește reușim reușiți reușesc reușească reușea reuși reuși reuși reușit reușind reușește
rezolva I rezolv rezolvi rezolvă rezolvăm rezolvați rezolvă rezolve rezolva rezolva rezolvă rezolva rezolvat rezolvând rezolvă
ridica I ridic ridici ridică ridicăm ridicați ridică ridice ridica ridica ridică ridica ridicat ridicând ridică
risipi IV risipesc risipești risipește risipim risipiți risipesc risipească risipea risipi risipi risipi risipit risipind risipește
rosti IV rostesc rostești rostește rostim rostiți rostesc rostească rostea rosti rosti rosti rostit rostind rostește
ruga I rog rogi roagă rugăm rugați roagă roage ruga ruga rugă ruga rugat rugând roagă
rupe III rup rupi rupe rupem rupeți rup rupă rupea rupse rupse rupse rupt rupând rupe
râde III râd râzi râde râdem râdeți râd râdă râdea râse râse râse râs râzând râzi
rămâne III rămân rămâi rămâne rămânem rămâneți rămân rămână rămânea rămăse rămase rămase rămas rămânând rămâi
răspunde III răspund răspunzi răspunde răspundem răspundeți răspund răspundă răspundea răspunse răspunse răspunse răspuns răspunzând răspunde
răsturna I răstorn răstorni răstoarnă răsturnăm răsturnați răstoarnă răstoarne răsturna răsturna răsturnă răsturna răsturnat răsturnând răstoarnă
răsări IV răsar răsari răsare răsărim răsăriți răsar răsară răsărea răsări răsări răsări răsărit răsărind răsari
rătăci IV rătăcesc rătăcești rătăcește rătăcim rătăciți rătăcesc rătăcească rătăcea rătăci rătăci rătăci rătăcit rătăcind rătăcește
salva I salvez salvezi salvează salvăm salvați salvează salveze salva salva salvă salva salvat salvând salvează
schimba I schimb schimbi schimbă schimbăm schimbați schimbă schimbe schimba schimba schimbă schimba schimbat schimbând schimbă
scoate III scot scoți scoate scoatem scoateți scot scoată scotea scose scoase scoase scos scoțând scoate
scrie III scriu scrii scrie scriem scrieți scriu scrie scria scrise scrise scrise scris scriind scrie
scutura I scutur scuturi scutură scuturăm scuturați scutură scuture scutura scutura scutură scutura scuturat scuturând scutură
scăpa I scap scapi scapă scăpăm scăpați scapă scape scăpa scăpa scăpă scăpa scăpat scăpând scapă
semăna I semăn semeni seamănă semănăm semănați seamănă semene semăna semăna semănă semăna semănat semănând seamănă
servi IV servesc servești servește servim serviți servesc servească servea servi servi servi servit servind servește
sfârși IV sfârșesc sfârșești sfârșește sfârșim sfârșiți sfârșesc sfârșească sfârșea sfârși sfârși sfârși sfârșit sfârșind sfârșește
sfătui IV sfătuiesc sfătuiești sfătuiește sfătuim sfătuiți sfătuiesc sfătuiască sfătuia sfătui sfătui sfătui sfătuit sfătuind sfătuiește
simți IV simt simți simte simțim simțiți simt simtă simțea simți simți simți simțit simțind -
slăbi IV slăbesc slăbești slăbește slăbim slăbiți slăbesc slăbească slăbea slăbi slăbi slăbi slăbit slăbind slăbește
sosi IV sosesc sosești sosește sosim sosiți sosesc sosească sosea sosi sosi sosi sosit sosind sosește
speria I sperii sperii sperie speriem speriați sperie sperie speria speria sperie speria speriat speriind sperie
spune III spun spui spune spunem spuneți spun spună spunea spuse spuse spuse spus spunând spune
spăla I spăl speli spală spălăm spălați spală spele spăla spăla spălă spăla spălat spălând spală
sta I stau stai stă stăm stați stau stea stătea stătu stătu stătu stat stând stai
stinge III sting stingi stinge stingem stingeți sting stingă stingea stinse stinse stinse stins stingând stinge
strica I stric strici strică stricăm stricați strică strice strica strica strică strica stricat stricând strică
striga I strig strigi strigă strigăm strigați strigă strige striga striga strigă striga strigat strigând strigă
strânge III strâng strângi strânge strângem strângeți strâng strângă strângea strânse strânse strânse strâns strângând strânge
studia I studiez studiezi studiază studiem studiați studiază studieze studia studia studie studia studiat studiind studiază
suferi IV sufăr suferi suferă suferim suferiți suferă sufere suferea suferi suferi suferi suferit suferind suferă
suna I sun suni sună sunăm sunați sună sune suna suna sună suna sunat sunând sună
supăra I supăr superi supără supărăm supărați supără supere supăra supăra supără supăra supărat supărând supără
săpa I sap sapi sapă săpăm săpați sapă sape săpa săpa săpă săpa săpat săpând sapă
sări IV sar sari sare sărim săriți sar sară sărea sări sări sări sărit sărind sari
săruta I sărut săruți sărută sărutăm sărutați sărută sărute săruta săruta sărută săruta sărutat sărutând sărută
tipări IV tipăresc tipărești tipărește tipărim tipăriți tipăresc tipărească tipărea tipări tipări tipări tipărit tipărind tipărește
topi IV topesc topești topește topim topiți topesc topească topea topi topi topi topit topind topește
traduce III traduc traduci traduce traducem traduceți traduc traducă traducea traduse traduse traduse tradus traducând tradu
trage III trag tragi trage tragem trageți trag tragă trăgea trăse trase trase tras trăgând trage
transforma I transform transformi transformă transformăm transformați transformă transforme transforma transforma transformă transforma transformat transformând transformă
trece III trec treci trece trecem treceți trec treacă trecea trecu trecu trecu trecut trecând treci
tremura I tremur tremuri tremură tremurăm tremurați tremură tremure tremura tremura tremură tremura tremurat tremurând tremură
trezi IV trezesc trezești trezește trezim treziți trezesc trezească trezea trezi trezi trezi trezit trezind trezește
trimite III trimit trimiți trimite trimitem trimiteți trimit trimită trimitea trimise trimise trimise trimis trimițând trimite
trăi IV trăiesc trăiești trăiește trăim trăiți trăiesc trăiască trăia trăi trăi trăi trăit trăind trăiește
turna I torn torni toarnă turnăm turnați toarnă toarne turna turna turnă turna turnat turnând toarnă
tăcea II tac taci tace tăcem tăceți tac tacă tăcea tăcu tăcu tăcu tăcut tăcând taci
tăia I tai tai taie tăiem tăiați taie taie tăia tăia tăie tăia tăiat tăind taie
uita I uit uiți uită uităm uitați uită uite uita uita uită uita uitat uitând uită
umbla I umblu umbli umblă umblăm umblați umblă umble umbla umbla umblă umbla umblat umblând umblă
umple III umplu umpli umple umplem umpleți umplu umple umplea umplu umplu umplu umplut umplând umple
uni IV unesc unești unește unim uniți unesc unească unea uni uni uni unit unind unește
urca I urc urci urcă urcăm urcați urcă urce urca urca urcă urca urcat urcând urcă
urla I urlu urli urlă urlăm urlați urlă urle urla urla urlă urla urlat urlând urlă
urmări IV urmăresc urmărești urmărește urmărim urmăriți urmăresc urmărească urmărea urmări urmări urmări urmărit urmărind urmărește
urî IV urăsc urăști urăște urâm urâți urăsc urască ura urâ urî urâ urât urând urăște
usca I usuc usuci usucă uscăm uscați usucă usuce usca usca uscă usca uscat uscând usucă
vedea II văd vezi vede vedem vedeți văd vadă vedea văzu văzu văzu văzut văzând vezi
veni IV vin vii vine venim veniți vin vină venea veni veni veni venit venind vino
vinde III vând vinzi vinde vindem vindeți vând vândă vindea vându vându vându vândut vânzând vinde
visa I visez visezi visează visăm visați visează viseze visa visa visă visa visat visând visează
vizita I vizitez vizitezi vizitează vizităm vizitați vizitează viziteze vizita vizita vizită vizita vizitat vizitând vizitează
vorbi IV vorbesc vorbești vorbește vorbim vorbiți vorbesc vorbească vorbea vorbi vorbi vorbi vorbit vorbind vorbește
vrea II vreau vrei vrea vrem vreți vor vrea - - - - vrut vrând -
vărsa I vărs verși varsă vărsăm vărsați varsă verse vărsa vărsa vărsă vărsa vărsat vărsând varsă
zbura I zbor zbori zboară zburăm zburați zboară zboare zbura zbura zbură zbura zburat zburând zboară
zice III zic zici zice zicem ziceți zic zică zicea zise zise zise zis zicând zi
zidi IV zidesc zidești zidește zidim zidiți zidesc zidească zidea zidi zidi zidi zidit zidind zidește
zâmbi IV zâmbesc zâmbești zâmbește zâmbim zâmbiți zâmbesc zâmbească zâmbea zâmbi zâmbi zâmbi zâmbit zâmbind zâmbește
zări IV zăresc zărești zărește zărim zăriți zăresc zărească zărea zări zări zări zărit zărind zărește
îmbrăca I îmbrac îmbraci îmbracă îmbrăcăm îmbrăcați îmbracă îmbrace îmbrăca îmbrăca îmbrăcă îmbrăca îmbrăcat îmbrăcând îmbracă
împinge III împing împingi împinge împingem împingeți împing împingă împingea împinse împinse împinse împins împingând împinge
împărți IV împart împarți împarte împărțim împărțiți împart împartă împărțea împărți împărți împărți împărțit împărțind împarte
începe III încep începi începe începem începeți încep înceapă începea începu începu începu început începând începe
încerca I încerc încerci încearcă încercăm încercați încearcă încerce încerca încerca încercă încerca încercat încercând încearcă
închide III închid închizi închide închidem închideți închid închidă închidea închise închise închise închis închizând închide
încălța I încalț încalți încalță încălțăm încălțați încalță încalțe încălța încălța încălță încălța încălțat încălțând încalță
îndrepta I îndrept îndrepți îndreaptă îndreptăm îndreptați îndreaptă îndrepte îndrepta îndrepta îndreptă îndrepta îndreptat îndreptând îndreaptă
înflori IV înfloresc înflorești înflorește înflorim înfloriți înfloresc înflorească înflorea înflori înflori înflori înflorit înflorind înflorește
înghiți IV înghit înghiți înghite înghițim înghițiți înghit înghită înghițea înghiți înghiți înghiți înghițit înghițind înghite
îngriji IV îngrijesc îngrijești îngrijește îngrijim îngrijiți îngrijesc îngrijească îngrijea îngriji îngriji îngriji îngrijit îngrijind îngrijește
înota I înot înoți înoată înotăm înotați înoată înoate înota înota înotă înota înotat înotând înoată
întinde III întind întinzi întinde întindem întindeți întind întindă întindea întinse întinse întinse întins întinzând întinde
întoarce III întorc întorci întoarce întoarcem întoarceți întorc întoarcă întorcea întorse întoarse întoarse întors întorcând întoarce
întreba I întreb întrebi întreabă întrebăm întrebați întreabă întrebe întreba întreba întrebă întreba întrebat întrebând întreabă
întâlni IV întâlnesc întâlnești întâlnește întâlnim întâlniți întâlnesc întâlnească întâlnea întâlni întâlni întâlni întâlnit întâlnind întâlnește
întârzia I întârzii întârzii întârzie întârziem întârziați întârzie întârzie întârzia întârzia întârzie întârzia întârziat întârziind întârzie
înveli IV învelesc învelești învelește învelim înveliți învelesc învelească învelea înveli înveli înveli învelit învelind învelește
învinge III înving învingi învinge învingem învingeți înving învingă învingea învinse învinse învinse învins învingând învinge
învăța I învăț înveți învață învățăm învățați învață învețe învăța învăța învăță învăța învățat învățând învață
înălța I înalț înalți înalță înălțăm înălțați înalță înalțe înălța înălța înălță înălța înălțat înălțând înalță
înțelege III înțeleg înțelegi înțelege înțelegem înțelegeți înțeleg înțeleagă înțelegea înțelese înțelese înțelese înțeles înțelegând înțelege
șterge III șterg ștergi șterge ștergem ștergeți șterg șteargă ștergea șterse șterse șterse șters ștergând șterge
ști IV știu știi știe știm știți știu știe știa știu știu știu știut știind -
țese III țes țeși țese țesem țeseți țes țeasă țesea țesu țesu țesu țesut țesând țese
ține III țin ții ține ținem țineți țin țină ținea ținu ținu ținu ținut ținând ține
țipa I țip țipi țipă țipăm țipați țipă țipe țipa țipa țipă țipa țipat țipând țipă
$verbe$, E' \n\r'), E'\r?\n') with ordinality as t(rand, loc)
on conflict (id) do update
   set infinitiv = excluded.infinitiv, conjugare = excluded.conjugare, forme = excluded.forme
 where (verb_verbe.infinitiv, verb_verbe.conjugare, verb_verbe.forme)
       is distinct from (excluded.infinitiv, excluded.conjugare, excluded.forme);

-- Forme care, în vorbirea veche ori regională, se spun la fel și la alt timp („tu dai” și
-- la imperfect): timpul acela nu se dă drept variantă greșită. Prima cifră: căsuța arătată,
-- a doua: cea care nu se dă.
update public.verb_verbe v
   set exceptii = e.perechi
  from (values ('crede',  '{267}'::int[]),
               ('da',     '{208,511,612,6811,7011}'),
               ('dărui',  '{6902}'),
               ('lucra',  '{2103}'),
               ('mânca',  '{2103}'),
               ('sări',   '{6902}'),
               ('sta',    '{208,511,612,6708,6811,7011}'),
               ('usca',   '{2103}')) as e(infinitiv, perechi)
 where v.infinitiv = e.infinitiv and v.exceptii is distinct from e.perechi;

-- ---------------------------------------------------------
-- CELE 10.000 DE FORME: câte 40 de fiecare verb. Din fiecare timp se iau câteva persoane,
-- la întâmplare, dar mereu aceleași (md5); ce lipsește se umple din celelalte.
-- Nu intră o formă care se citește la fel și la un alt timp, la aceeași persoană:
-- „el cântă” (perfect simplu) arată ca prezentul, „el bea” e și prezent, și imperfect.
-- ---------------------------------------------------------
with f as (
  select v.id as verb, v.infinitiv, c as cod, v.forme,
         case when c <= 66 then (c + 5) / 6 when c <= 70 then 12 else c - 58 end as grup,
         (c - 1) % 6 + 1 as p, md5(v.infinitiv || '/' || c) collate "C" as m
    from public.verb_verbe v cross join generate_series(1, 75) c
   where v.forme[c] is not null
), curate as (
  select * from f
   where case grup
           when 4 then forme[cod] is distinct from forme[p] and forme[cod] is distinct from forme[6 + p]
           when 2 then forme[cod] is distinct from forme[p]
           when 1 then forme[cod] is distinct from forme[6 + p]
           else true end
), l as (
  select c.*, row_number() over (partition by verb, grup order by m) as loc,
         ('{3,3,2,3,3,2,3,3,3,3,3,4,1,1,1,1,1}'::int[])[grup] as cate
    from curate c
), r as (
  select l.*, row_number() over (partition by verb order by (loc > cate), case when loc > cate then loc else 0 end, m) as rang
    from l
)
insert into public.verb_forme (id, verb, cod)
select row_number() over (order by md5(infinitiv || ':' || cod) collate "C"), verb, cod
  from r where rang <= 40
on conflict do nothing;
