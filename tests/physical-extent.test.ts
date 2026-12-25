import assert from 'node:assert/strict';
import {test} from 'node:test';
import {surveyMargin, southernMargin} from '../engine/terrain/survey.ts';
import {read} from '../importer/files.ts';
import {compileReview} from '../importer/compile.ts';
import type {Review,ChartData} from '../importer/model.ts';

test('independent southern limits preserve the channel and compose with the northern one',()=>{
  const left={points:[[0,480],[200,520]] as const,fade:40};
  const right={points:[[410,560],[600,560]] as const,fade:20};
  const mask=surveyMargin(undefined,{points:[[0,30],[700,20]],fade:15},[left,right])!;
  assert.equal(mask(100,500),0);
  assert.equal(mask(100,520),.5);
  assert.equal(mask(100,540),1);
  assert.equal(mask(320,600),0);
  assert.equal(mask(460,570),.5);
  assert.equal(mask(460,1),1);
  assert.equal(surveyMargin(),undefined);
  assert.throws(()=>southernMargin({...left,fade:0}),/southern/);
  assert.throws(()=>southernMargin({...left,points:[[3,10],[2,11]]}),/southern/);
});

test('a physical study can place a river but cannot release a name or replace a book plate',()=>{
  const review=read<Review>('series/inheritance/review.json');
  const study={id:'study-only',title:'Control study'};
  review.physicalSources=[...(review.physicalSources??[]),study];
  const river:Review['water'][number]={id:'test-headwaters',kind:'river',width:.4,plate:study.id,points:[[470,190],[472,193]]};
  review.water.push(river);
  const compiled=compileReview(review);
  const chart=compiled.get('worlds/inheritance.json') as ChartData;
  assert.equal(chart.water.find(line=>line.id===river.id)?.source,study.title);
  for(const [key,value] of compiled)if(key.startsWith('checkpoints/'))assert.ok(!JSON.stringify(value).includes(study.title));
  river.label='Name from another edition';
  assert.throws(()=>compileReview(review),/Unregistered source plate/);
  delete river.label;
  review.places[0].plate=study.id;
  assert.throws(()=>compileReview(review),/Unregistered source plate/);
  study.id=review.plates[0].id;
  assert.throws(()=>compileReview(review),/Duplicate plate/);
});
