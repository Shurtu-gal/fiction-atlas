import { hillSpines } from '../malazan/hill-relief.ts';

type ArtPoint = readonly [x: number, y: number];

interface Landform {
  coast: readonly ArtPoint[];
  ranges?: readonly (readonly ArtPoint[])[];
}

const width = 1000;
const height = 600;

// Shared control points for the distant ink outline and the near water surface.
// Only the gross shape of the unnamed basin belongs on the neutral chart.
const lakeControls: readonly ArtPoint[] = [
  [685.5,221],[687.2,220],[690,216.7],[693.6,217.5],[696.8,216.6],[701.9,220.8],
  [704.4,219.3],[707.1,220.6],[711.8,219.6],[713.8,223.4],[717.6,225.7],
  [716.4,228.9],[713.7,230],[708.8,230.5],[703,233.9],[699,230.2],[694,232],[690,229],[688.8,225.5],
];

export const lakeOutline: readonly ArtPoint[] = lakeControls.flatMap(([x, z], index, controls) => {
  const prev = controls[(index + controls.length - 1) % controls.length];
  const next = controls[(index + 1) % controls.length];
  return Array.from({ length: 5 }, (_, i): ArtPoint => {
    const a = .5 * (1 - i / 5) ** 2;
    const b = .5 * (i / 5) ** 2;
    return [x + a * (prev[0] - x) + b * (next[0] - x), z + a * (prev[1] - z) + b * (next[1] - z)];
  });
});

