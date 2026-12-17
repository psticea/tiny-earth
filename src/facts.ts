import type { Encounter } from './world.ts'

type Entry = [name:string, fact:string]
type Discovery = Record<'en'|'ro',Entry>

export const facts = {
  tower: {
    en:['Eiffel Tower','On hot days, the iron in this Paris tower expands, making the tower a little taller.'],
    ro:['Turnul Eiffel','În zilele călduroase, fierul din care e făcut turnul din Paris se dilată și turnul crește puțin.'],
  },
  giza: {
    en:['Pyramids of Giza','Long ago, smooth white stone covered the Great Pyramid in Egypt. Imagine it shining in the sun!'],
    ro:['Piramidele din Giza','Demult, Marea Piramidă din Egipt era acoperită cu piatră albă, netedă. Imaginează-ți cum strălucea în soare!'],
  },
  wall: {
    en:['Great Wall of China','Guards on these towers used smoke by day and fire at night to send messages.'],
    ro:['Marele Zid Chinezesc','Paznicii din turnuri trimiteau mesaje cu ajutorul fumului ziua și al focului noaptea.'],
  },
  niagara: {
    en:['Niagara Falls','Three waterfalls make up Niagara, on the border between Canada and the United States.'],
    ro:['Cascada Niagara','Niagara este formată din trei cascade, la granița dintre Canada și Statele Unite.'],
  },
  machu: {
    en:['Machu Picchu','High in the mountains of Peru, the Inca fitted stones together like pieces of a puzzle.'],
    ro:['Machu Picchu','Sus în munții din Peru, incașii au îmbinat pietrele ca pe piesele unui puzzle.'],
  },
  sydney: {
    en:['Sydney Opera House','The white roofs look like sails. Their curves come from pieces of the same imaginary sphere.'],
    ro:['Opera din Sydney','Acoperișurile albe par pânze de corabie. Curbele lor provin din bucăți ale aceleiași sfere imaginare.'],
  },
  taj: {
    en:['Taj Mahal','An emperor in India built this white marble monument in memory of his wife, Mumtaz Mahal.'],
    ro:['Taj Mahal','Un împărat din India a construit acest monument de marmură albă în amintirea soției sale, Mumtaz Mahal.'],
  },
  liberty: {
    en:['Statue of Liberty','The statue in New York was once copper brown. Air and water slowly turned its surface green.'],
    ro:['Statuia Libertății','Statuia din New York avea culoarea arămie a cuprului. Aerul și apa au înverzit-o treptat.'],
  },
  fuji: {
    en:['Mount Fuji','Japan’s tallest mountain is a volcano. The hollow at the top is called a crater.'],
    ro:['Muntele Fuji','Cel mai înalt munte din Japonia este un vulcan. Adâncitura din vârf se numește crater.'],
  },
  colosseum: {
    en:['Colosseum','Beneath the arena in Rome, hidden tunnels and lifts once carried animals up to the floor.'],
    ro:['Colosseumul','Sub arena din Roma se ascundeau tuneluri și platforme care ridicau animalele până la suprafață.'],
  },
  bridge: {
    en:['Golden Gate Bridge','This San Francisco bridge is orange. The bright color helps sailors spot it in fog.'],
    ro:['Podul Golden Gate','Podul din San Francisco e portocaliu. Culoarea îi ajută pe marinari să-l zărească prin ceață.'],
  },
  sugarloaf: {
    en:['Sugarloaf Mountain','A cable car carries visitors above the water to this rocky peak in Rio de Janeiro.'],
    ro:['Muntele Căpățâna de Zahăr','O telecabină poartă vizitatorii peste apă până la acest vârf stâncos din Rio de Janeiro.'],
  },
  victoria: {
    en:['Victoria Falls','The Zambezi River falls into a narrow gorge. Its spray rises like a cloud above the trees.'],
    ro:['Cascada Victoria','Fluviul Zambezi cade într-un defileu îngust. Stropii se ridică asemenea unui nor deasupra copacilor.'],
  },
  petra: {
    en:['Petra’s Treasury','Look at the columns! People carved them straight into a pink sandstone cliff in Jordan.'],
    ro:['Tezaurul din Petra','Privește coloanele! Oamenii le-au sculptat direct într-un perete de gresie roz din Iordania.'],
  },
  uluru: {
    en:['Uluru','Much of this huge Australian rock lies underground. Uluru is sacred to the Aṉangu people.'],
    ro:['Uluru','O mare parte din această stâncă uriașă din Australia se află sub pământ. Uluru este sacru pentru poporul Aṉangu.'],
  },
  castillo: {
    en:['El Castillo','At Chichén Itzá in Mexico, sunlight and shadow make a snake appear along the pyramid’s stairs.'],
    ro:['El Castillo','La Chichén Itzá, în Mexic, lumina și umbra desenează un șarpe de-a lungul scărilor piramidei.'],
  },
  registan: {
    en:['Registan Square','Three schools with huge tiled archways face this square in Samarkand, Uzbekistan.'],
    ro:['Piața Registan','Trei școli cu arcade uriașe, împodobite cu plăci colorate, înconjoară piața din Samarkand, Uzbekistan.'],
  },
  borobudur: {
    en:['Borobudur','The bell-shaped stone towers on this Indonesian temple are called stupas. Many shelter statues of Buddha.'],
    ro:['Borobudur','Turnurile de piatră în formă de clopot se numesc stupe. Multe adăpostesc statui ale lui Buddha.'],
  },
  torres: {
    en:['Torres del Paine','Slow rivers of ice called glaciers carved the valleys around these three granite towers in Chile.'],
    ro:['Torres del Paine','Ghețarii, adevărate râuri de gheață, au săpat văile din jurul celor trei turnuri de granit din Chile.'],
  },
  gastown: {
    en:['Gastown Steam Clock','Every fifteen minutes, steam blows through whistles on top of this clock in Vancouver, Canada.'],
    ro:['Ceasul cu aburi din Gastown','La fiecare sfert de oră, aburul face să cânte fluierele ceasului din Vancouver, Canada.'],
  },
  peles: {
    en:['Peleș Castle','Romania’s royal family spent summers here in Sinaia. The castle even has its own theater!'],
    ro:['Castelul Peleș','Familia regală a României își petrecea verile aici, la Sinaia. Castelul are chiar și o sală de teatru!'],
  },
  santa: {
    en:['Santa’s cottage','Santa’s cottage is make-believe. The real North Pole sits on floating sea ice, not on land.'],
    ro:['Căsuța lui Moș Crăciun','Căsuța Moșului e din povești. La Polul Nord, gheața plutește pe ocean. Dedesubt nu e uscat.'],
  },
  elephant: {
    en:['African elephant','An elephant can pick up a tiny seed or lift a heavy branch with the same trunk.'],
    ro:['Elefant african','Cu aceeași trompă, elefantul poate culege o sămânță mică sau ridica o creangă grea.'],
  },
  panda: {
    en:['Giant panda','A special wrist bone works like an extra thumb, helping the panda hold bamboo.'],
    ro:['Urs panda uriaș','Un os de la încheietură îl ajută să apuce bambusul, ca un deget mare în plus.'],
  },
  kangaroo: {
    en:['Kangaroo','When a kangaroo moves slowly, it uses its strong tail like a fifth leg.'],
    ro:['Cangur','Când se deplasează încet, cangurul se sprijină pe coada puternică, ca pe un al cincilea picior.'],
  },
  penguin: {
    en:['Penguin','Penguins cannot fly in the air. They use their wings to fly through water instead!'],
    ro:['Pinguin','Pinguinii nu pot zbura prin aer. În schimb, își folosesc aripile ca să zboare prin apă!'],
  },
  dolphin: {
    en:['Bottlenose dolphin','Dolphins make clicks and listen for echoes to find fish, even in dark water.'],
    ro:['Delfin cu bot gros','Delfinii scot sunete scurte și le ascultă ecoul ca să găsească pești chiar și în apă întunecată.'],
  },
  llama: {
    en:['Llama','Soft pads under a llama’s two toes help it walk on rocky mountain paths.'],
    ro:['Lamă','Pernițele moi de sub cele două degete ale fiecărei labe ajută lama să meargă pe poteci pietroase.'],
  },
  bison: {
    en:['American bison','In winter, a bison swings its huge head like a snowplow to uncover grass.'],
    ro:['Bizon american','Iarna, bizonul dă zăpada la o parte cu capul său uriaș ca să găsească iarbă.'],
  },
  sloth: {
    en:['Sloth','A sloth’s long, curved claws act like hooks when it hangs from a branch.'],
    ro:['Leneș','Ghearele lungi și curbate ale leneșului sunt ca niște cârlige care îl țin agățat de crengi.'],
  },
  reindeer: {
    en:['Reindeer','Both male and female reindeer can grow antlers. They shed them and grow new ones every year.'],
    ro:['Ren','La reni, atât masculii, cât și femelele pot avea coarne. Ele cad și cresc din nou în fiecare an.'],
  },
  fennec: {
    en:['Fennec fox','Those enormous ears help this little desert fox cool down and hear prey moving under the sand.'],
    ro:['Vulpea deșertului','Urechile uriașe ajută vulpea să se răcorească și să audă prada care se mișcă sub nisip.'],
  },
  turtle: {
    en:['Green sea turtle','A sea turtle breathes air. It must swim up to the surface to take a breath.'],
    ro:['Țestoasă marină verde','Țestoasa marină respiră aer. Trebuie să urce la suprafața apei ca să respire.'],
  },
  bear: {
    en:['Brown bear','In autumn, brown bears eat extra food to build up fat for their long winter rest.'],
    ro:['Urs brun','Toamna, urșii bruni mănâncă mai mult ca să strângă rezerve de grăsime pentru somnul de iarnă.'],
  },
  lemur: {
    en:['Ring-tailed lemur','These lemurs hold their striped tails high like flags to stay together in tall grass.'],
    ro:['Lemur cu coadă inelată','Lemurii își țin cozile vărgate sus, ca pe niște steaguri, ca să nu se piardă în iarba înaltă.'],
  },
  manta: {
    en:['Giant manta ray','A manta ray opens its mouth wide to filter tiny drifting animals from seawater.'],
    ro:['Manta uriașă','Înoată cu gura larg deschisă și filtrează din apă animalele minuscule cu care se hrănește.'],
  },
  whale: {
    en:['Humpback whale','Some humpback whales blow rings of bubbles around fish to gather them together for a meal.'],
    ro:['Balenă cu cocoașă','Unele balene cu cocoașă adună peștii într-un cerc de bule de aer ca să-i prindă mai ușor.'],
  },
  kiwi: {
    en:['Brown kiwi','A kiwi has nostrils near the tip of its long beak. It can sniff out worms underground.'],
    ro:['Pasărea kiwi','Pasărea kiwi are nările aproape de vârful ciocului lung. Așa poate mirosi râmele din pământ.'],
  },
  beaver: {
    en:['North American beaver','A beaver’s front teeth never stop growing. Gnawing wood helps wear them down.'],
    ro:['Castor canadian','Dinții din față ai castorului cresc toată viața. Când roade lemne, castorul îi tocește.'],
  },
  muskox: {
    en:['Musk ox','Under its long coat, a musk ox grows a soft layer of wool to stay warm.'],
    ro:['Boul moscat','Sub blana lungă, boul moscat are un strat de lână moale care îi ține de cald.'],
  },
  camel: {
    en:['Bactrian camel','The two humps store fat, not water. A camel uses that fat when food is scarce.'],
    ro:['Cămilă bactriană','În cele două cocoașe se află grăsime, nu apă. Cămila o folosește când găsește puțină hrană.'],
  },
  giraffe: {
    en:['Southern giraffe','A giraffe has seven neck bones, just like you. Each one is much longer than yours!'],
    ro:['Girafă sudică','Girafa are șapte oase în gât, la fel ca tine. Ale ei sunt însă mult mai lungi!'],
  },
  otter: {
    en:['Sea otter','A sea otter can float on its back and use a stone to crack open shells.'],
    ro:['Vidră de mare','Vidra de mare poate pluti pe spate și folosi o piatră ca să spargă scoici.'],
  },
} satisfies Record<Encounter['name'],Discovery>
