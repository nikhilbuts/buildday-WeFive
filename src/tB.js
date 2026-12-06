(async()=>{ document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on')); advance(T(3,17,30)-G.t); renderSide(); await new Promise(r=>setTimeout(r,300));
const w=G.w; return 'at teastall: '+w.P.filter(p=>p.loc==='teastall'&&p.mode==='at').map(p=>p.d.short)+' | chowk: '+w.P.filter(p=>p.loc==='chowk').map(p=>p.d.short)+' clock '+clockStr(G.t); })()
