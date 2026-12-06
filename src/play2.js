(async()=>{ document.querySelector('#bStart').click(); await new Promise(r=>setTimeout(r,1500));
const R=window.RANGPUR, G=R.G, w=G.w; const out=[];
out.push('itemKnow '+JSON.stringify(w.itemKnow[w.culprit].map(i=>w.P[i].d.short)));
out.push('wear lg mojaris: '+w.P.filter(p=>p.shoe===w.P[w.culprit].shoe&&p.size===w.P[w.culprit].size).map(p=>p.d.short));
out.push('night sightings: '+JSON.stringify(w.P.flatMap(o=>o.mem.filter(e=>e.kind==='saw'&&e.attire&&e.t0>T(2,22,0)&&e.t0<T(3,5,0)).map(e=>[o.d.short,w.P[e.s].d.short,e.place,clockStr(e.t0),e.clear]))));
R.search('dairy'); R.search('h1');
R.ask(7,'where',2940); R.ask(1,'where',2940);
const item=G.clues.find(c=>c.type==='item');
for (const id of w.itemKnow[w.culprit]) R.ask(id,'show',item.key);
R.ask(10,'think',1);
out.push(...G.clues.map(c=>c.n+' ['+c.cat+'/'+c.type+'] '+c.text));
document.querySelectorAll('.modal').forEach(m=>m.classList.remove('on'));
const P=R.pickA; P.who=w.culprit; P.motive=G.clues.find(c=>c.type==='motive'&&c.about===w.culprit); P.opp=G.clues.find(c=>c.type==='claim'&&c.who===w.culprit&&c.seg.act==='cards')||G.clues.find(c=>c.type==='sound'); P.ev=G.clues.find(c=>c.type==='itemid')||G.clues.find(c=>c.type==='cashbox');
out.push('JUDGE '+JSON.stringify(R.judge()));
R.runScene(); for(let i=0;i<14;i++) document.querySelector('#scene').click();
document.querySelector('#cR button').click();
return out.join('\n'); })()
