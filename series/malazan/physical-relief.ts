import { chartRelief, type Crest } from '../../engine/terrain/chart-relief.ts';
import { worldWaterNoise as noise } from './water-world-controls.ts';

// Ridge axes in the atlas coordinate system. Parallel crests frame the
// printed valleys. Lower and shorter crests on their flanks are illustrative.
const crests: Crest[] = [
  // Perish, Nemil and the western approaches to the Jhag Odhan.
  {points:[[207,138],[222,148],[233,163],[249,179]],width:6.6,height:7.4},
  {points:[[218,160],[225,173],[222,185]],width:4.4,height:3.7},
  {points:[[267,209],[278,208],[291,202],[303,201],[315,208]],width:5.8,height:6.7},
  {points:[[301,201],[311,210],[312,218]],width:4,height:4.8},
  {points:[[315,151],[332,156],[348,156],[367,161],[381,154],[397,150]],width:6.1,height:5.8},
  {points:[[350,176],[358,177],[368,172]],width:3.2,height:2.6},
  {points:[[278,131],[292,116],[308,108],[316,115]],width:6,height:3.5},

  // Quon Tali. Fenn forms a north-facing arc, with a separate ridge
  // east of Ero Lake and above the channels to the Bloor Sea.
  {points:[[496,257],[503,261],[510,261],[518,259],[525,255],[532,254]],width:3.7,height:7.3},
  {points:[[499,247],[503,252],[506,257]],width:2.5,height:4.1},
  {points:[[517,258],[521,252],[523,245]],width:3.2,height:4.5},
  {points:[[537,258],[537,263],[539,267],[543,270],[550,273]],width:2.75,height:5.45},
  {points:[[544,270],[547,268],[552,269]],width:1.7,height:2.6},
  {points:[[495,298],[500,297],[507,300]],width:3.4,height:1.8},
  // Mainland Fenn to Old Falair, and the low divides on the larger islands.
  {points:[[500,248],[504,237],[503,230],[501,224]],width:2.95,height:4.5},
  {points:[[528.5,206],[533,208.4],[539,206.3],[545,207.6]],width:2.8,height:4.5},
  {points:[[552,230],[558,229],[565,232]],width:1.95,height:3.1},

  // Northwestern Lether and the horseshoe around the Bluerose Sea.
  {points:[[85,333],[89,330],[94,329.9],[101,331],[108,328]],width:3.7,height:5.3},
  {points:[[96,342],[106,338],[119,336],[127,338]],width:5.5,height:4.3},
  {points:[[132,338],[139,341],[143,347],[141,357],[146,365],[155,371]],width:5.4,height:8.6},
  {points:[[137,341],[144,335],[151,331],[158,320],[160,309]],width:4.1,height:6.2},
  {points:[[153,370],[160,372],[168,367],[173,358],[178,352]],width:4.1,height:7.25},
  {points:[[171,366],[180,367],[184,363],[189,363]],width:3.3,height:3.2},
  {points:[[94,425],[109,423],[120,423],[135,424],[144,418]],width:3.1,height:5.3},
  {points:[[137,392],[141,398],[145,406],[153,408]],width:3,height:4.2},
  {points:[[172,397],[181,396],[189,402],[201,408],[213,415],[221,413]],width:4.4,height:5.9},
  {points:[[179,447],[185,437],[198,431],[207,428],[213,420]],width:3.9,height:5.2},
  {points:[[210,403],[220,402],[228,392],[235,387]],width:3.7,height:3.4},
  // North of Estobanse is the Ses range. The next two walls leave
  // Estobanse, the East Elan Plain and the Valley of Blessed Gift open.
  {points:[[288,369],[299,373],[310,373.6],[318,374],[324,377]],width:3.1,height:7.4},
  {points:[[292,363],[307,365],[320,370],[331,374]],width:3.6,height:5.1},
  {points:[[289,375],[301,378],[311,383.8],[321,386],[330,387]],width:2.45,height:6.2},
  {points:[[302,391],[311,391.1],[319,392],[328,391.8]],width:1.5,height:3.8},
  {points:[[275,400],[287,398],[301,399],[313,400],[323,401],[335,405]],width:3.6,height:7.3},
  {points:[[294,413],[309,408],[316,409],[325,417],[332,435],[334,446]],width:4.8,height:7.8},
  {points:[[310,413],[315,418],[318,429]],width:3.2,height:4.4},
  {points:[[250,372],[266,373],[277,375],[287,369]],width:4.25,height:3.7},
  {points:[[250,421],[264,415],[274,410],[287,405]],width:4.6,height:4.9},

  // Jacuruku. Canyon Lands cross into the main Gangrek divide. Himatan
  // follows the eastern catchment around the plate's branching rivers.
  {points:[[441,356],[439,364],[440,372],[442,381],[443,392],[444,402],[444,412],[449,422]],width:4.5,height:8.8},
  {points:[[417,378],[424,380],[432,382],[441,382]],width:2.5,height:4.3},
  {points:[[440,399],[435,402],[427,408]],width:2.6,height:4.6},
  {points:[[444,413],[440,420],[434,421]],width:3,height:4.2},
  {points:[[444,378],[449,380],[453,385]],width:2.6,height:3.2},
  {points:[[446,403],[454,400],[463,404]],width:3.2,height:3.6},

  // Stonewielder. Low islands and channels separate the two northern
  // ridges. The Iceback flank faces the southern tundra and Stratem.
  {points:[[535,382],[543,373],[550,365],[557,361],[565,355],[573,348]],width:2.4,height:5.1},
  {points:[[555,395],[565,391],[574,385],[583,382]],width:3.2,height:4.6},
  {points:[[605,333],[612,332],[619,334],[622,339],[620,345],[616,348]],width:2.25,height:6.65},
  {points:[[606,345],[610,348],[618,349],[622,345]],width:2.05,height:5.4},
  {points:[[601,355],[606,355],[610,358],[617,356]],width:2.65,height:4.2},
  {points:[[566,385],[572,389],[574,395],[585,398]],width:2.9,height:5.9},
  {points:[[540,429],[551,425],[565,422],[577,421],[589,417],[600,414],[613,412],[627,415]],width:4.8,height:8.5},
  {points:[[567,425],[558,436],[551,445],[550,456]],width:5.4,height:6.5},
  // Stratem's southern interior is largely schematic.
  {points:[[556,455],[562,449],[576,451],[583,454]],width:5.9,height:4.1},
  {points:[[622,439],[627,445],[634,448]],width:3.8,height:3.4},

  // Assail. Three separate ridge lines are visible around the northern
  // plains and Black Sea. The Bael interior is lower and illustrative.
  {points:[[747,316],[752,309],[760,306],[766,307],[769,308]],width:3.4,height:9.05},
  {points:[[756,307],[761,302],[766,301]],width:2.9,height:5.7},
  {points:[[778,312],[783,306],[788,302],[792,303]],width:2.6,height:6.1},
  {points:[[743,322],[744,330],[747,339],[749,347]],width:3.55,height:6.9},
  {points:[[744,370],[750,374],[758,373],[763,370]],width:3.35,height:6.6},
  {points:[[779,352],[787,350],[792,347]],width:2.7,height:4.5},
  {points:[[770,358],[776,357],[784,358],[792,354]],width:2.6,height:5.2},
  {points:[[749,421],[758,420],[770,428],[774,442],[781,454]],width:6,height:4.2},
  {points:[[769,429],[777,428],[787,431]],width:3.5,height:3.4},
  {points:[[761,441],[764,449],[759,455]],width:3.2,height:2.9},

  // Genostel is weakly charted. Narrow, parallel island divides
  // follow the long bays on the manuscript and later reconstruction.
  {points:[[833,142],[836,126],[847,114],[851,99],[854,83],[860,65]],width:4.1,height:4.7},
  {points:[[853,132],[861,123],[871,108],[877,94],[886,81],[894,66]],width:3.65,height:3.9},
  {points:[[875,161],[880,153],[887,145],[893,136]],width:3.2,height:3.5},

  // The north face of the polar land is charted schematically.
  {points:[[802,555],[810,544],[823,530],[830,510]],width:7.3,height:4.6},
  {points:[[846,536],[859,538],[873,529],[887,533],[903,536]],width:9.4,height:4.3},
  {points:[[178,564],[195,555],[213,549],[225,558],[241,550]],width:9.2,height:3.55},
  {points:[[548,575],[563,563],[577,566],[588,560]],width:9.4,height:2.7},
];

