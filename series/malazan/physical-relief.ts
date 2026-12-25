import { chartRelief, type Crest } from '../../engine/terrain/chart-relief.ts';
import { sevenCitiesRanges, worldWaterNoise as noise } from './water-world-controls.ts';

// Ridge axes in the atlas coordinate system. Parallel crests frame the
// printed valleys. Lower and shorter crests on their flanks are illustrative.
const crests: Crest[] = [
  // Perish, Nemil and the western approaches to the Jhag Odhan.
  {
    points: [
      [207, 138],
      [222, 148],
      [233, 163],
      [249, 179],
    ],
    width: 6.6,
    height: 7.4,
  },
  {
    points: [
      [218, 160],
      [225, 173],
      [222, 185],
    ],
    width: 4.4,
    height: 3.7,
  },
  {
    points: [
      [267, 209],
      [278, 208],
      [291, 202],
      [303, 201],
      [315, 208],
    ],
    width: 5.8,
    height: 6.7,
  },
  {
    points: [
      [301, 201],
      [311, 210],
      [312, 218],
    ],
    width: 4,
    height: 4.8,
  },
  {
    points: [
      [315, 151],
      [332, 156],
      [348, 156],
      [367, 161],
      [381, 154],
      [397, 150],
    ],
    width: 6.1,
    height: 5.8,
  },
  {
    points: [
      [350, 176],
      [358, 177],
      [368, 172],
    ],
    width: 3.2,
    height: 2.6,
  },
  {
    points: [
      [278, 131],
      [292, 116],
      [308, 108],
      [316, 115],
    ],
    width: 6,
    height: 3.5,
  },

  // Low broken spurs below the western divides, leaving the central odhan open.
  {
    points: [
      [233, 161],
      [242, 164],
      [251, 172],
    ],
    width: 4.1,
    height: 3.8,
  },
  {
    points: [
      [234, 190],
      [246, 195],
      [254, 204],
      [268, 208],
    ],
    width: 5.1,
    height: 4.2,
  },
  {
    points: [
      [294, 203],
      [285, 198],
      [280, 191],
    ],
    width: 3.1,
    height: 3.1,
  },
  {
    points: [
      [348, 157],
      [358, 166],
      [374, 169],
    ],
    width: 3.8,
    height: 3.2,
  },
  {
    points: [
      [322, 155],
      [318, 146],
      [311, 141],
    ],
    width: 4.7,
    height: 3.4,
  },

  // Quon Tali. Fenn forms a north-facing arc, with a separate ridge
  // east of Ero Lake and above the channels to the Bloor Sea.
  {
    points: [
      [496, 257],
      [503, 261],
      [510, 261],
      [518, 259],
      [525, 255],
      [532, 254],
    ],
    width: 3.7,
    height: 7.3,
  },
  {
    points: [
      [499, 247],
      [503, 252],
      [506, 257],
    ],
    width: 2.5,
    height: 4.1,
  },
  {
    points: [
      [517, 258],
      [521, 252],
      [523, 245],
    ],
    width: 3.2,
    height: 4.5,
  },
  {
    points: [
      [537, 258],
      [537, 263],
      [539, 267],
      [543, 270],
      [550, 273],
    ],
    width: 2.75,
    height: 5.45,
  },
  {
    points: [
      [544, 270],
      [547, 268],
      [552, 269],
    ],
    width: 1.7,
    height: 2.6,
  },
  {
    points: [
      [495, 298],
      [500, 297],
      [507, 300],
    ],
    width: 3.4,
    height: 1.8,
  },
  // Mainland Fenn to Old Falair, and the low divides on the larger islands.
  {
    points: [
      [500, 248],
      [504, 237],
      [503, 230],
      [501, 224],
    ],
    width: 2.95,
    height: 4.5,
  },
  {
    points: [
      [528.5, 206],
      [533, 208.4],
      [539, 206.3],
      [545, 207.6],
    ],
    width: 2.8,
    height: 4.5,
  },
  {
    points: [
      [552, 230],
      [558, 229],
      [565, 232],
    ],
    width: 1.95,
    height: 3.1,
  },
  {
    points: [
      [509, 248],
      [513, 243],
      [517, 239],
    ],
    width: 2.65,
    height: 4.2,
  },
  {
    points: [
      [502, 254],
      [496, 253],
      [492, 256],
    ],
    width: 2.2,
    height: 3.6,
  },
  {
    points: [
      [526, 255],
      [528, 251],
      [528, 246],
    ],
    width: 2.2,
    height: 4.1,
  },
  {
    points: [
      [539, 264],
      [543, 262],
      [548, 262],
      [553, 265],
    ],
    width: 2.65,
    height: 4.3,
  },

  {
    points: [
      [525, 256],
      [530, 259],
      [532, 264],
    ],
    width: 1.8,
    height: 3.4,
  },
  {
    points: [
      [508, 261],
      [505, 265],
      [499, 268],
    ],
    width: 1.9,
    height: 2.7,
  },
  {
    points: [
      [555, 276],
      [557, 281],
      [555, 288],
      [558, 294],
    ],
    width: 3.2,
    height: 2.7,
  },
  // Lower divides of the island chain. Keep the ports and the middle
  // of the Strom Sea below the exposed ridges.
  {
    points: [
      [503, 218],
      [504.5, 222],
      [502.2, 226.6],
    ],
    width: 1.65,
    height: 3.25,
  },
  {
    points: [
      [513, 194.8],
      [515.3, 191.2],
    ],
    width: 1.48,
    height: 2.45,
  },
  {
    points: [
      [533, 189.4],
      [532, 195],
      [535.4, 200.5],
      [534, 206],
    ],
    width: 2.05,
    height: 3.45,
  },
  {
    points: [
      [538.2, 207.4],
      [540, 212.2],
      [544.1, 215.7],
    ],
    width: 1.56,
    height: 2.62,
  },
  {
    points: [
      [559, 231],
      [561.4, 234.8],
      [565, 238.3],
    ],
    width: 1.62,
    height: 2.93,
  },
  {
    points: [
      [554, 252],
      [559.2, 255.9],
      [560.9, 260.6],
    ],
    width: 1.62,
    height: 2.45,
  },
  {
    points: [
      [489.4, 302],
      [493, 298],
      [495.8, 293.6],
    ],
    width: 2.16,
    height: 3.25,
  },
  {
    points: [
      [540, 325.3],
      [541.2, 322.9],
      [545.5, 320.8],
    ],
    width: 1.47,
    height: 2.12,
  },
  {
    points: [
      [576.4, 285.2],
      [580.9, 283.2],
    ],
    width: 1.43,
    height: 2.12,
  },
  {
    points: [
      [569.8, 314.1],
      [573.5, 311.5],
      [577.1, 307.2],
    ],
    width: 1.73,
    height: 2.81,
  },
  {
    points: [
      [454, 320],
      [460.6, 317.2],
      [467, 318.3],
      [471.5, 321.9],
    ],
    width: 2.6,
    height: 3.45,
  },

  // Northwestern Lether and the horseshoe around the Bluerose Sea.
  {
    points: [
      [85, 333],
      [89, 330],
      [94, 330.8],
      [100, 332.2],
      [106, 332.1],
    ],
    width: 2.7,
    height: 4.75,
  },
  {
    points: [
      [102, 342],
      [110, 340.1],
      [117, 337],
      [124, 337.5],
    ],
    width: 3.5,
    height: 3.65,
  },
  {
    points: [
      [108, 327],
      [114, 325.4],
      [121, 325.6],
      [129, 324.2],
      [136, 320.5],
    ],
    width: 3.1,
    height: 4.6,
  },
  {
    points: [
      [128, 331],
      [136, 328.9],
      [142, 325.4],
      [146, 321],
    ],
    width: 2.1,
    height: 3.2,
  },
  {
    points: [
      [132, 338],
      [137, 343],
      [139, 349],
      [136.8, 355.6],
      [141, 364],
      [147.8, 371],
      [156, 373.8],
    ],
    width: 4.6,
    height: 7.75,
  },
  {
    points: [
      [135, 341],
      [140, 337],
      [146, 334],
      [153, 327],
      [158, 320],
      [159, 309],
    ],
    width: 3.9,
    height: 5.95,
  },
  {
    points: [
      [153, 373],
      [162, 374.8],
      [171, 370.8],
      [176.5, 364.8],
      [179.1, 356.6],
    ],
    width: 3.85,
    height: 6.9,
  },
  {
    points: [
      [173.2, 370],
      [181, 370],
      [186, 366.1],
      [191.5, 366],
    ],
    width: 3.1,
    height: 3.65,
  },
  {
    points: [
      [94, 425],
      [109, 423],
      [120, 423],
      [135, 424],
      [144, 418],
    ],
    width: 3.1,
    height: 5.3,
  },
  {
    points: [
      [137, 392],
      [141, 398],
      [145, 406],
      [153, 408],
    ],
    width: 3,
    height: 4.2,
  },
  {
    points: [
      [172, 397],
      [181, 396],
      [189, 402],
      [201, 408],
      [213, 415],
      [221, 413],
    ],
    width: 4.4,
    height: 5.9,
  },
  {
    points: [
      [179, 447],
      [185, 437],
      [198, 431],
      [207, 428],
      [213, 420],
    ],
    width: 3.9,
    height: 5.2,
  },
  {
    points: [
      [210, 403],
      [220, 402],
      [228, 392],
      [235, 387],
    ],
    width: 3.7,
    height: 3.4,
  },
  {
    points: [
      [136, 344],
      [132, 347],
      [128, 350],
      [126, 353],
    ],
    width: 2.7,
    height: 4.6,
  },
  {
    points: [
      [134, 351],
      [131, 354],
      [131, 357],
    ],
    width: 1.8,
    height: 2.9,
  },
  {
    points: [
      [144, 362],
      [142, 366.6],
      [140, 370],
      [135, 372.4],
    ],
    width: 2.45,
    height: 3.9,
  },
  {
    points: [
      [172, 371],
      [174, 376],
      [179, 379.4],
    ],
    width: 2.8,
    height: 4.35,
  },
  {
    points: [
      [96, 331],
      [99, 334],
      [100, 337],
    ],
    width: 1.8,
    height: 2.55,
  },
  {
    points: [
      [203, 410],
      [200, 416],
      [194, 418],
      [191, 422],
    ],
    width: 2.6,
    height: 3.7,
  },
  {
    points: [
      [126, 385],
      [130, 382],
      [134, 383],
    ],
    width: 2.4,
    height: 3.1,
  },
  // Broken ridges south of the Dracons Sea and along the upper Awl.
  {
    points: [
      [141, 398],
      [151, 397],
      [158, 401],
      [164, 406],
    ],
    width: 3.5,
    height: 3.3,
  },
  {
    points: [
      [188, 402],
      [187, 410],
      [178, 417],
    ],
    width: 3.4,
    height: 4.1,
  },
  {
    points: [
      [201, 429],
      [209, 434],
      [213, 441],
    ],
    width: 4.1,
    height: 3.9,
  },
  {
    points: [
      [219, 413],
      [227, 406],
      [236, 401],
    ],
    width: 3.2,
    height: 3.2,
  },
  {
    points: [
      [159, 318],
      [165, 311],
      [168, 306],
    ],
    width: 3.4,
    height: 4.1,
  },
  {
    points: [
      [102, 343],
      [93, 346],
      [87, 352],
    ],
    width: 3.3,
    height: 3.15,
  },
  // North of Estobanse is the Ses range. The next two walls leave
  // Estobanse, the East Elan Plain and the Valley of Blessed Gift open.
  {
    points: [
      [288, 369],
      [299, 373],
      [310, 373.6],
      [318, 374],
      [324, 377],
    ],
    width: 3.1,
    height: 7.4,
  },
  {
    points: [
      [292, 363],
      [307, 365],
      [320, 370],
      [331, 374],
    ],
    width: 3.6,
    height: 5.1,
  },
  {
    points: [
      [289, 375],
      [301, 378],
      [311, 383.8],
      [321, 386],
      [330, 387],
    ],
    width: 2.45,
    height: 6.2,
  },
  {
    points: [
      [302, 391],
      [311, 391.1],
      [319, 392],
      [328, 391.8],
    ],
    width: 1.5,
    height: 3.8,
  },
  {
    points: [
      [275, 400],
      [287, 398],
      [301, 399],
      [313, 400],
      [323, 401],
      [335, 405],
    ],
    width: 3.6,
    height: 7.3,
  },
  {
    points: [
      [294, 413],
      [309, 408],
      [316, 409],
      [325, 417],
      [332, 435],
      [334, 446],
    ],
    width: 4.8,
    height: 7.8,
  },
  {
    points: [
      [310, 413],
      [315, 418],
      [318, 429],
    ],
    width: 3.2,
    height: 4.4,
  },
  {
    points: [
      [250, 372],
      [266, 373],
      [277, 375],
      [287, 369],
    ],
    width: 4.25,
    height: 3.7,
  },
  {
    points: [
      [250, 421],
      [264, 415],
      [274, 410],
      [287, 405],
    ],
    width: 4.6,
    height: 4.9,
  },
  {
    points: [
      [305, 365],
      [307, 360],
      [311, 357],
    ],
    width: 2.3,
    height: 3.2,
  },
  {
    points: [
      [284, 400],
      [280, 396],
      [279, 391],
    ],
    width: 2.45,
    height: 3.5,
  },
  {
    points: [
      [326, 423],
      [322, 428],
      [323, 436],
    ],
    width: 2.9,
    height: 4.6,
  },

  // Jacuruku. Canyon Lands cross into the main Gangrek divide. Himatan
  // follows the eastern catchment around the plate's branching rivers.
  {
    points: [
      [441, 356],
      [439, 364],
      [440, 372],
      [442, 381],
      [443, 392],
      [444, 402],
      [444, 412],
      [449, 422],
    ],
    width: 4.5,
    height: 8.8,
  },
  {
    points: [
      [417, 378],
      [424, 380],
      [432, 382],
      [441, 382],
    ],
    width: 2.5,
    height: 4.3,
  },
  {
    points: [
      [440, 399],
      [435, 402],
      [427, 408],
    ],
    width: 2.6,
    height: 4.6,
  },
  {
    points: [
      [444, 413],
      [440, 420],
      [434, 421],
    ],
    width: 3,
    height: 4.2,
  },
  {
    points: [
      [444, 378],
      [449, 380],
      [453, 385],
    ],
    width: 2.6,
    height: 3.2,
  },
  {
    points: [
      [446, 403],
      [454, 400],
      [463, 404],
    ],
    width: 3.2,
    height: 3.6,
  },
  {
    points: [
      [439, 368],
      [435, 368],
      [431, 371],
      [426, 370],
    ],
    width: 2.7,
    height: 3.75,
  },
  {
    points: [
      [440, 376],
      [445, 374],
      [450, 376],
      [454, 374],
    ],
    width: 2.4,
    height: 4.9,
  },
  {
    points: [
      [441, 387],
      [435, 388],
      [431, 393],
      [428, 394],
    ],
    width: 2.15,
    height: 4.5,
  },
  {
    points: [
      [443, 392],
      [447, 394],
      [450, 393],
    ],
    width: 2.15,
    height: 5.1,
  },
  {
    points: [
      [444, 406],
      [447, 410],
      [455, 410],
      [458, 414],
    ],
    width: 2.35,
    height: 4.4,
  },

  // Stonewielder. Low islands and channels separate the two northern
  // ridges. The Iceback flank faces the southern tundra and Stratem.
  {
    points: [
      [535, 382],
      [543, 373],
      [550, 365],
      [557, 361],
      [565, 355],
      [573, 348],
    ],
    width: 2.4,
    height: 5.1,
  },
  {
    points: [
      [555, 395],
      [565, 391],
      [574, 385],
      [583, 382],
    ],
    width: 3.2,
    height: 4.6,
  },
  {
    points: [
      [605, 333],
      [612, 332],
      [619, 334],
      [622, 339],
      [620, 345],
      [616, 348],
    ],
    width: 2.25,
    height: 6.65,
  },
  {
    points: [
      [606, 345],
      [610, 348],
      [618, 349],
      [622, 345],
    ],
    width: 2.05,
    height: 5.4,
  },
  {
    points: [
      [601, 355],
      [606, 355],
      [610, 358],
      [617, 356],
    ],
    width: 2.65,
    height: 4.2,
  },
  {
    points: [
      [566, 385],
      [572, 389],
      [574, 395],
      [585, 398],
    ],
    width: 2.9,
    height: 5.9,
  },
  {
    points: [
      [540, 429],
      [551, 425],
      [565, 422],
      [577, 421],
      [589, 417],
      [600, 414],
      [613, 412],
      [627, 415],
    ],
    width: 4.8,
    height: 8.5,
  },
  {
    points: [
      [567, 425],
      [558, 436],
      [551, 445],
      [550, 456],
    ],
    width: 5.4,
    height: 6.5,
  },
  {
    points: [
      [548, 368],
      [550, 375],
      [554, 380],
    ],
    width: 2.15,
    height: 3.3,
  },
  {
    points: [
      [568, 388],
      [563, 387],
      [561, 384],
    ],
    width: 2.2,
    height: 4.0,
  },
  {
    points: [
      [579, 408],
      [583, 403],
      [591, 399],
    ],
    width: 3.05,
    height: 4.55,
  },
  {
    points: [
      [550, 426],
      [545, 420],
      [538, 419],
    ],
    width: 2.9,
    height: 4.4,
  },
  {
    points: [
      [580, 420],
      [581, 414],
      [587, 411],
      [590, 405],
    ],
    width: 3.15,
    height: 5.7,
  },
  {
    points: [
      [591, 418],
      [594, 424],
      [592, 429],
      [595, 434],
    ],
    width: 3.7,
    height: 5.1,
  },
  {
    points: [
      [604, 414],
      [607, 419],
      [616, 424],
      [618, 430],
    ],
    width: 3.8,
    height: 5.55,
  },
  {
    points: [
      [611, 413],
      [613, 408],
      [617, 406],
      [622, 406],
    ],
    width: 3.1,
    height: 4.9,
  },
  // Stratem's southern interior is largely schematic.
  {
    points: [
      [556, 455],
      [562, 449],
      [576, 451],
      [583, 454],
    ],
    width: 5.9,
    height: 4.1,
  },
  {
    points: [
      [622, 439],
      [627, 445],
      [634, 448],
    ],
    width: 3.8,
    height: 3.4,
  },

  // Assail. Three separate ridge lines are visible around the northern
  // plains and Black Sea. The Bael interior is lower and illustrative.
  {
    points: [
      [747, 316],
      [752, 309],
      [760, 306],
      [766, 307],
      [769, 308],
    ],
    width: 3.4,
    height: 9.05,
  },
  {
    points: [
      [756, 307],
      [761, 302],
      [766, 301],
    ],
    width: 2.9,
    height: 5.7,
  },
  {
    points: [
      [778, 312],
      [783, 306],
      [788, 302],
      [792, 303],
    ],
    width: 2.6,
    height: 6.1,
  },
  {
    points: [
      [743, 322],
      [744, 330],
      [747, 339],
      [749, 347],
    ],
    width: 3.55,
    height: 6.9,
  },
  {
    points: [
      [744, 370],
      [750, 374],
      [758, 373],
      [763, 370],
    ],
    width: 3.35,
    height: 6.6,
  },
  {
    points: [
      [779, 352],
      [787, 350],
      [792, 347],
    ],
    width: 2.7,
    height: 4.5,
  },
  {
    points: [
      [770, 358],
      [776, 357],
      [784, 358],
      [792, 354],
    ],
    width: 2.6,
    height: 5.2,
  },
  {
    points: [
      [749, 424],
      [757, 423],
      [766, 428],
      [770, 437],
    ],
    width: 6.3,
    height: 3.15,
  },
  {
    points: [
      [772, 435],
      [779, 439],
      [785, 449],
      [786, 456],
    ],
    width: 5.6,
    height: 2.45,
  },
  {
    points: [
      [765, 437],
      [764, 447],
      [757, 454],
    ],
    width: 4.3,
    height: 2.05,
  },
  {
    points: [
      [754, 310],
      [758, 313],
      [757, 319],
    ],
    width: 2.45,
    height: 4.7,
  },
  {
    points: [
      [760, 307],
      [760, 302],
      [755, 300],
    ],
    width: 2.7,
    height: 4.6,
  },
  {
    points: [
      [783, 306],
      [787, 310],
      [786, 317],
    ],
    width: 2.4,
    height: 4.1,
  },
  {
    points: [
      [745, 335],
      [750, 338],
      [751, 343],
    ],
    width: 2.3,
    height: 4.35,
  },
  {
    points: [
      [746, 339],
      [742, 344],
      [741, 351],
    ],
    width: 2.8,
    height: 4.0,
  },
  {
    points: [
      [780, 353],
      [778, 350],
      [774, 349],
    ],
    width: 2.55,
    height: 3.7,
  },

  // Lower folds below the northern scarps, thinning into Bael heath.
  {
    points: [
      [763, 309],
      [767, 316],
      [764, 322],
    ],
    width: 2.7,
    height: 4.2,
  },
  {
    points: [
      [780, 314],
      [784, 321],
      [781, 330],
    ],
    width: 2.9,
    height: 3.75,
  },
  {
    points: [
      [749, 374],
      [745, 380],
      [739, 381],
    ],
    width: 3.4,
    height: 3.6,
  },
  {
    points: [
      [767, 427],
      [775, 422],
      [779, 415],
    ],
    width: 4.3,
    height: 3.2,
  },
  {
    points: [
      [779, 441],
      [786, 437],
      [789, 429],
    ],
    width: 3.4,
    height: 2.6,
  },

  // Genostel is weakly charted. Narrow, parallel island divides
  // follow the long bays on the manuscript and later reconstruction.
  {
    points: [
      [833, 142],
      [836, 126],
      [847, 114],
      [851, 99],
      [854, 83],
      [860, 65],
    ],
    width: 4.1,
    height: 4.7,
  },
  {
    points: [
      [853, 132],
      [861, 123],
      [871, 108],
      [877, 94],
      [886, 81],
      [894, 66],
    ],
    width: 3.65,
    height: 3.9,
  },
  {
    points: [
      [875, 161],
      [880, 153],
      [887, 145],
      [893, 136],
    ],
    width: 3.2,
    height: 3.5,
  },

  // The north face of the polar land is charted schematically.
  {
    points: [
      [802, 555],
      [810, 544],
      [823, 530],
      [830, 510],
    ],
    width: 7.3,
    height: 4.6,
  },
  {
    points: [
      [846, 536],
      [859, 538],
      [873, 529],
      [887, 533],
      [903, 536],
    ],
    width: 9.4,
    height: 4.3,
  },
  {
    points: [
      [178, 564],
      [195, 555],
      [213, 549],
      [225, 558],
      [241, 550],
    ],
    width: 9.2,
    height: 3.55,
  },
  {
    points: [
      [548, 575],
      [563, 563],
      [577, 566],
      [588, 560],
    ],
    width: 9.4,
    height: 2.7,
  },
];

