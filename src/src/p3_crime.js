/* ================= CRIME + TESTIMONY ================= */
const N = i => callName(i);
const pro = i => PEOPLE[i].sex === 'f' ? 'she' : 'he';
const obj = i => PEOPLE[i].sex === 'f' ? 'her' : 'him';
const LN = k => LOCS[k] ? LOCS[k].name : k;
World.prototype.motiveScore = function (a) {
  const owed = this.debts.filter(d => d.d === a.id && !d.paid).reduce((s, d) => s + d.amt, 0);
  const press = Math.min(owed / (a.money + 400), 6);
  return press * 12 + (a.refused || 0) * 10 + (a.humil || 0) * 8 + Math.max(0, -a.op[SEC]) * .5 + this.R.range(0, 5);
};
World.prototype.planCrime = function () {
  const R = this.R, P = this.P;
  const cands = P.filter(a => a.id !== SEC && a.id !== KID && a.id !== this.awayCand);
  for (const a of P) a.motive = this.motiveScore(a);
  cands.sort((x, y) => y.motive - x.motive);
  const c = cands[0]; this.culprit = c.id; this.away = this.awayCand;
  this.rain = { t0: T(2, 21, 30) + R.int(0, 30), t1: T(3, 3, 50) + R.int(0, 40) };
  let best = null, bv = 39;
  for (const f of cands) if (f !== c) { const v = Math.min(f.op[c.id], c.op[f.id]); if (v > bv) { bv = v; best = f; } }
  if (best && R.chance(this.diff === 'easy' ? .5 : .7)) this.friend = best.id;
  const opts = [['stepwell', 2], ['store', 2], ['haystack', 2], [c.home, 1.5]];
  if (c.id === FARM) opts[2][1] += 3; if (c.id === PRIEST) opts[1][1] += 3; if (c.id === POT || c.id === WEAVE) opts[0][1] += 2;
  let tot = opts.reduce((s, o) => s + o[1], 0), r = R.next() * tot, hide = opts[0][0];
  for (const o of opts) { r -= o[1]; if (r <= 0) { hide = o[0]; break; } }
  this.hide0 = hide;
  const leave = T(2, 23, 50) + R.int(0, 80);
  const dropP = this.diff === 'easy' ? .85 : .5;
  c.scripts.push({
    start: leave, steps: [
      { dest: 'dairy', stay: R.int(6, 10), onArrive: (a) => {
        this.theftT = this.t; this.box.loc = null; this.box.hist.push({ t: this.t, loc: 'carried' });
        for (const o of this.P) if (o !== a && (o.mode === 'window' || o.mode === 'at' || o.mode === 'walk') && dist(o.pos, LOCS.dairy) < 330) o.mem.push({ kind: 'sound', t0: this.t, t1: this.t, place: 'dairy' });
        if (R.chance(dropP)) (this.drops.dairy ||= []).push({ owner: a.id, t: this.t, item: a.item });
      } },
      { dest: hide, stay: R.int(5, 9), onArrive: () => { this.box.loc = hide; this.box.hist.push({ t: this.t, loc: hide }); this.hideT = this.t; } },
      { dest: c.home, stay: 0 },
    ]
  });
  // other people awake on night two
  const honest = P.filter(x => x !== c && x.id !== TEA && x.id !== KID && x.id !== this.away && x.id !== this.friend);
  const reasons = ['the roof was leaking', 'the thunder kept me up', 'I had a toothache', 'I was worrying about the fair', 'the buffalo was restless'];
  for (const x of R.shuffle(honest.slice()).slice(0, R.int(2, 3))) {
    const t0 = T(2, 22, 30) + R.int(0, 210); x.acts.push({ t0, t1: t0 + R.int(50, 140), dest: x.home, mode: 'at', prio: 3 }); x.nightWhy = R.pick(reasons);
  }
  // someone living near the dairy is always restless around the time of the theft
  const nearD = honest.filter(x => !x.nightWhy).sort((x, y) => dist(LOCS[x.home], LOCS.dairy) - dist(LOCS[y.home], LOCS.dairy))[0];
  if (nearD) { nearD.acts.push({ t0: leave - 25, t1: leave + 70, dest: nearD.home, mode: 'at', prio: 3 }); nearD.nightWhy = reasons[nearD.id % reasons.length]; }
  // extend acts that cross midnight into the next day's plan
  for (const x of P) for (const a of x.acts) if (a.prio === 3 && a.t1 > T(3, 0, 0)) this.addExtra(3, x.id, { t0: T(3, 0, 0), t1: a.t1, dest: a.dest, mode: a.mode, prio: 3 });
  if (R.chance(.7)) { const s = T(2, 23, 30) + R.int(0, 60); P[KID].scripts.push({ start: s, steps: [{ dest: 'pond', stay: R.int(15, 30) }, { dest: P[KID].home, stay: 0 }] }); P[KID].nightOut = 'pond'; }
  if (c.id !== FARM && R.chance(.7)) { const s = T(3, 0, 40) + R.int(0, 50); P[FARM].scripts.push({ start: s, steps: [{ dest: 'fields', stay: 20 }, { dest: P[FARM].home, stay: 0 }] }); P[FARM].nightOut = 'fields'; }
  // who recognises whose things
  this.itemKnow = {};
  for (const o of P) { const ks = P.filter(k => k !== o && k.id !== KID).sort((x, y) => y.op[o.id] - x.op[o.id]).slice(0, 3).map(k => k.id); if (R.chance(.6)) ks.push(KID); this.itemKnow[o.id] = ks; }
};
World.prototype.morningAfter = function () {
  const P = this.P, c = this.P[this.culprit];
  for (const p of P) this.give(p, this.newRumor('theft', SEC, SEC, 'dairy', this.cashAmt, MILK, []), null, 0, null);
  const night = this.segs(c.id, T(2, 20, 0), T(3, 7, 0));
  const leaveSeg = night.find(s => s.t0 >= T(2, 23, 0) && s.loc !== c.home);
  const bed = night.filter(s => s.loc === c.home && s.t0 < (leaveSeg ? leaveSeg.t0 : T(3, 0, 0)));
  const bedT = bed.length ? bed[bed.length - 1].t0 : T(2, 21, 30);
  const pre = night.filter(s => s.t1 <= bedT);
  if (this.friend >= 0) {
    const f = this.friend, end = Math.ceil(((this.hideT || T(3, 1, 0)) + 30) / 15) * 15;
    const st = Math.max(bedT, T(2, 21, 15));
    c.alibi = [...pre.filter(s => s.t1 <= st), { t0: st, t1: end, act: 'cards', loc: 'h' + f, with: f }, { t0: end + 10, t1: T(3, 6, 0), act: 'sleep', loc: c.home }];
    P[f].cover = { t0: st, t1: end, who: c.id };
  } else c.alibi = [...pre, { t0: bedT, t1: T(3, 6, 0), act: 'sleep', loc: c.home }];
  // witnesses start talking about what they saw on the night of the theft
  for (const o of P) {
    if (o === c || o.id === this.friend) continue;
    for (const e of o.mem) if (e.kind === 'saw' && e.attire && e.t0 > T(2, 22, 0) && e.t0 < T(3, 5, 0) && e.s !== o.id) {
      this.newRumor('seen', e.clear ? e.s : -1, o.id, e.place, 0, o.id, [o], { st: e.t0 + o.timeErr, obs: o.id, clear: e.clear, shawl: P[e.s].shawl.k, build: P[e.s].d.build });
    }
  }
};
/* claims about one's own night */
World.prototype.claimSegs = function (id) {
  const p = this.P[id];
  if (id === this.culprit) return p.alibi;
  const r15 = t => Math.round(t / 15) * 15;
  const s = this.segs(id, T(2, 20, 0), T(3, 7, 0)).map(x => ({ ...x, t0: r15(x.t0), t1: r15(x.t1) }));
  if (!p.cover) return s;
  const out = [], cv = p.cover;
  for (const x of s) {
    if (x.loc !== p.home || x.t1 <= cv.t0 || x.t0 >= cv.t1) { out.push(x); continue; }
    if (x.t0 < cv.t0) out.push({ ...x, t1: cv.t0 });
    out.push({ ...x, t0: Math.max(x.t0, cv.t0), t1: Math.min(x.t1, cv.t1), act: 'cards', with: cv.who });
    if (x.t1 > cv.t1) out.push({ ...x, t0: cv.t1, act: 'sleep' });
  }
  return out;
};
function descOf(shawl, build) { return `${BUILDW[build]} in a ${shawl} shawl`; }
function rumorText(c) {
  const amt = c.amt ? `₹${c.amt.toLocaleString('en-IN')}` : '';
  switch (c.kind) {
    case 'debt': return `${N(c.about)} owes ${c.a2 === SEC ? 'the co-op' : N(c.a2)} ${amt}`;
    case 'refused': return `${N(c.about)} begged ${N(c.a2)} for a loan of ${amt} and was turned away`;
    case 'demand': return `${N(c.a2)} shouted at ${N(c.about)} at ${LN(c.loc)} to pay back ${amt}`;
    case 'grudge': return `${N(c.about)} has hated Hasmukh-bhai ever since ${c.why}`;
    case 'jealous': return `${N(c.about)} keeps muttering that Hasmukh-bhai lives like a raja on co-op money`;
    case 'quarrel': return `${N(c.about)} and ${N(c.a2)} had a real shouting match at ${LN(c.loc)} about ${c.topic}`;
    case 'cash': return `Hasmukh-bhai counted ${amt} of fair money into the cashbox at the meeting`;
    case 'away': return `${N(c.about)} was away in Mehsana that night: took the evening bus and only came back in the morning`;
    case 'theft': return `the cashbox was gone when Bhikhabhai reached the dairy at dawn, and the lock was broken`;
    case 'seen': return `${N(c.obs)} saw ${c.clear && c.about >= 0 ? N(c.about) : 'someone, ' + descOf(c.shawl, c.build) + ','} near ${LN(c.loc)} ${approxTime(c.st)} on the night of the theft`;
    case 'asked': return c.a2 === c.about ? `the constable questioned ${N(c.about)}` : `the constable was asking ${N(c.a2)} about ${N(c.about)}`;
    case 'suspects': return `the constable thinks ${N(c.about)} took the cashbox!`;
    case 'searched': return `the constable searched ${LN(c.loc)}`;
    case 'found': return `the constable found the cashbox at ${LN(c.loc)}!`;
    default: return 'something happened';
  }
}
const VOICE = {
  gossipy: { open: ['Arre, kem cho saheb! Sit, sit, have some chai.', 'Oh-ho, constable-saheb! Come, listen…', 'Kem cho! I was hoping you would come to me.'], close: ['…and you did not hear it from me!', 'The whole village knows, bhai.', 'Hai Ram, what times.'] },
  grumpy: { open: ['Hmph. What now?', 'Ask quickly, I have work.', 'You again? Bolo.'], close: ['Now let me work.', "That's all.", 'Enough?'] },
  nervous: { open: ['J-ji saheb? Me?', 'Oh! I… yes, ask, ask.', 'Kem cho, saheb… is something wrong?'], close: ["Please don't write my name.", 'I hope that helps… I think.', 'That is all, I swear.'] },
  proud: { open: ["Kem cho, constable. You've come to the right person.", 'Of course. Ask.', 'Ah, finally someone sensible comes to me.'], close: ['I notice everything in this village.', 'Write that down properly.', 'Rangpur relies on people like me.'] },
  curious: { open: ['Are you a real police? Do you have a gun?', 'Kem cho uncle! Is it about the money box?', 'I know things! Ask me!'], close: ['Can I see your badge now?', "Don't tell Ba I said so!", 'Am I a detective too now?'] },
};
function segText(w, id, s, R) {
  const f = (t) => approxTime(t, R).replace(/^(around|about|maybe|near) /, '');
  switch (s.act) {
    case 'sleep': return R.pick([`I was fast asleep at home from ${f(s.t0)} till ${f(s.t1)}.`, `Sleeping, where else? I went to bed ${approxTime(s.t0, R)} and didn't stir till ${f(s.t1)}.`, `In my own bed, from ${f(s.t0)} until ${f(s.t1)}. The rain was loud.`]);
    case 'window': return `I was at home but awake (${w.P[id].nightWhy || "I couldn't sleep"}), sitting by the window from ${f(s.t0)} till ${f(s.t1)}.`;
    case 'cards': return id === w.culprit ? `I was at ${N(s.with)}'s house playing cards from ${f(s.t0)} till ${f(s.t1)}. Ask ${obj(s.with)}!` : `${N(s.with)} was at my house playing cards from ${f(s.t0)} till ${f(s.t1)}.`;
    case 'away': return `I wasn't even in Rangpur! I'd gone to Mehsana on the evening bus.`;
    default: return s.loc === w.P[id].home ? `I was at home from ${f(s.t0)} till ${f(s.t1)}.` : `I was at ${LN(s.loc)} from ${f(s.t0)} till ${f(s.t1)}.`;
  }
}
/* -------- answers: each returns {lines, clues} -------- */
function ansWhere(w, id, tq, R) {
  const segs = w.claimSegs(id);
  let i = segs.findIndex(s => tq >= s.t0 && tq < s.t1); if (i < 0) i = segs.reduce((b, s, k) => Math.abs(s.t0 - tq) < Math.abs(segs[b].t0 - tq) ? k : b, 0);
  const pick = segs.slice(Math.max(0, i - 1), i + 2);
  const lines = [`At ${approxTime(tq).replace(/^around /, '')}? ` + segText(w, id, segs[i], R)];
  for (const s of pick) if (s !== segs[i]) lines.push((s.t0 < segs[i].t0 ? 'Before that, ' : 'After that, ') + segText(w, id, s, R).replace(/^(\S)(\S)/, (m, c, d) => (c === 'I' && d !== 'n' ? c : c.toLowerCase()) + d));
  return { lines, clues: pick.map(s => ({ key: `claim:${id}:${s.t0}:${s.act}`, cat: 'testimony', type: 'claim', who: id, seg: { t0: s.t0, t1: s.t1, act: s.act, loc: s.loc, with: s.with }, text: `${N(id)} says: ${s.act === 'cards' ? (id === w.culprit ? `at ${N(s.with)}'s house playing cards` : `with ${N(s.with)} playing cards at home`) : s.act === 'sleep' ? 'asleep at home' : s.act === 'window' ? 'awake at home' : s.act === 'away' ? 'away in Mehsana' : 'at ' + LN(s.loc)} (${shortTime(s.t0)}–${shortTime(s.t1)})` })) };
}
function ansSaw(w, id, R) {
  const p = w.P[id], lines = [], clues = [];
  if (id === w.culprit) { lines.push(R.pick(["Nobody. I was asleep. Who goes out in such rain?", "See? What is there to see in the dark, saheb? I was sleeping.", "Nothing, nobody. I told you, I was " + (w.friend >= 0 ? `at ${N(w.friend)}'s` : 'asleep') + "."])); return { lines, clues }; }
  if (p.cover) { lines.push(`§1Only ${N(p.cover.who)}. ${cap(pro(p.cover.who))} was at my place playing cards, till ${approxTime(p.cover.t1, R)}.`); clues.push({ key: `vouch:${id}`, cat: 'testimony', type: 'vouch', who: p.cover.who, src: id, text: `${N(id)} vouches: ${N(p.cover.who)} was playing cards at ${obj(id)} house until ${shortTime(p.cover.t1)}` }); }
  const mem = p.mem.filter(e => (e.kind === 'saw' && e.attire || e.kind === 'sound') && e.t0 >= T(2, 21, 0) && e.t0 < T(3, 5, 30) && !(p.cover && e.s === p.cover.who));
  mem.sort((a, b) => a.t0 - b.t0);
  for (const e of mem.slice(0, 6)) {
    const tr = e.t0 + p.timeErr, at = approxTime(tr, R), pl = LN(e.place);
    if (e.kind === 'sound') { lines.push('§1' + R.pick([`I heard a clank from the dairy, like a lock giving way, ${at}.`, `${cap(at)} there was a metal sound from the dairy side. I thought it was the wind.`])); clues.push({ key: `sound:${id}`, cat: 'opportunity', type: 'sound', src: id, tRep: tr, text: `${N(id)} heard a lock-breaking clank at the dairy ${at}` }); continue; }
    const s = w.P[e.s];
    const light = e.lit ? R.pick(['in the lamp light', 'under the lantern']) : R.pick(['in the dark', 'through the rain']);
    if (e.clear) lines.push('§1' + R.pick([`I saw ${N(e.s)} near ${pl}, ${at}, ${light}.`, `${cap(at)}, ${N(e.s)} went by near ${pl}. Clear as day, ${light}.`, `${N(e.s)}, near ${pl}, ${at}. I'm certain.`]));
    else lines.push('§1' + R.pick([`Someone near ${pl}, ${at}: ${descOf(s.shawl.k, s.d.build)}. Couldn't see the face.`, `${cap(at)} there was ${descOf(s.shawl.k, s.d.build)} near ${pl}, ${light}. Who? I can't say.`]));
    clues.push({ key: `saw:${id}:${e.s}:${e.t0}`, cat: 'opportunity', type: 'sighting', src: id, subj: e.clear ? e.s : null, desc: e.clear ? null : { shawl: s.shawl.k, build: s.d.build }, place: e.place, tRep: tr, clear: e.clear, rain: e.rain, text: `${N(id)} saw ${e.clear ? N(e.s) : descOf(s.shawl.k, s.d.build)} near ${pl} ~${shortTime(tr)}${e.rain ? ' (raining)' : ''}` });
  }
  if (!lines.length) lines.push(R.pick(['Nobody, saheb. I slept like a stone.', 'I saw nothing. The rain, the dark… I was asleep.', 'Nothing. Ask the ones who stay up late.']));
  return { lines, clues };
}
function ansThink(w, id, about, R) {
  const p = w.P[id]; let op = p.op[about];
  if (id === w.culprit && about === SEC) op = 15;
  const band = op >= 60 ? R.pick(['like family to me', 'a gem of a person']) : op >= 30 ? R.pick(['a good sort', 'decent, honest']) : op >= 5 ? R.pick(['fine, decent enough', 'alright']) : op >= -15 ? R.pick(["someone I don't have much to do with", 'neither here nor there']) : op >= -40 ? R.pick(["someone I can't stand", 'a headache']) : R.pick(['a snake', 'trouble, pure trouble']);
  const lines = [`${N(about)}? ${cap(pro(about))} is ${band}.`], clues = [];
  const evs = p.ev.filter(e => (e.a === about || e.b === about) && ['refused', 'demand', 'quarrel', 'lent', 'makeup', 'docked'].includes(e.type));
  const e = evs[evs.length - 1];
  if (e) {
    const me = (x) => x === id;
    const txt = e.type === 'refused' ? (me(e.b) ? `When I asked ${obj(about)} for ₹${e.amt}, ${pro(about)} turned me away.` : me(e.a) ? `${cap(pro(about))} came begging me for ₹${e.amt}. I said no.` : `I saw ${obj(about)} beg ${N(e.a === about ? e.b : e.a)} for money.`)
      : e.type === 'demand' ? `I saw the shouting at ${LN(e.loc)} over ₹${e.amt}.` : e.type === 'quarrel' ? `We had words, about ${e.topic}.` : e.type === 'lent' ? `Money went between us, ₹${e.amt}.` : e.type === 'makeup' ? `We patched things up recently.` : `I was there when the co-op docked a payment.`;
    lines.push(txt);
  }
  if (!(id === w.friend && about === w.culprit)) {
    const mot = [...p.rum.values()].filter(c => c.about === about && MOTIVE_KINDS.has(c.kind));
    if (mot.length && id !== about) {
      const c = mot[Math.floor(R.next() * mot.length)];
      const src = c.first ? 'I know it myself' : `${N(c.from)} told me`;
      lines.push((c.first ? '§1' : '§2') + R.pick([`And between us (${src}): ${rumorText(c)}.`, `${cap(src)}: ${rumorText(c)}.`]));
      clues.push({ key: `mot:${about}:${c.id}:${id}`, cat: 'motive', type: 'motive', about, kind: c.kind, src: id, first: c.first, text: `${c.first ? '(firsthand) ' : '(secondhand) '}${rumorText(c)}, says ${N(id)}` });
    }
  } else lines.push(`Whatever people say, ${pro(about)} would never steal. Never!`);
  return { lines, clues };
}
function ansHeard(w, id, R) {
  const p = w.P[id];
  let rs = [...p.rum.values()].filter(c => c.about !== id && !p.told.has(c.id) && !(c.kind === 'seen' && c.obs === id) && !(c.kind === 'asked' && c.a2 === id) && !(id === w.culprit && MOTIVE_KINDS.has(c.kind) && c.about === id) && !(id === w.friend && c.about === w.culprit && MOTIVE_KINDS.has(c.kind)));
  rs.sort((a, b) => (JUICE[b.kind] || 1) - (JUICE[a.kind] || 1) || b.rt - a.rt);
  rs = rs.slice(0, 3);
  const lines = [], clues = [];
  for (const c of rs) {
    p.told.add(c.id);
    const lead = c.first ? R.pick(['I saw it with my own eyes:', 'I know this myself:']) : c.from === c.about ? `${N(c.from)} ${PEOPLE[c.from].sex === 'f' ? 'herself' : 'himself'} told me` : `${N(c.from)} told me${c.via.length ? ` (${pro(c.from)} had it from ${N(c.via[c.via.length - 1])})` : ''} that`;
    lines.push(`${c.first ? '§1' : '§2'}${lead} ${rumorText(c)}.`);
    const cat = MOTIVE_KINDS.has(c.kind) ? 'motive' : c.kind === 'seen' || c.kind === 'away' ? 'opportunity' : 'testimony';
    clues.push({ key: `rum:${c.id}:${id}`, cat, type: c.kind === 'away' ? 'away' : MOTIVE_KINDS.has(c.kind) ? 'motive' : 'rumor', about: c.about, kind: c.kind, src: id, first: c.first, desc: c.kind === 'seen' && !c.clear ? { shawl: c.shawl, build: c.build } : null, subj: c.kind === 'seen' && c.clear ? c.about : null, text: `${c.first ? '(firsthand) ' : '(secondhand) '}${rumorText(c)}, says ${N(id)}` });
  }
  if (!lines.length) lines.push(R.pick(['Nothing new, saheb.', "I've told you everything I know.", 'Village talk, nothing more.']));
  return { lines, clues };
}
function ansShow(w, id, cl, R) {
  const p = w.P[id], lines = [], clues = [];
  if (cl.type === 'footprint') {
    const wear = w.P.filter(q => q.id !== KID && q.shoe === cl.shoe && q.size === cl.size && !(id === w.culprit && q.id === id) && q.id !== id).map(q => N(q.id));
    lines.push(wear.length ? `${cap(cl.size)} ${cl.shoe}? ${wear.join(' and ')} ${wear.length > 1 ? 'wear' : 'wears'} those.` : `${cap(cl.size)} ${cl.shoe}… I can't think who.`);
    if (id === w.culprit && p.shoe === cl.shoe && p.size === cl.size) lines.push('(Their eyes flick down to their own feet.)');
  } else if (cl.type === 'item') {
    const o = cl.owner;
    if (id === o) lines.push(R.pick(['Not mine. Never seen it.', 'Wh-what? No. No idea whose that is.']), '(Their hand goes to a pocket, then away.)');
    else if (id !== w.culprit && id !== w.friend && (w.itemKnow[o] || []).includes(id)) {
      lines.push(R.pick([`Arre! That's ${N(o)}'s, I've seen ${obj(o)} with it a hundred times.`, `That's ${N(o)}'s. No doubt.`]));
      clues.push({ key: `itemid:${o}`, cat: 'evidence', type: 'itemid', about: o, src: id, text: `${N(id)} identifies ${cl.item} as ${N(o)}'s` });
    } else lines.push(R.pick(['Never seen it, saheb.', "Don't know whose that is."]));
  } else if (cl.type === 'cashbox') lines.push(R.pick(['The cashbox! Thank god. Who put it there?', 'Hai Ram… so it was hidden right here in Rangpur.']));
  else lines.push("I don't know what to tell you about that.");
  return { lines, clues };
}
function doSearch(w, loc, R) {
  const lines = [], clues = [];
  const pr = (w.prints[loc] || []).filter(x => x.who !== KID || loc !== 'dairy');
  const seen = new Set();
  for (const x of pr) {
    const k = x.shoe + x.size + x.rain; if (seen.has(k)) continue; seen.add(k);
    const tw = x.toward ? (LOCS[x.toward].home != null ? ' leading off toward the houses on the ' + (LOCS[x.toward].x < LOCS[loc].x ? 'west' : 'east') + ' side' : ` leading off toward ${LN(x.toward)}`) : '';
    lines.push(`Muddy footprints: ${x.size} ${x.shoe}, ${x.rain ? 'half-washed by the rain, so made while it was still raining' : 'sharp-edged, made after the rain stopped'}${tw ? ',' + tw : ''}.`);
    clues.push({ key: `fp:${loc}:${k}`, cat: 'evidence', type: 'footprint', loc, shoe: x.shoe, size: x.size, rain: x.rain, toward: x.toward, text: `${x.size} ${x.shoe} prints at ${LN(loc)} (${x.rain ? 'made in the rain' : 'after the rain'})${x.toward ? ', heading to ' + LN(x.toward) : ''}` });
  }
  for (const d of (w.drops[loc] || [])) { lines.push(`Half-buried in the mud: ${d.item}.`); clues.push({ key: `item:${loc}`, cat: 'evidence', type: 'item', loc, owner: d.owner, item: d.item, text: `Found ${d.item} at ${LN(loc)}` }); }
  if (w.box.loc === loc && !w.box.found) { w.box.found = true; lines.push(`THE CASHBOX! Stuffed ${loc === 'haystack' ? 'deep inside the haystack' : loc === 'stepwell' ? 'in a niche on the third landing of the step-well' : loc === 'store' ? 'behind sacks of ghee lamps' : 'under the grain bin'}. The lock is broken, the money still inside.`); clues.push({ key: 'box', cat: 'evidence', type: 'cashbox', loc, text: `Cashbox found at ${LN(loc)}` }); }
  if (!lines.length) lines.push(R.pick(['Nothing out of place.', 'You look carefully. Nothing here.', 'Just the usual dust and dung.']));
  return { lines, clues };
}
