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
  {points:[[509,248],[513,243],[517,239]],width:2.65,height:4.2},
  {points:[[502,254],[496,253],[492,256]],width:2.2,height:3.6},
  {points:[[526,255],[528,251],[528,246]],width:2.2,height:4.1},
  {points:[[539,264],[543,262],[548,262],[553,265]],width:2.65,height:4.3},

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
  {points:[[140,344],[135,348],[130,350],[128,354],[125,355]],width:3.4,height:5.2},
  {points:[[136,351],[132,353],[134,358]],width:1.9,height:3.4},
  {points:[[149,333],[145,328],[144,321],[142,317]],width:2.65,height:4.4},
  {points:[[143,359],[138,364],[139,370],[136,373]],width:3.1,height:4.5},
  {points:[[168,367],[171,373],[178,378]],width:3.2,height:4.8},
  {points:[[98,336],[102,332],[101,328]],width:2.55,height:3.9},
  {points:[[203,410],[200,416],[194,418],[191,422]],width:2.6,height:3.7},
  {points:[[126,385],[130,382],[134,383]],width:2.4,height:3.1},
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
  {points:[[305,365],[307,360],[311,357]],width:2.3,height:3.2},
  {points:[[284,400],[280,396],[279,391]],width:2.45,height:3.5},
  {points:[[326,423],[322,428],[323,436]],width:2.9,height:4.6},

  // Jacuruku. Canyon Lands cross into the main Gangrek divide. Himatan
  // follows the eastern catchment around the plate's branching rivers.
  {points:[[441,356],[439,364],[440,372],[442,381],[443,392],[444,402],[444,412],[449,422]],width:4.5,height:8.8},
  {points:[[417,378],[424,380],[432,382],[441,382]],width:2.5,height:4.3},
  {points:[[440,399],[435,402],[427,408]],width:2.6,height:4.6},
  {points:[[444,413],[440,420],[434,421]],width:3,height:4.2},
  {points:[[444,378],[449,380],[453,385]],width:2.6,height:3.2},
  {points:[[446,403],[454,400],[463,404]],width:3.2,height:3.6},
  {points:[[439,368],[435,368],[431,371],[426,370]],width:2.7,height:3.75},
  {points:[[440,376],[445,374],[450,376],[454,374]],width:2.4,height:4.9},
  {points:[[441,387],[435,388],[431,393],[428,394]],width:2.15,height:4.5},
  {points:[[443,392],[447,394],[450,393]],width:2.15,height:5.1},
  {points:[[444,406],[447,410],[455,410],[458,414]],width:2.35,height:4.4},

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
  {points:[[548,368],[550,375],[554,380]],width:2.15,height:3.3},
  {points:[[568,388],[563,387],[561,384]],width:2.2,height:4.0},
  {points:[[579,408],[583,403],[591,399]],width:3.05,height:4.55},
  {points:[[550,426],[545,420],[538,419]],width:2.9,height:4.4},
  {points:[[580,420],[581,414],[587,411],[590,405]],width:3.15,height:5.7},
  {points:[[591,418],[594,424],[592,429],[595,434]],width:3.7,height:5.1},
  {points:[[604,414],[607,419],[616,424],[618,430]],width:3.8,height:5.55},
  {points:[[611,413],[613,408],[617,406],[622,406]],width:3.1,height:4.9},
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
  {points:[[754,310],[758,313],[757,319]],width:2.45,height:4.7},
  {points:[[760,307],[760,302],[755,300]],width:2.7,height:4.6},
  {points:[[783,306],[787,310],[786,317]],width:2.4,height:4.1},
  {points:[[745,335],[750,338],[751,343]],width:2.3,height:4.35},
  {points:[[746,339],[742,344],[741,351]],width:2.8,height:4.0},
  {points:[[780,353],[778,350],[774,349]],width:2.55,height:3.7},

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

const fennForest: readonly Belt[] = [[507,263.4,6.8,2.8,.12],[515,264.5,7.6,3.55,-.1],
  [524,262,8.4,3.5,-.24],[531.5,258.8,4.8,2.7,-.19],[541.9,250.65,4.5,2.1,-.12],
  [543.8,251.6,3.4,2.1,.12],[543.3,267.1,2.6,4.7,-.35]];
const forestHorn: readonly Belt[] = [[489,296,6.7,6.0,.24],[495,300.3,8.9,8.15,.28],
  [504,298.4,10.2,8.6,-.23],[514.3,296.6,8.8,6.25,-.18],[521.1,294.6,4.3,3.2,-.2]];