// Lower branches descend from the Thalas and Olyphara crests. Keep the
// intervening Ugarat plain and the narrow bed of the Vathar open.
const northern: Crest[] = [
  ...sevenCitiesRanges,
  {
    points: [
      [417, 118],
      [415, 123],
      [407, 127],
    ],
    width: 2.5,
    height: 4.4,
  },
  {
    points: [
      [428, 116],
      [426, 122],
      [429, 125],
    ],
    width: 2.7,
    height: 4.3,
  },
  {
    points: [
      [441, 111],
      [438, 117],
      [431, 119],
    ],
    width: 2.4,
    height: 3.1,
  },
  {
    points: [
      [478, 99],
      [482, 94],
      [482, 89],
    ],
    width: 2.25,
    height: 3.5,
  },
  {
    points: [
      [489, 99],
      [487, 103],
      [490, 107],
    ],
    width: 2.4,
    height: 3.3,
  },
  {
    points: [
      [474, 124],
      [478, 129],
      [483, 130],
    ],
    width: 2.1,
    height: 3.5,
  },
  {
    points: [
      [538, 103],
      [541, 107],
      [548, 109],
    ],
    width: 2.35,
    height: 3.7,
  },
  {
    points: [
      [548, 125],
      [554, 123],
      [556, 120],
    ],
    width: 2.15,
    height: 3.1,
  },
  // Weathered upland margins and low sandstone spurs on Otataral.
  {
    points: [
      [570.1, 64],
      [575.5, 72],
      [574.8, 76.4],
    ],
    width: 2.2,
    height: 2.45,
  },
  {
    points: [
      [588, 76.5],
      [584.2, 79],
      [579.4, 84.7],
    ],
    width: 2.4,
    height: 2.84,
  },
  {
    points: [
      [575, 89],
      [579.8, 94],
      [579.4, 100.2],
      [576.6, 104],
    ],
    width: 2.45,
    height: 2.95,
  },
  {
    points: [
      [567.8, 99.8],
      [570.3, 103.6],
    ],
    width: 1.64,
    height: 2.34,
  },
  {
    points: [
      [506, 68.7],
      [510.2, 66],
    ],
    width: 1.6,
    height: 2.17,
  },
];

