import type { Geography, Point } from '../../engine/series/atlas-types.ts';

// A deliberately separate, public gazetteer. Never import story panels or unscreened
// wiki text here. Only physical place names and enduring relationships belong here.
// Coordinates are east/south in the 1000 × 600 illustration, not travel distances.
const world = 'https://atlasoficeandfireblog.wordpress.com/2025/11/09/malazan-maps-of-the-fallen-redux-01-the-world/';
const plates = 'https://www.malazanmaps.com/map/';
const genabackis = plates + 'genabackis-the-malazan-campaign/';
const northwest='House of Chains · Opening map 2 · Northwestern Genabackis';
const south = plates + 'south-genabackis-and-environs/';
const quon = plates + 'central-malazan-empire-quon-tali/';
const central = plates + 'central-malazan-empire/';
const seven = plates + 'seven-cities-deadhouse-gates/';
const lether = plates + 'the-empire-of-lether/';
const fist = plates + 'the-lands-of-fist/';
const jacuruku = plates + 'the-isle-of-jacuruku/';
const assail = plates + 'assail-and-environs/';

function place(kind: Geography['kind'], id: string, name: string, at: Point, note: string,
  source = world, approximate = true): Geography {
  return { id, name, kind, at, note, source, approximate };
}

export const geography: readonly Geography[] = [
  // The printed sheets support areas but no fixed borders for these landscapes.
  { ...place('region','rhivi-plain','Rhivi Plain',[701,198],
    'Open country north of Pale, between the western heights and the river.', genabackis), radius: 8 },
  { ...place('region','blackdog-forest','Blackdog Forest',[702,186],
    'Woodland east of Nathilog, north of the Rhivi Plain and south of Mott.', genabackis), radius: 7 },
  { ...place('region','gadrobi-hills','Gadrobi Hills',[715,232],
    'Low hills east of Darujhistan, near the southeastern shore of Lake Azur.', genabackis), radius: 5 },
  { ...place('region','wickan-plains','Wickan Plains',[546,248],
    'Plains of northeastern Quon Tali, north of Unta and northwest of Gris.', quon), radius: 8 },
  { ...place('region','awldan','Awl’dan',[190,375],
    'Broad inland country east of the Bluerose highlands and southeast of Drene.', lether), radius: 15 },
  { ...place('region','estobanse','Estobanse',[319,380],
    'An inland valley northwest of Kolanse City, between two mountain belts.', lether), radius: 9 },
  place('channel','kokakal-sea','Kokakal Sea',[450,92],
    'A northern inlet west of Y’Ghatan, opening into the ocean.', seven),
  place('city','bluerose-city','Bluerose',[152,352],
    'A town on the western bank of the Bluerose Sea, facing the island.', lether),
  place('city','trate','Trate',[100.4,325.9],
    'At Trate Inlet on Katter Bight, northeast of Dresh.', lether),
  // Broad labels follow the world sketch and the printed regional maps. The
  // western peninsula and the eastern part of Seven Cities share one landmass.
  place('continent', 'seven-cities', 'Seven Cities', [483, 110],
    'The name belongs to the eastern part of the great northern landmass. The Jhag Odhan stretches away to the west.', seven),
  place('continent', 'genabackis', 'Genabackis', [725, 151],
    'A long continent between Seeker’s Deep and the Rust Ocean. Lake Azur lies in its southern half.'),
  place('continent', 'quon-tali', 'Quon Tali', [525, 259],
    'A small continent south of Falar. The city of the same name stands on its western coast.', central),
  place('continent', 'lether', 'Lether', [209, 392],
    'The western river country and the eastern shores of Kolanse lie on opposite sides of a broad desert.'),
  place('continent', 'korel', 'Korel', [582, 389],
    'The Lands of Fist occupy the north of this landmass. Stratem lies south of the Aurgatt Range.'),
  place('continent', 'jacuruku', 'Jacuruku', [442, 392],
    'An island continent southwest of Quon Tali. The Gangrek Range divides its dry west from the forested east.', jacuruku),
  place('continent', 'assail', 'Assail', [762, 337],
    'A long landmass south of Genabackis and east of the Bloodmare Ocean. Bael forms the southern peninsula.'),

  // Each body of water gets one label, including those with two common names.
  place('sea', 'seekers-deep', 'Seeker’s Deep', [621, 161],
    'Also called the Meningalle Ocean. It separates Seven Cities from western Genabackis.'),
  place('sea', 'reachers-ocean', 'Reacher’s Ocean', [628, 285],
    'Open water east of Quon Tali, reaching toward southern Genabackis and northern Assail.'),
  place('sea', 'horn-ocean', 'Horn Ocean', [388, 286],
    'The broad ocean west of Quon Tali and south of the western shore of Seven Cities.'),
  place('sea', 'white-spires-ocean', 'White Spires Ocean', [432, 482],
    'The ocean between Lether and Stratem, south of Jacuruku.'),
  place('sea', 'bloodmare-ocean', 'Bloodmare Ocean', [690, 401],
    'The channel of open ocean between Korel and Assail.'),
  place('sea', 'domain-ocean', 'Domain Ocean', [906, 354],
    'The water east of Assail continues across the edge of the chart to western Lether.'),
  place('sea', 'rust-ocean', 'Rust Ocean', [831, 240],
    'The waters off the east coast of Genabackis extend to the Genostel archipelago.'),
  place('sea', 'hudd-sea', 'Hudd Sea', [699, 69],
    'The sea off the northern tundra of Genabackis.', genabackis),
  place('sea', 'rivan-sea', 'Rivan Sea', [806, 280],
    'The passage between southern Genabackis and northern Assail.'),
  place('sea', 'dryjna-ocean', 'Dryjna Ocean', [415, 54],
    'The ocean along the northern edge of Seven Cities.', seven),
  place('sea', 'ilbain-ocean', 'Ilbain Ocean', [147, 119],
    'The ocean northwest of the western peninsula of the northern mainland.'),
  place('sea', 'sea-of-storms', 'Sea of Storms', [506, 343],
    'Waters south of Quon Tali and Malaz Island, toward the Lands of Fist.', central),
  place('lake', 'lake-azur', 'Lake Azur', [701, 225],
    'An inland lake south of Pale. Darujhistan stands on the southeastern shore.', genabackis, false),

  place('region', 'perish', 'Perish', [230, 165], 'The western peninsula across the Catal Sea from Nemil.'),
  place('region', 'nemil', 'Nemil', [315, 131], 'The northern mainland east of Perish and west of the Jhag Odhan.'),
  place('region', 'shal-morzinn', 'Shal-Morzinn', [280, 223], 'The southwestern reaches of the northern mainland, south of Perish.'),
  place('region', 'jhag-odhan', 'Jhag Odhan', [413, 147], 'A broad expanse of dry plains west of Seven Cities.', seven),
  { ...place('region', 'raraku', 'Raraku', [508, 104],
      'A broad region west of Karashimesh, northeast of Mersin. Its boundaries are approximate.', seven), radius: 13 },
  place('region', 'falar', 'Falar', [540, 208], 'A peninsula and island chain between Quon Tali and Seven Cities.', central),
  place('region', 'itko-kan', 'Itko Kan', [530, 293], 'The southern coastal region of Quon Tali, east of the Dal Hon Plains.', quon),
  place('region', 'fist', 'Lands of Fist', [589, 365], 'A group of islands and adjoining mainland north of the Aurgatt Range.', fist),
  place('region', 'stratem', 'Stratem', [585, 449], 'The southern part of Korel, with the Sea of Chimes set deep into its coast.'),
  place('region', 'bael', 'Bael', [772, 440], 'The southern peninsula of Assail, below the Black Stone Mountains.'),
  place('island', 'genostel', 'Genostel', [847, 113], 'The largest island of the archipelago east of Genabackis.'),
  place('island', 'umryg', 'Umryg', [885, 148], 'A smaller island southeast of Genostel.'),
  place('island', 'drift-avalii', 'Drift Avalii', [462, 321], 'An island southwest of Quon Tali. Its position is loosely charted.'),

  // Quon Tali and its islands. Omnibus OPS/rmap9.jpg and OPS/rmap11.jpg.
  // One point serves each island city, so a second island pin cannot cover it.
  place('city', 'malaz-city', 'Malaz City', [543, 321], 'A harbour on Malaz Island, off the southern coast of Quon Tali.', quon),
  place('city', 'unta', 'Unta', [562, 266], 'A harbour on the eastern shore of Quon Tali.', quon),
  place('city', 'quon-tali-city', 'Quon Tali City', [495, 271], 'The city on the western coast of Quon Tali, west of Li Heng.', quon),
  place('city', 'li-heng', 'Li Heng', [519, 278], 'An inland city on the Idryn River, just north of the Dal Hon Plains.', quon),
  place('city', 'cawn', 'Cawn', [538.8, 273.3], 'East of Li Heng, where the Idryn River reaches the Bay of Nap.', quon),
  place('city', 'kartool', 'Kartool City', [580, 285], 'The port on Kartool Island, east of mainland Quon Tali.', quon),
  place('city', 'gris', 'Gris', [561, 255], 'A coastal city north of Unta where the Falari and Bloor seas meet.', quon),

  // Gardens of the Moon, OEBPS/Images/Gardens_of_the_Moon_02.jpg.
  // The three registered positions match registration/controls.json. The
  // corridor and lake fits diverge at distance, so other pins stay approximate.
  place('city', 'genabaris', 'Genabaris', [694, 174], 'A port on the western shore of Genabackis, north of Pale.', genabackis, false),
  place('lake','malyn-sea','Malyn Sea',[706,162.5],'An inland basin north of the Grinning Face Range and below the Malyn highlands. The shore is schematic.',genabackis),
  place('city','malyntaeas','Malyntaeas',[702,166.5],'On the southwest side of the Malyn Sea, west of Rock Bay. The city mark identifies the shore, not a street plan.',genabackis),
  place('city','tanys','Tanys',[713.65,162.3],'A port on the eastern shore of the Malyn Sea, south of Orbis. The harbour is schematic.',northwest),
  place('city','malybridge','Malybridge',[727.15,158.85],'West of Ninsano Moat, on the river that runs south through the woods to Marktown.',northwest),
  place('city','ninsano-moat','Ninsano Moat',[738.05,158.25],'At the crossing of the Maly River, upstream of its junction with the Culvern.',northwest),
  place('city','culvern','Culvern',[747.95,154.1],'The crossing downstream from Silver Lake. The settlement and the ferry share an area on this map.',northwest),
  place('lake','silver-lake','Silver Lake',[748.75,149.15],'Below the eastern end of the Laederon Plateau, at the head of the Culvern. The label identifies the lake and its shores.',northwest),
  place('lake','owndos-sea','Owndos Sea',[737.3,182.5],'South of the three rivers, enclosed on its southern side by the Owndos Range.',northwest),
  place('city', 'pale', 'Pale', [700, 211], 'An inland city north of Lake Azur and the Tahlyn Mountains.', genabackis, false),
  place('city', 'darujhistan', 'Darujhistan', [708, 232], 'The city on the southeastern shore of Lake Azur, below the Gadrobi Hills.', genabackis, false),
  place('city', 'mott', 'Mott', [712, 178], 'An inland settlement south of the Grinning Face Range and north of Blackdog Forest.', genabackis),
  place('city', 'apple', 'Apple', [775, 154], 'A coastal city on the eastern side of northern Genabackis.', genabackis),
  place('city', 'nathilog', 'Nathilog', [683, 185], 'On the coast southwest of Genabaris, west of Blackdog Forest.', genabackis),
  place('city', 'one-eye-cat', 'One Eye Cat', [730, 191], 'Inland, north of the Old King Plateau on Genabackis.', genabackis),
  place('city', 'oach', 'Oach', [664, 195], 'On the west coast, between the Reach and the Mistral Plateau.', genabackis),
  place('city', 'mengal', 'Mengal', [668, 216], 'On the west coast of Genabackis, across the Moranth Mountains from Lake Azur.', genabackis),
  place('city', 'gredfallan', 'Gredfallan', [692, 234], 'On the southwestern shore of Lake Azur, west of Darujhistan.', genabackis),
  place('city', 'dhavran', 'Dhavran', [685.7, 221.8], 'At the western end of Lake Azur, northwest of Gredfallan, where the river meets the lake.', genabackis),
  place('city', 'bastion', 'Bastion', [715, 257.5], 'South of the Gods Walk Mountains, west of Sarn and inland from Coral Bay. Its position on the wider map is approximate.', genabackis),
  place('city', 'saltoan', 'Saltoan', [728.8, 229.6], 'Inland near the Catlin River, west of Capustan.', genabackis),
  place('city', 'capustan', 'Capustan', [740, 235], 'Near the eastern coast of Genabackis, on the north bank of the Catlin River.', genabackis),
  place('city', 'coral', 'Coral', [744, 250], 'A city on Coral Bay, down the coast from Capustan.', genabackis),
  place('city', 'callows', 'Callows', [688, 260], 'On the southwestern coast of Genabackis, near the Twins.', genabackis),
  place('city', 'elingarth', 'Elingarth', [746, 267], 'On the southeastern coast of Genabackis, facing the Rivan Sea.', south),

  // Seven Cities, omnibus OPS/rmap2.jpg and OPS/rmap10.jpg.
  place('city', 'aren', 'Aren', [474, 157], 'A harbour on the southern coast of Seven Cities, south of Ubaryd.', seven),
  place('city', 'yghatan', 'Y’Ghatan', [471, 103], 'In northern Seven Cities, south of the Thalas Mountains and west of Ehrlitan.', seven),
  place('city', 'yath-alban', 'Yath Alban', [451, 108], 'West of Y’Ghatan, near the southern end of the Kokakal Sea.', seven),
  place('city', 'ugarat', 'Ugarat', [465, 123], 'On the dry plain south of Y’Ghatan, west of the Vathar River.', seven),
  place('city', 'ehrlitan', 'Ehrlitan', [524, 94], 'A northern port on the Ehrlitan Sea, northeast of Y’Ghatan.', seven),
  { ...place('region','arath-forest','A’rath Forest',[539,93],'Wooded country on the peninsula east of Ehrlitan and west of the Otataral narrows. Only the broad area is known.',seven),radius:7 },
  place('city', 'karashimesh', 'Karashimesh', [538, 110], 'North of the Karas Sea and west of the Sialk Odhan.', seven),
  place('city', 'hissar', 'Hissar', [556, 111], 'A city on the eastern shore of Seven Cities, facing the Sahul Sea.', seven),
  place('city', 'ubaryd', 'Ubaryd', [511.9, 140.2], 'At the eastern end of the Vathar Forest, on the coast north of Aren.', seven),
  place('city', 'mersin', 'Mersin', [490, 120], 'An inland settlement west of Ubaryd and east of Ugarat.', seven),

  // Lether and the southern lands. Omnibus OPS/rmap7.jpg covers western Lether.
  place('city', 'letheras', 'Letheras', [115, 366], 'A city on the Lether River in the western part of the continent.', lether),
  place('city', 'dresh', 'Dresh', [83, 338], 'At the mouth of the Moss River on Katter Bight, northwest of Letheras.', lether),
  place('city', 'rennis', 'Rennis', [76, 358], 'A port on the western coast of Lether, facing the Domain Ocean.', lether),
  place('city', 'drene', 'Drene', [170, 349], 'On the northern shore of Lether, east of the Bluerose Sea.', lether),
  place('city', 'gress', 'Gress', [126.2,389.3], 'On the northern shore of Gress Bay at the northeastern end of the Dracons Sea. The mouth of the river is approximate.', lether),
  place('city', 'kolanse-city', 'Kolanse City', [333, 389], 'On the eastern side of Lether, beside Kolanse Bay.', plates + 'kolanse/'),
  place('city', 'anditi-pura', 'Anditi Pura', [433, 364], 'In northwestern Jacuruku, west of the Gangrek Range.', jacuruku),
  place('city', 'isana-pura', 'Isana Pura', [425, 376], 'Southwest of Anditi Pura, on the western side of Jacuruku.', jacuruku),
  place('city', 'paliss', 'Paliss', [603, 349], 'An inland city in Rool, north of Banith on the island of Fist.', fist),
  place('city', 'banith', 'Banith', [606, 363], 'A port in Rool, south of Paliss on the island of Fist.', fist),

  // The local omnibus plate identifiers and corresponding measurements
  // are listed in research/northern-plates.md. These are cartographic names.
  place('island','otataral-island','Otataral Island',[578,86],'Across the Otataral Sea from the northeastern mainland of Seven Cities.',seven),
  place('island','sepik','Sepik',[405,80],'An island northwest of the Olyphara coast.',seven),
  place('island','dhebel','Dhebel Island',[529,160],'An island southeast of Ubaryd, off the Seven Cities mainland.',seven),
  place('city','karakarang','Karakarang',[570,63],'On the northwestern side of Otataral Island.',seven),
  place('city','dosin-pali','Dosin Pali',[570,106],'On the island side of the narrows across from Hissar.',seven),
  place('city','nahal','Nahal',[449,136],'Above the northern shore of the Clatar Sea.',seven),
  place('city','geleen','Geleen',[468,144],'East of the Clatar Sea, north of Aren.',seven),
  place('lake','clatar-sea','Clatar Sea',[453,146],'An enclosed sea southwest of Ugarat, separated from the coast by a belt of land.',seven),
  place('lake','karas-sea','Karas Sea',[537,115],'The enclosed basin immediately south of Karashimesh.',seven),
  place('region','olyphara','Olyphara Mountains',[425,119],'The heights and forest north of the open Jhag Odhan.',seven),
  place('region','vathar-forest','Vathar Forest',[493,133],'The woodland along the river west of Ubaryd.',seven),
  place('lake','lake-seti','Lake Seti',[505,266],'A short east–west lake north of the Idryn corridor.',quon),
  place('lake','ero-lake','Ero Lake',[534,265],'A narrow lake northwest of Cawn, east of Lake Seti.',quon),
  place('city','falair','Falair',[501.1,220.2],'On the western shore of the Falari peninsula.',central),
  place('city','belade','Belade',[510,223],'On the east side of the peninsula, across the channel from Cabil.',central),
  place('city','cabil','Cabil',[510,210],'An island settlement north of Belade.',central),
  place('city','walk','Walk',[538,213],'On the southern shore of the large northern island of Falar.',central),
  place('city','belid','Belid',[560,217],'On the eastern chain of Falar, west of Strike Island.',central),
  place('city','strike','Strike',[571,217],'On its own island east of Belid.',central),
  place('city','delans','Delans',[554,231],'On the southern island of the eastern chain, below Belid.',central),
  place('channel','strom-sea','Strom Sea',[527,221],'Between the western peninsula and the island chain of Falar.',central),
  place('channel','walk-sea','Walk Sea',[549,207],'Water inside the eastern curve of the Falari chain.',central),
  place('channel','otataral-sea','Otataral Sea',[556,85],'The channel west of Otataral Island.',seven),
  place('channel','bay-of-nap','Nap Sea',[549,292],'The inlet southeast of Cawn on Quon Tali. Also charted as the Cawn Sea.',quon),

  // See research/southern-plates.md. Broad names indicate districts,
  // ranges or waters. Only marks with clear settlement evidence have roofs.
  place('city','lorest','Lorest',[619,332],'Inland beyond the northern rim of the Fist Sea.',fist),
  place('city','thol','Thol',[609,347],'On the southwest bank of the Fist Sea.',fist),
  place('city','lallit','Lallit',[598,352],'On the western side of Fist Island, facing Sender’s Sea.',fist),
  place('city','aamil','Aamil',[621,347],'On the ocean side of Fist Island, east of the basin.',fist),
  place('channel','fist-sea','Fist Sea',[614,342],'A round sea in northeastern Fist with a narrow outlet to the west.',fist),
  place('channel','senders-sea','Sender’s Sea',[588,354],'The approach to Fist Island from the west.',fist),
  place('channel','black-water-strait','Black Water Strait',[609,370],'The channel south of Banith, separating Fist Island from the mainland.',fist),
  place('channel','tower-sea','Tower Sea',[564,399],'A small island-ringed sea west of Sender’s Sea.',fist),
  place('channel','sea-of-chimes','Sea of Chimes',[597,448.5],'A sea set into the southern shores of Stratem. Its extent on this chart is schematic.'),
  place('region','iceback','Iceback Range',[588,417],'The ridge along the southern edge of the Deep Wilderness.',fist),
  place('region','gangrek','Gangrek Mounts',[444,394],'The long spine of Jacuruku between the desert and the eastern forest.',jacuruku),
  place('region','canyon-lands','Canyon Lands',[428,381],'Ravines west of the Gangrek foothills, south of Isana Pura.',jacuruku),
  place('region','himatan','Jungle of Himatan',[458,395],'Forested eastern slopes of Jacuruku, beyond the Gangrek divide.',jacuruku),
  place('region','blood-range','Blood Range',[760,305],'The northern ridge above the Sea of Gold, inland of the Wrack Coast.',assail),
  place('region','dreaming-range','Dreaming Range',[785,305],'The heights east of the Sea of Gold in northern Assail.',assail),
  place('region','saints','Range of the Saints',[744,339],'A long mountain chain in the western part of Assail.',assail),
  place('region','black-stone','Black Stone Mountains',[750,374],'The southwestern ridge below the Black Sea.',assail),
  place('region','weeping-plains','Weeping Plains',[756,393],'Open ground south of the Thin River on the approach to Bael.',assail),
  place('channel','sea-of-gold','Sea of Gold',[771,315],'An inlet below the Blood Range.',assail),
  place('channel','dread-sea','Dread Sea',[771,339],'The inlet northeast of Lake Blessing.',assail),
  place('channel','black-sea','Black Sea',[769,365],'An east-facing inlet south of Lake Blessing.',assail),
  place('lake','lake-blessing','Lake Blessing',[761,352],'A small lake with an outlet toward the Dread Sea.',assail),
  place('city','lake-fort','Lake Fort',[759.6,350],'On the northwestern bank of Lake Blessing.',assail),
  place('city','kurzan','Kurzan',[767,381.3],'Immediately north of the Thin River delta on the Anari Narrows.',assail),
  place('city','mantle','Mantle',[770,310],'On the northwestern side of the Sea of Gold below the Blood Range.',plates + 'the-blood-range/'),

  // Reaper’s Gale, OPS/rmap7.jpg. The inland city and the two western
  // bodies of water have distinct shorelines and river connections.
  place('city','gedry','Gedry',[95,380],'Beside the river downstream and southwest of Letheras.',lether),
  place('channel','dracons-sea','Dracons Sea',[111,401],'An island-studded western basin south of the Lether River.',lether),
  place('channel','ouster-sea','Ouster Sea',[86,384],'The small inlet at the mouth of the Lether River, north of the Dracons Sea.',lether),
  place('channel','bluerose-sea','Bluerose Sea',[149,358],'A deep inlet in the north of Lether, west of Drene.',lether),
  place('channel','kolanse-bay','Kolanse Bay',[339,390],'An east-facing bay on the Kolanse coast.',plates + 'kolanse/'),
];
