/* ================= GAME + UI ================= */
const START = T(3, 8, 0), NIGHT0 = T(2, 20, 0), NIGHT1 = T(3, 6, 30);
let G = null, speed = 1, tab = 'vill', replay = null, lastFrame = 0;
const cv = $('#map'), ctx = cv.getContext('2d');
const qs = new URLSearchParams(location.search);
const SEED = parseInt(qs.get('seed') || '42', 10) || 42;
$('#seedIn').value = SEED; $('#diffIn').value = qs.get('diff') === 'hard' ? 'hard' : 'easy';
function onWhisper() { if (tab === 'whis') renderSide(); }
function newGame(seed, diff) {
  const w = new World(seed, diff);
  w.runUntil(START); w.live = true;
  G = { w, seed, diff, t: START, q: {}, searches: 3, clues: [], keys: new Set(), qTotal: 0, sTotal: 0, log: {}, over: false, ended: false };
  w.whispers.push({ t: START, text: `You arrive in Rangpur. The co-op cashbox, holding ₹${w.cashAmt.toLocaleString('en-IN')} for the fair, vanished overnight. Bhikhabhai found the dairy lock broken at dawn.`, kind: 'life' });
  $('#hSeed').textContent = `Seed ${seed} · ${diff}`;
  renderSide(); hud();
}
const day = () => dayOf(G.t) - 2;
function hud() {
  $('#hDay').textContent = `Day ${Math.min(3, day())} of 3`; $('#hClock').textContent = clockStr(G.t);
  $('#hSearch').textContent = `Searches left: ${G.searches}`; $('#bSpeed').textContent = speed ? `▶ ${speed}×` : '❚❚ paused';
}
function advance(min) {
  G.t += min;
  const endT = T(dayOf(G.t), 20, 0);
  if (hourOf(G.t) >= 20) { G.t = Math.min(G.t, endT); G.w.runUntil(G.t); toast('Evening falls. Rest till morning to continue.'); if (day() >= 3) return forceAccuse(); }
  G.w.runUntil(G.t); hud();
}
function rest() {
  if (day() >= 3) return forceAccuse();
  const target = T(dayOf(G.t) + 1, 8, 0);
  G.w.runUntil(target); G.t = target; G.searches = 3; hud(); renderSide();
  toast(`Morning of day ${day()}. ${day() === 3 ? 'Last day! The fair committee wants a name by evening.' : ''}`);
}
function forceAccuse() { if (G.over) return; toast('The village gathers under the banyan. You must name the thief.'); openAccuse(true); }
let toastT = 0;
function toast(s) { const e = $('#toast'); e.textContent = s; e.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => e.style.display = 'none', 4200); }
function pin(cl) { for (const c of cl) { if (G.keys.has(c.key)) continue; G.keys.add(c.key); c.n = G.clues.length + 1; c.day = day(); G.clues.push(c); } }
/* ---- side panel ---- */
function renderSide() {
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const p = $('#pane'); p.innerHTML = '';
  if (!G) return;
  if (tab === 'vill') {
    for (const v of G.w.P) {
      const used = G.q[v.id + ':' + day()] || 0;
      p.append(h('div', { class: 'vrow', onclick: () => openQ(v.id) }, h('div', { class: 'dot', style: `background:${v.shawl.c}` }),
        h('div', { style: 'flex:1' }, h('b', null, v.d.name), ' ', h('span', { class: 'small' }, v.d.role), h('div', { class: 'small' }, `${v.shawl.k} shawl · ${v.size} ${v.shoe} · ${v.mode === 'sleep' ? 'asleep' : v.mode === 'away' ? 'away' : v.loc ? 'at ' + LN(v.loc) : 'walking'}`)),
        h('span', { class: 'small' }, `${5 - used}/5`)));
    }
  } else if (tab === 'whis') {
    for (const x of G.w.whispers.slice().reverse()) p.append(h('div', { class: 'wh' }, h('b', null, `Day ${dayOf(x.t) - 2} · ${clockStr(x.t)}`), ' ', x.text));
  } else {
    p.append(h('button', { onclick: openNote, style: 'width:100%;margin-bottom:8px' }, 'Open full notebook & timeline'));
    for (const c of G.clues.slice().reverse()) p.append(h('div', { class: 'clue ' + c.cat }, `#${c.n} `, c.text));
    if (!G.clues.length) p.append(h('p', { class: 'small' }, 'No clues yet. Question villagers and search places.'));
  }
}
$$('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; renderSide(); });
/* ---- questioning ---- */
let curV = -1;
function openQ(id) {
  if (G.over) return; curV = id; const v = G.w.P[id];
  const key = id + ':' + day(); const used = G.q[key] || 0;
  const log = G.log[id] ||= [];
  if (!log.length) log.push({ a: [new RNG(hashSeed(G.seed, id, 'o')).pick(VOICE[v.d.pers].open)] });
  const times = []; for (let t = T(2, 21, 0); t <= T(3, 5, 0); t += 60) times.push(t);
  const others = G.w.P.filter(x => x.id !== id);
  const ev = G.clues.filter(c => ['footprint', 'item', 'cashbox'].includes(c.type));
  const selT = h('select', null, times.map(t => h('option', { value: t }, shortTime(t))));
  const selP = h('select', null, others.map(x => h('option', { value: x.id }, x.d.short)));
  const selE = h('select', null, ev.length ? ev.map(c => h('option', { value: c.key }, c.text.slice(0, 60))) : h('option', null, '(no evidence yet)'));
  const dis = used >= 5;
  const B = (label, fn, d) => h('button', { onclick: fn, disabled: dis || d }, label);
  $('#cQ').innerHTML = '';
  $('#cQ').append(h('button', { class: 'x ghost', onclick: closeQ }, '✕'),
    h('div', { style: 'display:flex;gap:16px;align-items:center' }, h('canvas', { id: 'portrait', width: 90, height: 90 }),
      h('div', null, h('h2', null, v.d.name), h('div', null, `${cap(v.d.role)} · ${v.d.pers} · ${v.shawl.k} shawl · wears ${v.size} ${v.shoe}`), h('div', { class: 'small' }, `${5 - used} of 5 questions left today`))),
    h('div', { class: 'qgrid', style: 'margin-top:12px' },
      h('div', { class: 'qbtns' },
        h('div', { class: 'small' }, 'On the night of the theft…'),
        h('div', { class: 'row' }, B('Where were you at', () => ask('where', +selT.value)), selT),
        B('Who did you see that night?', () => ask('saw')),
        h('div', { class: 'row' }, B('What do you think of', () => ask('think', +selP.value)), selP),
        B('Heard anything?', () => ask('heard')),
        h('div', { class: 'row' }, B('Show them', () => ask('show', selE.value), !ev.length), selE),
        h('button', { class: 'ghost', onclick: () => showDiary(id) }, `Read ${v.d.short}'s diary`)),
      h('div', { class: 'log', id: 'qlog' }, log.map(e => [e.q ? h('div', { class: 'q' }, e.q) : null, ...e.a.map(ansLine), e.pins && e.pins.length ? h('div', null, ...e.pins.map(n => h('span', { class: 'pin' }, `📌 clue #${n}`))) : null]))));
  $('#mQ').classList.add('on'); drawPortrait($('#portrait'), v); const L = $('#qlog'); L.scrollTop = L.scrollHeight;
}
function ansLine(s) {
  s = String(s);
  const tag = s.startsWith('§1') ? h('span', { class: 'tag first' }, 'FIRSTHAND') : s.startsWith('§2') ? h('span', { class: 'tag second' }, 'SECONDHAND') : null;
  return h('div', { class: 'a' }, tag, tag ? ' ' : null, tag ? s.slice(2) : s);
}
function closeQ() { $('#mQ').classList.remove('on'); renderSide(); }
function ask(kind, arg) {
  const w = G.w, id = curV, key = id + ':' + day();
  if ((G.q[key] || 0) >= 5) return;
  G.q[key] = (G.q[key] || 0) + 1; G.qTotal++;
  const R = new RNG(hashSeed(G.seed, id, kind, arg, G.qTotal));
  let res, q;
  if (kind === 'where') { q = `Where were you at ${shortTime(arg)} that night?`; res = ansWhere(w, id, arg, R); }
  else if (kind === 'saw') { q = 'Who did you see that night?'; res = ansSaw(w, id, R); }
  else if (kind === 'think') { q = `What do you think of ${N(arg)}?`; res = ansThink(w, id, arg, R); }
  else if (kind === 'heard') { q = 'Heard anything?'; res = ansHeard(w, id, R); }
  else { const c = G.clues.find(c => c.key === arg); q = `(You show them: ${c.text})`; res = ansShow(w, id, c, R); }
  if (R.chance(.35)) res.lines.push(R.pick(VOICE[w.P[id].d.pers].close));
  const before = G.clues.length; pin(res.clues);
  const pins = G.clues.slice(before).map(c => c.n);
  G.log[id].push({ q, a: res.lines, pins });
  // village gossip about the questioning
  const v = w.P[id];
  const about = kind === 'think' ? arg : id;
  const near = w.P.filter(x => x !== v && x.loc && x.loc === v.loc && x.mode === 'at');
  const old = w.rumors.find(r => r.kind === 'asked' && r.about === about && r.a2 === id);
  if (old) for (const k of [v, ...near]) w.give(k, old, null, 0, null); else w.newRumor('asked', about, id, v.loc || 'chowk', 0, id, [v, ...near]);
  if (id === w.culprit) w.addHeat && w.addHeat(v, kind === 'show' ? 20 : 6);
  advance(10); openQ(id);
}
function showDiary(id) {
  const w = G.w, v = w.P[id], R = new RNG(hashSeed(G.seed, id, 'diary'));
  const days = [];
  for (let d = 1; d < dayOf(G.t); d++) {
    const ev = v.ev.filter(e => dayOf(e.t) === d && e.type !== 'chat' && e.type !== 'bought');
    const chats = v.ev.filter(e => dayOf(e.t) === d && e.type === 'chat');
    const lines = [];
    const places = [...new Set(v.arr.filter(a => dayOf(a.t) === d && a.loc !== v.home).map(a => LN(a.loc)))].slice(0, 4);
    if (places.length) lines.push(`Went to ${places.join(', ')}.`);
    const friends = [...new Set(chats.map(e => e.a === id ? e.b : e.a))].slice(0, 3);
    if (friends.length) lines.push(`Talked with ${friends.map(N).join(', ')}.`);
    for (const e of ev.slice(0, 5)) {
      const o = e.a === id ? e.b : e.a;
      if (e.type === 'refused') lines.push(e.b === id ? `Asked ${N(e.a)} for ₹${e.amt}. Refused! I won't forget it.` : e.a === id ? `${N(e.b)} wanted ₹${e.amt} from me. I said no.` : `Saw ${N(e.b)} beg ${N(e.a)} for money.`);
      else if (e.type === 'demand') lines.push(e.b === id ? `${N(e.a)} shamed me in front of everyone over the ₹${e.amt} I owe.` : e.a === id ? `Told ${N(e.b)} to return my ₹${e.amt}.` : `${N(e.a)} shouted at ${N(e.b)} about ₹${e.amt}.`);
      else if (e.type === 'quarrel') lines.push(e.a === id || e.b === id ? `Fought with ${N(o)} about ${e.topic}.` : `${N(e.a)} and ${N(e.b)} quarrelled about ${e.topic}.`);
      else if (e.type === 'lent') lines.push(e.a === id ? `Lent ${N(e.b)} ₹${e.amt}.` : `Borrowed ₹${e.amt} from ${N(e.a)}.`);
      else if (e.type === 'makeup') lines.push(`Made up with ${N(o)}. Good.`);
      else if (e.type === 'mutter') lines.push(e.a === id ? `That Hasmukh lives like a raja on co-op money. Said so too.` : `${N(e.a)} grumbled about Hasmukh and the co-op money.`);
      else if (e.type === 'docked') lines.push(e.b === id ? `Hasmukh docked ₹${e.amt} from my milk money. In front of everyone!` : `Hasmukh docked ${N(e.b)}'s payment at the dairy.`);
      else if (e.type === 'meeting') lines.push(`Fair meeting at the dairy. Hasmukh counted ₹${e.amt} into the cashbox.`);
      else if (e.type === 'repaid') lines.push(e.a === id ? `Paid back ₹${e.amt} to ${N(e.b)}. A weight off.` : `${N(e.a)} returned my ₹${e.amt}.`);
    }
    const owed = w.debts.filter(x => x.d === id && !x.paid);
    if (owed.length && d === 2) lines.push(`I still owe ${owed.map(x => `₹${x.amt} to ${x.c === SEC ? 'the co-op' : N(x.c)}`).join(' and ')}. How will I pay?`);
    if (d === 2) {
      if (id === w.culprit) lines.push(v.alibi.some(s => s.act === 'cards') ? `Night: played cards at ${N(w.friend)}'s, then slept. The rain was loud.` : 'Went to bed early. The rain was loud all night.');
      else if (v.cover) lines.push(`${N(v.cover.who)} came over for cards in the evening.`);
      else {
        const seen = v.mem.filter(e => e.kind === 'saw' && e.attire && e.t0 > T(2, 21, 30) && e.t0 < T(3, 5, 0));
        if (v.nightWhy) lines.push(`Couldn't sleep — ${v.nightWhy.replace(/^I /, 'I ')}.`);
        if (v.nightOut) lines.push(id === KID ? `Sneaked out to the ${v.nightOut} in the rain!! Nobody knows.` : `Went to check the ${v.nightOut} in the rain.`);
        for (const e of seen.slice(0, 2)) lines.push(`Saw ${e.clear ? N(e.s) : descOf(w.P[e.s].shawl.k, w.P[e.s].d.build)} near ${LN(e.place)} at that hour. Strange.`);
      }
    }
    if (d >= 3) { const asked = [...v.rum.values()].filter(c => (c.kind === 'asked' || c.kind === 'suspects') && dayOf(c.rt) === d).length; if (asked) lines.push(`Everyone is talking about the constable's questions.`); }
    days.push(h('div', { style: 'margin-bottom:12px' }, h('h3', { class: 'serif', style: 'margin:4px 0' }, d <= 2 ? `Day ${d} (before you arrived)` : `Investigation day ${d - 2}`), h('div', { class: 'serif', style: 'font-style:italic' }, lines.join(' ') || 'An ordinary day.')));
  }
  $('#cS').innerHTML = ''; $('#cS').append(h('button', { class: 'x ghost', onclick: () => $('#mS').classList.remove('on') }, '✕'), h('h2', null, `${v.d.name}'s diary`), ...days);
  $('#mS').classList.add('on');
}
function drawPortrait(c, v) {
  const g = c.getContext('2d'); g.fillStyle = '#e9d3a6'; g.fillRect(0, 0, 90, 90);
  drawVillager(g, { ...v.d, id: v.id, shawlC: v.shawl.c }, 45, 45, 3.2, null, 0);
}
/* ---- searching ---- */
function openSearch(loc) {
  if (G.over) return;
  $('#cS').innerHTML = '';
  $('#cS').append(h('button', { class: 'x ghost', onclick: () => $('#mS').classList.remove('on') }, '✕'), h('h2', null, cap(LN(loc))),
    h('p', null, `Search ${LN(loc)} for footprints, dropped items or the cashbox? (${G.searches} searches left today, takes 30 min)`),
    h('button', { disabled: G.searches <= 0, onclick: () => doSearchUI(loc) }, 'Search here'));
  $('#mS').classList.add('on');
}
function doSearchUI(loc) {
  const w = G.w; G.searches--; G.sTotal++;
  const res = doSearch(w, loc, new RNG(hashSeed(G.seed, loc, G.sTotal)));
  const before = G.clues.length; pin(res.clues); const pins = G.clues.slice(before).map(c => c.n);
  const near = w.P.filter(x => x.mode === 'at' && x.loc === loc);
  w.newRumor(res.clues.some(c => c.type === 'cashbox') ? 'found' : 'searched', -1, -1, loc, 0, -1, near);
  if (res.clues.some(c => c.type === 'cashbox')) w.whisper(`The constable found the cashbox at ${LN(loc)}! The whole village is talking.`, 'found');
  advance(30);
  $('#cS').innerHTML = '';
  $('#cS').append(h('button', { class: 'x ghost', onclick: () => $('#mS').classList.remove('on') }, '✕'), h('h2', null, `Searching ${LN(loc)}`), ...res.lines.map(s => h('p', null, s)), pins.length ? h('p', null, ...pins.map(n => h('span', { class: 'pin' }, `📌 clue #${n}`))) : null);
  renderSide();
}
/* ---- notebook ---- */
function clashes() {
  const out = [];
  const claims = G.clues.filter(c => c.type === 'claim'), sights = G.clues.filter(c => c.type === 'sighting' && c.clear);
  for (const cl of claims) for (const s of sights) {
    if (s.subj !== cl.who) continue;
    const g = cl.seg;
    if (s.tRep >= g.t0 + 60 && s.tRep <= g.t1 - 60 && s.place !== g.loc && !(g.act === 'cards' && s.place === g.loc)) out.push({ claim: cl, sight: s });
  }
  const vouches = G.clues.filter(c => c.type === 'vouch');
  for (const v of vouches) for (const s of sights) if (s.subj === v.who && s.tRep < G.w.P[v.src].cover.t1 - 30) out.push({ vouch: v, sight: s });
  return out;
}
function alibiStatus(id) {
  const cs = clashes().filter(x => (x.claim && x.claim.who === id) || (x.vouch && x.vouch.who === id));
  if (cs.length) return ['contradicted', 'bad'];
  const claims = G.clues.filter(c => c.type === 'claim' && c.who === id);
  if (!claims.length) return ['unknown', 'unk'];
  const conf = G.clues.some(c => (c.type === 'sighting' && c.clear && c.subj === id) || (c.type === 'vouch' && c.who === id) || (c.type === 'away' && c.about === id));
  return conf ? ['confirmed', 'ok'] : ['unconfirmed', 'unk'];
}
function openNote() {
  const C = $('#cN'); C.innerHTML = '';
  const cl = clashes();
  C.append(h('button', { class: 'x ghost', onclick: () => $('#mN').classList.remove('on') }, '✕'), h('h2', null, "Constable's notebook: the night of the theft"),
    h('div', { class: 'small' }, 'Bars = what each person claims. Dots = sightings of them (green clear). Red thread = testimonies that clash.'),
    h('canvas', { id: 'tl', width: 1120, height: 560 }),
    h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:10px' },
      h('div', null, h('h3', { class: 'serif' }, 'Alibis'), ...G.w.P.map(p => { const [s, k] = alibiStatus(p.id); return h('div', null, `${p.d.short}: `, h('span', { class: 'status ' + k }, s)); }),
        h('h3', { class: 'serif' }, 'Contradictions'), cl.length ? cl.map(x => h('div', { class: 'clue clash' }, x.claim ? `✖ ${x.claim.text} — but ${x.sight.text}` : `✖ ${x.vouch.text} — but ${x.sight.text}`)) : h('div', { class: 'small' }, 'None found yet.')),
      h('div', null, h('h3', { class: 'serif' }, 'All clues'), ...['motive', 'opportunity', 'evidence', 'testimony'].map(cat => h('div', null, h('b', null, cap(cat)), ...G.clues.filter(c => c.cat === cat).map(c => h('div', { class: 'clue ' + cat }, `#${c.n} ${c.text}`)))))));
  $('#mN').classList.add('on'); drawTimeline($('#tl'), cl);
}
function drawTimeline(c, cl) {
  const g = c.getContext('2d'), Wd = c.width, Ht = c.height, L = 130, top = 30, rh = (Ht - top - 10) / 12;
  const X = t => L + (t - NIGHT0) / (NIGHT1 - NIGHT0) * (Wd - L - 14);
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, Wd, Ht); g.font = '14px Segoe UI'; g.textAlign = 'center';
  for (let t = NIGHT0; t <= NIGHT1; t += 60) { g.strokeStyle = '#e8d8b8'; g.beginPath(); g.moveTo(X(t), top - 6); g.lineTo(X(t), Ht); g.stroke(); g.fillStyle = '#7a5a3c'; g.fillText(shortTime(t), X(t), 18); }
  if (G.w.rain) { g.fillStyle = 'rgba(80,120,200,.08)'; g.fillRect(X(G.w.rain.t0), top, X(G.w.rain.t1) - X(G.w.rain.t0), Ht - top); g.fillStyle = '#5a78b0'; g.fillText('rain', X(G.w.rain.t0) + 20, top + 10); }
  const Y = id => top + id * rh + rh / 2;
  g.textAlign = 'left';
  for (const p of G.w.P) { g.fillStyle = p.shawl.c; g.beginPath(); g.arc(14, Y(p.id), 7, 0, 7); g.fill(); g.fillStyle = '#3a2414'; g.font = '15px Segoe UI'; g.fillText(p.d.short, 26, Y(p.id) + 5); }
  const col = { sleep: '#9fb0d0', window: '#e8c46a', cards: '#d08ac0', at: '#9cc48a', away: '#bbbbbb' };
  const hiT = new Set(cl.map(x => x.sight.key));
  for (const k of G.clues.filter(c => c.type === 'claim')) {
    const s = k.seg, x0 = X(Math.max(s.t0, NIGHT0)), x1 = X(Math.min(s.t1, NIGHT1)); if (x1 <= x0) continue;
    g.fillStyle = col[s.act] || '#9cc48a'; g.fillRect(x0, Y(k.who) - rh * .3, x1 - x0, rh * .6);
    g.fillStyle = '#3a2414'; g.font = '12px Segoe UI'; g.fillText((s.act === 'sleep' ? 'asleep' : s.act === 'cards' ? 'cards' : s.act === 'window' ? 'awake' : LN(s.loc || '').replace('the ', '')).slice(0, 16), x0 + 4, Y(k.who) + 4);
  }
  for (const s of G.clues.filter(c => c.type === 'sighting')) {
    const row = s.subj != null ? s.subj : null; const x = X(s.tRep);
    g.fillStyle = '#7a5a3c'; g.beginPath(); g.moveTo(x, Y(s.src) - 6); g.lineTo(x + 5, Y(s.src)); g.lineTo(x, Y(s.src) + 6); g.lineTo(x - 5, Y(s.src)); g.fill(); // observer eye
    if (row != null) { g.fillStyle = s.clear ? '#2f8a3a' : '#d8962a'; g.beginPath(); g.arc(x, Y(row), 7, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  }
  for (const x of cl) {
    const s = x.sight, tx = X(s.tRep), rowA = s.src, rowB = x.claim ? x.claim.who : x.vouch.src;
    g.strokeStyle = '#d01010'; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, Y(rowA)); g.bezierCurveTo(tx + 60, Y(rowA), tx + 60, Y(rowB), tx, Y(rowB)); g.stroke();
    if (x.vouch) { g.beginPath(); g.moveTo(tx, Y(s.subj)); g.lineTo(tx, Y(rowB)); g.stroke(); }
    g.font = 'bold 13px Segoe UI'; g.fillStyle = '#d01010';
    for (const r of [rowA, rowB]) { const lab = shortTime(s.tRep); const tw = g.measureText(lab).width + 8; g.fillStyle = '#ffe1e1'; g.fillRect(tx + 8, Y(r) - 20, tw, 16); g.fillStyle = '#d01010'; g.fillText(lab, tx + 12, Y(r) - 7); }
  }
}
/* ---- accusation ---- */
const pickA = { who: -1, motive: null, opp: null, ev: null };
function openAccuse(forced) {
  const C = $('#cA'); C.innerHTML = '';
  const cards = (cats, slot) => h('div', { class: 'col' }, h('h3', null, slot === 'motive' ? 'MOTIVE' : slot === 'opp' ? 'OPPORTUNITY' : 'EVIDENCE'),
    ...G.clues.filter(c => cats.includes(c.type)).map(c => h('div', { class: 'clue ' + c.cat + (pickA[slot] === c ? ' sel' : ''), style: 'cursor:pointer', onclick: () => { pickA[slot] = c; openAccuse(forced); } }, `#${c.n} ${c.text}`)),
    ...(slot === 'opp' ? clashes().map((x, i) => { const c = { key: 'clash' + i, type: 'clash', who: x.claim ? x.claim.who : x.vouch.who, text: '✖ Contradiction: ' + (x.claim ? x.claim.text : x.vouch.text) + ' / ' + x.sight.text }; return h('div', { class: 'clue clash' + (pickA.opp && pickA.opp.key === c.key ? ' sel' : ''), style: 'cursor:pointer', onclick: () => { pickA.opp = c; openAccuse(forced); } }, c.text); }) : []));
  C.append(forced ? null : h('button', { class: 'x ghost', onclick: () => $('#mA').classList.remove('on') }, '✕'), h('h2', null, 'Name the thief'),
    h('p', null, 'Pick the culprit and one card from each pile of your notebook.'),
    h('div', { class: 'acc' },
      h('div', { class: 'col' }, h('h3', null, 'CULPRIT'), ...G.w.P.filter(p => p.id !== KID).map(p => h('div', { class: 'vrow' + (pickA.who === p.id ? ' sel' : ''), style: pickA.who === p.id ? 'background:#f3d9a6' : '', onclick: () => { pickA.who = p.id; openAccuse(forced); } }, h('div', { class: 'dot', style: `background:${p.shawl.c}` }), p.d.short))),
      cards(['motive'], 'motive'), cards(['sighting', 'sound', 'rumor', 'vouch', 'away'], 'opp'), cards(['footprint', 'item', 'itemid', 'cashbox'], 'ev')),
    h('p', { style: 'text-align:center;margin-top:14px' }, h('button', { class: 'red', style: 'font-size:24px;padding:10px 30px', disabled: pickA.who < 0, onclick: () => { $('#mA').classList.remove('on'); runScene(); } }, 'Accuse under the banyan tree')));
  $('#mA').classList.add('on');
}
function judge() {
  const w = G.w, a = pickA.who, p = w.P[a];
  const m = pickA.motive && pickA.motive.about === a;
  const o = pickA.opp && (pickA.opp.type === 'clash' ? pickA.opp.who === a : pickA.opp.subj === a || (pickA.opp.desc && pickA.opp.desc.shawl === p.shawl.k && pickA.opp.desc.build === p.d.build) || (pickA.opp.type === 'sound'));
  const oStrong = o && pickA.opp.type !== 'sound';
  const e = pickA.ev && ((pickA.ev.type === 'footprint' && pickA.ev.shoe === p.shoe && pickA.ev.size === p.size && pickA.ev.rain) || (pickA.ev.type === 'itemid' && pickA.ev.about === a) || (pickA.ev.type === 'item' && pickA.ev.owner === a) || (pickA.ev.type === 'cashbox' && pickA.ev.loc === p.home));
  const strength = (m ? 30 : 0) + (oStrong ? 30 : o ? 15 : 0) + (e ? 30 : 0) + (w.box.found ? 10 : 0);
  return { right: a === w.culprit, m, o, e, strength };
}
let sceneLines = [], sceneI = 0, sceneTimer = 0;
function runScene() {
  G.over = true; const w = G.w, a = pickA.who, J = judge(); G.judge = J;
  const say = (who, s) => sceneLines.push({ who, s });
  sceneLines = []; sceneI = 0;
  say('Sarpanch Govind', 'Bhaiyo ane beheno! The constable from Gandhinagar has a name for us.');
  say('You', `The one who took the co-op cashbox is… ${w.P[a].d.name}.`);
  say('The crowd', 'Arre! ' + w.P[a].d.short + '?! (murmurs ripple under the banyan)');
  say('You', pickA.motive ? `Motive: ${pickA.motive.text}.` : 'I cannot say why.');
  say(J.m ? 'The crowd' : 'Kanta-ben', J.m ? 'Haan, everyone knows that…' : 'That proves nothing, constable!');
  say('You', pickA.opp ? `Opportunity: ${pickA.opp.text}.` : 'They had no alibi.');
  say(J.o ? 'The crowd' : 'Govind-bhai', J.o ? 'So they were out that night…' : 'Anyone could have been out in that rain.');
  say('You', pickA.ev ? `Evidence: ${pickA.ev.text}.` : 'I have no hard evidence.');
  say(J.e ? 'The crowd' : 'Hasmukh-bhai', J.e ? '(a gasp) It points straight at them!' : 'That evidence could be anyone\'s.');
  if (J.right) say(w.P[a].d.short, J.strength >= 70 ? 'I… I owed too much. I only meant to borrow it till the harvest. Maaf karo, forgive me.' : 'Lies! You can prove nothing! (but their hands are shaking)');
  else say(w.P[a].d.short, 'Me?! I swear on Ambe Ma, I never touched it!');
  say('Narrator', J.right ? `You named the right person. ${J.strength >= 70 ? 'The case holds.' : 'But the case is thin.'}` : `Wrong. The real thief, ${w.P[w.culprit].d.name}, watches quietly from the back of the crowd…`);
  $('#scene').style.display = 'block'; sceneNext();
}
function sceneNext() {
  clearTimeout(sceneTimer);
  if (sceneI >= sceneLines.length) { $('#scene').style.display = 'none'; return showResults(); }
  const l = sceneLines[sceneI++]; $('#sceneText').innerHTML = `<span class="who">${esc(l.who)}:</span> ${esc(l.s)}<div class="small" style="text-align:right;color:#c9a870">click to continue</div>`;
  sceneTimer = setTimeout(sceneNext, 5200);
}
$('#scene').onclick = sceneNext;
function drawScene(now) {
  const c = $('#sceneC'), W2 = c.clientWidth, H2 = c.clientHeight; if (c.width !== W2) { c.width = W2; c.height = H2; }
  const g = c.getContext('2d'), sc = Math.max(W2 / 520, H2 / 360); g.setTransform(sc, 0, 0, sc, W2 / 2 - 800 * sc, H2 / 2 - 470 * sc);
  g.drawImage(STATIC, 0, 0);
  const n = G.w.P.length; const pos = [];
  G.w.P.forEach((p, i) => { const an = Math.PI * (0.15 + 0.7 * i / (n - 1)); pos[p.id] = { x: 800 + Math.cos(an) * 150, y: 500 + Math.sin(an) * 95 + 10 }; });
  pos[pickA.who] = { x: 800 + Math.sin(now / 400) * 2, y: 455 };
  for (const p of G.w.P) drawVillager(g, { ...p.d, id: p.id, shawlC: p.shawl.c }, pos[p.id].x, pos[p.id].y, 1.6, p.id === pickA.who ? '#ff3b2a' : null, 0);
  drawVillager(g, { build: 'tall', skin: '#a8714a', sex: 'm', id: -1, shawlC: '#b9a06a' }, 800, 535, 1.7, '#ffd58a', 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createRadialGradient(W2 / 2, H2 / 2, H2 * .2, W2 / 2, H2 / 2, H2 * .9); gr.addColorStop(0, 'rgba(60,20,0,.1)'); gr.addColorStop(1, 'rgba(10,5,20,.8)'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
}
function showResults() {
  const w = G.w, J = G.judge, C = $('#cR'); C.innerHTML = '';
  const dl = Math.max(0, 3 - day() + (hourOf(G.t) < 20 ? (20 - hourOf(G.t)) / 12 : 0)).toFixed(1);
  C.append(h('h2', { style: `font-size:40px;color:${J.right ? 'var(--ok)' : 'var(--bad)'}` }, J.right ? 'Case closed: you caught the thief' : 'The wrong person'),
    h('p', null, `You accused ${w.P[pickA.who].d.name}. The thief was ${w.P[w.culprit].d.name} (${w.P[w.culprit].d.role}). The cashbox was hidden at ${LN(w.hide0)}${w.box.found ? ' and you recovered it' : ''}.`),
    h('p', null, 'Strength of your case'), h('div', { class: 'bar' }, h('div', { style: `width:${J.strength}%` })), h('p', null, `${J.strength}/100: motive ${J.m ? '✔' : '✘'} · opportunity ${J.o ? '✔' : '✘'} · evidence ${J.e ? '✔' : '✘'}`),
    h('p', null, `Questions used: ${G.qTotal} · Searches: ${G.sTotal} · Days left: ${dl}`),
    h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, h('button', { onclick: startReplay }, 'Replay the true night'), h('button', { onclick: () => location.search = `?seed=${G.seed}&diff=${G.diff}` }, 'Replay this case'), h('button', { class: 'ghost', onclick: () => location.search = `?seed=${G.seed + 1}&diff=${G.diff}` }, 'New case')));
  $('#mR').classList.add('on');
}
/* ---- replay ---- */
function startReplay() { $('#mR').classList.remove('on'); replay = { t: NIGHT0, play: true }; $('#replayBar').style.display = 'flex'; $('#rpSlide').max = NIGHT1 - NIGHT0; }
$('#rpPlay').onclick = () => { replay.play = !replay.play; $('#rpPlay').textContent = replay.play ? '❚❚' : '▶'; };
$('#rpSlide').oninput = e => { replay.t = NIGHT0 + +e.target.value; };
$('#rpClose').onclick = () => { replay = null; $('#replayBar').style.display = 'none'; showResults(); };
/* ---- map interaction ---- */
let view = { s: 1, ox: 0, oy: 0 };
function toWorld(ev) { const r = cv.getBoundingClientRect(); return { x: ((ev.clientX - r.left) * devicePixelRatio - view.ox) / view.s, y: ((ev.clientY - r.top) * devicePixelRatio - view.oy) / view.s }; }
cv.addEventListener('click', ev => {
  if (!G || replay || G.over) return; const p = toWorld(ev);
  let best = -1, bd = 22;
  for (const v of G.w.P) if (v.mode === 'at' || v.mode === 'walk') { const d = dist({ x: v.pos.x, y: v.pos.y + 4 }, p); if (d < bd) { bd = d; best = v.id; } }
  let bl = null, bld = 70;
  for (const k of LOC_IDS) { if (LOCS[k].offmap || k === 'chowk') continue; const d = dist(LOCS[k], p); if (d < bld) { bld = d; bl = k; } }
  if (best >= 0 && (!bl || bd < bld)) return openQ(best);
  if (bl) openSearch(bl); else if (best >= 0) openQ(best);
});
$('#bRest').onclick = () => G && !G.over && rest();
$('#bNote').onclick = () => G && openNote();
$('#bAccuse').onclick = () => G && !G.over && openAccuse(false);
$('#bSpeed').onclick = () => { speed = speed === 0 ? 1 : speed === 1 ? 4 : 0; hud(); };
/* ---- main loop ---- */
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - (lastFrame || now)); lastFrame = now;
  if ($('#scene').style.display === 'block') return drawScene(now);
  const W2 = cv.clientWidth * devicePixelRatio, H2 = cv.clientHeight * devicePixelRatio;
  if (!W2) return;
  if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; }
  view.s = Math.min(W2 / WW, H2 / WH); view.ox = (W2 - WW * view.s) / 2; view.oy = (H2 - WH * view.s) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1f150c'; ctx.fillRect(0, 0, W2, H2);
  if (!STATIC || !G) return;
  ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  const w = G.w;
  if (replay) {
    if (replay.play) { replay.t = Math.min(NIGHT1, replay.t + dt / 1000 * 18); $('#rpSlide').value = replay.t - NIGHT0; }
    const t = Math.floor(replay.t);
    const pos = id => { const m = w.lm[id][t]; return { x: w.lx[id][t], y: w.ly[id][t], show: m === 2 || m === 3 }; };
    const windows = w.P.filter(p => w.lm[p.id][t] === 1).map(p => p.id);
    const tea = w.P.some(p => w.ll[p.id][t] === LOC_IX.teastall && w.lm[p.id][t] === 2);
    drawWorld(ctx, w, { t, pos, windows, teaOpen: tea, rain: w.rain && t >= w.rain.t0 && t < w.rain.t1, highlight: { [w.culprit]: '#ff3b2a' } });
    // culprit trail
    ctx.strokeStyle = 'rgba(255,60,40,.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath();
    let on = false; for (let k = NIGHT0; k <= t; k += 2) { const m = w.lm[w.culprit][k]; if (m === 3 || m === 2) { if (!on) ctx.moveTo(w.lx[w.culprit][k], w.ly[w.culprit][k]); else ctx.lineTo(w.lx[w.culprit][k], w.ly[w.culprit][k]); on = true; } else on = false; }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.font = 'bold 20px Georgia'; ctx.fillStyle = '#ffd58a'; ctx.textAlign = 'center';
    if (w.theftT && t >= w.theftT) ctx.fillText('✖ cashbox taken ' + shortTime(w.theftT), LOCS.dairy.x, LOCS.dairy.y + 70);
    if (w.hideT && t >= w.hideT) ctx.fillText('✖ hidden here ' + shortTime(w.hideT), LOCS[w.hide0].x, LOCS[w.hide0].y + 60);
    $('#rpTime').textContent = clockStr(t);
    return;
  }
  if (speed && !$$('.modal.on').length && !G.over) { acc += dt / 1000 * (speed === 4 ? 4 : 1) * 1.2; if (acc >= 1) { const m = Math.floor(acc); acc -= m; if (hourOf(G.t) < 20) { advance(m); if (m && Math.random() < .2) renderSide(); } } }
  const t = Math.min(w.t, w.N - 1);
  drawWorld(ctx, w, { t: G.t, pos: id => { const p = w.P[id]; return { x: p.pos.x, y: p.pos.y, show: p.mode === 'at' || p.mode === 'walk' }; }, windows: w.P.filter(p => p.mode === 'window').map(p => p.id), teaOpen: w.P.some(p => p.loc === 'teastall' && p.mode === 'at') });
}
World.prototype.addHeat = World.prototype.addHeat || function (a, n) { a.heat += n; };
/* ---- boot ---- */
buildStatic();
$('#bStart').onclick = () => {
  $('#genMsg').textContent = 'Simulating two days in Rangpur…';
  setTimeout(() => { const s = parseInt($('#seedIn').value, 10) || 42; newGame(s, $('#diffIn').value); $('#title').style.display = 'none'; }, 30);
};
requestAnimationFrame(frame);
window.RANGPUR = { get G() { return G; }, newGame, ask: (id, k, a) => { curV = id; G.log[id] ||= []; ask(k, a); }, search: doSearchUI, openAccuse, pickA, runScene, judge };
