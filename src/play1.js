(async()=>{ document.querySelector('#bStart').click(); await new Promise(r=>setTimeout(r,1500));
const R=window.RANGPUR, G=R.G, w=G.w; const out=[];
out.push('culprit '+w.P[w.culprit].d.short+' hide '+w.hide0+' friend '+w.friend);
R.search('dairy'); 
for (const id of [1,7,2,10,11]) { R.ask(id,'saw'); R.ask(id,'where', 2940); R.ask(id,'heard'); }
const item=G.clues.find(c=>c.type==='item'); const fp=G.clues.find(c=>c.type==='footprint'&&c.rain);
for (const id of [2,10,3]) { if(item) R.ask(id,'show',item.key); }
R.ask(2,'think',1);
document.querySelectorAll('.modal').forEach(m=>m.classList.remove('on'));
document.querySelector('#bNote').click();
out.push(...G.clues.map(c=>c.n+' ['+c.cat+'/'+c.type+'] '+c.text));
out.push('LOG2: '+JSON.stringify(G.log[2]).slice(0,1500));
return out.join('\n'); })()