const himatan: readonly Belt[] = [[446,359,5.6,9.3,.4],[451,369.3,9.25,12.5,.25],
  [457.4,381.1,12.45,11.8,-.25],[465,392,14.75,12.9,-.2],[462.2,405.8,13.9,12.5,.09],
  [455.2,420.5,10.2,10.3,-.24],[450.2,414.2,6.45,8.6,-.24]];
const assailWoods: readonly Belt[] = [[788.4,349,7.4,3.15,-.13],[793.2,346.5,5.7,3.35,-.18],
  [793.8,352,5.8,2.85,.15],[784.5,362.1,10,2.45,-.17],[778.1,362.55,4.55,2.9,.25]];
const stratemWoods: readonly Belt[] = [[541.8,444.8,7.0,5,-.07],[546,450,13.7,6.6,-.11],
  [551.3,460,11.6,7.55,.16],[560.4,468,12.9,5.75,.05],[572.1,460,7.45,4.85,-.14],
  [621.5,448.5,5.65,5.1,.21],[628.6,455,8.9,4.25,.25]];
const westernWoods: readonly Belt[] = [[92,336.6,6.5,2.8,-.31],[110.3,336.5,11.1,5.8,-.22],
  [120.3,346,10.4,4.2,-.29],[137,346.5,6.1,4.35,.16],[136.2,354.2,4.7,7.2,.43]];
const southernGenabackisWoods: readonly Belt[] = [[694,253,7.5,3.9,.24],[700,257,4.2,3.7,.11],
  [745.3,265,7,2.2,-.14],[740.1,266.6,3.55,1.95,-.2]];

export function surveyedCanopy(x: number,z: number) {
  let shape: readonly Belt[];
  if (x>475 && x<560 && z>241 && z<313) shape = z<278 ? fennForest : forestHorn;
  else if (x>438 && x<486 && z>346 && z<436) shape = himatan;
  else if (x>764 && x<804 && z>342 && z<370) shape = assailWoods;
  else if (x>520 && x<638 && z>436 && z<482) shape = stratemWoods;
  else if (x>83 && x<149 && z>327 && z<367) shape = westernWoods;
  else if (x>679 && x<757 && z>247 && z<270) shape = southernGenabackisWoods;
  else return 0;
  const radius = beltDistance(x,z,shape);
  if (radius>1.22) return 0;
  const stands = noise(.37*x,.42*z,133);
  const edge = noise(x*.73,z*.64,181);
  const clearing = smooth(.19,.66,noise(x*.71,z*.83,67));
  const boundary = radius + (stands-.5)*.39 + (edge-.5)*.28;
  return (1-smooth(.66,1.13,boundary)) * (.75+.25*stands) * (.67+.33*clearing);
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
  [421.4,395.5,20.2,17.5,-.19],[425,411,16,12,.15],[373,151,25,22],[399,147,32,16,-.18],
  [760.2,345,6.5,8.75,-.2],[757.5,352.5,7.15,5.5,.34],[732.8,325.5,7.35,10.1,0]];
const frostBelts: readonly Belt[] = [[132,313,21,6.9,-.19],[154,306,12,8.5,-.38],
  [513,244.3,18,8.2,-.17],[569,429,23,9.1,-.15],[601,429,31,8,-.08]];
// Broad washes suggest wetter foothills and bottoms. Forest coverage is
// traced separately, so open floodplains remain open at ground level.
const wetBelts: readonly Belt[] = [[99,362,23,13,-.54],[130,372,29,8,.16],[127,432,28,9,-.12],
  [282,418,22,12,-.25],[512,278,30,5,-.05],[551,277,21,10,.04],
  [464,397,17,26,.04],[598,393,29,9,.07],[759,316,22,8.6,.08]];
const coldColor = [179,194,186];
const dryColor = [193,162,104];
const wetColor = [103,142,104];

export function regionalGround(x: number,z: number,detail: number) {
  const dry = 1-smooth(.4,1.14,beltDistance(x,z,dryBelts)+(detail-.49)*.24);
  const frost = 1-smooth(.43,1.14,beltDistance(x,z,frostBelts)+(detail-.49)*.21);
  const wet = 1-smooth(.28,1.16,beltDistance(x,z,wetBelts)+(detail-.49)*.33);
  return { dry, frost, wet, dryColor, coldColor, wetColor };
}
