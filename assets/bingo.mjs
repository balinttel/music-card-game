// Artist types are explicit. Punctuation in an artist name does not establish a group.
export const artistTypes = { solo: 'Solo artist', group: 'Group', collaboration: 'Collaboration' };

const soloArtists = [
  'Adele', 'Alan Walker', 'Alicia Keys', 'Amy Winehouse', 'Andy Williams', 'Ariana Grande', 'Avicii',
  'Barry White', 'Beyoncé', 'Billie Eilish', 'Billie Holiday', 'Billy Joel', 'Bing Crosby', 'Björk',
  'Bob Dylan', 'Bob Marley', 'Bobby Helms', 'Bonnie Tyler', 'Brenda Lee', 'Britney Spears', 'Bruce Springsteen',
  'Bruno Mars', 'Burl Ives', 'Calvin Harris', 'Céline Dion', 'Cher', 'Chuck Berry', 'Darlene Love',
  'David Bowie', 'David Guetta', 'Dean Martin', 'Dolly Parton', 'Donny Hathaway', 'Dua Lipa', 'Ed Sheeran',
  'Eddie Cochran', 'Ella Fitzgerald', 'Elton John', 'Elvis Presley', 'Eminem', 'Eric Clapton', 'Etta James',
  'Faith Hill', 'Fats Domino', 'Frank Sinatra', 'Gene Autry', 'Gene Kelly', 'George Ezra', 'George Michael',
  'Gwen Stefani', 'Hank Williams', 'Harry Styles', 'Hozier', 'Janis Joplin', 'Jennifer Lopez', 'Jimi Hendrix',
  'John Legend', 'John Lennon', 'Johnny Cash', 'José Feliciano', 'Justin Bieber', 'Justin Timberlake',
  'Katy Perry', 'Kelly Clarkson', 'Kendrick Lamar', 'Kylie Minogue', 'Lady Gaga', 'Lana Del Rey', 'Laufey',
  'Lauryn Hill', 'Leonard Cohen', 'Little Richard', 'Louis Armstrong', 'Madonna', 'Mariah Carey',
  'Marvin Gaye', 'Michael Bublé', 'Michael Jackson', 'Miley Cyrus', 'Nat King Cole', 'Neil Diamond',
  'Nicki Minaj', 'Nina Simone', 'Norah Jones', 'Olivia Rodrigo', 'Otis Redding', 'Paul Anka', 'Paul McCartney',
  'Perry Como', 'P!nk', 'Prince', 'Randy Newman', 'Ray Charles', 'Rick Astley', 'Rihanna', 'Robbie Williams',
  'Roy Orbison', 'Sabrina Carpenter', 'Sam Cooke', 'Sam Smith', 'Shakin’ Stevens', "Shakin' Stevens", 'Shakira',
  'Sia', 'Stevie Wonder', 'Taylor Swift', 'The Weeknd', 'Tina Turner', 'Tom Jones', 'Tony Bennett',
  'Tracy Chapman', 'Whitney Houston', 'Yoko Ono', 'Zámbó Jimmy', 'Koncz Zsuzsa', 'Zorán', 'Rúzsa Magdi',
  'Ákos', 'Demjén Ferenc', 'Cserháti Zsuzsa', 'Kovács Kati', 'Azahriah', 'DESH', 'Dzsúdló', 'Beton.Hofi',
  'Nelly', 'Majka', 'cserihanna', 'Ozzy Osbourne', 'Krúbi', 'Rúzsa Magdolna', 'Teddy Swims',
  'L.L. Junior', 'Missy Elliott', 'Flo Rida', 'Charlie Puth', 'sombr', 'Baby Gabi', 'Varga Viktor', 'Fluor',
  '50 Cent', '2Pac', 'The Notorious B.I.G.', 'Nas', 'Jay-Z', 'Kanye West', 'Dr. Dre', 'Snoop Dogg', 'DMX',
  'Busta Rhymes', 'Coolio', 'Warren G', 'Ludacris', 'Nate Dogg', 'Ice Cube', 'LL Cool J', 'The Game',
  'Tiesto', 'Tiësto', 'Skrillex', 'Armin van Buuren', 'Steve Aoki', 'Kygo', 'Diplo', 'Deadmau5', 'deadmau5',
  'Hardwell', 'Alesso', 'Martin Garrix', 'Timmy Trumpet', 'HUGEL',
];