// New shoreline drawings in schematic chart coordinates. The source research lives in the atlas notes.
// This module is available at every checkpoint, so its only data is the neutral geography.
const landforms: readonly Landform[] = [
  {
    coast: [
      [68,342],[81,327],[98,331],[97,321],[116,317],[131,304],[145,302],[151,288],
      [171,292],[184,309],[179,331],[169,343],[188,352],[208,357],[224,369],[251,364],
      [274,360],[289,367],[300,359],[294,348],[280,349],[273,328],[281,313],[289,322],
      [304,329],[306,340],[323,337],[336,356],[328,371],[340,382],[343,406],[357,424],
      [350,446],[333,456],[320,447],[312,428],[322,414],[305,410],[296,418],[280,411],
      [265,430],[249,439],[230,435],[218,452],[205,463],[188,458],[178,469],[171,457],
      [177,443],[163,433],[142,427],[130,436],[118,435],[113,425],[94,431],[78,421],
      [84,409],[68,405],[75,393],[67,380],[73,368],[62,357],
    ],
    ranges: [
      [[85,332.5],[89,330],[93,330.1],[97.4,331.3],[105,329]],
      [[98,347],[119,340],[142,342],[156,361],[151,380],[175,391],[191,412],[184,431]],
      [[95,386],[121,382],[138,393],[144,410]],
      [[234,364],[255,371],[283,366],[299,373],[318,374],[331,401]],
    ],
  },
  {
    coast: [
      [210,125],[222,118],[238,129],[236,141],[248,143],[254,158],[263,170],[274,177],
      [271,186],[279,194],[281,204],[288,190],[279,171],[264,151],[255,131],[269,134],
      [277,117],[282,99],[294,104],[306,88],[321,93],[331,113],[347,112],[354,126],
      [370,121],[380,132],[401,121],[412,110],[430,111],[444,95],[450,99],[467,88],
      [474,68],[482,80],[489,91],[506,88],[500,100],[518,95],[513,78],[525,81],
      [541,75],[525,62],[549,57],[542,48],[557,44],[565,51],[576,67],[580,78],
      [595,67],[603,76],[592,89],[597,99],[584,109],[569,105],[554,119],[563,125],
      [555,137],[536,123],[527,112],[514,127],[514,145],[497,153],[487,150],[475,163],
      [449,161],[436,180],[409,187],[395,203],[375,208],[361,227],[352,223],[341,238],
      [320,217],[314,227],[303,215],[294,222],[292,241],[276,252],[267,244],[270,226],
      [255,211],[249,197],[235,193],[224,200],[205,202],[200,191],[206,175],
      [195,171],[199,156],[212,149],
    ],
    ranges: [
      [[214,132],[226,151],[239,163],[244,178],[253,185]],
      [[232,190],[259,208],[287,211],[302,202],[317,220],[337,222]],
      [[314,148],[348,157],[366,159],[379,155]],
      [[404,130],[416,121],[428,119],[443,112]],
      [[464,124],[483,119],[496,102],[511,112]],
    ],
  },
  { coast: [[498,67],[509,61],[517,65],[513,72],[503,75]] },
  { coast: [[534,89],[547,87],[552,96],[544,101],[536,98]] },
  { coast: [[450,84],[455,73],[460,70],[463,79],[457,86]] },
  {
    coast: [[128,277],[138,274],[145,281],[140,290],[129,287]],
  },
  { coast: [[102,267],[113,263],[122,268],[117,275],[106,274]] },
  { coast: [[148,281],[161,281],[168,290],[161,298],[151,293]] },
  { coast: [[247,257],[253,250],[258,256],[252,266]] },
  { coast: [[266,243],[271,231],[279,234],[275,246]] },
  { coast: [[288,251],[294,244],[301,247],[300,256],[292,262]] },
  { coast: [[180,482],[188,478],[196,484],[195,493],[184,494]] },
  {
    coast: [
      [497,255],[508,251],[508,239],[520,232],[530,238],[539,232],[548,241],[554,250],
      [564,252],[566,264],[573,269],[566,280],[565,294],[563,302],[555,305],[547,303],
      [541,304],[534,302],[523,302],[516,305],[507,303],[497,302],[486,307],[483,297],[490,286],
      [487,280],[492,270],[486,264],
    ],
    ranges: [[[497,283],[504,269],[517,264],[529,256],[543,257]]],
  },
  { coast: [[496,232],[501,216],[511,218],[514,224],[509,234]] },
  { coast: [[525,214],[528,198],[537,191],[543,200],[552,201],[554,214],[546,224],[534,218]] },
  { coast: [[548,232],[563,223],[572,227],[569,236],[555,239]] },
  { coast: [[509,194],[516,186],[521,194],[515,200]] },
  { coast: [[451,319],[460,311],[469,313],[475,321],[468,330],[457,331],[453,326]] },
  { coast: [[537,318],[543,315],[550,318],[550,323],[543,327],[536,325]] },
  { coast: [[571,306],[580,307],[584,314],[577,319],[568,315]] },
  { coast: [[574,284],[578,280],[583,281],[585,286],[581,290],[575,288]] },
  {
    coast: [
      [660,93],[666,79],[678,73],[685,82],[689,98],[702,112],[713,110],[723,101],
      [736,94],[750,95],[756,88],[765,91],[773,109],[769,123],[776,129],[766,139],
      [781,147],[779,158],[768,165],[782,173],[795,181],[786,193],[777,193],[777,207],
      [766,219],[750,220],[744,235],[751,247],[744,257],[754,266],[768,268],[776,279],
      [766,272],[787,263],[799,266],[775,276],[756,274],[733,274],[723,278],[713,274],[699,275],[686,265],[674,263],
      [668,251],[676,235],[663,225],[665,213],[656,202],[660,191],[675,186],[683,178],
      [694,174],[700,168],[693,162],[680,158],[670,153],[663,146],[657,134],[650,121],
      [658,111],[654,102],
    ],
    ranges: [
      [[666,111],[674,124],[670,143],[682,153],[701,163],[704,174],[684,192],[682,213],[682,237],[692,257]],
      [[697,135],[708,144],[720,148],[730,147],[741,143],[749,144]],
      [[727,185],[731.6,187.4],[738.3,188.4],[745,187.2],[750,184],[753,191],[744,212],[735,229]],
      [[687,217],[701,211],[716,213],[732,218]],
    ],
  },
  { coast: [[779,118],[785,112],[793,117],[794,126],[789,132],[782,125]] },
  { coast: [[805,190],[810,185],[815,189],[813,195],[805,198]] },
  { coast: [[775,223],[780,215],[786,217],[784,228],[776,230]] },
  { coast: [[797,251],[806,244],[811,247],[807,256],[797,259]] },
  {
    coast: [
      [829,102],[840,86],[849,79],[847,65],[861,47],[868,54],[868,70],[859,87],
      [872,91],[880,75],[885,60],[897,50],[903,61],[894,79],[882,93],[884,105],
      [871,119],[870,130],[859,132],[852,143],[842,139],[836,153],[828,158],[824,142],
      [829,130],[823,126],
    ],
  },
  { coast: [[874,144],[884,128],[895,125],[901,134],[898,150],[888,160],[886,170],[874,173],[868,159]] },
  { coast: [[814,179],[821,174],[827,181],[824,191],[818,189]] },
  { coast: [[833,193],[842,185],[848,190],[845,196],[838,201]] },
  { coast: [[856,207],[863,196],[870,197],[873,204],[866,211],[858,215]] },
  { coast: [[885,190],[891,185],[900,185],[903,191],[895,197],[886,195]] },
  { coast: [[913,175],[925,171],[935,175],[928,183],[916,183]] },
  {
    coast: [
      [427,357],[441,351],[455,355],[460,365],[475,372],[477,384],[471,394],[476,404],
      [465,417],[452,419],[448,430],[436,429],[425,415],[414,422],[409,408],[415,399],
      [408,391],[410,380],[418,379],[419,365],
    ],
    ranges: [[[440,358],[437,373],[444,397],[443,411],[450,422]]],
  },
  {
    coast: [
      [535,368],[549,352],[565,343],[581,341],[562,361],[548,366],[544,381],[556,389],
      [578,359],[591,359],[604,340],[598,330],[621,324],[629,337],[619,350],[627,361],
      [624,372],[611,379],[619,393],[631,393],[643,408],[635,422],[647,434],[635,446],
      [654,454],[643,467],[628,476],[619,462],[610,444],[595,438],[606,450],[599,463],[603,478],[594,473],[576,483],
      [555,478],[546,468],[540,470],[527,458],[529,442],[539,431],[532,416],[536,405],
      [525,401],[531,388],[522,381],
    ],
    ranges: [[[554,471],[550,448],[545,424],[557,412],[572,393],[588,377],[606,359]],
      [[571,423],[588,417],[610,413],[628,415]]],
  },
  { coast: [[554,379],[560,369],[575,357],[570,370],[560,382]] },
  { coast: [[577,353],[586,341],[596,340],[591,348],[582,356]] },
  { coast: [[515,380],[521,370],[529,371],[526,380],[520,387]] },
  { coast: [[638,347],[645,346],[648,354],[640,360],[634,356]] },
  { coast: [[639,369],[647,363],[650,371],[645,378],[637,377]] },
  {
    coast: [
      [743,292],[759,289],[771,286],[788,289],[797,296],[787,309],[789,321],[778,330],
      [785,340],[799,344],[801,357],[793,364],[784,361],[780,375],[768,379],[769,391],
      [760,403],[766,413],[773,404],[789,411],[788,424],[798,431],[797,441],
      [807,451],[798,466],[789,471],[778,467],[767,474],[753,468],[755,451],[745,441],
      [747,430],[738,423],[746,408],[752,401],[743,387],[740,369],[746,356],[735,343],
      [739,334],[729,319],[730,300],
    ],
    ranges: [[[743,328],[745,338],[747,347]],[[751,314],[760,305],[769,303],[780,297]],
      [[743,379],[751,374],[759,371]],[[784,302],[790,299]]],
  },
  { coast: [[771,484],[777,479],[781,484],[778,493],[773,495],[769,491]] },
  { coast: [[746,478],[752,476],[753,483],[745,489],[740,484]] },
  {
    coast: [
      [45,555],[57,550],[70,556],[85,542],[99,545],[114,533],[128,536],[146,529],
      [162,535],[181,526],[196,532],[205,521],[221,526],[237,523],[249,534],[273,534],
      [286,544],[312,537],[324,549],[349,545],[375,555],[398,550],[419,556],[445,553],
      [455,549],[471,556],[485,557],[500,557],[512,560],[533,550],[551,555],[568,545],[589,553],[606,547],
      [621,556],[637,550],[660,554],[683,548],[700,557],[715,551],[734,557],[752,550],
      [777,548],[788,528],[801,520],[808,505],[821,500],[827,487],[836,497],[848,496],
      [859,507],[871,501],[889,514],[906,517],[920,531],[941,535],[951,550],[973,555],
      [976,577],[47,577],
    ],
  },
  // The island chain west of Trate Inlet. Military overprints are separate.
  {coast:[[68.7,321.8],[70.3,319.7],[74.1,320.5],[76.1,323.2],[79.2,323.3],
    [80.3,324.4],[78.4,326.3],[75.4,326.6],[73.9,324.1],[70.4,324.6]]},
  {coast:[[65.65,331.6],[67.4,328.9],[69.8,329.3],[71.1,331.2],[69,333.2],[66.6,332.6]]},
];

