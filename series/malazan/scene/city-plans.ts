import type { MapPanel } from '../../../engine/series/atlas-types.ts';
import { library } from '../library.ts';

const plans:Record<string,NonNullable<MapPanel['plan']>>={
  letheras:{note:'Docks and canals on the north bank, South Tiers and Peaks across the river. Streets and buildings are illustrative.',
    source:'Midnight Tides · Central Letheras'},
  'malaz-city':{note:'Two river channels, the eastern wharves and the Hold. Buildings are illustrative.',
    source:'The Bonehunters · Malaz City plan'},
  'li-heng':{note:'Historical plan of the three walled Rounds along the Idryn. Individual streets are illustrative.',
    source:'Dancer’s Lament · Prequel era'},
  aren:{note:'North gates, concourse and the raised approach. The street plan is approximate.',
    source:'Seven Cities · Illustrative plan'},
  saltoan:{note:'Canal causeway in the west, floodplain to the south. Street courses are illustrative.',
    source:'Genabackis · Illustrative plan'},
  hissar:{note:'A colonnaded avenue runs through gardens below the palace wall. Layout is approximate.',
    source:'Seven Cities · Illustrative plan'},
  ehrlitan:{note:'White stone terraces climb from the harbour to a flat-topped hill. Layout is approximate.',
    source:'Seven Cities · Illustrative plan'},
  coral:{note:'Coastal city on Coral Bay. Illustrative harbour and upland quarters.',
    source:'Genabackis · Earlier coastline'},
};
const laterCoral={note:'Western forest, harbour and eastern approach. The buildings and shoreline are approximate.',
  source:'Toll the Hounds · Opening map 2',edition:'later'};

// Only called after a successful checkpoint validation. Each run starts from
// freshly composed geography, including when returning to an earlier novel.
export function preparePlans(panels:readonly MapPanel[],volume:string,checkpoint:string):MapPanel[]{
  const book=library.findIndex(b=>b.id===volume);
  const section=library[book]?.sections.find(s=>s.id===checkpoint);
  if(book<0 || (!section && checkpoint!=='start'))return [...panels];
  const reached=(index:number,from:string)=>book>index || (book===index && !!section
    && library[book].sections.indexOf(section)>=library[book].sections.findIndex(s=>s.id===from));
  const mapped:MapPanel[]=panels.map(p=>{
    const plan=p.id==='coral' && book>=7 ? laterCoral : plans[p.id];
    return plan ? {...p,plan} : p;
  });
  if(reached(7,'chapter-8'))mapped.push({
    id:'kharkanas',name:'Kharkanas',schematicTown:true,terrain:[],
    plan:{note:'Historical inset · World position unresolved. River, bridge and districts follow the earlier plan.',
      source:'Forge of Darkness · City plan'},
  });
  return mapped;
}
