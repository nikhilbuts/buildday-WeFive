(async()=>{ document.querySelector('#bStart').click(); await new Promise(r=>setTimeout(r,1200));
const R=window.RANGPUR, G=R.G, w=G.w; const out=[];
R.search('dairy'); R.search('h1');
R.ask(0,'saw');
const item=G.clues.find(c=>c.type==='item'); R.ask(8,'show',item.key);
R.ask(10,'think',1); R.ask(1,'where',T(3,1,0));
out.push(...G.clues.map(c=>c.n+' ['+c.cat+'/'+c.type+'] '+c.text));
out.push('LOG0 '+JSON.stringify(G.log[0].slice(1)));
document.querySelectorAll('.modal').forEach(m=>m.classList.remove('on'));
const P=R.pickA; P.who=1; P.motive=G.clues.find(c=>c.type==='motive'&&c.about===1); P.opp=G.clues.find(c=>c.type==='sighting'&&c.desc&&c.desc.shawl==='green'); P.ev=G.clues.find(c=>c.type==='cashbox');
out.push('JUDGE '+JSON.stringify(R.judge()));
document.querySelector('#bNote').click();
return out.join('\n'); })()