function randomizer(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function shoreline(points: readonly ArtPoint[], random: () => number): Path2D {
  const edge: ArtPoint[] = [];
  const divide = (a: ArtPoint, b: ArtPoint, depth: number) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    if (!depth || dx * dx + dz * dz < .66) { edge.push(a); return; }
    const offset = (random() - .5) * (depth === 5 ? .19 : .36);
    const mid: ArtPoint = [(a[0] + b[0]) * .5 - dz * offset, (a[1] + b[1]) * .5 + dx * offset];
    divide(a, mid, depth - 1);
    divide(mid, b, depth - 1);
  };
  for (const [index, start] of points.entries()) {
    const finish = points[(index + 1) % points.length];
    if (start[1] >= 570 && finish[1] >= 570) edge.push(start);
    else divide(start, finish, 5);
    // Follow both sides of the Bay of Nap as part of the actual coast.
    if (start[0] === 555 && start[1] === 305) {
      while (edge.length && edge[edge.length - 1] !== start) edge.pop();
      edge.push([556,300],[553,296],[555,293],[550,287],[548,282],[543,279],[540,273.8],
        [539.6,274.3],[540,278],[544,282],[544,286],[547,291],[545,297],[548,301]);
    }
  }
  const path = new Path2D();
  const last = edge[edge.length - 1];
  path.moveTo((last[0] + edge[0][0]) / 2, (last[1] + edge[0][1]) / 2);
  for (const [index, current] of edge.entries()) {
    const next = edge[(index + 1) % edge.length];
    path.quadraticCurveTo(current[0], current[1], (current[0] + next[0]) / 2, (current[1] + next[1]) / 2);
  }
  path.closePath();
  return path;
}

// Generalised channels from the regional plates. The same paths cut the
// high-resolution town mask, preserving the river as buildings come into view.
const waterways = [
  'M 502 272 Q 505 272 510 276 T 519 278.9 Q 523 278 527 276 T 535 275 L 540 274',
  'M 528 262 Q 527 267 532 269 T 537 274',
  'M 728 225 Q 726 229 729 231 T 736 233 L 739 235 Q 741 237 746 236',
  'M 715 225 Q 710 223 706 231 Q 705 233 701 234 T 690 243',
  'M 699 212 Q 698 203 706 199 T 716 190 Q 721 187 724 179',
  'M 136 359 Q 133 364 128 364 T 121 366 L 115 366.5 Q 106 367 102 373 T 94 381 L 89 383',
  // The northern plate runs out below White Point. It does not establish
  // a confluence in central Letheras. Stop the cut at the last charted reach.
  'M 128 336 Q 125 345 118 351 Q 115.05 353.52 114.24 356.63',
  'M 111 334 Q 103 330.5 98 332 Q 96 332 93 330 Q 88 328 81 339',
  'M 112 321 Q 110 324 105 323 T 101 324 Q 99 326 96 326.8 T 93 327',
  'M 468 119 Q 478 121 484 130 T 498 132 Q 503 134 509 138 L 516 139',
  'M 444 388 Q 452 386 456 392 T 475 395',
  'M 443 404 Q 435 407 435 412 T 424 416',
  'M 761 352 Q 765 350 765 347 T 770 343',
  'M 755 383 Q 760 385 763 383 T 772 384',
  'M 527 125 Q 532 121 533 119 T 536 116',
  // Northwestern Genabackis. Keep the two eastern branches joined and
  // the channel under Malybridge separate all the way to the inner sea.
  'M 747.15 149.7 Q 748.1 153 746.8 157.2 T 741.6 164.45',
  'M 735 150 Q 734.6 155.5 739 157.8 Q 740.8 159.4 741.6 164.45 Q 743.5 170 742.2 180.7',
  'M 725.3 152 Q 725.4 156.9 728 158.4 Q 732 161 730.1 164.3 T 730.8 171.5 L 731.4 180.4',
  'M 133.8 368.9 Q 131.1 371 131 375 Q 130.9 377.8 131.7 379.2 Q 132.5 381 129.5 383.5 Q 127.75 385.25 127.8 390.8',
];

