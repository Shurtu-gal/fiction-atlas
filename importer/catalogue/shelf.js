'use strict';
const {records, worlds}=window.ARCHIVE;
const byId=new Map(records.map(r=>[r.id,r]));
const $=id=>document.getElementById(id);
const main=document.querySelector('main');
const modal=$('viewer');
const node=(tag,text,cn)=>{
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cn)n.className=cn;
  return n;
};
const btn=(text,click)=>{const n=node('button',text); n.onclick=click;return n};
const norm=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/['’‘]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const kinds={art:'Artwork', map:'Map', place:'Place', terrain:'Terrain', model:'Model', source:'Source',context:'Context',study:'Study',lead:'Lead'};
const keys=['series','kind','status','region','realm','era'];
const words=new Map();
const picks=new Set();
let limit=30;
const score=r=>r.image?(r.kind==='art'?0:1):r.kind==='study'?2:r.url?3:r.kind==='place'?4:5;
const sourceState=r=>r.status||(/unavailable|inaccessible|blocked|unverified lead/i.test(r.inspection)?'Access gap':r.image?'Local image':r.kind==='context'?'Context only':r.precision==='Sheet only'?'Sheet only':r.url?'External reference':'Prior inventory');
for(const r of records){
  r.status=sourceState(r);
  words.set(r,norm([worlds[r.series],r.title,r.place,r.region,r.realm,r.era,r.aliases,r.tags,r.creator,r.note,r.design,r.source,r.locator].filter(Boolean).join(' ')));
}
records.sort((a,b)=>score(a)-score(b));
function options(){
  for(const k of keys){
    const old=$(k).value;
    const rows=k==='series'||!$('series').value?records:records.filter(r=>r.series===$('series').value);
    const values=[...new Set(rows.map(r=>r[k]).filter(Boolean))].sort();
    $(k).replaceChildren(new Option('All',''),...values.map(v=>new Option(k==='series'?worlds[v]:k==='kind'?kinds[v]||v:v,v)));
    if(values.includes(old))$(k).value=old;
  }
}
function toggle(r){
  if(picks.has(r)) picks.delete(r);
  else if(picks.size<2) picks.add(r);
  if(modal.open) modal.close();
  render();
}
function pick(r){
  const n=btn(picks.has(r)?'Remove':'+ Compare',()=>toggle(r));
  n.disabled=picks.size===2&&!picks.has(r);
  n.setAttribute('aria-pressed',String(picks.has(r)));
  n.setAttribute('aria-label',n.textContent+' '+r.title);
  return n;
}
function image(r){
  const n=node('img'); n.alt=r.title; n.loading='lazy'; n.src=r.image; return n;
}
function link(url,text){
  const a=node('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function card(r){
  const n=node('article',null,'card');
  const open=btn('',()=>show([r]));
  const preview=r.image?image(r):node('span',kinds[r.kind]||r.kind);
  preview.className='art';
  const info=node('span',null,'info');
  info.append(node('span',worlds[r.series]+' · '+(kinds[r.kind]||r.kind),'tag'),node('strong',r.title),
    node('span',(r.note||r.source||r.region||'').slice(0,135)+((r.note||'').length>135?'…':'')));
  open.append(preview,info);
  const footer=node('footer');footer.append(node('span',r.status),pick(r));
  n.append(open,footer);return n;
}
function detail(r){
  const n=node('article');
  n.append(node('span',worlds[r.series]+' · '+(kinds[r.kind]||r.kind),'tag'),node('h3',r.title),
    node('small',[r.realm,r.region,r.era].filter(x=>x&&x!==r.title).join(' · ')));
  if(r.image){const a=link(r.image,'');a.append(image(r));n.append(a)}
  const actions=node('div',null,'row');
  if(r.url&&/^https?:\/\//i.test(r.url))actions.append(link(r.url,'Source online ↗'));
  if(r.image)actions.append(link(r.image,'Original size ↗'));
  actions.append(pick(r));n.append(actions);
  for(const [heading,value] of [['Observation',r.note],['Drawing guidance',r.design],['Evidence',[r.source,r.locator,r.creator,r.inspection,r.precision].filter(Boolean).join(' · ')],['Other names and subjects',r.aliases?.join(' · ')],['Use',r.rights]]){
    if(value)n.append(node('h4',heading,'tag'),node('p',value));
  }
  for(const id of r.links||[]){
    const related=byId.get(id); if(related)n.append(btn('View '+related.title,()=>show([related])));
  }
  return n;
}
function display(title,children,duo=false){
  $('caption').textContent=title;
  $('content').className=duo?'duo':'';
  $('content').replaceChildren(...children);
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function show(list){display(list.length===2?'Compare references':'Reference',list.map(detail),list.length===2)}
function report(){
  const items=[node('p','Counts include repeat printings, alternate names and partial evidence. A catalogue entry does not certify a complete geography.')];
  for(const [id,title] of Object.entries(worlds)){
    const rows=records.filter(r=>r.series===id);
    const n=node('article');n.append(node('h3',title),node('p',rows.length+' entries · '+rows.filter(r=>r.image).length+' local images'));
    const tally={}; for(const r of rows)tally[r.status]=(tally[r.status]||0)+1;
    for(const [status,count] of Object.entries(tally)){
      n.append(btn(status+' · '+count,()=>{modal.close();reset();$('series').value=id;options();$('status').value=status;render()}));
    }
    items.push(n);
  }
  display('Coverage & gaps',items);
}
function render(){
  const terms=norm($('q').value).split(' ').filter(Boolean);
  const filters=keys.filter(k=>$(k).value);
  const matches=records.filter(r=>(!$('images').checked||r.image)&&filters.every(k=>r[k]===$(k).value)&&terms.every(t=>words.get(r).includes(t)));
  $('count').textContent=matches.length.toLocaleString('en-US')+' references';
  $('compare').disabled=picks.size!==2;
  $('compare').textContent='Compare ('+picks.size+'/2)';
  $('tray').replaceChildren(...[...picks].map(r=>btn('× '+r.title,()=>toggle(r))));
  const cards=matches.slice(0,limit).map(card);
  $('cards').replaceChildren(...(cards.length?cards:[node('p','No matches. Try a shorter name or reset the filters.')]));
  $('more').hidden=matches.length<=limit;
}
function reset(){
  $('q').value='';for(const k of keys)$(k).value='';
  $('images').checked=false;limit=30;options();render();
}
$('ready').textContent=records.length.toLocaleString('en-US')+' entries · 4 worlds · Offline collection';
$('enter').onclick=()=>{$('welcome').hidden=true;main.hidden=false;reset();$('q').focus()};
$('lock').onclick=()=>{main.hidden=true;$('welcome').hidden=false;picks.clear();$('q').value='';$('enter').focus()};
$('compare').onclick=()=>show([...picks]);
$('reset').onclick=reset;
$('coverage').onclick=report;
$('more').onclick=()=>{limit+=30;render()};
for(const k of [...keys,'q','images'])$(k).oninput=()=>{limit=30;if(k==='series')options();render()};
