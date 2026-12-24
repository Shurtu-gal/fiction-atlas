import type { Panel } from '../../engine/series/atlas-types.ts';

// Each sheet has its own drawing coordinates. The three sheets share no scale or compass.
export const panels: readonly Panel[] = [
  {
    id: 'malaz-city', name: 'Malaz City', period: 'Prologue · 1154 Burn’s Sleep', after: 'prologue',
    source: { section: 'Prologue', scene: 1, paragraph: 7 },
    terrain: [
      { permanent: true, tone: 'water', shape: [[4,14],[116,14],[116,77],[4,77]] },
      // North up. The Hold overlooks the bay from the northeastern promontory.
      { permanent: true, tone: 'land', shape: [[-85,-38],[-18,-48],[25,-45],[49,-27],[65,-23],[84,-27],[91,-15],[107,-9],[103,7],[99,16],[96,22],[90,26],[87,30],[84,35],[83,41],[82,47],[80,51],[81,57],[85,64],[88,69],[95,72],[99,76],[106,77],[114,83],[121,88],[124,98],[110,108],[79,114],[44,127],[29,119],[-10,126],[-64,121]] },
      { permanent: true, tone: 'field', shape: [[8,32],[21,30],[38,23],[57,23],[71,26],[83,28],[81,41],[77,52],[83,67],[70,71],[52,73],[34,72],[11,69],[7,55]] },
      { permanent: true, tone: 'building', shape: [[30,29],[42,25],[58,25],[61,33],[53,39],[40,40],[29,36]] },
      { permanent: true, tone: 'building', shape: [[63,27],[72,27],[82,31],[77,36],[64,42],[59,39]] },
      { permanent: true, tone: 'building', shape: [[28,51],[43,50],[51,54],[49,65],[35,68],[24,63]] },
      { permanent: true, tone: 'building', shape: [[54,58],[64,59],[76,59],[80,65],[71,69],[60,70],[54,66]] },
      // A single branched footprint keeps both mouths of the Malaz River open.
      { permanent: true, tone: 'river', shape: [[-56,38],[-37,39],[-21,43],[-12,43],[12,43],[22,44],[30,43],[43,45],[51,46],[56,46],[63,44],[75,37],[81,36],[88,35],[88,39],[78,40],[70,44],[64,48],[58,49],[62,52],[68,53],[74,53],[81,50],[95,51],[95,56],[84,55],[75,57],[66,57],[58,55],[52,51],[48,49],[41,48],[31,47],[22,48],[13,47],[-12,47],[-22,46],[-38,41],[-56,39]] },
      { permanent: true, tone: 'cliff', height: 5.2, shape: [[4,15],[28,9],[49,7],[70,9],[86,12],[98,15],[96,22],[88,27],[76,26],[60,23],[42,23],[26,29],[9,32],[4,28]] },
      { permanent: true, tone: 'building', height: 4.1, shape: [[81,20],[86,16],[95,16],[95,20],[90,24],[83,25],[80,23]] },
      { permanent: true, tone: 'ridge', height: 6.4, shape: [[42,13],[52,8],[69,6],[78,12],[78,19],[72,23],[60,21],[48,20]] },
    ],
  },
  {
    id: 'itko-kan', name: 'Itko Kan', period: 'Chapter 1 · 1161 Burn’s Sleep', after: 'chapter-1', profile: 'coast',
    source: { section: 'Chapter 1', scene: 2, paragraph: 110 },
    terrain: [
      { permanent: true, tone: 'water', shape: [[116, 14],[4, 14],[4, 77],[116, 77]] },
      { permanent: true, tone: 'land', shape: [[116,14],[4,14],[4,61],[9,62],[14,65],[19,65],[23,64],[26,65],[30,69],[35,68],[39,65],[47,61],[52,62],[57,65],[65,64],[70,62],[76,64],[82,68],[87,68],[91,65],[97,66],[104,69],[110,68],[116,65]] },
      { permanent: true, tone: 'field', shape: [[58, 19],[11, 17],[11, 40],[29, 43],[46, 37],[57, 29]] },
      { permanent: true, tone: 'field', shape: [[104, 21],[72, 19],[59, 29],[62, 44],[80, 47],[100, 41]] },
      { permanent: true, tone: 'field', shape: [[46, 43],[32, 43],[21, 47],[12, 51],[8, 58],[17, 62],[30, 59],[39, 55]] },
      { permanent: true, tone: 'ridge', height: 4.4, shape: [[31,18],[25,16],[18,16],[13,17],[9,18],[7,22],[12,23],[23,22],[30,24]] },
      { permanent: true, tone: 'ridge', height: 5.6, shape: [[88,43],[81,41],[76,40],[71,41],[68,43],[64,47],[66,51],[68,53],[73,55],[79,56],[85,55],[89,51]] },
      { permanent: true, tone: 'cliff', height: 7.2, shape: [[51,50],[45,48],[40,46],[36,47],[33,50],[29,57],[30,61],[31,64],[36,65],[40,65],[44,62],[48,58]] },
      { permanent: true, tone: 'building', shape: [[44, 22],[38, 20],[33, 21],[33, 27],[39, 30],[45, 28]] },
      { permanent: true, tone: 'building', shape: [[26, 59],[13, 60],[14, 63],[24, 64]] },
      { permanent: true, tone: 'road', shape: [[112, 53],[91, 53],[77, 49],[70, 48],[59, 53],[51, 54],[41, 50],[35, 52],[37, 54],[41, 53],[51, 56],[60, 55],[71, 50],[77, 51],[91, 55],[112, 55]] },
      { permanent: true, tone: 'road', shape: [[63, 49],[61, 44],[60, 39],[56, 34],[51, 30],[40, 25],[39, 27],[49, 32],[54, 36],[58, 40],[60, 46],[61, 50]] },
    ],
  },
  {
    id: 'unta', name: 'Unta', period: 'Chapter 1 · 1161 Burn’s Sleep', after: 'chapter-1',
    source: { section: 'Chapter 1', scene: 8, paragraph: 377 },
    terrain: [
      { permanent: true, tone: 'land', shape: [[4,14],[116,14],[116,77],[4,77]] },
      { permanent: true, tone: 'field', shape: [[66,19],[108,18],[110,52],[99,67],[69,63],[58,47]] },
      { permanent: true, tone: 'building', shape: [[17,19],[40,19],[44,25],[43,37],[25,40],[16,34]] },
      { permanent: true, tone: 'building', height: 1.6, shape: [[22,24],[34,23],[36,32],[25,34]] },
      { permanent: true, tone: 'building', height: 2.8, shape: [[40,21],[47,22],[48,29],[41,29]] },
      { permanent: true, tone: 'building', shape: [[14,52],[22,49],[40,50],[46,54],[45,62],[19,65],[12,61]] },
      { permanent: true, tone: 'building', shape: [[58,45],[66,42],[71,50],[66,56],[56,53]] },
      { permanent: true, tone: 'building', shape: [[78,38],[85,35],[89,43],[86,47],[76,46]] },
      { permanent: true, tone: 'building', height: 1.1, shape: [[91,22],[107,22],[109,35],[96,39],[89,33]] },
      { tone: 'road', shape: [[34,71],[48,66],[58,63],[69,56],[81,54],[91,48],[97,39],[99,40],[93,49],[82,56],[70,58],[59,65],[49,68],[34,73]] },
    ],
  },
];