// These cuts apply to all three scales. A coast that crosses the outer edge
// genuinely opens to the sea, while the closed inland basins keep a land rim.
// Coordinates and plate references are in malazan/research/*-plates.md.
const cuts = [
  'M746.7 149.6 Q746.2 148.1 748.9 148.1 L750.55 147.7 L751.1 149.6 Q749.4 150.1 747.2 150.3Z',
  'M729.5 179.4 Q730.6 177.9 732.6 179.7 L735.6 181.3 Q737.5 182 738.1 180.9 L740.4 179.4 L742.7 179.9 Q746 178.2 745.6 180.1 L745 183.5 Q744.7 185.9 741.6 185.8 L739 186.3 L735 185 L731.9 183.3Z',
  // House of Chains 4.2. Retain the narrow land west of the enclosed basin
  // and the indentation east of the town on the southern shore.
  'M699.6 164 Q699.1 161.4 701 160.5 L703.5 159.5 Q705 155.6 708 156.6 L709.4 159.3 L711.7 161 Q715 163 712.3 165 L709 166.3 L707 165.4 L705.1 167.3 L702.6 165.7 L700.3 165.6Z',
  // Otataral, the Sahul narrows, the Clatar and Karas seas.
  'M536 58 Q555 67 554 78 T557 95 Q561 99 557 111 L558 121 L565 116 Q562 110 567 105 L564 99 Q569 92 562 85 Q561 76 565 70 L568 61 L567 53 L560 49 L548 54Z',
  'M439 144 Q438 141 445 139 L450 137 L455 139 Q464 137 467 143 Q469 150 461 151 L458 154 L451 152 L446 154 Q442 152 443 149Z',
  'M532 114 Q535 111 540 111 L542 114 Q540 119 536 118 L532 117Z',
  // The northern bight at Kokakal, and the inlet beside Trate.
  'M439 83 L444 94 Q446 97 446 102 L449 105 Q452 106 454 101 L456 98 L458 95 L462 87 L460 80Z',
  'M90 324 L95 325 L98 326 L97 327.4 L93 328 L89 327Z',
  // Ero Lake and Lake Seti.
  'M532 260 Q535 259 535 262 L534 265 Q536 270 533 270 L532 266 L533 263Z',
  'M500 266 L503 264 L507 265 Q511 264 512 267 L509 268 L505 267 L502 268Z',
  // Walk Sea in the Falari chain.
  'M544 207 Q544 203 548 202 L551 203 L558 201 L559 212 L552 214 L550 210 L547 211Z',
  // Fist Sea, its western neck and the channel below Banith.
  'M595 339 L607 340 Q610 334 617 337 Q622 340 618 345 L614 347 L610 345 L607 342 L594 341Z',
  'M587 354 L592 357 Q595 360 602 362 L607 364 L612 371 L618 381 L615 385 L607 375 L605 369 L601 367 L595 366 L588 371 L583 378 L575 375 L582 367Z',
  // Assail. The Sea of Gold drains toward the Dread Sea. The Black Sea
  // farther south is a separate inlet. Lake Blessing has a small outlet.
  'M775 307 L778 309 L774 315 L769 320 L770 326 L769 332 L771 334 L774 333 L772 338 L777 344 L782 345 L790 342 L791 348 L784 352 L772 348 L768 345 L766 338 L767 332 L766 326 L765 320 L768 314 L772 310Z',
  'M759.6 351 Q762 349 763 352 L762 354 Q759.4 355 759.6 351Z',
  'M761 363 L765 362 L769 363 L773 361 L779 364 L783 363 L790 365 L787 369 L779 368 L773 366 L769 368 L765 367 L762 369Z',
  // Western Lether with separate outlets to the Domain Ocean. Eastern
  // Kolanse Bay is a much smaller indentation on the opposite coast.
  'M61 383 L77 381 L86 382 L94 380.5 L91 385 L86 387 L82 386 L74 390 L65 387Z',
  'M61 398 L80 398 Q85 399 91 395 L92 391 L99 393 Q105 387 110 390 L117 389 L123 392 L129 388 L133 395 L131 402 L134 407 L126 406 L118 412 L113 411 L109 415 L101 410 L95 412 L91 408 L87 408 L84 403 L77 404 L70 402 L65 404Z',
  'M157 349 L161 343 L163 338 L169 333 L174 336 L177 339 L170 344 L168 351 L163 355 L161 361 L154 361 L150 365 L143 365 L141 361 L145 357 L151 355Z',
  'M334 390 L338 387 Q341 388 348 384 L350 394 L344 397 L339 393 L336 394Z',
];

const additions = [
  // Peninsulas, island groups and surviving land between the new inlets.
  'M565 72 L565 65 L571 60 L578 58 L581 65 L577 77Z',
  'M563 100 L580 95 L579 105 L573 110 L567 109Z',
  'M398 79 L405 75 L410 77 L409 82 L404 85 L399 83Z',
  'M412 76 L415 73 L418 76 L416 80Z M395 82 L398 85 L396 88 L393 86Z',
  'M523 160 L525 156 L530 154 L535 157 L534 162 L530 165 L525 164Z',
  'M501 219 L507 224 L513 228 L512 235 L518 239 L507 242 L508 236 L503 232Z',
  'M507 208 L511 205 L514 208 L513 212 L509 213 L506 211Z',
  'M557 211 L561 212 L564 216 L562 220 L558 220 L557 217Z',
  'M567 215 L570 213 L575 215 L575 218 L570 220 L567 219Z',
  'M559 207 L560 203 L563 202 L562 208Z M555 209 L557 210 L556 213 L554 212Z',
  'M599 352 L597 354 L595 351 L600 345 L603 346 L601 354Z',
  'M620 342 L625 341 L625 346 L622 349 L618 348Z',
  'M87 399 L90 400 L89 402 L86 401Z M78 400 L82 399 L84 401 L81 402 L78 401Z',
  'M152.5 356.4 L155.9 354.2 L158 355.8 L156.3 358.4 L153.7 359Z',
];

function physicalShore() {
  return { basins: cuts.map(d => new Path2D(d)), islands: additions.map(d => new Path2D(d)) };
}

function drawRivers(context: CanvasRenderingContext2D, carving: boolean, width = .68) {
  context.save();
  context.lineCap = context.lineJoin = 'round';
  for (const line of waterways) {
    const path = new Path2D(line);
    if (!carving) {
      context.lineWidth = 1.45;
      context.strokeStyle = 'rgba(220,222,181,.68)';
      context.stroke(path);
    }
    context.strokeStyle = '#254f62';
    context.lineWidth = width;
    context.stroke(path);
  }
  context.restore();
}

