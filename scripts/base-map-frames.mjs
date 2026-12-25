// Each lettered revision gets its own directory. Never recapture an
// accepted baseline when adjusting a new candidate.
export function reviewFolder(round) {
  if (round === '1') return '.review/maps-2/';
  if (round === '2') return '.review/maps-2b/';
  if (/^3[a-z]?$/.test(round)) return '.review/maps-' + round + '/';
  throw Error('Unknown review round');
}

// Use the same centre and field of view for both revisions. The old and
// new registrations deliberately move physical features within these views.
export const areas = {
  malazan: {
    region: ['Seven Cities', [470, 125, 215, 125]],
    quon: ['Quon Tali and Falar', [528, 251, 147, 114]],
    lether: ['Lether to Kolanse', [197, 381, 346, 203]],
    bluerose: ['Bluerose Sea', [138, 337, 118, 88]],
    himatan: ['Jacuruku', [444, 390, 106, 111]],
    fist: ['Fist and Stratem', [575, 401, 168, 160]],
    assail: ['Assail and Bael', [774, 378, 157, 218]],
    chain: ['Genabackis and the eastern islands', [750, 172, 305, 273]],
    genabackis: ['Blackdog to Lake Azur', [705, 207, 119, 80]],
  },
  inheritance: {
    region: ['Beor Mountains', [768, 460, 344, 200]],
    fringe: ['Southern edge of the Beors', [718, 564, 577, 236]],
    forest: ['Du Weldenvarden', [672, 73, 691, 277]],
    ardwen: ['Ardwen and the Gaena', [859, 148, 290, 212]],
    coast: ['Vroengard and the Spine', [207, 172, 424, 354]],
    desert: ['Hadarac and the foothills', [617, 288, 531, 317]],
    surda: ['Surda and the islands', [280, 481, 519, 304]],
  },
  'middle-earth': {
    region: ['Misty Mountains and Anduin', [527, 179, 306, 211]],
    corridors: ['Mirkwood', [619, 139, 168, 110]],
    forochel: ['Forochel and the northern shore', [222, 64, 342, 237]],
    lune: ['Gulf of Lune and Eriador', [264, 213, 416, 268]],
    anduin: ['Anduin and the southern bays', [536, 443, 420, 298]],
    east: ['Rhûn to Mordor', [837, 332, 433, 384]],
  },
  asoiaf: {
    region: ['Eastern Essos and Jade Sea', [740, 395, 453, 318]],
    straits: ['Far east and the Saffron Straits', [885, 424, 404, 397]],
    west: ['Westeros', [183, 225, 411, 536]],
    ice: ['The far north', [184, 49, 354, 222]],
    rhoyne: ['Free Cities and Rhoyne', [463, 316, 294, 291]],
    smoking: ['Islands and peninsulas', [533, 456, 263, 179]],
    south: ['The southern shores', [654, 558, 752, 284]],
  },
};
export function views(id, second) {
  const frames = second
    ? {
        overview: ['Reader framing', [500, 300, 1220, 768]],
        world: ['Tighter overview', [500, 300, 1030, 630]],
        ...areas[id],
      }
    : { world: ['Whole map', [500, 300, 1030, 630]], region: areas[id].region };
  return Object.entries(frames);
}
