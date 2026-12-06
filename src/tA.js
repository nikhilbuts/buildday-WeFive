(async()=>{
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const out=[]; const bad=[];
const scan=(where)=>{ const t=document.body.innerText; for (const k of ['[object','undefined','NaN']) if(t.includes(k)){ const i=t.indexOf(k); bad.push(where+': '+k+' … '+t.slice(Math.max(0,i-80),i+40).replace(/\n/g,' | ')); } };
const btn=(txt,root=document)=>[...root.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(txt));
const closeAll=()=>document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on'));
document.querySelector('#bStart').click(); await sleep(1500); scan('start');
// search by clicking on the map canvas
const cv=document.querySelector('#map');
const clickLoc=(k)=>{ const r=cv.getBoundingClientRect(), d=devicePixelRatio, W2=cv.width, H2=cv.height, s=Math.min(W2/WW,H2/WH), ox=(W2-WW*s)/2, oy=(H2-WH*s)/2;
  const L=LOCS[k]; cv.dispatchEvent(new MouseEvent('click',{clientX:r.left+(L.x*s+ox)/d+0, clientY:r.top+(L.y*s+oy)/d-0, bubbles:true})); };
for (const k of ['dairy','h1']) { clickLoc(k); await sleep(100); const m=document.querySelector('#mS'); if(!m.classList.contains('on')){bad.push('search modal did not open for '+k);continue;}
  scan('search-pre '+k); btn('Search here',m).click(); await sleep(100); out.push('SEARCH '+k+': '+m.innerText.replace(/\n+/g,' / ').slice(0,400)); scan('search '+k); closeAll(); }
const openV=(name)=>{ document.querySelector('.tabs button[data-tab=vill]').click(); const row=[...document.querySelectorAll('.vrow')].find(r=>r.querySelector('b')&&r.querySelector('b').textContent.startsWith(name)); row.click(); };
for (const name of ['Hasmukh','Govind','Nathu','Kanta']) {
  openV(name); await sleep(80); let q=document.querySelector('#cQ'); scan('open '+name);
  const first=q.querySelector('#qlog').innerText; out.push(`== ${name} opening: ${first}`);
  // 1 where at 1am
  let sel=q.querySelectorAll('select'); sel[0].value=String(T(3,1,0)); btn('Where were you at',q).click(); await sleep(60);
  q=document.querySelector('#cQ'); btn('Who did you see',q).click(); await sleep(60);
  q=document.querySelector('#cQ'); sel=q.querySelectorAll('select'); sel[1].value=[...sel[1].options].find(o=>o.textContent==='Bhikhabhai')?.value ?? sel[1].options[0].value; btn('What do you think of',q).click(); await sleep(60);
  q=document.querySelector('#cQ'); btn('Heard anything',q).click(); await sleep(60);
  q=document.querySelector('#cQ'); sel=q.querySelectorAll('select'); const io=[...sel[2].options].find(o=>o.textContent.includes('brass key')||o.textContent.startsWith('Found')); if(io) sel[2].value=io.value; btn('Show them',q).click(); await sleep(60);
  q=document.querySelector('#cQ'); scan('answers '+name);
  out.push(q.querySelector('#qlog').innerText.replace(/\n+/g,' / '));
  out.push('buttons disabled after 5: '+btn('Heard anything',q).disabled);
  closeAll();
}
document.querySelector('.tabs button[data-tab=clues]').click(); await sleep(50); scan('clues tab'); out.push('CLUES TAB count: '+document.querySelectorAll('#pane .clue').length);
document.querySelector('.tabs button[data-tab=whis]').click(); await sleep(50); scan('whispers tab'); out.push('WHISPERS: '+document.querySelectorAll('#pane .wh').length);
document.querySelector('#bNote').click(); await sleep(100); scan('notebook'); out.push('NOTEBOOK clue cards: '+document.querySelectorAll('#cN .clue').length);
return 'BAD: '+(bad.length?bad.join('\n'):'none')+'\n'+out.join('\n');
})()