function waves(context: CanvasRenderingContext2D, random: () => number) {
  // Pale, broken burin strokes give the ocean a direction even on a still page.
  context.save();
  context.beginPath();
  context.rect(17, 17, width - 34, height - 34);
  context.clip();
  context.lineWidth = .30;
  for (let k = 0; k < 144; k++) {
    const x = random() * width;
    const z = random() * height;
    const reach = 26 + 67 * random();
    const bend = (random() - .5) * 42;
    const n = 3 + Math.floor(4 * random());
    for (let i = 0; i < n; i++) {
      const t = i * 1.7;
      context.strokeStyle = 'rgba(133,204,202,' + (.08 + .08 * Math.sin(i / n * Math.PI)) + ')';
      context.beginPath();
      context.moveTo(x + i * 2, z + t);
      context.bezierCurveTo(x + reach * .3, z + bend + t, x + reach * .72, z - bend + t, x + reach - t, z + t * .35);
      context.stroke();
    }
  }
  context.restore();
  context.strokeStyle = 'rgba(173, 215, 202, 0.095)';
  context.lineWidth = 0.37;
  for (let row = 0; row < 27; row++) {
    for (let column = 0; column < 48; column++) {
      if (random() < 0.32) continue;
      const x = 20 + column * 20.5 + random() * 9;
      const y = 22 + row * 21 + random() * 9;
      const length = 1 + random() * 5;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + length / 2, y - 1.4, x + length, y);
      context.stroke();
    }
  }

  context.strokeStyle = 'rgba(167, 211, 202, 0.08)';
  context.lineWidth = 0.42;
  for (let x = 47; x < width; x += 49) {
    context.beginPath();
    context.moveTo(x, 16);
    context.quadraticCurveTo(x * 1.042 - 21, height / 2, x, height - 16);
    context.stroke();
  }
  for (let y = 49; y < height; y += 50) {
    context.beginPath();
    context.moveTo(15, y);
    context.quadraticCurveTo(width / 2, y + 9, width - 15, y);
    context.stroke();
  }
}

const icePalette = [[138, 179, 192], [214, 230, 231], [255, 255, 251]];
const columns = 321;
const rows = 193;
export const atlasWidth = width;
export const atlasDepth = height;

function smooth(a: number, b: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function noise(x: number, z: number, seed: number) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const sx = smooth(ix, ix + 1, x);
  const sz = smooth(iz, iz + 1, z);
  const corner = (a: number, b: number) => {
    const mixed = Math.imul(a + seed, 1597334677) ^ Math.imul(b - seed, 3812015801);
    return (Math.imul(mixed ^ (mixed >>> 16), 2246822519) >>> 0) / 4294967296;
  };
  const north = corner(ix, iz) * (1 - sx) + corner(ix + 1, iz) * sx;
  const south = corner(ix, iz + 1) * (1 - sx) + corner(ix + 1, iz + 1) * sx;
  return north * (1 - sz) + south * sz;
}

// Shared by the colour on the chart and by the raised canopy. Boundaries
// are illustrative within the broad forest belts on the printed plates.
export function canopyAt(x: number, z: number) {
  let radius = 2;
  if (x > 443 && x < 480 && z > 351 && z < 426) {
    radius = Math.hypot((x - 463 - (z - 388) * .11) / 18, (z - 390) / 36);
  } else if (x > 462 && x < 514 && z > 118 && z < 144) {
    radius = Math.hypot((x - 490) / 22, (z - 132 - (x - 490) * .24) / 5.9);
  } else if (x > 391 && x < 449 && z > 113 && z < 142) {
    radius = Math.hypot((x - 420) / 24, (z - 129 + (x - 420) * .22) / 7);
  } else if (x > 680 && x < 719 && z > 176 && z < 202) {
    radius = Math.hypot((x - 701) / 15, (z - 186 + (x - 701) * .19) / 6.3);
    radius = Math.min(radius, Math.hypot((x-707)/3.8,(z-178.6)/2.1));
  } else if (x>500 && x<545 && z>252 && z<270) {
    radius = Math.hypot((x-522)/16,(z-261+(x-522)*.18)/3.5);
  } else if (x>484 && x<522 && z>288 && z<306) {
    radius = Math.hypot((x-502)/15,(z-297+(x-502)*.1)/4.3);
  }
  if (radius > 1.22) return 0;
  const boundary = radius + (noise(x * .29,z * .4,88) - .5) * .47;
  return (1 - smooth(.64,1.07,boundary)) * (.58 + noise(x * 1.25, z * 1.14, 29) * .39);
}

function drawMask(context: CanvasRenderingContext2D, paths: readonly Path2D[], lake: Path2D, shore: ReturnType<typeof physicalShore>) {
  for (const [index, path] of paths.entries()) {
    context.fillStyle = 'rgb(' + (index + 1) + ',255,255)';
    context.fill(path);
  }
  context.globalCompositeOperation = 'destination-out';
  context.fill(lake);
  for (const path of shore.basins) context.fill(path);
  context.globalCompositeOperation = 'source-over';
  for (const [i, island] of shore.islands.entries()) {
    context.fillStyle = i < 5 ? 'rgb(2,255,255)' : 'rgb(1,255,255)';
    context.fill(island);
  }
}

function sampleMask(pixels: Uint8ClampedArray, maskWidth: number, maskHeight: number) {
  const land = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = Math.round(column * (maskWidth - 1) / (columns - 1));
      const z = Math.round(row * (maskHeight - 1) / (rows - 1));
      const index = (z * maskWidth + x) * 4;
      if (pixels[index + 3] < 128) continue;
      // A partially covered pixel has premultiplied channels. An eight-bit
      // round trip can give the identity (and ridges) of the next island.
      let full = index;
      if (pixels[index + 3] < 255) {
        for (const offset of [-4, 4, -4 * maskWidth, 4 * maskWidth]) {
          if (pixels[index + offset + 3] === 255) { full = index + offset; break; }
        }
      }
      land[row * columns + column] = Math.max(1, Math.min(landforms.length, pixels[full]));
    }
  }
  return land;
}

function coastalDistances(land: Uint8Array, columns = 321, rows = 193) {
  const distance = Float32Array.from(land, (island) => island ? 10000 : 0);
  // Two raster passes keep the inland rise soft while the shoreline stays sharp.
  for (const reverse of [false, true]) {
    const step = reverse ? -1 : 1;
    for (let z = reverse ? rows - 1 : 0; reverse ? z >= 0 : z < rows; z += step) {
      for (let x = reverse ? columns - 1 : 0; reverse ? x >= 0 : x < columns; x += step) {
        const i = z * columns + x;
        const side = x - step;
        const prior = z - step;
        if (side >= 0 && side < columns) distance[i] = Math.min(distance[i], distance[z * columns + side] + 1);
        if (prior >= 0 && prior < rows) {
          distance[i] = Math.min(distance[i], distance[prior * columns + x] + 1);
          for (const neighbor of [x - 1, x + 1]) {
            if (neighbor >= 0 && neighbor < columns) distance[i] = Math.min(distance[i], distance[prior * columns + neighbor] + Math.SQRT2);
          }
        }
      }
    }
  }
  return distance;
}

