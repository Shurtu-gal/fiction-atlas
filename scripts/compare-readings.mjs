import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual as equal } from 'node:util';

const [, , before, after] = process.argv;
if (!before || !after) throw new Error('Pass two checkpoint directories');
const index = dir => new Map(readdirSync(dir,{ recursive:true }).filter(p=>p.endsWith('.json')).map(path=>{
  const data = JSON.parse(readFileSync(join(dir,path),'utf8'));
  return [path, data];
}));
const a=index(before), b=index(after);
let matches=0;
for (const path of new Set([...a.keys(),...b.keys()])) {
  const prev=a.get(path), next=b.get(path);
  if (equal(prev,next)) { matches++; continue; }
  const fields=(x,y)=>[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>!equal(x[k],y[k]));
  console.error(path, !prev?'new':!next?'missing':fields(prev,next).flatMap(k=>k==='reading' && prev.reading && next.reading
    ? fields(prev.reading,next.reading).map(f=>'reading.'+f) : k).join(', '));
  process.exitCode=1;
}
if (!matches) throw new Error('No matching reading positions');
console.log(matches+' identical reading positions from '+a.size+' originals');
const readTerrain=base=>JSON.parse(readFileSync(join(base,'../landscapes.json'),'utf8'));
if(!equal(readTerrain(before),readTerrain(after))) throw new Error('Physical sheets differ');
console.log('Permanent geography matches');