export const surveyedCrests = chartRelief(crests);

type Belt = readonly [x: number, z: number, width: number, depth: number, slope?: number];

function smooth(from: number, to: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function ellipticalDistance(x: number,z: number,[east,south,width,depth,slope = 0]: Belt) {
  const dx = x-east, dz = z-south-slope*dx;
  return Math.abs(dx)>width*1.28 || Math.abs(dz)>depth*1.28 ? 2 : Math.hypot(dx/width,dz/depth);
}

function beltDistance(x: number,z: number,belts: readonly Belt[]) {
  let distance = 2;
  for (const belt of belts) distance = Math.min(distance,ellipticalDistance(x,z,belt));
  return distance;
}

const fennForest: readonly Belt[] = [[511,264.6,8,2.7,-.11],[521.5,262.6,7.6,3.5,-.21],
  [529.4,259.8,4.7,2.4,-.24],[542.6,248.4,4.4,2.3,-.12],[543.3,266.7,2.6,5.1,-.35]];
const forestHorn: readonly Belt[] = [[492,298.8,7.3,7.3],[503,298.3,10.5,7.4,-.12],
  [514,296.7,7,5.15,-.22],[518.7,295.3,4.6,2.75,-.35]];
const himatan: readonly Belt[] = [[451,365.4,7.2,12,.12],[456,378.5,12.5,12.4,.08],
  [464.5,391.2,14.5,13.3,-.2],[459,407,12.6,13.5,-.2],[452,417.2,11,10,-.15]];
const assailWoods: readonly Belt[] = [[785,351,10,4.2,-.1],[789,355.7,6.8,3.4,-.06],
  [782.5,363.5,10.6,3.1,.12],[777.3,360,4.1,3.2,-.1]];
const stratemWoods: readonly Belt[] = [[546,450,14,8,-.11],[552.8,461,12.5,8.1,.11],
  [562,469,9.2,4.6,-.06],[628.6,455,5.9,4.25,.25]];
const westernWoods: readonly Belt[] = [[112,336.5,13,6.1,-.26],[125,343,9,4.9,-.1],
  [141,349,3.1,8.75,.4]];
const southernGenabackisWoods: readonly Belt[] = [[694,253,7.5,3.9,.24],[700,257,4.2,3.7,.11],
  [745.3,265,7,2.2,-.14]];

export function surveyedCanopy(x: number,z: number) {
  let shape: readonly Belt[];
  if (x>476 && x<551 && z>242 && z<311) shape = z<278 ? fennForest : forestHorn;
  else if (x>440 && x<488 && z>351 && z<433) shape = himatan;
  else if (x>764 && x<804 && z>342 && z<370) shape = assailWoods;
  else if (x>520 && x<638 && z>436 && z<482) shape = stratemWoods;
  else if (x>94 && x<148 && z>325 && z<362) shape = westernWoods;
  else if (x>679 && x<757 && z>247 && z<270) shape = southernGenabackisWoods;
  else return 0;
  const radius = beltDistance(x,z,shape);
  if (radius>1.22) return 0;
  const stands = noise(.47*x,.52*z,133);
  const clearing = smooth(.17,.48,noise(x*.97,z*.88,67));
  return (1-smooth(.57,1.13,radius+(stands-.48)*.47))*(.57+.31*stands)*(.72+.28*clearing);
}

const floors: readonly Belt[] = [
  [510,285,24,7,.03],[546,248,14,9],[519,272,17,3.5],
  [118,361,18,9],[168,376,8,8],[190,375,17,13],[238,393,20,16],
  [319,379.6,12,2.35,.18],[296,387.4,13,4.4,.19],[320,396,9,2.35,.08],
  [424.6,395,9.9,13.5],[742,310,9,5],[776,296,11,4.5],
  [758,338,6,13,-.07],[756,393,9,9],[775,444,20,15],
];

export function surveyedLowland(x: number,z: number) {
  return 1-smooth(.33,1,beltDistance(x,z,floors));
}

// The published Kolanse sheet shows only the direction of the Glass Desert.
// Color the broad central rain shadow without drawing a boundary around it.
const dryBelts: readonly Belt[] = [[246,383,23,10,.3],[247,398,24,12,-.16],[263,401,14,17,.18],
  [422,399,18,16,-.15],[426,411,16,11,.15],[373,151,25,22],[399,147,32,16,-.18]];
const frostBelts: readonly Belt[] = [[132,313,21,6.9,-.19],[154,306,12,8.5,-.38],
  [512,245,18,7.23,-.18],[569,429,23,9.1,-.15],[601,429,31,8,-.08]];
const coldColor = [156,179,172];
const dryColor = [189,154,104];

export function regionalGround(x: number,z: number,detail: number) {
  const dry = 1-smooth(.4,1.14,beltDistance(x,z,dryBelts)+(detail-.49)*.24);
  const frost = 1-smooth(.43,1.14,beltDistance(x,z,frostBelts)+(detail-.49)*.21);
  return { dry, frost, dryColor, coldColor };
}