function ridgeSignal(x: number, z: number, ranges: readonly (readonly ArtPoint[])[], breadth = 10) {
  let result = 0;
  for (const spine of ranges) {
    for (let i = 1; i < spine.length; i++) {
      const [ax, az] = spine[i - 1];
      const [bx, bz] = spine[i];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const offset = Math.hypot(x - ax - t * dx, z - az - t * dz);
      result = Math.max(result, Math.exp(-((offset / breadth) ** 1.42)));
    }
  }
  return result;
}

function worldHeights(land: Uint8Array) {
  const shore = coastalDistances(land);
  return Array.from(land, (island, i) => {
    if (!island) return -0.32;
    const x = (i % columns) * 3.125;
    const z = Math.floor(i / columns) * 3.125;
    const low = noise(x / 40, z / 34, 7);
    const fault = 1 - Math.abs(noise(x / 15 + low, z / 12, 19) * 2 - 1);
    const crags = noise(x / 5.5, z / 6.5, 31);
    const inland = smooth(0, 8, shore[i]);
    const chain = ridgeSignal(x, z, landforms[island - 1].ranges ?? []);
    let landHeight = .67 + low * 2.85 + 3 * fault * fault * low + .76 * crags + chain * (5.8 + 4.8 * fault);
    // Keep open plains and valley floors between the registered highlands.
    const area = (cx:number,cz:number,w:number,d:number) =>
      1 - smooth(.35,1,Math.hypot((x-cx)/w,(z-cz)/d));
    const floor = Math.max(area(701,198,11,10),area(190,375,19,16),
      area(546,248,14,9),area(319,380,11,7),area(508,104,12,8));
    landHeight *= 1 - floor * .73;
    landHeight += area(715,232,9,6) * (1.1+1.5*crags);
    return 0.28 + inland * landHeight;
  });
}

// Keep the mesh economical. Carve fine branching facets into the painted
// relief on a finer grid, weighted by the broad ridge beneath each texel.
function paintedRelief(elevations: readonly number[]) {
  const shade = document.createElement('canvas');
  const resolution = 2;
  shade.width = width * resolution;
  shade.height = height * resolution;
  const pencil = shade.getContext('2d')!;
  const image = pencil.createImageData(shade.width, shade.height);
  const peaks = new Float32Array(shade.width * shade.height);
  // Small hill groups straddle only one or two world grid cells. Draw their
  // spurs on the denser field shared by the relief painting and the close mesh.
  for (const path of Object.values(hillSpines)) {
    const xs = path.map(p=>p[0]), zs = path.map(p=>p[1]);
    const line = [path];
    const east = Math.ceil((Math.max(...xs)+5)*resolution);
    const south = Math.ceil((Math.max(...zs)+5)*resolution);
    for (let j=Math.floor((Math.min(...zs)-5)*resolution); j<=south; j++) {
      for (let i=Math.floor((Math.min(...xs)-5)*resolution); i<=east; i++) {
        const x=i/resolution, z=j/resolution;
        const ribs = 1 - Math.abs(2*noise(x*.64,z*.58,331)-1);
        const signal = ridgeSignal(x,z + (ribs-.5)*.45,line,1.22);
        const index = j*shade.width+i;
        peaks[index] = Math.max(peaks[index],signal*(1.55+1.35*ribs));
      }
    }
  }
  const palettes = {
    cold: [[80, 132, 120], [149, 167, 154], [232, 243, 239]],
    temperate: [[80, 136, 96], [167, 161, 108], [245, 232, 205]],
    warm: [[148, 153, 99], [195, 149, 91], [247, 224, 180]],
  };
  const spacing = (columns - 1) / shade.width;
  for (let z = 0; z < shade.height; z++) {
    const row = Math.floor(z * spacing);
    const fz = z * spacing - row;
    for (let x = 0; x < shade.width; x++) {
      const col = Math.floor(x * spacing);
      const fx = x * spacing - col;
      const cell = row * columns + col;
      const north = elevations[cell] * (1 - fx) + elevations[cell + 1] * fx;
      const south = elevations[cell + columns] * (1 - fx) + elevations[cell + columns + 1] * fx;
      let coarse = north * (1 - fz) + south * fz;
      // Stonewielder’s Fist plate shows the basin ringed by mountains,
      // with a break for the channel to the west. Keep Thol on low ground.
      if (x > 1197 && x < 1257 && z > 652 && z < 712) {
        const a = (x / resolution - 613.25) / 8.6;
        const b = (z / resolution - 341.4) / 7.45;
        const rim = Math.abs(Math.hypot(a,b) - 1 + .046 * Math.sin(a * 8));
        const opening = a < -.3 ? smooth(.14,.52,Math.abs(b)) : 1;
        const bank = smooth(.07,.41,coarse);
        coarse += 4.5 * (1 - smooth(.04,.4,rim)) * opening * bank * (b < 0 ? 1 : .74);
      }
      const pixel = z * shade.width + x;
      coarse += peaks[pixel] * smooth(.1,.85,coarse);
      if (coarse <= 1) {
        peaks[pixel] = coarse;
        continue;
      }
      const warp = noise(x / 14, z / 14, 39) * 2.2;
      const flank = 1 - Math.abs(2 * noise((.8*x + .6*z) / 11 + warp * .38, (.8*z - .6*x) / 8, 111) - 1);
      const ribs = 1 - Math.abs(2 * noise((.6*x - .8*z) / 5.4, (.6*z + .8*x) / 4.5 + warp * .5, 109) - 1);
      peaks[pixel] = coarse + smooth(.9, 7, coarse) * (2.4 * flank * flank + .88 * ribs - .97);
    }
  }
  for (let z = 0; z < shade.height; z++) {
    for (let x = 0; x < shade.width; x++) {
      const i = z * shade.width + x;
      const e = peaks[i];
      const dx = x && x < shade.width - 1 ? peaks[i + 1] - peaks[i - 1] : 0;
      const dz = z && z < shade.height - 1 ? peaks[i + shade.width] - peaks[i - shade.width] : 0;
      const sun = (.58 * dx + .47 * dz + .69) / Math.sqrt(dx * dx + dz * dz + 1);
      const light = .58 + sun * .69;
      const wx = x / resolution, wz = z / resolution;
      // Palette transitions lie entirely in the ocean. Sampling coarse
      // island ids at an indented shore would leave coloured squares.
      const north = wx < 610 && wz < 249 && (wx < 460 || wz < 184);
      const jacuruku = wx > 404 && wx < 479 && wz >= 350 && wz < 432;
      const cool = (wx > 722 && wz > 285 && wz < 480) || (wx > 815 && wz < 192);
      const palette = wz > 500 || (wx > 815 && wz > 475) ? icePalette : north || jacuruku
        ? palettes.warm : cool ? palettes.cold : palettes.temperate;
      const forest = canopyAt(wx, wz);
      const low = smooth(1.25, 5.8, e);
      const high = smooth(5.7, 10.5, e);
      for (let channel = 0; channel < 3; channel++) {
        const middle = palette[0][channel] * (1 - low) + palette[1][channel] * low;
        const paint = middle * (1 - high) + palette[2][channel] * high;
        const sky = (channel === 2 ? 24 : channel === 1 ? 9 : 0) * Math.max(0, 1 - light);
        const leaves = channel === 0 ? 46 : channel === 1 ? 102 : 72;
        image.data[4 * i + channel] = (paint + (leaves - paint) * forest) * light + sky;
      }
      image.data[4 * i + 3] = 255;
    }
  }
  pencil.putImageData(image, 0, 0);
  return { shade, peaks };
}