// The wider field gives the narrow crests a skirt of foothills. Leave the
// floor of each registered basin clear, even where the two flanks meet.
function divide(ranges: Crest[]) {
  const peak = chartRelief(ranges);
  const foothills = chartRelief(
    ranges
      .filter((c) => c.height >= 4)
      .map((c) => ({
        points: c.points,
        width: c.width * 2.25,
        height: c.height * 0.42,
      })),
  );
  function relief(x: number, z: number, basin = 0) {
    const summit = peak(x, z);
    return summit + Math.max(0, foothills(x, z) - 0.28 * summit) * (1 - basin);
  }
  return { peak, relief };
}
export const { peak: surveyedCrests, relief: surveyedRelief } = divide(crests);
export const { relief: northernRanges } = divide(northern);

type Belt = readonly [x: number, z: number, width: number, depth: number, slope?: number];

function smooth(from: number, to: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function ellipticalDistance(x: number, z: number, [east, south, width, depth, slope = 0]: Belt) {
  const dx = x - east,
    dz = z - south - slope * dx;
  return Math.abs(dx) > width * 1.28 || Math.abs(dz) > depth * 1.28 ? 2 : Math.hypot(dx / width, dz / depth);
}

function beltDistance(x: number, z: number, belts: readonly Belt[]) {
  let distance = 2;
  for (const belt of belts) distance = Math.min(distance, ellipticalDistance(x, z, belt));
  return distance;
}

const fennForest: readonly Belt[] = [
  [507, 263.4, 6.8, 2.8, 0.12],
  [515, 264.5, 7.6, 3.55, -0.1],
  [524, 262, 8.4, 3.5, -0.24],
  [531.5, 258.8, 4.8, 2.7, -0.19],
  [541.9, 250.65, 4.5, 2.1, -0.12],
  [543.8, 251.6, 3.4, 2.1, 0.12],
  [543.3, 267.1, 2.6, 4.7, -0.35],
];
const falariWoods: readonly Belt[] = [
  [506.1, 225.3, 4.8, 2.4, -0.22],
  [530.8, 203, 3.1, 4.8, 0.5],
  [540.2, 211.5, 3.5, 2.4, 0.46],
  [561, 234.6, 4.9, 1.8, 0.29],
  [514, 235.5, 2.4, 2, 0.4],
];
const forestHorn: readonly Belt[] = [
  [489, 296, 6.7, 6.0, 0.24],
  [495, 300.3, 8.9, 8.15, 0.28],
  [504, 298.4, 10.2, 8.6, -0.23],
  [514.3, 296.6, 8.8, 6.25, -0.18],
  [521.1, 294.6, 4.3, 3.2, -0.2],
];
const himatan: readonly Belt[] = [
  [446, 359, 5.6, 9.3, 0.4],
  [451, 369.3, 9.25, 12.5, 0.25],
  [457.4, 381.1, 12.45, 11.8, -0.25],
  [465, 392, 14.75, 12.9, -0.2],
  [462.2, 405.8, 13.9, 12.5, 0.09],
  [455.2, 420.5, 10.2, 10.3, -0.24],
  [450.2, 414.2, 6.45, 8.6, -0.24],
];
const assailWoods: readonly Belt[] = [
  [788.4, 349, 7.4, 3.15, -0.13],
  [793.2, 346.5, 5.7, 3.35, -0.18],
  [793.8, 352, 5.8, 2.85, 0.15],
  [784.5, 362.1, 10, 2.45, -0.17],
  [778.1, 362.55, 4.55, 2.9, 0.25],
];
const stratemWoods: readonly Belt[] = [
  [541.8, 444.8, 7.0, 5, -0.07],
  [546, 450, 13.7, 6.6, -0.11],
  [551.3, 460, 11.6, 7.55, 0.16],
  [560.4, 468, 12.9, 5.75, 0.05],
  [572.1, 460, 7.45, 4.85, -0.14],
  [621.5, 448.5, 5.65, 5.1, 0.21],
  [628.6, 455, 8.9, 4.25, 0.25],
];
const westernWoods: readonly Belt[] = [
  [96.5, 336.8, 8.9, 2.7, -0.19],
  [110.1, 335, 8.5, 3.2, -0.22],
  [120.3, 344.6, 10.4, 4.2, -0.29],
  [131.2, 344.5, 5.35, 4.65, 0.23],
  [129.4, 352.6, 4.7, 6.1, 0.43],
];
const southernGenabackisWoods: readonly Belt[] = [
  [694, 253, 7.5, 3.9, 0.24],
  [700, 257, 4.2, 3.7, 0.11],
  [745.3, 265, 7, 2.2, -0.14],
  [740.1, 266.6, 3.55, 1.95, -0.2],
];

export function surveyedCanopy(x: number, z: number) {
  let shape: readonly Belt[];
  if (x > 475 && x < 560 && z > 241 && z < 313) shape = z < 278 ? fennForest : forestHorn;
  else if (x > 493 && x < 573 && z > 189 && z <= 241) shape = falariWoods;
  else if (x > 438 && x < 486 && z > 346 && z < 436) shape = himatan;
  else if (x > 764 && x < 804 && z > 342 && z < 370) shape = assailWoods;
  else if (x > 520 && x < 638 && z > 436 && z < 482) shape = stratemWoods;
  else if (x > 83 && x < 149 && z > 327 && z < 367) shape = westernWoods;
  else if (x > 679 && x < 757 && z > 247 && z < 270) shape = southernGenabackisWoods;
  else return 0;
  // A warped perimeter breaks up conjoined elliptical belts, but preserve
  // the core of each named stand. The open spaces between belts stay open.
  const core = beltDistance(x, z, shape);
  if (core >= 1.45) return 0;
  const bend = smooth(0.24, 0.94, core);
  const radius = beltDistance(
    x + (noise(x * 0.15, z * 0.13, 51) - 0.5) * 4 * bend,
    z + (noise(x * 0.087, z * 0.16, 83) - 0.5) * 3.2 * bend,
    shape,
  );
  if (radius > 1.22) return 0;
  const stands = noise(0.37 * x, 0.42 * z, 133);
  const edge = noise(x * 0.73, z * 0.64, 181);
  const clearing = smooth(0.19, 0.66, noise(x * 0.71, z * 0.83, 67));
  const boundary = radius + (stands - 0.5) * 0.39 + (edge - 0.5) * 0.28;
  return (
    (1 - smooth(1.12, 1.45, core)) *
    (1 - smooth(0.66, 1.13, boundary)) *
    (0.75 + 0.25 * stands) *
    (0.67 + 0.33 * clearing)
  );
}

const floors: readonly Belt[] = [
  [510, 285, 24, 7, 0.03],
  [546, 248, 14, 9],
  [519, 272, 17, 3.5],
  [118, 361, 18, 9],
  [168, 376, 8, 8],
  [190, 375, 17, 13],
  [238, 393, 20, 16],
  [319, 379.6, 12, 2.35, 0.18],
  [296, 387.4, 13, 4.4, 0.19],
  [320, 396, 9, 2.35, 0.08],
  [424.6, 395, 9.9, 13.5],
  [741.4, 306.7, 7.5, 10.8, -0.3],
  [768, 294.3, 13.3, 6, -0.25],
  [758, 338, 6, 13, -0.07],
  [756, 393, 10, 14],
  [778, 447, 15, 17],
  [111, 319.5, 11, 4.5, -0.13],
  [124, 331, 10.5, 2.5, -0.14],
  [148.3, 350.5, 6.2, 8.9, 0.12],
  [166.6, 368, 7, 2, -0.23],
];

export function surveyedLowland(x: number, z: number) {
  return 1 - smooth(0.33, 1, beltDistance(x, z, floors));
}

// The published Kolanse sheet shows only the direction of the Glass Desert.
// Color the broad central rain shadow without drawing a boundary around it.
const dryBelts: readonly Belt[] = [
  [244, 377, 23, 16, 0.26],
  [247, 398, 26, 21, -0.16],
  [263, 401, 14, 19, 0.18],
  [233, 420, 13, 16, -0.25],
  [421.4, 395.5, 20.2, 17.5, -0.19],
  [425, 411, 16, 12, 0.15],
  [373, 151, 25, 22],
  [399, 147, 32, 16, -0.18],
  [757.9, 343.1, 8.1, 11.2, -0.23],
  [755.5, 353.6, 8.5, 6.9, 0.13],
];
const frostBelts: readonly Belt[] = [
  [132, 313, 21, 6.9, -0.19],
  [154, 306, 12, 8.5, -0.38],
  [513, 244.3, 18, 8.2, -0.17],
  [569, 429, 23, 9.1, -0.15],
  [601, 429, 31, 8, -0.08],
];
// Broad washes suggest wetter foothills and bottoms. Forest coverage is
// traced separately, so open floodplains remain open at ground level.
const wetBelts: readonly Belt[] = [
  [99, 362, 23, 13, -0.54],
  [130, 372, 29, 8, 0.16],
  [127, 432, 28, 9, -0.12],
  [282, 418, 22, 12, -0.25],
  [512, 278, 30, 5, -0.05],
  [551, 277, 21, 10, 0.04],
  [464, 397, 17, 26, 0.04],
  [598, 393, 29, 9, 0.07],
  [757.4, 296.6, 10.5, 6.2, -0.32],
  [767.1, 295.7, 12.4, 6.4, -0.1],
  [754.1, 389.4, 10.2, 6.75, -0.22],
  [752.5, 408, 7.5, 11.2, 0.12],
  [774.6, 421.3, 10.3, 13, -0.12],
  [782.8, 439.5, 13.3, 9.2, 0.13],
  [115.8, 320.9, 9.1, 4.2, -0.16],
  [148.6, 348.1, 5.1, 8.6, 0.12],
  [164.5, 367.9, 8.55, 3.3, -0.2],
];
const heathBelts: readonly Belt[] = [
  [546.3, 247.6, 10.1, 9, 0.27],
  [515, 285, 19, 5.7, -0.08],
  [535.7, 198, 9.5, 5.6, 0.24],
  [739.5, 303.9, 7.5, 7.5, -0.22],
  [745.8, 296.9, 6.1, 6.9, 0.23],
  [785.6, 295.6, 11.3, 7.3, 0.05],
  [747.4, 380.9, 11.2, 8.2, -0.18],
  [765.1, 403.3, 11.4, 10.6, 0.16],
  [764.4, 447.3, 10.1, 21.5, 0.27],
  [786, 459.1, 15.2, 8.1, -0.2],
];
const coldColor = [179, 194, 186];
const dryColor = [211, 161, 93];
const wetColor = [82, 128, 102];
const heathColor = [180, 169, 124];

export function regionalGround(x: number, z: number, detail: number) {
  const dry = 1 - smooth(0.4, 1.14, beltDistance(x, z, dryBelts) + (detail - 0.49) * 0.24);
  const frost = 1 - smooth(0.43, 1.14, beltDistance(x, z, frostBelts) + (detail - 0.49) * 0.21);
  const wet = 1 - smooth(0.28, 1.16, beltDistance(x, z, wetBelts) + (detail - 0.49) * 0.33);
  const heath =
    (x > 723 && x < 812 && z > 283 && z < 484) || (x > 480 && x < 568 && z > 180 && z < 308)
      ? 1 - smooth(0.18, 1.15, beltDistance(x, z, heathBelts) + (detail - 0.49) * 0.5)
      : 0;
  return { dry, frost, wet, heath, dryColor, coldColor, wetColor, heathColor };
}
