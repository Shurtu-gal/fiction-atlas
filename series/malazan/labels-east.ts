import { campaignNames } from './campaign-names.ts';
import { maiten, catlin } from './daru-water.ts';
import { campaignChannels } from './genabackis-water.ts';
import type { ChartName } from '../../engine/reading/chart-names.ts';

// The regional sheets establish direction and adjacency. The paths are
// lettering guides in the overview's chart coordinates, not extent polygons.
const campaign = ['1.1', '3.1'];

export const eastNames: readonly ChartName[] = [
  ...campaignNames,
  { id: 'tears-river', name: 'Tears River', kind: 'river', path: campaignChannels.tributary, aliases:['River Tears','R. Tears'], sheets: campaign,
    note: 'The short tributary from the One Eye Range that joins the Sogen near Sogena.' },
  { id: 'toblai-tundra', name: 'Toblai Tundra', kind: 'plain', path: [[662,104],[674,100],[685,104]], sheets: campaign,
    note: 'Open country on the northwestern peninsula above the Malyn basin.' },
  { id: 'northwind-tundra', name: 'Northwind Tundra', kind: 'plain', path: [[699,126],[711,125],[722,124]], sheets: campaign,
    note: 'The strip on the southern shore of the Hudd Sea, above the Tarthan heights.' },
  { id: 'tarthan-range', name: 'Tarthan Range', kind: 'range', path: [[705,141],[716,137],[727,132],[737,125]], sheets: campaign,
    note: 'The ridge runs east and north below Northwind Tundra.' },
  { id: 'free-city-plain', name: 'Free City Plain', kind: 'plain', path: [[740,135],[751,139],[763,141]], sheets: campaign,
    note: 'The northeastern plain below the mountains and north of Apple.' },
  { id: 'grinning-face-range', name: 'Grinning Face Range', kind: 'range', path: [[698,172],[704,169],[710,170],[716,173]], sheets: ['1.1', '3.1', '4.2'],
    note: 'The hills inland from Genabaris and north of Mott, below the Malyn basin.' },
  { id: 'one-eye-range', name: 'One Eye Range', kind: 'range', path: [[733,182],[742,178],[751,175],[759,170]], sheets: campaign,
    note: 'The ridge east of One Eye Cat, above the Stannis Plain.' },
  { id: 'stannis-plain', name: 'Stannis Plain', kind: 'plain', path: [[747,183],[756,179],[767,176]], sheets: campaign,
    note: 'The eastern plain south of the One Eye Range and west of the peninsula.' },
  { id: 'the-reach', name: 'The Reach', region: 'Genabackis', kind: 'plain', path: [[675,196],[685,194],[697,193]], sheets: campaign,
    note: 'Open land east of Oach and west of the Rhivi Plain.' },
  { id: 'mistral-plateau', name: 'Mistral Plateau', kind: 'plain', path: [[668,202],[674,202],[681,203]], sheets: campaign,
    note: 'The coastal plateau just south of Oach, above the western forest.' },
  { id: 'moranth-forest', name: 'Moranth Forest', kind: 'wood', path: [[675,206],[678,209],[682,210]], sheets: campaign,
    note: 'Woodland south of the Mistral Plateau and north of Cloud Forest.' },
  { id: 'cloud-forest', name: 'Cloud Forest', kind: 'wood', path: [[678,213],[684,212],[690,213]], sheets: campaign,
    note: 'The wooded western heights above Mengal and west of Pale.' },
  { id: 'moranth-mountains', name: 'Moranth Mountains', kind: 'range', path: [[679,208],[681,216],[681,223],[685,230]], sheets: campaign,
    note: 'The western mountain belt between Mengal and Lake Azur.' },
  { id: 'old-king-plateau', name: 'Old King Plateau', kind: 'plain', path: [[724,193.6],[733,195.2],[741,195.4]], sheets: campaign,
    note: 'The plateau south of One Eye Cat and above the Lead Sea basin.' },
  { id: 'sephal-mountains', name: 'Sephal Mountains', kind: 'range', path: [[743,201],[751,204],[759,207]], sheets: campaign,
    note: 'The heights southeast of the Lead Sea on the approach to Taph.' },
  { id: 'bhederin-plateau', name: 'Bhederin Plateau', kind: 'plain', path: [[709,204.7],[718,207],[730,209]], sheets: campaign,
    note: 'The upland east of the Rhivi Plain and west of the Barghast Range.' },
  { id: 'barghast-range', name: 'Barghast Range', kind: 'range', path: [[746,210],[745,215],[742,220],[738,224]], sheets: campaign,
    note: 'The eastern range beside the Bhederin Plateau.' },
  { id: 'tahlyn-mountains', name: 'Tahlyn Mountains', kind: 'range', path: [[698,214],[707,213],[715,215],[724,217]], sheets: campaign,
    note: 'The ridge extends eastward from the heights south of Pale, north of Lake Azur.' },
  { id: 'the-divide', name: 'The Divide', kind: 'hill', path: [[725,220],[732,218],[739,216]], sheets: campaign,
    note: 'The upland break between the Tahlyn Mountains and the Barghast Range.' },
  { id: 'maiten-river', name: 'Maiten River', kind: 'river', path: maiten.slice(4).reverse(), aliases:['River Maiten','R. Maiten'], sheets: campaign,
    note: 'The river crossing the Dwelling Plain southwest of Darujhistan and entering Lake Azur at Brownrun Bay.' },
  { id: 'catlin-river', name: 'Catlin River', kind: 'river', path: catlin, aliases:['Caitly','Caitlin River','River Catlin','R. Catlin'], sheets: campaign,
    note: 'The eastward river below Saltoan and along the southern side of Capustan.' },
  { id: 'dwelling-plain', name: 'Dwelling Plain', kind: 'plain', path: [[688,243],[699,244],[710,245]], sheets: campaign,
    note: 'Open land south of Lake Azur and west of the Cinnamon Wastes.' },
  { id: 'cinnamon-wastes', name: 'Cinnamon Wastes', kind: 'plain', path: [[713,246],[723,247],[734,247]], sheets: campaign,
    note: 'The open country west of Coral and south of the Catlin.' },
  { id: 'vision-mountains', name: 'Vision Mountains', kind: 'range', path: [[728,236],[733,238],[739,240]], sheets: campaign,
    note: 'The short spur below the Catlin, west of the eastern seaboard.' },
  { id: 'gods-walk-mountains', name: 'Gods Walk Mountains', kind: 'range', path: [[708,254],[716,252],[725,253],[735,252]], sheets: campaign,
    note: 'A low east–west belt below the Cinnamon Wastes and west of Coral.' },
  { id: 'plain-of-lamatath', name: 'Plain of Lamatath', kind: 'plain', path: [[687,258],[699,262],[710,263],[721,262]], sheets: campaign,
    note: 'The broad plain inland of Callows and southwest of the Gods Walk Mountains.' },
  { id: 'palat-forest', name: 'Palat Forest', kind: 'wood', path: [[738,267],[744,265.5],[750,266.8]], sheets: campaign,
    note: 'The southern woodland inland of the east coast, below the Pilgrim Lake district.' },
  { id: 'fall-isle', name: 'Fall Isle', kind: 'island', path: [[805,192],[815,193]], sheets: campaign,
    note: 'The small offshore island east of Taph, below the Harbinger Peninsula.' },
  { id: 'coral-bay', name: 'Coral Bay', kind: 'water', path: [[750,253],[755,254],[761,257]], sheets: ['1.1', '3.1', '8.2'],
    note: 'The shoreline water beside Coral, south of the Catlin estuary.' },
];

// The Eryn is legible on the campaign plate. Its present coverage is at sheet scale.
const uncuedCampaignNames = ['Morn','Meningalle Ocean','Eryn River'];

export const eastIndex: Record<string, string[]> = {
  '1.1': [...uncuedCampaignNames],
  '3.1': [...uncuedCampaignNames],
  '3.2': ['North Gate', 'West Gate', 'East Gate', 'South Gate', 'New North Market Concourse',
    'New West Market Concourse', 'New East Market Concourse', 'The Green', 'Inner Square', 'Fort Road',
    'West Caravan Road', 'South Caravan Road', 'Coast Road', 'West Inside Tower', 'East Inside Tower',
    'Cemeteries', 'Arch'],
  '8.2': ['Trench Rises', 'Coral Bay', 'Forest', 'Coral Harbour', 'Road', 'Outer Wall'],
};
