import type {ChartName} from '../../engine/reading/chart-names.ts';
import {avenue, creeper, drain, line, main, quarry, quillas, river, sludge, yards} from './letheras-plan.ts';

// Names are limited to neutral geography. The numbered buildings on this
// plan include people and institutions, which are kept in the research notes.
function item(id:string, name:string, kind:ChartName['kind'], path:ChartName['path'], note:string): ChartName {
  return {id:'letheras-'+id,name,kind,path,note,city:'letheras',sheets:['5.2']};
}
export const letherasNames: readonly ChartName[] = [
  item('river','Lether River','river',river.filter(([x])=>x>50 && x<109),'The river bends south beside the docks. The south bank faces the markets and canals across the water.'),
  item('creeper','Creeper Canal','canal',creeper.slice(1,6),'The canal separates Far Reaches from the Creeper District and curves south toward Quarry Road.'),
  item('main','Main Canal','canal',main,'The canal runs southwest from Creeper Canal, past North Tiers toward the river bend.'),
  item('quillas','Quillas Canal','canal',quillas,'The diagonal canal runs from the waterfront toward Quarry Road, beside the Drownings District.'),
  item('sludge','Sludge Canal','canal',sludge,'This branch runs below Down Markets and turns back to the river in the east.'),
  item('drain','The Great Drain','canal',drain,'The channel curves east of Down Markets. Its southern end approaches the river, but the plan leaves the connection unclear.'),
  item('lake','Settle Lake','water',line([605,320],[631,313],[650,300]),'The small enclosed lake marked 4 lies below Creeper Canal, northwest of the Drownings District.'),
  item('far','Far Reaches District','district',line([390,146],[528,126],[703,145]),'The district lies along the north side of Creeper Canal. The plan ends before its outer boundary.'),
  item('creeper-ward','Creeper District','district',line([472,268],[615,239],[748,258]),'The district occupies the inner side of the long northern canal bend.'),
  item('north','North Tiers District','district',line([166,414],[271,438],[382,469]),'North of the shipyards, on the west side of Main Canal. District boundaries are approximate.'),
  item('drownings','Drownings District','district',line([592,432],[659,380],[731,341]),'The district lies northwest of Quillas Canal, between Settle Lake and the eastern markets.'),
  item('south','South Tiers District','district',line([380,592],[546,578],[686,588]),'The first district on the bank opposite the docks, north of the Peaks District.'),
  item('peaks','Peaks District','district',line([399,666],[568,696],[772,695]),'Beyond South Tiers, at the southern edge of the city plan.'),
  item('up','Up Markets','landmark',line([175,373],[232,375],[295,391]),'The western market sits south of Main Avenue and above the North Tiers District.'),
  item('down','Down Markets','landmark',line([744,439],[821,424],[886,440]),'The eastern market lies north of Sludge Canal and west of the Great Drain.'),
  item('shipyards','Shipyards','landmark',yards,'The yards follow the north bank, west of the sharp river bend and the two stretches of docks.'),
  item('docks','Docks','landmark',line([448,496],[543,483],[651,504]),'The two stretches of docks face the river from its north bank, on either side of the Quillas Canal mouth.'),
  item('avenue','Main Avenue','road',avenue,'The western avenue passes north of Up Markets. Its course is schematic.'),
  item('quarry','Quarry Road','road',quarry,'This road leaves the eastern canal junction toward the northeast.'),
];