function drawContours(context: CanvasRenderingContext2D, heights: readonly number[]) {
  const spacing = 3.125;
  for (const level of [2.3, 4.1, 5.9, 7.7, 9.5]) {
    context.strokeStyle = level > 7 ? 'rgba(64,57,39,.38)' : 'rgba(57,62,39,.27)';
    context.lineWidth = level > 7 ? .35 : .28;
    context.beginPath();
    for (let z = 0; z < rows - 1; z++) {
      for (let x = 0; x < columns - 1; x++) {
        const start = z * columns + x;
        const values = [heights[start], heights[start + 1], heights[start + 1 + columns], heights[start + columns]];
        if (values.every((value) => value < level) || values.every((value) => value >= level)) continue;
        const corners = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
        const crossings = [];
        for (let edge = 0; edge < 4; edge++) {
          const next = (edge + 1) % 4;
          if ((values[edge] >= level) === (values[next] >= level)) continue;
          const t = (level - values[edge]) / (values[next] - values[edge]);
          crossings.push([
            spacing * (corners[edge][0] + t * (corners[next][0] - corners[edge][0])),
            spacing * (corners[edge][1] + t * (corners[next][1] - corners[edge][1])),
          ]);
        }
        for (let i = 0; i + 1 < crossings.length; i += 2) {
          context.moveTo(crossings[i][0], crossings[i][1]);
          context.lineTo(crossings[i + 1][0], crossings[i + 1][1]);
        }
      }
    }
    context.stroke();
  }
}

function frame(context: CanvasRenderingContext2D) {
  context.strokeStyle = 'rgba(212, 191, 145, 0.38)';
  context.lineWidth = 0.65;
  context.strokeRect(12, 12, width - 24, height - 24);
  context.strokeRect(17, 17, width - 34, height - 34);
  context.lineWidth = .48;
  for (let x = 20; x < width - 18; x += 5) {
    const tick = x % 50 === 0 ? 5 : x % 10 === 0 ? 3.1 : 1.5;
    context.beginPath();
    context.moveTo(x, 12); context.lineTo(x, 12 + tick);
    context.moveTo(x, height - 12); context.lineTo(x, height - 12 - tick);
    context.stroke();
  }

  context.save();
  context.translate(907, 431);
  for (let i = 0; i < 96; i++) {
    context.rotate(Math.PI / 48);
    context.beginPath();
    context.moveTo(0, -32);
    context.lineTo(0, i % 6 ? -30 : -26);
    context.stroke();
  }
  for (const radius of [23, 28, 32]) {
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
  }
  for (let rotation = 0; rotation < 8; rotation++) {
    const long = rotation % 2 === 0;
    const radius = long ? 28 : 15;
    context.beginPath();
    context.moveTo(0, -radius);
    context.lineTo(5, 0);
    context.lineTo(0, 4);
    context.closePath();
    context.fillStyle = long ? 'rgba(215, 191, 145, 0.64)' : 'rgba(152, 171, 157, 0.31)';
    context.fill();
    context.beginPath();
    context.moveTo(0, -radius);
    context.lineTo(-5, 0);
    context.lineTo(0, 4);
    context.closePath();
    context.fillStyle = 'rgba(10, 27, 34, 0.6)';
    context.fill();
    context.stroke();
    context.rotate(Math.PI / 4);
  }
  context.fillStyle = 'rgba(224, 202, 156, 0.86)';
  context.font = '10px Georgia, serif';
  context.textAlign = 'center';
  context.fillText('N', 0, -39);
  context.restore();
}

