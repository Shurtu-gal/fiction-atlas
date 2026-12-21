import type { ChartName } from '../src/chart-names.ts';

// Local sheet coordinates, fitted to the drawn shore and four controls.
// These curves are guides for lettering, never assertions about a journey.
function city(id: string, name: string, kind: ChartName['kind'], path: ChartName['path'], note: string): ChartName {
  return { id, name, kind, path, sheets:['1.2','8.1'], city:'darujhistan', note };
}
export const cityNames: readonly ChartName[] = [
  city('high-gallows-hill','High Gallows Hill','hill',[[89,61],[96,60],[104,62]],'Hill 10 on the printed plan, southwest of hill 8 in the Estate District. The summit area is approximate.'),
  city('raven-hills','Raven Hills','range',[[53,77],[69,81],[82,79],[97,76]],'The hills beyond the city’s southern roads. The map does not give surveyed heights.'),
  city('maiten-river','Maiten River','river',[[15,68],[20,57],[22,46],[21,34]],'The river meets the lake west of the walled districts.'),
  city('daru-bay','Daru Bay','water',[[31,31],[45,24],[61,19]],'The open water between the western bank and the long lakefront.'),
  city('brownrun-bay','Brownrun Bay','water',[[13,24],[19,27],[26,30]],'The small bay at the Maiten mouth, west of Daru Bay.'),
  city('lakefront-district','Lakefront District','district',[[40,42],[52,38],[63,35],[74,32]],'The central waterfront between the western districts and the inner tiers.'),
  city('gadrobi-district','Gadrobi District','district',[[27,56],[35,54],[42,55]],'The western district inside the wall, adjoining the Maiten approach.'),
  city('marsh-district','Marsh District','district',[[37,60],[44,62],[52,62]],'Inside the southern wall, west of the Daru District.'),
  city('daru-district','Daru District','district',[[51,56],[60,55],[68,57]],'The central districts inland of the lakefront and south of the second tier.'),
  city('estate-district','Estate District','district',[[85,52],[94,50],[105,53]],'The eastern district, inside the third tier wall.'),
  city('gadrobi-road','Gadrobi Road','road',[[23,49],[23,60],[26,69],[32,76]],'The western road just outside the walled districts. Its course is schematic.'),
  city('foss-road','Foss Road','road',[[31,72],[43,73],[52,72]],'The road below the Marsh District, between the southwestern approaches and Ridge Road.'),
  city('ridge-road','Ridge Road','road',[[52,72],[61,71],[72,74]],'The central outer road between Foss Road and Hinter Road.'),
  city('hinter-road','Hinter Road','road',[[72,74],[85,74],[99,71],[112,65]],'The outer road following the southern wall toward the eastern districts.'),
  city('borthen-park','Borthen Park','landmark',[[70,33],[76,32],[83,32]],'The park marked 5 near the northeastern waterfront.'),
  city('worrytown','Worrytown','district',[[103,28],[110,26],[118,25]],'Outside the city wall along the northeastern shore.'),
  city('cuttertown','Cuttertown','district',[[23,76],[33,79],[44,79]],'Outside the wall near the western end of Foss Road.'),
];

export const cityIndex: Record<string,string[]> = Object.fromEntries(['1.2','8.1'].map(ref => [ref,[
  'Maiten','Cemetery','Cutter Lake Road','River Foss','Ridge','Raven','Second Tier Wall','Third Tier Wall',
  'Lighthouse','Mole','Tender Island','Jatem’s Worry','Gadar Quarry','Urs','Farms','Arms Quarter','Warden Barracks',
  'Quip’s Bar','Despot’s Barbican',
]]));
