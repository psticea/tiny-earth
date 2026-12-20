import type { Home } from './world.ts'

type HomeLabel = [title:string, fact:string, location:string]

export const homeFacts = {
  mexico: {
    en:['Courtyard house','Can you find the orange tree? Behind the bright walls, an open courtyard brings sunlight into rooms that face away from the street.','Mexico City, Mexico'],
    ro:['Casă cu curte interioară','Găsești portocalul? Dincolo de zidurile viu colorate, curtea interioară lasă lumina soarelui să ajungă și în camerele fără ferestre spre stradă.','Ciudad de México, Mexic'],
  },
  buenosaires: {
    en:['Casa chorizo','Why name a house after a sausage? The rooms line up like a string of sausages, each with a door onto the long patio.','Buenos Aires, Argentina'],
    ro:['Casa de tip chorizo','Chorizo e un fel de cârnat. Camerele sunt legate ca un șirag de cârnați și fiecare are o ușă spre curtea lungă și îngustă.','Buenos Aires, Argentina'],
  },
  moscow: {
    en:['Brick apartment house','See the little windows peeking out of the metal roof? They’re called dormers. They let daylight into rooms under the sloping roof.','Moscow, Russia'],
    ro:['Bloc de cărămidă','Vezi ferestruicile care ies din acoperișul de tablă? Se numesc lucarne. Prin ele intră lumina zilei în camerele de la mansardă.','Moscova, Rusia'],
  },
  tehran: {
    en:['House with a pool','The little courtyard pool is called a howz. On hot days, water slowly turns into invisible vapour, cooling the air around the pool.','Tehran, Iran'],
    ro:['Casă cu bazin','Micul bazin din curte se numește howz. În zilele călduroase, apa se transformă încet în vapori invizibili și răcorește aerul din jur.','Teheran, Iran'],
  },
  lagos: {
    en:['Afro-Brazilian house','Look for the arched windows and curls above the balcony. Builders returning from Brazil brought these decorations across the Atlantic to Lagos Island.','Lagos, Nigeria'],
    ro:['Casă afro-braziliană','Caută ferestrele arcuite și spiralele de deasupra balconului. Meșterii care s-au întors din Brazilia pe insula Lagos au adus cu ei aceste modele.','Lagos, Nigeria'],
  },
  kinshasa: {
    en:['Veranda house','Why build a wall full of holes? The blocks shade the veranda from the sun, but a breeze can slip through the leaf-shaped openings.','Kinshasa, Democratic Republic of the Congo'],
    ro:['Casă cu verandă','De ce să construiești un zid plin de găuri? Zidul ține umbră pe verandă, iar prin deschiderile în formă de frunză adie vântul.','Kinshasa, Republica Democratică Congo'],
  },
  dhaka: {
    en:['Old Dhaka townhouse','Where can a garden grow when houses stand close together? Look above the shaded balcony. Clay pots turn the flat roof into a garden.','Dhaka, Bangladesh'],
    ro:['Casă din centrul vechi','Unde încape o grădină când casele sunt lipite una de alta? Privește deasupra balconului umbrit. Ghivecele de lut transformă acoperișul plat în grădină.','Dhaka, Bangladesh'],
  },
  shanghai: {
    en:['Shikumen lane house','Find the stone frame around the black doors. It gives these houses their name, shikumen. Behind the doors lies a tiny courtyard open to the sky.','Shanghai, China'],
    ro:['Casă shikumen','Caută rama de piatră din jurul porții negre. De la ea vine numele acestor case, shikumen. Dincolo de poartă se ascunde o curte mică, sub cerul liber.','Shanghai, China'],
  },
} satisfies Record<Home['name'],Record<'en'|'ro',HomeLabel>>
