import { encounterId, type Encounter, type StudySubject } from './world.ts'
import { homeFacts } from './home-facts.ts'

type Entry = [name:string, fact:string]
type Discovery = Record<'en'|'ro',Entry>

export const facts = {
  tower: {
    en:['Eiffel Tower','Engineers built this iron tower for the 1889 World’s Fair. Look for triangles between the beams. They keep the tall frame from bending out of shape.'],
    ro:['Turnul Eiffel','Inginerii au ridicat turnul de fier pentru Expoziția Universală din 1889. Caută triunghiurile dintre grinzi. Ele ajută turnul să își păstreze forma când bate vântul.'],
  },
  giza: {
    en:['Pyramids of Giza','Ancient Egyptians built these three great pyramids as tombs for kings called pharaohs. Narrow passages lead to burial rooms deep inside.'],
    ro:['Piramidele din Giza','Vechii egipteni au ridicat aceste trei piramide pentru regii lor, numiți faraoni. Coridoare înguste duc la încăperile unde au fost înmormântați.'],
  },
  wall: {
    en:['Great Wall of China','The wall follows mountain ridges. From high watchtowers, guards could spot an approaching army and send smoke signals to warn the next tower.'],
    ro:['Marele Zid Chinezesc','Zidul urmează crestele munților. Când vedeau o armată apropiindu-se, străjerii trimiteau semnale de fum ca să dea alarma la turnul următor.'],
  },
  niagara: {
    en:['Niagara Falls','The Niagara River carries water from Lake Erie to Lake Ontario. Between the lakes, it tumbles over a rocky ledge in three separate waterfalls.'],
    ro:['Cascada Niagara','Râul Niagara duce apa din lacul Erie în lacul Ontario. Pe drum, apa se prăbușește peste o treaptă uriașă de stâncă și formează trei cascade.'],
  },
  machu: {
    en:['Machu Picchu','The Inca built a town high in the Andes. Stone walls turned steep slopes into flat steps called terraces, where farmers could grow crops.'],
    ro:['Machu Picchu','Incașii au construit un oraș sus în munți. Cu ziduri de piatră au făcut pe pante trepte late, numite terase, pe care puteau cultiva plante.'],
  },
  sydney: {
    en:['Sydney Opera House','Under these sail-shaped roofs, actors, dancers and musicians tell stories on stage. In an opera, singers tell the story by singing their parts.'],
    ro:['Opera din Sydney','Sub acoperișurile ca niște pânze de corabie, actori, dansatori și muzicieni spun povești pe scenă. Într-un spectacol de operă, personajele își cântă replicile.'],
  },
  taj: {
    en:['Taj Mahal','Emperor Shah Jahan built this white marble tomb in memory of his wife, Mumtaz Mahal. Artists fitted colored stones together to make flowers.'],
    ro:['Taj Mahal','Împăratul Shah Jahan a ridicat acest mormânt de marmură albă în amintirea soției sale, Mumtaz Mahal. Meșterii au îmbinat pietre colorate ca să formeze flori.'],
  },
  liberty: {
    en:['Statue of Liberty','France gave this statue to the United States as a sign of friendship. Millions of people arriving by ship saw its raised torch above the harbor.'],
    ro:['Statuia Libertății','Franța a dăruit statuia Statelor Unite în semn de prietenie. Milioane de oameni care soseau cu vaporul vedeau făclia ridicată deasupra portului.'],
  },
  fuji: {
    en:['Mount Fuji','Japan’s tallest mountain is a volcano. With each eruption, lava and ash piled up in layers, slowly building the wide cone you see today.'],
    ro:['Muntele Fuji','Cel mai înalt munte din Japonia este un vulcan. La fiecare erupție, lava și cenușa au adăugat noi straturi la conul uriaș pe care îl vezi.'],
  },
  colosseum: {
    en:['Colosseum','Ancient Romans gathered here to watch gladiators fight. Rows of seats rose like steps around the oval arena so even people at the back could see.'],
    ro:['Colosseumul','Romanii veneau aici să vadă lupte între gladiatori. În jurul arenei ovale, rândurile de scaune urcau ca niște trepte, ca să vadă și spectatorii din spate.'],
  },
  bridge: {
    en:['Golden Gate Bridge','Two thick cables curve over the towers. The thin cables hanging from them hold up the road, leaving room for ships to sail underneath.'],
    ro:['Podul Golden Gate','Două cabluri groase trec peste turnuri. De ele atârnă cabluri mai subțiri care susțin șoseaua, astfel încât pe dedesubt pot trece vapoare.'],
  },
  sugarloaf: {
    en:['Sugarloaf Mountain','This rounded peak was once buried underground. Over millions of years, rain and wind wore away softer rock around it, leaving a steep dome above the bay.'],
    ro:['Muntele Căpățâna de Zahăr','Vârful rotunjit era cândva sub pământ. Timp de milioane de ani, ploaia și vântul au măcinat rocile mai moi din jur, lăsând stânca deasupra golfului.'],
  },
  victoria: {
    en:['Victoria Falls','The wide Zambezi River plunges into a narrow gorge. Water hits the rocks with such force that clouds of spray rise high above the trees.'],
    ro:['Cascada Victoria','Aici, fluviul Zambezi se prăbușește într-o vale îngustă, cu pereți abrupți. Apa lovește stâncile atât de tare încât norii de stropi se ridică deasupra copacilor.'],
  },
  petra: {
    en:['Petra’s Treasury','The people who built Petra, the Nabataeans, carved these columns straight into a sandstone cliff. Turn the model to see where the building meets the rock.'],
    ro:['Tezaurul din Petra','Nabateenii, locuitorii de odinioară ai orașului Petra, au cioplit coloanele direct în stâncă. Rotește modelul ca să vezi unde se unește clădirea cu muntele.'],
  },
  uluru: {
    en:['Uluru','This sandstone rock is sacred to the Aṉangu people. Its surface turns red for the same reason iron rusts: tiny bits of iron react with air and water.'],
    ro:['Uluru','Această stâncă este un loc sacru pentru poporul Aṉangu. Culoarea roșie vine de la fierul din piatră, care ruginește în contact cu aerul și apa.'],
  },
  castillo: {
    en:['El Castillo','The Maya built a temple atop this stepped pyramid. In spring and autumn, shadows along the stairs make a stone snake appear to slide downhill.'],
    ro:['El Castillo','Maiașii au ridicat un templu în vârful acestei piramide în trepte. Primăvara și toamna, jocul umbrelor de pe scară face ca un șarpe de piatră să pară că alunecă.'],
  },
  registan: {
    en:['Registan Square','Each tall arch leads into a school called a madrasa. In the oldest one, students learned how to track the stars across the sky.'],
    ro:['Piața Registan','Fiecare arcadă înaltă duce într-o școală numită medresă. În cea mai veche, elevii învățau cum să urmărească mișcarea stelelor pe cer.'],
  },
  borobudur: {
    en:['Borobudur','Visitors climb this Buddhist temple by walking around one level at a time. Along the way, stone carvings tell stories from the life of Buddha.'],
    ro:['Borobudur','Vizitatorii urcă prin templul budist dând ocol fiecărui nivel. Pe drum, imaginile sculptate în piatră le povestesc întâmplări din viața lui Buddha.'],
  },
  torres: {
    en:['Torres del Paine','These three granite towers took shape as glaciers passed between them. Glaciers are rivers of ice that grind away rock as they slowly move downhill.'],
    ro:['Torres del Paine','Ghețarii au săpat văi între aceste trei turnuri de granit. Sunt ca niște râuri de gheață care macină stânca în timp ce alunecă încet la vale.'],
  },
  gastown: {
    en:['Gastown Steam Clock','Pipes under the street carry steam to heat nearby buildings. Every quarter of an hour, steam blows through whistles on the clock to play a tune.'],
    ro:['Ceasul cu aburi din Gastown','Prin țevile de sub stradă circulă abur care încălzește clădirile din jur. La fiecare sfert de oră, aburul trece prin fluierele ceasului și cântă o melodie.'],
  },
  peles: {
    en:['Peleș Castle','King Carol I spent his summers in this mountain castle. Water from a nearby stream spun a wheel called a turbine to help power the lights.'],
    ro:['Castelul Peleș','Regele Carol I își petrecea verile în acest castel de munte. Apa unui pârâu învârtea o roată numită turbină, care ajuta la producerea curentului pentru iluminat.'],
  },
  santa: {
    en:['Santa’s cottage','Santa’s snowy home comes from stories. Near the North Pole, the ground beneath his cottage would be floating sea ice that moves with winds and currents.'],
    ro:['Căsuța lui Moș Crăciun','Căsuța Moșului e din povești. Lângă Polul Nord, sub ea ar fi un strat de gheață care plutește pe ocean, purtat de vânt și de curenți.'],
  },
  fossil: {
    en:['Dinosaur fossil','Look at the long back legs and tiny arms. Fossil bones like these tell us that some dinosaurs in the Gobi walked on two feet.'],
    ro:['Fosilă de dinozaur','Privește picioarele lungi din spate și brațele scurte. Astfel de oase fosilizate ne arată că unii dinozauri din deșertul Gobi mergeau pe două picioare.'],
  },
  oyster: {
    en:['Pearl oyster','An oyster can make a pearl by adding shiny layers, one at a time. For centuries, divers in Bahrain gathered oysters by hand to find pearls.'],
    ro:['Scoică perlieră','O scoică formează o perlă adăugând strat după strat de sidef. Timp de secole, scufundătorii din Bahrain au cules scoici cu mâna, în căutarea perlelor.'],
  },
  elephant: {
    en:['African elephant','An elephant’s trunk is its nose and upper lip joined together. To drink, it sucks water into its trunk, then squirts it into its mouth.'],
    ro:['Elefant african','Trompa elefantului este nasul lui unit cu buza de sus. Ca să bea, elefantul trage apă în trompă, apoi și-o toarnă în gură.'],
  },
  panda: {
    en:['Giant panda','A giant panda eats mostly bamboo. It grips each stalk with a wrist bone that works like a thumb, then crushes it with strong back teeth.'],
    ro:['Urs panda uriaș','Ursul panda mănâncă mai ales bambus. Un os de la încheietura labei îi servește drept deget mare. Cu el prinde tulpina, apoi o zdrobește cu măselele.'],
  },
  kangaroo: {
    en:['Kangaroo','A newborn kangaroo is about the size of a jelly bean. It climbs into its mother’s pouch, where it drinks milk and grows for months.'],
    ro:['Cangur','La naștere, puiul de cangur e cât un bob de fasole. Se cațără în buzunarul de pe burta mamei, numit marsupiu, unde bea lapte și crește.'],
  },
  penguin: {
    en:['Penguin','Penguins are birds that fly through water instead of air. Their stiff wings push them forward, and their feet and tail help them steer.'],
    ro:['Pinguin','Pinguinii sunt păsări care „zboară” prin apă. Aripile lor rigide îi împing înainte, iar cu labele și coada schimbă direcția când urmăresc pești.'],
  },
  dolphin: {
    en:['Bottlenose dolphin','Dolphins find fish in the dark by making clicks and listening for echoes. The sooner the echo returns, the closer the fish is.'],
    ro:['Delfin cu bot gros','Delfinul găsește pești pe întuneric scoțând mici pocnituri și ascultând ecoul. Cu cât ecoul se întoarce mai repede, cu atât peștele e mai aproape.'],
  },
  llama: {
    en:['Llama','For thousands of years, people in the Andes have used llamas to carry loads. Their padded feet grip the rocks on steep mountain paths.'],
    ro:['Lamă','De mii de ani, oamenii din Anzi transportă mărfuri cu ajutorul lamelor. Pernițele de pe tălpi le ajută să pășească sigur pe potecile stâncoase.'],
  },
  bison: {
    en:['American bison','Bison graze even in winter. Strong muscles in the hump help a bison swing its heavy head like a snowplow to uncover buried grass.'],
    ro:['Bizon american','Bizonul găsește iarbă chiar și sub zăpadă. Mușchii puternici din cocoașă îl ajută să își miște capul greu dintr-o parte în alta, ca un plug de zăpadă.'],
  },
  sloth: {
    en:['Sloth','Leaves give a sloth little energy. It saves energy by moving slowly and uses long, curved claws like hooks to hang from branches.'],
    ro:['Leneș','Frunzele îi dau leneșului puțină energie. Ca să o economisească, se mișcă încet și se agață de crengi cu ghearele lungi și curbate ca niște cârlige.'],
  },
  reindeer: {
    en:['Reindeer','A reindeer’s wide hooves spread its weight over soft snow. In winter, it digs with their hard edges to reach lichens growing on the ground.'],
    ro:['Ren','Copitele late ajută renul să nu se afunde în zăpadă. Cu marginile lor tari, renul sapă după licheni, hrana lui de iarnă.'],
  },
  fennec: {
    en:['Fennec fox','Those huge ears help this desert fox stay cool. As warm blood flows close to the skin of each ear, heat escapes into the air.'],
    ro:['Vulpea deșertului','Urechile uriașe ajută vulpea să se răcorească. Sângele cald trece prin vase foarte aproape de pielea urechilor și pierde căldură în aer.'],
  },
  turtle: {
    en:['Green sea turtle','Sea turtles breathe air through lungs, just as we do. They must swim up for a breath, even though they can sleep underwater for hours.'],
    ro:['Țestoasă marină verde','Țestoasele marine respiră cu plămânii, la fel ca noi. Pot dormi ore întregi sub apă, dar trebuie să urce la suprafață ca să ia aer.'],
  },
  bear: {
    en:['Brown bear','In autumn, a brown bear eats enough to build up a thick layer of fat. That stored energy keeps it alive through winter in its den.'],
    ro:['Urs brun','Toamna, ursul brun mănâncă mult și adună un strat gros de grăsime. Din această rezervă primește energie cât stă iarna în bârlog, fără să mănânce.'],
  },
  lemur: {
    en:['Ring-tailed lemur','These lemurs spend much of the day on the ground. As the group walks through tall grass, raised striped tails help everyone stay together.'],
    ro:['Lemur cu coadă inelată','Acești lemuri petrec mult timp pe sol. Când trec prin iarba înaltă, își țin cozile dungate în sus, ca să se poată vedea unii pe alții.'],
  },
  manta: {
    en:['Giant manta ray','This enormous fish feeds on tiny animals drifting in the sea. Fins beside its mouth guide water inside, where special filters catch the food.'],
    ro:['Manta uriașă','Acest pește uriaș mănâncă vietăți minuscule care plutesc în apă. Înotătoarele de lângă gură îndreaptă apa spre filtrele care rețin hrana.'],
  },
  whale: {
    en:['Humpback whale','Whales are mammals that breathe air. The misty spout appears when a whale reaches the surface and blows warm, moist air through openings on its head.'],
    ro:['Balenă cu cocoașă','Balenele sunt mamifere și respiră aer. La suprafață, balena suflă aer cald și umed prin nările din creștet. Așa apare un nor de stropi.'],
  },
  kiwi: {
    en:['Brown kiwi','This bird hunts on the forest floor at night. Its nostrils sit near the tip of its long beak, helping it sniff out worms underground.'],
    ro:['Pasărea kiwi','Pasărea kiwi caută hrană noaptea, pe jos, prin pădure. Are nările aproape de vârful ciocului lung, așa că poate mirosi râmele ascunse în pământ.'],
  },
  beaver: {
    en:['North American beaver','Beavers build dams from branches and mud. Water collects behind the dam, forming a pond where beavers can swim to the underwater entrance of their home.'],
    ro:['Castor canadian','Castorii construiesc baraje din crengi și noroi. Apa adunată în spatele barajului formează un iaz. Ca să intre în adăpost, castorii înoată pe sub apă.'],
  },
  muskox: {
    en:['Musk ox','A musk ox wears two coats at once. Long outer hairs keep out wind and snow, while soft wool underneath traps warm air against its skin.'],
    ro:['Boul moscat','Boul moscat are două straturi de blană. Firele lungi îl apără de vânt și zăpadă, iar lâna moale de dedesubt ține aerul cald lângă piele.'],
  },
  camel: {
    en:['Bactrian camel','This camel stores fat in its two humps, not water. When desert plants are scarce, its body uses that fat for energy and the humps shrink.'],
    ro:['Cămilă bactriană','În cele două cocoașe, cămila păstrează grăsime, nu apă. Când hrana e rară, cămila folosește grăsimea pentru energie, iar cocoașele se micșorează.'],
  },
  giraffe: {
    en:['Southern giraffe','A long neck lets a giraffe reach leaves above most other animals. It wraps its tongue around a twig and pulls the leaves off between the thorns.'],
    ro:['Girafă sudică','Datorită gâtului lung, girafa ajunge la frunze prea sus pentru alte animale. Își înfășoară limba în jurul unei rămurele și culege frunzele dintre spini.'],
  },
  otter: {
    en:['Sea otter','Some sea otters use stones as tools. Floating on its back, an otter rests a stone on its chest and taps a shell against it until it cracks.'],
    ro:['Vidră de mare','Unele vidre de mare folosesc pietre drept unelte. Plutind pe spate, vidra ține o piatră pe piept și lovește scoica de ea până se sparge.'],
  },
  puffin: {
    en:['Atlantic puffin','A puffin dives and flaps its wings to fly underwater. It pins each fish against the roof of its beak with its tongue, then catches another.'],
    ro:['Papagal de mare','Papagalul de mare dă din aripi ca să zboare sub apă. Cu limba ține peștișorii lipiți de cerul gurii cât timp mai prinde unul.'],
  },
  orangutan: {
    en:['Bornean orangutan','Look at those long arms! An orangutan can hold one branch while it reaches for the next. Even its feet can grip like hands.'],
    ro:['Urangutan de Borneo','Ce brațe lungi are urangutanul! Cu o mână se ține de o creangă, iar cu cealaltă o apucă pe următoarea. Poate prinde crengile și cu picioarele.'],
  },
  capybara: {
    en:['Capybara','The world’s biggest rodent can hide almost completely underwater. Its eyes, ears and nostrils sit high on its head, just above the surface.'],
    ro:['Capibara','Cea mai mare rozătoare din lume se poate ascunde aproape cu totul sub apă. Ochii, urechile și nările rămân la suprafață, în partea de sus a capului.'],
  },
  djenne: {
    en:['Great Mosque of Djenné','Every year, neighbors coat their mosque with fresh mud to protect it from rain. The wooden beams sticking out of the walls give them footholds.'],
    ro:['Marea Moschee din Djenné','În fiecare an, localnicii acoperă moscheea cu un strat nou de lut ca să o apere de ploaie. Se cațără pe grinzile care ies din ziduri.'],
  },
  monument: {
    en:['Monument Valley','These sandstone towers once belonged to one great plateau. Over millions of years, water and wind wore away softer rock, leaving two giant mitten shapes.'],
    ro:['Valea Monumentelor','Aceste turnuri de piatră făceau parte dintr-un singur platou. Milioane de ani, apa și vântul au ros roca mai moale. Vezi cele două mănuși uriașe?'],
  },
  angkor: {
    en:['Angkor Wat','Khmer builders made this temple to look like a sacred mountain. Its five towers stand for mountain peaks, and a wide moat surrounds them like an ocean.'],
    ro:['Angkor Wat','Khmerii au construit acest templu în chip de munte sfânt. Cele cinci turnuri sunt vârfurile lui, iar șanțul plin cu apă îl înconjoară ca un ocean.'],
  },
} satisfies Record<Encounter['name'],Discovery>

