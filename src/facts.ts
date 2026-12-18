import type { Encounter } from './world.ts'

type Entry = [name:string, fact:string]
type Discovery = Record<'en'|'ro',Entry>

export const facts = {
  tower: {
    en:['Eiffel Tower','The iron on the sunny side warms up and stretches a tiny bit. That makes the tower lean away from the sun!'],
    ro:['Turnul Eiffel','Pe partea însorită a turnului, fierul se încălzește și se lungește puțin. De aceea, vârful se înclină spre partea umbrită!'],
  },
  giza: {
    en:['Pyramids of Giza','Beside the Great Pyramid, people found two wooden boats buried in pieces. Putting the first one back together took over ten years!'],
    ro:['Piramidele din Giza','Lângă Marea Piramidă, arheologii au găsit sub pământ piesele a două corăbii de lemn. A durat peste zece ani să o refacă pe prima!'],
  },
  wall: {
    en:['Great Wall of China','Guards sent warnings from tower to tower using smoke by day and fire at night. More columns of smoke meant a bigger army!'],
    ro:['Marele Zid Chinezesc','Străjerii dădeau alarma din turn în turn, ziua cu fum, noaptea cu foc. Mai multe coloane de fum însemnau o armată mai mare!'],
  },
  niagara: {
    en:['Niagara Falls','Water wears away the softer rock underneath. When the hard rock above breaks off, the river spills over a new edge farther back!'],
    ro:['Cascada Niagara','Apa macină roca mai moale de dedesubt. Când se rupe stânca de deasupra, apa cade peste o margine nouă, mai în spate!'],
  },
  machu: {
    en:['Machu Picchu','The Inca led water from a mountain spring to 16 stone fountains. Water flowed downhill from one to the next without a single pump.'],
    ro:['Machu Picchu','Incașii au adus apa unui izvor de munte la 16 fântâni de piatră. Apa curgea la vale dintr-una în alta, fără nicio pompă.'],
  },
  sydney: {
    en:['Sydney Opera House','Imagine peeling a giant orange. The architect shaped each curved part of the roof like a piece of peel from that same orange.'],
    ro:['Opera din Sydney','Închipuie-ți o portocală uriașă. Acoperișurile albe par niște pânze de corabie, dar toate au forma unor bucăți tăiate din coaja ei!'],
  },
  taj: {
    en:['Taj Mahal','The higher you look, the bigger the black marble letters really are. That way, they look almost the same size from below!'],
    ro:['Taj Mahal','Meșterii au făcut literele din marmură neagră tot mai mari spre vârful clădirii. Privite de jos, par toate de aceeași mărime!'],
  },
  liberty: {
    en:['Statue of Liberty','That green coat isn’t paint! Air and water slowly turned the copper surface green. The new layer protects the metal underneath.'],
    ro:['Statuia Libertății','Statuia nu e vopsită în verde! Aerul și apa au înverzit încet cuprul de la suprafață. Stratul verde apără metalul de dedesubt.'],
  },
  fuji: {
    en:['Mount Fuji','At sunrise on Mount Fuji, climbers sometimes see their own shadow on the clouds below, with a rainbow ring around its head!'],
    ro:['Muntele Fuji','La răsărit, de pe vârful muntelui Fuji, îți poți vedea umbra pe nori. Uneori, în jurul umbrei capului apare un cerc în culorile curcubeului!'],
  },
  colosseum: {
    en:['Colosseum','Under the arena, workers used ropes and lifts to raise cages. Suddenly, hidden doors opened in the floor and out came wild animals!'],
    ro:['Colosseumul','Sub arenă, muncitorii ridicau cuștile cu ajutorul unor frânghii și platforme. Deodată, în podea se deschideau uși ascunse și apăreau animale sălbatice!'],
  },
  bridge: {
    en:['Golden Gate Bridge','Why orange instead of gold? An architect spotted the reddish paint protecting the steel and picked a bright orange that stood out against the sea.'],
    ro:['Podul Golden Gate','De ce portocaliu, nu auriu? Arhitectul a văzut vopseaua roșiatică de pe oțel. A ales apoi un portocaliu aprins, care iese în evidență pe fundalul mării.'],
  },
  sugarloaf: {
    en:['Sugarloaf Mountain','How did workers lift the heavy cables for the cable car? They used a winch, like a giant spool that pulls as it turns.'],
    ro:['Muntele Căpățâna de Zahăr','Cum au ajuns cablurile telecabinei în vârf? Muncitorii au folosit un troliu, ca un mosor uriaș care trage frânghia în timp ce se învârte.'],
  },
  victoria: {
    en:['Victoria Falls','A rainbow at night? When the moon is full, tiny drops of spray can bend moonlight into a pale rainbow above the falls.'],
    ro:['Cascada Victoria','Curcubeu noaptea? Când e lună plină, stropii cascadei pot despărți lumina lunii în culori. Așa apare un curcubeu palid deasupra apei.'],
  },
  petra: {
    en:['Petra’s Treasury','A legend says a pharaoh hid treasure in the stone jar at the top. Beneath the building, archaeologists found something else: ancient tombs!'],
    ro:['Tezaurul din Petra','O legendă spune că un faraon a ascuns o comoară în vasul de piatră din vârf. Sub clădire, arheologii au găsit altceva: morminte străvechi!'],
  },
  uluru: {
    en:['Uluru','Waterfalls in the desert! Uluru is a sacred rock for the Aṉangu people. In heavy rain, water races down cracks in its sides.'],
    ro:['Uluru','Cascade în deșert! Când plouă tare, apa se repede prin crăpăturile stâncii Uluru, un loc sacru pentru poporul Aṉangu din Australia.'],
  },
  castillo: {
    en:['El Castillo','In March and September, triangles of sunlight line up beside the pyramid steps. They give a stone snake’s head a glowing body!'],
    ro:['El Castillo','În martie și septembrie, triunghiuri de lumină se înșiră de-a lungul scării piramidei. Capul de șarpe sculptat în piatră capătă un trup luminos!'],
  },
  registan: {
    en:['Registan Square','Ulugh Beg built a school here. At a nearby observatory, he and the school’s teachers mapped hundreds of stars without a telescope!'],
    ro:['Piața Registan','Ulugh Beg a ridicat aici o școală. La observatorul din apropiere, el și profesorii școlii au notat unde se văd pe cer sute de stele. Fără telescop!'],
  },
  borobudur: {
    en:['Borobudur','Imagine a picture book you read by walking! As you circle this temple, pictures carved in stone tell stories about Buddha.'],
    ro:['Borobudur','O carte cu poze pe care o citești mergând! Pe măsură ce dai ocol templului, imaginile sculptate în piatră îți spun povești despre Buddha.'],
  },
  torres: {
    en:['Torres del Paine','These three towers began as melted rock deep underground. It cooled into granite. Much later, slow rivers of ice carved the towers.'],
    ro:['Torres del Paine','Cândva, aceste trei turnuri erau rocă topită în adâncul pământului. Roca s-a răcit și a devenit granit. Mult mai târziu, ghețarii au sculptat turnurile.'],
  },
  gastown: {
    en:['Gastown Steam Clock','Steam used to puff out of a hole in the sidewalk here. A clockmaker built a clock over it that whistles a tune!'],
    ro:['Ceasul cu aburi din Gastown','Aici ieșeau aburi printr-o gură de aerisire din trotuar. Un ceasornicar a construit deasupra un ceas care fluieră o melodie!'],
  },
  peles: {
    en:['Peleș Castle','Imagine looking up inside a castle and seeing the stars! The glass ceiling in the grand hall slides open to the sky.'],
    ro:['Castelul Peleș','Cum să vezi stelele din mijlocul castelului? Tavanul din sticlă colorată al Holului de Onoare se dă la o parte și lasă cerul la vedere!'],
  },
  santa: {
    en:['Santa’s cottage','Santa’s cottage belongs in stories. At the real North Pole, the ice floats on the ocean. A cottage built there could drift away!'],
    ro:['Căsuța lui Moș Crăciun','Căsuța Moșului e din povești. La adevăratul Pol Nord, gheața plutește pe ocean. O căsuță pe gheață ar putea pleca la plimbare!'],
  },
  elephant: {
    en:['African elephant','Could you pick up a single straw with your nose? An African elephant can pinch it between two little “fingers” at the tip of its trunk.'],
    ro:['Elefant african','Tu ai putea ridica un pai cu nasul? Elefantul african îl prinde între cele două „degete” mici din vârful trompei.'],
  },
  panda: {
    en:['Giant panda','What looks like a panda’s extra thumb is really a wrist bone. It holds bamboo steady while the panda’s back teeth crush the stalk.'],
    ro:['Urs panda uriaș','Un deget în plus? Cu un os de la încheietura labei, ursul panda ține bine tulpina de bambus. Apoi o zdrobește cu măselele.'],
  },
  kangaroo: {
    en:['Kangaroo','When a kangaroo walks, its tail works like a fifth leg. It pushes against the ground while both back feet swing forward together.'],
    ro:['Cangur','Când merge încet, cangurul împinge cu coada în pământ, ca și cum ar avea un picior în plus. Așa își mută ambele labe din spate deodată.'],
  },
  penguin: {
    en:['Penguin','Some penguins let tiny air bubbles escape from their feathers. The bubbles help them slip through the water faster and leap onto the ice.'],
    ro:['Pinguin','Unii pinguini eliberează bule mici de aer dintre pene. Bulele îi ajută să alunece mai repede prin apă și să sară pe gheață.'],
  },
  dolphin: {
    en:['Bottlenose dolphin','A dolphin’s special whistle works like a name. In one experiment, dolphins whistled back when scientists played copies of their own whistles!'],
    ro:['Delfin cu bot gros','Fiecare delfin are un fluierat al lui, ca un nume. Cercetătorii au imitat fluieratul unui delfin cu ajutorul unui calculator. Delfinul a răspuns!'],
  },
  llama: {
    en:['Llama','A mother llama hums softly to her baby, and the baby hums back. If danger comes near, llamas call out to warn the herd.'],
    ro:['Lamă','Mama face încet „mmm”, iar puiul îi răspunde la fel. Când simt un pericol, lamele strigă ca să avertizeze turma.'],
  },
  bison: {
    en:['American bison','A bison has a built-in snowplow! Powerful muscles in its hump swing its head from side to side, clearing snow to reach the grass.'],
    ro:['Bizon american','Iarna, bizonul își folosește capul ca pe un plug de zăpadă. Mușchii puternici din cocoașă îl ajută să dea zăpada la o parte până găsește iarbă.'],
  },
  sloth: {
    en:['Sloth','A sloth’s fur grows from its belly toward its back. When it hangs upside down, rain runs right off, like water off a roof.'],
    ro:['Leneș','Firele de blană ale leneșului cresc dinspre burtă spre spate. Când stă cu capul în jos, ploaia se scurge ca de pe un acoperiș.'],
  },
  reindeer: {
    en:['Reindeer','Inside each eye, a layer acts like a mirror. It turns from gold in summer to blue in winter, helping reindeer see in dim light.'],
    ro:['Ren','În ochii renului, un strat ca o oglindă își schimbă culoarea. Vara e auriu, iar iarna devine albastru și ajută renul să vadă în amurg.'],
  },
  fennec: {
    en:['Fennec fox','At night, this fox listens for tiny animals moving under the sand. Once its huge ears pick up a sound, all four paws start digging!'],
    ro:['Vulpea deșertului','Noaptea, vulpea își ciulește urechile uriașe. Cum aude un animal mic mișcându-se sub nisip, se apucă de săpat cu toate cele patru labe!'],
  },
  turtle: {
    en:['Green sea turtle','Why call it a green turtle if its shell can be brown? Its name comes from the greenish fat underneath!'],
    ro:['Țestoasă marină verde','De ce i se spune țestoasă verde? Numele nu vine de la culoarea carapacei, ci de la grăsimea verzuie de sub ea!'],
  },
  bear: {
    en:['Brown bear','In her winter den, a mother bear makes milk for her newborn cubs without eating a bite. Stored fat gives her the energy.'],
    ro:['Urs brun','Iarna, în bârlog, ursoaica își alăptează puii nou-născuți fără să mănânce nimic. Grăsimea strânsă în corp îi dă energia de care are nevoie.'],
  },
  lemur: {
    en:['Ring-tailed lemur','Male lemurs have stink fights! They rub their tails against their smelly wrists, then wave their tails at each other until one gives up.'],
    ro:['Lemur cu coadă inelată','Masculii se duelează cu mirosuri! Își freacă încheieturile de cozi ca să le dea un miros urât. Apoi își flutură cozile până când unul cedează.'],
  },
  manta: {
    en:['Giant manta ray','Two fins funnel water into the manta’s mouth. Water flows out through the gills, but tiny animals stay inside for the manta to eat.'],
    ro:['Manta uriașă','Două înotătoare formează o pâlnie care îndreaptă apa spre gură. Apa iese prin branhii, dar vietățile mărunte rămân înăuntru și devin hrana mantei.'],
  },
  whale: {
    en:['Humpback whale','Some humpback whales fish together with a net made of bubbles! They blow bubbles around the fish, then rush up from below with mouths wide open.'],
    ro:['Balenă cu cocoașă','Unele balene pescuiesc împreună cu o plasă din bule de aer! Înconjoară peștii cu bule, apoi țâșnesc din adâncuri cu gurile larg deschise.'],
  },
  kiwi: {
    en:['Brown kiwi','A kiwi taps the ground with its beak. Tiny pits at the tip can feel the faint wiggle of a worm hidden underground.'],
    ro:['Pasărea kiwi','Pasărea kiwi bate ușor în pământ cu ciocul. Micile adâncituri din vârful ciocului o ajută să simtă cum se foiește o râmă dedesubt.'],
  },
  beaver: {
    en:['North American beaver','Chewing wood sharpens a beaver’s teeth! The softer back of each front tooth wears away faster, leaving a sharp orange edge.'],
    ro:['Castor canadian','Castorul își ascute dinții când roade lemn! Dinții din față se tocesc mai repede pe partea dinspre limbă, iar marginea portocalie rămâne ascuțită.'],
  },
  muskox: {
    en:['Musk ox','When wolves surround the herd, musk oxen can form a living fort. Adults stand in a circle, horns pointing out, with calves safe inside.'],
    ro:['Boul moscat','Când îi înconjoară lupii, boii moscați pot face o cetate vie! Adulții formează un cerc cu coarnele spre afară, iar vițeii se adăpostesc la mijloc.'],
  },
  camel: {
    en:['Bactrian camel','Those two humps store fat, not water. When food is hard to find, the camel uses up the fat and its humps can flop sideways!'],
    ro:['Cămilă bactriană','Cele două cocoașe ascund grăsime, nu apă. Când găsește greu de mâncare, cămila consumă grăsimea, iar cocoașele se pot lăsa într-o parte!'],
  },
  giraffe: {
    en:['Southern giraffe','A giraffe reaches around thorns with its long tongue to pick leaves. If it swallows a thorn, thick, sticky spit coats the sharp point.'],
    ro:['Girafă sudică','Girafa își strecoară limba lungă printre spini ca să apuce frunzele. Dacă înghite și un spin, saliva groasă și lipicioasă îi acoperă vârful ascuțit.'],
  },
  otter: {
    en:['Sea otter','Sea otters have pockets! An otter tucks clams into folds of skin under its front legs, leaving both paws free to catch more.'],
    ro:['Vidră de mare','La subsuori, pielea vidrei formează două buzunare. Vidra pune acolo scoicile și are labele libere să mai adune și altele!'],
  },
} satisfies Record<Encounter['name'],Discovery>