export function createWorldArt() {
  const canvas = document.createElement('canvas');
  const ratio = 3.4;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d')!;
  context.scale(ratio, ratio);
  const random = randomizer(460917);
  const islands = landforms.map(({ coast }) => shoreline(coast, random));
  const lake = new Path2D();
  lakeOutline.forEach(([x, z]) => lake.lineTo(x, z));
  lake.closePath();

  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const maskContext = mask.getContext('2d', { willReadFrequently: true })!;
  maskContext.scale(ratio, ratio);
  const shore = physicalShore();
  drawMask(maskContext, islands, lake, shore);
  const land = sampleMask(maskContext.getImageData(0, 0, mask.width, mask.height).data, mask.width, mask.height);
  const heights = worldHeights(land);

  const ocean = context.createRadialGradient(450, 260, 95, 475, 305, 630);
  ocean.addColorStop(0, '#19465d');
  ocean.addColorStop(.60, '#12374c');
  ocean.addColorStop(1, '#0b2232');
  context.fillStyle = ocean;
  context.fillRect(0, 0, width, height);
  context.lineJoin = 'round';
  waves(context, random);

  const landPaint = document.createElement('canvas');
  landPaint.width = canvas.width;
  landPaint.height = canvas.height;
  const landContext = landPaint.getContext('2d')!;
  landContext.scale(ratio, ratio);
  const { shade, peaks } = paintedRelief(heights);
  landContext.drawImage(shade, 0, 0, width, height);
  drawContours(landContext, heights);
  landContext.globalCompositeOperation = 'destination-in';
  landContext.drawImage(mask, 0, 0, width, height);
  // Paint from the final silhouette, so no line bridges the mouth of a bay.
  context.save();
  for (const [blur, color] of [[10,'#4589b294'], [5.5,'#55c7ceb8'], [2.3,'#6fdac9e6'], [.88,'#f4deb6']] as const) {
    context.shadowBlur = blur * ratio;
    context.shadowColor = color;
    context.drawImage(landPaint, 0, 0, width, height);
  }
  context.restore();
  frame(context);

  const texture = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let offset = 0; offset < texture.data.length; offset += 4) {
    const grain = (random() - 0.5) * 4;
    texture.data[offset] += grain;
    texture.data[offset + 1] += grain;
    texture.data[offset + 2] += grain;
  }
  context.putImageData(texture, 0, 0);
  // The illustration keeps its high-relief shading while the distant mesh stays
  // shallow enough to frame ground-level routes as the camera pitches.
  // Re-sample the original vector ink in site coordinates. Reading the coarse
  // world triangles here would turn a curved bay into two straight edges.
  function cityCoast(origin: ArtPoint, scale: number) {
    const size = 560;
    const raster = document.createElement('canvas');
    raster.width = raster.height = size;
    const ink = raster.getContext('2d')!;
    ink.setTransform(2 / scale, 0, 0, 2 / scale, 160 - 2 * origin[0] / scale, 190 - 2 * origin[1] / scale);
    drawMask(ink, islands, lake, shore);
    ink.globalCompositeOperation = 'destination-out';
    drawRivers(ink, true);
    const bitmap = ink.getImageData(0, 0, size, size).data;
    const dry = new Uint8Array(size * size);
    for (let i = 0; i < dry.length; i++) dry[i] = Number(bitmap[4 * i + 3] >= 128);
    const inland = coastalDistances(dry, size, size);
    const offshore = coastalDistances(dry.map(value => 1 - value), size, size);
    return { columns: size, rows: size, heights: Array.from(inland, (d, i) => (d - offshore[i]) * .5) };
  }
  const channels = waterways.map((d) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    const steps = Math.ceil(length * 2);
    return Array.from({ length: steps + 1 }, (_, i) => path.getPointAtLength(i / steps * length));
  });
  // Reproduce the same inked ridge crests in three dimensions. Rasterise the
  // vector shore on the finer lattice, including channels narrower than one
  // overview triangle. This applies across the chart, even between named sites.
  function hillside(left: number, top: number, step: number, count: number) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = count;
    const ctx = tile.getContext('2d', { willReadFrequently: true })!;
    ctx.setTransform(1 / step, 0, 0, 1 / step, .5 - left / step, .5 - top / step);
    drawMask(ctx, islands, lake, shore);
    ctx.globalCompositeOperation = 'destination-out';
    // Retain two wet samples across a channel even at an oblique crossing.
    drawRivers(ctx, true, Math.max(.68, step * 2.65));
    const rgba = ctx.getImageData(0, 0, count, count).data;
    const dry = new Uint8Array(count * count);
    for (let i = 0; i < dry.length; i++) dry[i] = Number(rgba[i * 4 + 3] >= 128);
    const onshore = coastalDistances(dry, count, count);
    const offshore = coastalDistances(dry.map(value => 1 - value), count, count);
    // Subpixel coverage retains a sloping bank instead of a staircase.
    const bank = new Float32Array(dry.length);
    for (let n = 0; n < dry.length; n++) bank[n] = onshore[n] - offshore[n] - 2 * dry[n] + .5 + rgba[n*4+3]/255;
    return (i: number, j: number) => {
      const at = j * count + i;
      const smoothBank = i && j && i < count - 1 && j < count - 1
        ? .5 * bank[at] + .125 * (bank[at-1] + bank[at+1] + bank[at-count] + bank[at+count]) : bank[at];
      const distance = smoothBank * step;
      if (distance <= 0) return -Math.min(2.9, -distance * (.35 + .53 * smooth(0,2,-distance)));
      const x = left + i * step, z = top + j * step;
      const px = Math.min(shade.width - 2, Math.max(0, 2 * x));
      const pz = Math.min(shade.height - 2, Math.max(0, 2 * z));
      const a = Math.floor(pz) * shade.width + Math.floor(px);
      const fx = px % 1, fz = pz % 1;
      const ridge = (peaks[a] * (1 - fx) + peaks[a + 1] * fx) * (1 - fz)
        + (peaks[a + shade.width] * (1 - fx) + peaks[a + shade.width + 1] * fx) * fz;
      const fluting = 1 - Math.abs(2 * noise(x * .78, z * .86, 144) - 1);
      const etched = .16 + Math.max(0, ridge) * .55 + (fluting - .5) * (.12 + .46 * smooth(2,8,ridge));
      const rise = .25 * distance;
      return rise + (Math.max(.16, etched) - rise) * smooth(.35, 2.2 + etched * .95, distance);
    };
  }
  return { canvas, channels, cityCoast, hillside, grid: { columns, rows, heights: heights.map((height) => height > 0 ? height * .50 : height) } };
}
