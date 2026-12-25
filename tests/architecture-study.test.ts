import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Plain JS review tool, outside the reader bundle.
import {compareFrames,pilots} from '../scripts/architecture-study.mjs';

test('pilot review covers all worlds and includes the preceding release states',()=>{
  assert.equal(new Set(pilots.slice(0,4).map(([id]:string[])=>id)).size,4);
  for(const [id,place] of pilots.slice(0,4)){
    assert(pilots.some(([w,p,,s]:string[])=>w===id&&place===p&&s==='start'));
  }
  assert.equal(new Set(pilots.map((row:string[])=>row[4])).size,pilots.length);
});

test('a comparison fails on checkpoint, framing or render-layer drift, not changed triangle count',()=>{
  const shot={world:'example',place:'quay',book:'one',section:'start',form:'site',scale:.12,
    width:680,height:800,dpr:1,name:'a',layer:'plain',angle:'approach',mode:'terrain',pose:{yaw:0,pitch:.8}};
  const other={...shot,name:'b'};
  compareFrames([shot,other],[other,{...shot,triangles:42}]);
  for(const k of Object.keys(shot))assert.throws(()=>compareFrames([shot],[{...shot,[k]:false}]));
  assert.throws(()=>compareFrames([shot,other],[shot,shot]));
  assert.throws(()=>compareFrames([shot,other],[shot]));
  assert.throws(()=>compareFrames([],[]));
});
