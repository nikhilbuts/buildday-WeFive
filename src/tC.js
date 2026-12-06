(async()=>{
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const out=[]; const bad=[];
const scan=(where)=>{ const t=document.body.innerText; for (const k of ['[object','undefined','NaN']) if(t.includes(k)){ const i=t.indexOf(k); bad.push(where+': '+k+' … '+t.slice(Math.max(0,i-80),i+40).replace(/\n/g,' | ')); } };
document.querySelector('#bAccuse').click(); await sleep(100); scan('accuse');
let cols=[...document.querySelectorAll('#cA .acc .col')];
out.push('PILES: '+cols.map(c=>c.querySelector('h3').textContent+'='+(c.querySelectorAll('.clue,.vrow').length)).join(', '));
const pickCard=(colIdx,pred)=>{ const c=[...document.querySelectorAll('#cA .acc .col')][colIdx]; const el=[...c.querySelectorAll('.clue,.vrow')].find(e=>pred(e.textContent)); if(!el){bad.push('no card in col '+colIdx);return;} el.click(); out.push('picked: '+el.textContent.slice(0,90)); };
pickCard(0,t=>t.includes('Bhikhabhai'));
pickCard(1,t=>t.includes('Bhikhabhai') && /co-op|owes|muttering|shouted|begged/.test(t));
pickCard(2,t=>t.includes('green shawl'));
pickCard(3,t=>t.includes('Cashbox found'));
await sleep(50); scan('accuse-picked');
[...document.querySelectorAll('#cA button')].find(b=>b.textContent.includes('Accuse under')).click();
await sleep(300); out.push('SCENE: '+document.querySelector('#sceneText').innerText.replace(/\n/g,' '));
for(let i=0;i<20 && document.querySelector('#scene').style.display==='block';i++){ scan('scene'); document.querySelector('#scene').click(); await sleep(40);} 
await sleep(100); scan('results'); out.push('RESULT: '+document.querySelector('#cR').innerText.replace(/\n+/g,' / '));
[...document.querySelectorAll('#cR button')].find(b=>b.textContent.includes('Replay the true')).click(); await sleep(1500); scan('replay');
return 'BAD: '+(bad.length?bad.join('\n'):'none')+'\n'+out.join('\n'); })()