const groups = [
  'ABBA', 'AC/DC', 'a-ha', 'Aerosmith', 'Air', 'Alphaville', 'Arctic Monkeys',
  'Backstreet Boys', 'Band Aid', 'Barenaked Ladies', 'Bee Gees', 'Black Sabbath', 'Blink-182',
  'Blur', 'Bon Jovi', 'Boney M.', 'Coldplay', 'Creedence Clearwater Revival', 'Daft Punk', 'Deep Purple',
  'Depeche Mode', "Destiny's Child", 'Dire Straits', 'Duran Duran', 'Earth, Wind & Fire', 'Eagles',
  'Electric Light Orchestra', 'Fleetwood Mac', 'Florence + The Machine', 'Foo Fighters', 'Genesis',
  'Gorillaz', 'Green Day', "Guns N' Roses", 'Imagine Dragons', 'INXS', 'Iron Maiden', 'Jackson 5',
  'Jonas Brothers', 'Joy Division', 'Judas Priest', 'Kiss', 'Kool & The Gang', 'Kraftwerk', 'Led Zeppelin',
  'Linkin Park', 'Limp Bizkit', 'Little Mix', 'Maroon 5', 'Massive Attack', 'Metallica', 'Motörhead',
  'Muse', 'New Order', 'Nirvana', 'No Doubt', 'Oasis', 'One Direction', 'Outkast', 'Paramore',
  'Pentatonix', 'Pet Shop Boys', 'Pink Floyd', 'Portishead', 'Queen', 'R.E.M.', 'Radiohead',
  'Rage Against the Machine', 'Ramones', 'Red Hot Chili Peppers', 'Roxette', 'Scorpions', 'Slade',
  'Slipknot', 'Spice Girls', 'Steppenwolf', 'System Of A Down', 'Talking Heads', 'Tears For Fears',
  'The Animals', 'The Beach Boys', 'The Beatles', 'The Carpenters', 'Carpenters', 'The Chordettes',
  'The Clash', 'The Cranberries', 'The Cure', 'The Doors', 'The Eagles', 'The Everly Brothers',
  'The Four Seasons', 'The Jackson 5', 'The Killers', 'The Kinks', 'The Monkees', 'The Offspring',
  'The Penguins', 'The Platters', 'The Pogues', 'The Police', 'The Pretenders', 'Pretenders',
  'The Rolling Stones', 'The Ronettes', 'The Smiths', 'The Supremes', 'The Temptations', 'The Who',
  'Toto', 'U2', 'Van Halen', 'Vince Guaraldi Trio', 'Wham!', 'ZZ Top',
  'Neoton Família', 'Omega', 'Locomotiv GT', 'Illés', 'Fonográf', 'Republic', 'Tankcsapda', 'Quimby',
  'Hiperkarma', 'Kispál és a Borz', 'Vad Fruttik', 'Bagossy Brothers Company', 'Halott Pénz',
  'Punnany Massif', 'Follow The Flow', 'VALMAR', 'Ivan & The Parazol', 'Elefánt', '30Y', 'Bëlga',
  'BSW', 'Magna Cum Laude', 'Black Eyed Peas', 'TNT', 'Zanzibár', 'ByeAlex és a Slepp',
  'Megadeth', 'Electric Callboy', 'Rapülök', 'Bon-Bon', 'Kozmix', 'Desperado', 'Back II Black',
  'Wellhello', 'Carson Coma', 'Twisted Sister', 'Rammstein', 'Powerwolf', 'Heaven Street Seven',
  'Esti Kornél', 'Simon & Garfunkel', '*NSYNC', 'Wir sind Helden', 'fun.', 'EDDA Művek', 'United',
  'Hooligans', 'Péterfy Bori & Love Band', 'Animal Cannibals', 'Honeybeast', 'Bruno X Spacc',
  'Blahalouisiana', 'Quiet Riot', 'Mötley Crüe', 'Bring Me The Horizon', 'Sex Pistols', 'Korn',
  'Groovehouse', 'Intim Torna Illegál', 'Konyha', 'Magashegyi Underground',
  'The Mamas & The Papas', 'The Lovin’ Spoonful', 'Bill Haley & His Comets',
  'Bob Marley & The Wailers', 'Daryl Hall & John Oates', 'Run-D.M.C.', 'Public Enemy', 'Wu-Tang Clan',
  'N.W.A.', 'Beastie Boys', 'Cypress Hill', 'A Tribe Called Quest', 'The Roots', 'De La Soul',
  'Swedish House Mafia', 'The Chainsmokers', 'The Chemical Brothers', 'Disclosure', 'Major Lazer',
];

const artistKey = value => value.normalize('NFKC').toLocaleLowerCase('en').replace(/’/g, "'").trim();
const known = new Map([
  ...soloArtists.map(artist => [artistKey(artist), 'solo']),
  ...groups.map(artist => [artistKey(artist), 'group']),
]);
const featureMarker = /\s*(?:[([]\s*)?\b(?:feat\.?|ft\.?|featuring)\s+([^\])]+)\s*[\])]?/i;

export function bingoCredits(card) {
  const artist = card.artist ?? '';
  const fromArtist = featureMarker.exec(artist);
  const fromTitle = featureMarker.exec(card.title ?? '');
  const primary = fromArtist ? artist.slice(0, fromArtist.index).trim() : artist;
  const type = Object.hasOwn(artistTypes, card.artistType) ? card.artistType : known.get(artistKey(primary));
  return { type, featured: card.featuredArtists || fromArtist?.[1].trim() || fromTitle?.[1].trim() || '' };
}

export function bingoCreditLabel(card) {
  const { type, featured } = bingoCredits(card);
  return [artistTypes[type] || 'Artist type unverified', featured && 'Feat. ' + featured].filter(Boolean).join(' · ');
}