// Use the intended region, not the coordinates adjusted for the toy globe.
const locations: Record<ReturnType<typeof encounterId>,[en:string,ro:string]> = {
  tower:['Paris, France','Paris, Franța'],
  giza:['Giza, Egypt','Giza, Egipt'],
  wall:['Badaling, China','Badaling, China'],
  niagara:['Canada–USA border','Granița dintre Canada și SUA'],
  machu:['Andes Mountains, Peru','Munții Anzi, Peru'],
  sydney:['Sydney Harbour, Australia','Portul Sydney, Australia'],
  taj:['Agra, India','Agra, India'],
  liberty:['New York Harbor, USA','Portul New York, SUA'],
  fuji:['Honshu Island, Japan','Insula Honshu, Japonia'],
  colosseum:['Rome, Italy','Roma, Italia'],
  bridge:['San Francisco Bay, USA','Golful San Francisco, SUA'],
  sugarloaf:['Rio de Janeiro, Brazil','Rio de Janeiro, Brazilia'],
  victoria:['Zambia–Zimbabwe border','Granița dintre Zambia și Zimbabwe'],
  petra:['Petra, Jordan','Petra, Iordania'],
  uluru:['Northern Territory, Australia','Teritoriul de Nord, Australia'],
  castillo:['Chichén Itzá, Mexico','Chichén Itzá, Mexic'],
  registan:['Samarkand, Uzbekistan','Samarkand, Uzbekistan'],
  borobudur:['Central Java, Indonesia','Java Centrală, Indonezia'],
  torres:['Patagonia, Chile','Patagonia, Chile'],
  gastown:['Vancouver, Canada','Vancouver, Canada'],
  peles:['Sinaia, Romania','Sinaia, România'],
  santa:['Arctic Ocean, near the North Pole','Oceanul Arctic, lângă Polul Nord'],
  fossil:['Gobi Desert, Mongolia','Deșertul Gobi, Mongolia'],
  oyster:['Persian Gulf, off Bahrain','Golful Persic, în largul Bahrainului'],
  elephant:['Tsavo, Kenya','Tsavo, Kenya'],
  'elephant-chobe':['Chobe, Botswana','Chobe, Botswana'],
  panda:['Sichuan, China','Sichuan, China'],
  'panda-qinling':['Qinling Mountains, China','Munții Qinling, China'],
  kangaroo:['Queensland, Australia','Queensland, Australia'],
  'kangaroo-west':['Western Australia','Australia de Vest'],
  penguin:['Antarctic Peninsula','Peninsula Antarctică'],
  'penguin-adelie':['Adélie Land, Antarctica','Țara Adélie, Antarctica'],
  dolphin:['North Atlantic, southwest of the Azores','Atlanticul de Nord, la sud-vest de Azore'],
  'dolphin-pacific':['North Pacific, near Hawaii','Pacificul de Nord, lângă Hawaii'],
  llama:['Andes Mountains, Bolivia','Munții Anzi, Bolivia'],
  bison:['Great Plains, USA','Marile Câmpii, SUA'],
  sloth:['Amazon rainforest, Brazil','Pădurea amazoniană, Brazilia'],
  reindeer:['Northern Sweden','Nordul Suediei'],
  fennec:['Sahara Desert, Algeria','Deșertul Sahara, Algeria'],
  turtle:['Hawaiian Islands, Pacific Ocean','Insulele Hawaii, Oceanul Pacific'],
  bear:['Alaska, USA','Alaska, SUA'],
  lemur:['Southern Madagascar','Sudul Madagascarului'],
  manta:['Chagos Islands, Indian Ocean','Insulele Chagos, Oceanul Indian'],
  whale:['French Polynesia, South Pacific','Polinezia Franceză, Pacificul de Sud'],
  kiwi:['North Island, New Zealand','Insula de Nord, Noua Zeelandă'],
  beaver:['Québec, Canada','Québec, Canada'],
  muskox:['Taymyr Peninsula, Russia','Peninsula Taimîr, Rusia'],
  camel:['Gobi Desert, Mongolia','Deșertul Gobi, Mongolia'],
  giraffe:['North West Province, South Africa','Provincia Nord-Vest, Africa de Sud'],
  otter:['Aleutian Islands, North Pacific','Insulele Aleutine, Pacificul de Nord'],
  puffin:['Iceland','Islanda'],
  orangutan:['Borneo, Indonesia','Borneo, Indonezia'],
  capybara:['Pantanal, Brazil','Pantanal, Brazilia'],
  djenne:['Djenné, Mali','Djenné, Mali'],
  monument:['Arizona–Utah border, USA','Granița Arizona–Utah, SUA'],
  angkor:['Siem Reap, Cambodia','Siem Reap, Cambodgia'],
}

export function studyLabel(site:StudySubject,language:keyof Discovery): [title:string, fact:string, location:string] {
  if ('city' in site) return homeFacts[site.name][language]
  return [...facts[site.name][language],locations[encounterId(site)][language==='ro' ? 1 : 0]]
}
