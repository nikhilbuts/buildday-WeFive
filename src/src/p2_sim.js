/* ================= 3. VILLAGE SIMULATION ================= */
const LOC_IDS = Object.keys(LOCS);
const LOC_IX = Object.fromEntries(LOC_IDS.map((k, i) => [k, i]));
const MODES = { sleep: 0, window: 1, at: 2, walk: 3, away: 4 };
const MODE_NAMES = ['sleep', 'window', 'at', 'walk', 'away'];
const MOTIVE_KINDS = new Set(['debt', 'refused', 'demand', 'grudge', 'jealous']);
const JUICE = { debt: 3, refused: 4, demand: 4, grudge: 3, jealous: 3, quarrel: 2, cash: 1, away: 2, theft: 1, asked: 5, suspects: 6, seen: 6, plant: 6, threat: 7, met: 5, searched: 3, found: 6 };
const WHISPER_KINDS = new Set(['asked', 'suspects', 'seen', 'plant', 'threat', 'met', 'searched', 'found']);
function darkness(t) { const h = hourOf(t); if (h >= 6.5 && h < 17.5) return 0; if (h >= 17.5 && h < 19.5) return (h - 17.5) / 2; if (h >= 5 && h < 6.5) return 1 - (h - 5) / 1.5; return 1; }
const nightOf = t => dayOf(t - 12 * 60); // the night that began on the evening of day N

class World {
  constructor(seed, diff) {
    this.seed = seed; this.diff = diff; this.R = new RNG(seed);
    this.t = 0; this.N = 5 * DAY + 2;
    this.P = PEOPLE.map((d, i) => ({
      id: i, d, home: 'h' + i, pos: { x: d.home[0], y: d.home[1] + 24 }, loc: 'h' + i, dest: 'h' + i, path: [], mode: 'sleep',
      acts: [], scripts: [], script: null, ev: [], mem: [], rum: new Map(), op: new Array(12).fill(0), money: 0, heat: 0,
      gossip: { gossipy: .9, curious: .6, proud: .4, nervous: .25, grumpy: .22 }[d.pers], lastSaw: {}, timeErr: 0, told: new Set(), arr: [],
    }));
    this.debts = []; this.rumors = []; this.prints = {}; this.drops = {}; this.marks = {}; this.hooks = {}; this.extra = {};
    this.box = { loc: 'dairy', found: false, hist: [{ t: 0, loc: 'dairy' }] }; this.whispers = []; this.live = false; this.shown = {};
    this.culprit = -1; this.friend = -1; this.away = -1; this.rain = null; this.moves = 0;
    this.lx = this.P.map(() => new Float32Array(this.N)); this.ly = this.P.map(() => new Float32Array(this.N));
    this.lm = this.P.map(() => new Uint8Array(this.N)); this.ll = this.P.map(() => new Uint8Array(this.N));
    this.setup();
  }
  setup() {
    const R = this.R, P = this.P;
    // attire
    const sh = R.shuffle(SHAWLS.slice()).slice(0, 7);
    const adults = P.filter(p => p.id !== KID);
    const order = R.shuffle(adults.slice());
    order.forEach((p, i) => { p.shawl = i < 7 ? sh[i] : R.pick(sh); });
    P[KID].shawl = { k: 'yellow', c: '#d9b422' };
    const cnt = {};
    for (const p of R.shuffle(adults.slice())) {
      let s; do { s = R.pick(SHOES); } while ((cnt[s] || 0) >= 3);
      cnt[s] = (cnt[s] || 0) + 1; p.shoe = s;
      p.size = p.d.build === 'tall' ? 'large' : p.d.build === 'short' ? 'small' : R.pick(['large', 'small']);
    }
    P[KID].shoe = 'rubber chappals'; P[KID].size = 'tiny';
    const im = R.shuffle(ITEMS_M.slice()), iff = R.shuffle(ITEMS_F.slice());
    for (const p of P) p.item = p.id === KID ? 'a tin whistle' : p.d.sex === 'f' ? iff.pop() : im.pop();
    const maxErr = this.diff === 'easy' ? 25 : 60;
    for (const p of P) p.timeErr = R.int(-maxErr, maxErr);
    const MONEY = { [SEC]: [7000, 12000], [MILK]: [900, 3000], [TEA]: [700, 2500], [FARM]: [300, 2500], [POT]: [150, 1200], [WEAVE]: [150, 1200], [PRIEST]: [900, 3500], [TEACH]: [3000, 6000], [SARP]: [8000, 15000], [SHOP]: [3000, 8000], [TAILOR]: [300, 2000], [KID]: [10, 40] };
    for (const p of P) p.money = R.int(...MONEY[p.id]);
    // opinions
    for (const a of P) for (const b of P) if (a !== b) a.op[b.id] = R.int(-15, 35);
    for (const a of P) { a.op[KID] = R.int(15, 50); P[KID].op[a.id] = R.int(0, 50); a.op[a.id] = 0; }
    const pool = [MILK, TEA, FARM, POT, WEAVE, PRIEST, TEACH, SARP, SHOP, TAILOR];
    const pairs = () => { const s = R.shuffle(pool.slice()); return [s[0], s[1]]; };
    for (let k = 0; k < 2; k++) { const [x, y] = pairs(); const v = R.int(60, 85); P[x].op[y] = v; P[y].op[x] = v - R.int(0, 12); }
    for (let k = 0; k < 2; k++) { const [x, y] = pairs(); P[x].op[y] = R.int(-60, -30); P[y].op[x] = R.int(-55, -25); }
    // away person (night two) — decided up front because they leave on the evening bus
    this.awayCand = R.chance(.6) ? R.pick([TEACH, TAILOR, WEAVE, POT, SHOP, PRIEST]) : -1;
    // debts & grudges
    const debtors = R.shuffle(pool.filter(i => i !== SARP && i !== SHOP).slice()).slice(0, 4);
    for (const d of debtors) {
      const cr = R.pick([SEC, SEC, SARP, SHOP, TEACH].filter(c => c !== d));
      const amt = R.pick([2000, 3000, 4000, 5000, 6000, 8000]);
      this.debts.push({ d, c: cr, amt, paid: false });
      P[d].op[cr] -= R.int(0, 15);
      this.newRumor('debt', d, cr, cr === SEC ? 'dairy' : 'h' + cr, amt, cr, [P[d], P[cr], P[R.pick(pool)]]);
    }
    const WHY = ['the co-op docked his milk money for "watering"', 'the co-op refused him an advance from the welfare fund', 'Hasmukh-bhai shamed him at the last co-op meeting', 'the co-op cancelled his membership for a month'];
    const gr = R.shuffle(pool.slice()).slice(0, 2);
    for (const g of gr) {
      P[g].op[SEC] = R.int(-60, -35); P[SEC].op[g] -= 10;
      const why = R.pick(WHY).replace(/his/g, P[g].d.sex === 'f' ? 'her' : 'his').replace(/him/g, P[g].d.sex === 'f' ? 'her' : 'him');
      this.newRumor('grudge', g, SEC, 'dairy', 0, g, [P[g], P[R.pick(pool)], P[R.pick(pool)]], { why });
    }
    // scheduled village events
    const payee = R.pick([MILK, FARM]);
    this.addExtra(1, MILK, { t0: T(1, 10, 0), t1: T(1, 10, 50), dest: 'dairy', mode: 'at', prio: 2 });
    this.addExtra(1, FARM, { t0: T(1, 10, 5), t1: T(1, 10, 50), dest: 'dairy', mode: 'at', prio: 2 });
    this.addExtra(1, SEC, { t0: T(1, 9, 50), t1: T(1, 11, 0), dest: 'dairy', mode: 'at', prio: 2 });
    this.hook(T(1, 10, 30), () => {
      const p = P[payee]; if (p.loc !== 'dairy') return;
      const amt = R.pick([400, 600, 800]); p.op[SEC] -= 18; p.money -= 0;
      const wit = P.filter(x => x.loc === 'dairy' && x.mode === 'at');
      this.addEv(wit, { type: 'docked', a: SEC, b: payee, amt, loc: 'dairy' });
      this.newRumor('grudge', payee, SEC, 'dairy', amt, payee, wit, { why: `Hasmukh-bhai docked ₹${amt} from ${p.d.sex === 'f' ? 'her' : 'his'} milk payment in front of everyone` });
    });
    const attendees = [SEC, SARP, PRIEST, TEACH, ...R.shuffle(pool.filter(i => ![SARP, PRIEST, TEACH].includes(i))).slice(0, 3)].filter(i => i !== this.awayCand);
    this.cashAmt = R.pick([18500, 21000, 24500, 27250, 31000]);
    for (const i of attendees) this.addExtra(2, i, { t0: T(2, 19, 0) + R.int(-10, 5), t1: T(2, 20, 0), dest: 'dairy', mode: 'at', prio: 2 });
    this.addExtra(2, SEC, { t0: T(2, 18, 45), t1: T(2, 21, 0), dest: 'dairy', mode: 'at', prio: 2 });
    this.hook(T(2, 19, 35), () => {
      const wit = P.filter(x => x.loc === 'dairy' && x.mode === 'at');
      this.addEv(wit, { type: 'meeting', a: SEC, amt: this.cashAmt, loc: 'dairy' });
      this.newRumor('cash', SEC, SEC, 'dairy', this.cashAmt, SEC, wit);
    });
    if (this.awayCand >= 0) {
      const a = this.awayCand;
      this.addExtra(2, a, { t0: T(2, 17, 0), t1: T(3, 0, 0), dest: 'road', mode: 'away', prio: 4 });
      this.addExtra(3, a, { t0: T(3, 0, 0), t1: T(3, 8, 20), dest: 'road', mode: 'away', prio: 4 });
      this.hook(T(2, 17, 0), () => {
        const wit = P.filter(x => x.id !== a && x.mode === 'at' && dist(x.pos, P[a].pos) < 400).slice(0, 4);
        this.newRumor('away', a, a, 'road', 0, a, [P[a], ...wit, P[TEA]]);
      });
    }
    this.hook(T(2, 20, 0), () => this.planCrime());
    this.hook(T(3, 7, 0), () => this.morningAfter());
  }
  addExtra(day, who, act) { ((this.extra[day] ||= {})[who] ||= []).push(act); }
  hook(t, fn) { (this.hooks[t] ||= []).push(fn); }
  addEv(list, e) { e.t = this.t; for (const x of list) x.ev.push(e); }
  newRumor(kind, about, a2, loc, amt, origin, knowers, extra) {
    const r = Object.assign({ id: this.rumors.length, kind, about, a2, loc, amt, t: this.t, origin }, extra || {});
    this.rumors.push(r);
    for (const k of knowers) if (k) this.give(k, r, null, 0, null);
    return r;
  }
  give(k, r, from, hops, src) {
    if (k.rum.has(r.id)) return false;
    let c;
    if (src) { c = Object.assign({}, src, { from, hops, via: src.from != null ? [...(src.via || []), src.from].slice(-2) : [], first: false }); }
    else c = Object.assign({}, r, { from: null, hops: 0, via: [], first: true });
    c.rt = this.t; k.rum.set(r.id, c);
    if (k.id === this.culprit && this.live) {
      if (c.about === k.id && ['asked', 'suspects', 'seen', 'met'].includes(c.kind)) this.addHeat(k, c.kind === 'suspects' ? 22 : 14);
      if (c.kind === 'searched' && (c.loc === 'dairy' || c.loc === this.box.loc)) this.addHeat(k, 10);
    }
    return true;
  }
  buildDay(a, d) {
    const R = this.R, r = ROUTINES[a.id], base = (d - 1) * DAY, j = () => R.int(-15, 15);
    const wake = base + r.wake * 60 + j(), sleep = base + r.sleep * 60 + j();
    const acts = [{ t0: base, t1: wake, dest: a.home, mode: 'sleep', prio: 0 }];
    const ent = r.r.map(([hr, dest]) => [base + hr * 60 + j(), dest]);
    for (let k = 0; k < ent.length; k++) {
      const t0 = Math.max(ent[k][0], wake), t1 = k + 1 < ent.length ? ent[k + 1][0] : sleep;
      let dest = ent[k][1];
      if (dest === 'rounds') {
        const stops = ['teastall', 'kirana', 'h7', 'h8', 'h0', 'h10'];
        stops.forEach((s, i) => acts.push({ t0: t0 + i * 25, t1: Math.min(t1, t0 + i * 25 + 25), dest: s, mode: 'at', prio: 1 }));
        continue;
      }
      if (dest === 'social') dest = a.d.pers === 'gossipy' ? 'teastall' : R.pick(SOCIAL);
      if (dest === 'home') dest = a.home;
      acts.push({ t0, t1, dest, mode: 'at', prio: 1 });
    }
    acts.push({ t0: sleep, t1: base + DAY, dest: a.home, mode: 'sleep', prio: 0 });
    const ex = (this.extra[d] || {})[a.id]; if (ex) acts.push(...ex);
    a.acts = acts;
    // daily income
    const INC = { [SEC]: 250, [MILK]: 180, [TEA]: 120, [FARM]: 90, [POT]: 60, [WEAVE]: 60, [PRIEST]: 100, [TEACH]: 300, [SARP]: 250, [SHOP]: 200, [TAILOR]: 90, [KID]: 0 };
    a.money += INC[a.id];
  }
  actAt(a, t) {
    let best = null;
    for (const x of a.acts) if (t >= x.t0 && t < x.t1 && (!best || x.prio >= best.prio)) best = x;
    return best ? { dest: best.dest, mode: best.mode } : { dest: a.home, mode: 'sleep' };
  }
  spot(id, dest) {
    const L = LOCS[dest];
    if (L.home === id) return { x: L.x, y: L.y + 26 };
    if (L.home != null) return { x: L.x + 22, y: L.y + 30 };
    if (L.offmap) return { x: L.x, y: L.y };
    const ang = id * 2.399 + dest.length * 0.7, r = 26 + (id % 3) * 10;
    return { x: L.x + Math.cos(ang) * r, y: L.y + Math.sin(ang) * r * 0.75 + 6 };
  }
  route(a, dest) {
    const sp = this.spot(a.id, dest), L = LOCS[dest], C = LOCS.chowk;
    if (dist(a.pos, L) < 290 || dist(a.pos, C) < 160 || dist(L, C) < 160) return [sp];
    const cj = { x: C.x + ((a.id * 37) % 40) - 20, y: C.y + ((a.id * 53) % 40) - 20 };
    return [cj, sp];
  }
  muddy(t) { return this.rain && t >= this.rain.t0 && t < T(3, 7, 0); }
  onArrive(a) {
    const t = this.t; a.arr.push({ t, loc: a.loc });
    if (this.muddy(t) && !LOCS[a.loc].offmap) {
      (this.prints[a.loc] ||= []).push({ who: a.id, t, rain: this.raining, shoe: a.shoe, size: a.size, toward: null });
    }
  }
  onDepart(a, from, to) {
    const pl = this.prints[from]; if (!pl) return;
    for (let i = pl.length - 1; i >= 0; i--) if (pl[i].who === a.id && pl[i].toward == null && this.t - pl[i].t < 180) { pl[i].toward = to; break; }
  }
  stepAgent(a) {
    const t = this.t;
    if (!a.script && a.scripts.length && a.scripts[0].start <= t) { a.script = a.scripts.shift(); a.script.i = 0; }
    let want;
    if (a.script) {
      const s = a.script.steps[a.script.i];
      want = { dest: s.dest, mode: s.mode || 'at' };
      if (a.loc === s.dest && !a.path.length) {
        if (s.at == null) { s.at = t; if (s.onArrive) s.onArrive(a, s); }
        if (t - s.at >= (s.stay || 0)) { a.script.i++; if (a.script.i >= a.script.steps.length) a.script = null; }
      }
    } else want = this.actAt(a, t);
    if (want.dest !== a.dest) {
      if (a.loc) this.onDepart(a, a.loc, want.dest);
      a.dest = want.dest; a.path = this.route(a, want.dest); a.loc = null;
    }
    if (a.path.length) {
      let rem = 55;
      while (rem > 0 && a.path.length) {
        const p = a.path[0], dx = p.x - a.pos.x, dy = p.y - a.pos.y, d = Math.hypot(dx, dy);
        if (d <= rem) { a.pos.x = p.x; a.pos.y = p.y; a.path.shift(); rem -= d; } else { a.pos.x += dx / d * rem; a.pos.y += dy / d * rem; rem = 0; }
      }
      if (!a.path.length) { a.loc = a.dest; this.onArrive(a); }
      a.mode = 'walk';
      return;
    }
    a.loc = a.dest;
    let m = want.mode;
    if (m === 'at' && a.loc === a.home && this.dk > 0.5) m = 'window';
    if (LOCS[a.loc].offmap) m = 'away';
    a.mode = m;
  }
  step() {
    const t = this.t;
    if (t % DAY === 0) for (const a of this.P) this.buildDay(a, dayOf(t));
    this.dk = darkness(t);
    this.raining = !!(this.rain && t >= this.rain.t0 && t < this.rain.t1);
    const hk = this.hooks[t]; if (hk) for (const fn of hk) fn();
    for (const a of this.P) this.stepAgent(a);
    if (t % 5 === 0) this.interactions();
    if (this.dk > 0.5) this.sightings();
    if (t < this.N) for (const a of this.P) {
      this.lx[a.id][t] = a.pos.x; this.ly[a.id][t] = a.pos.y; this.lm[a.id][t] = MODES[a.mode];
      this.ll[a.id][t] = a.loc ? LOC_IX[a.loc] : 255;
    }
    this.t++;
  }
  runUntil(t) { while (this.t < t && this.t < this.N - 1) this.step(); }
  /* ---- social life ---- */
  interactions() {
    const groups = {};
    for (const a of this.P) if (a.mode === 'at' && a.loc) (groups[a.loc] ||= []).push(a);
    for (const loc in groups) {
      const g = groups[loc]; if (g.length < 2) continue;
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        if (!this.R.chance(0.06)) continue;
        if (this.R.chance(.5)) this.interact(g[i], g[j], loc, g); else this.interact(g[j], g[i], loc, g);
      }
    }
  }
  interact(a, b, loc, g) {
    const R = this.R, t = this.t, day = dayOf(t), P = this.P;
    const wit = g.filter(x => x !== a && x !== b);
    const kid = a.id === KID || b.id === KID;
    const oab = a.op[b.id], oba = b.op[a.id];
    const bump = (x, y, v) => { x.op[y.id] = clamp(x.op[y.id] + v, -100, 100); };
    const debt = this.debts.find(d => !d.paid && ((d.c === a.id && d.d === b.id) || (d.c === b.id && d.d === a.id)));
    if (debt && !kid && debt.lastDemand !== day && R.chance(.4)) {
      const cr = P[debt.c], db = P[debt.d]; debt.lastDemand = day;
      if (db.money > debt.amt + 600 && R.chance(.5)) {
        db.money -= debt.amt; cr.money += debt.amt; debt.paid = true; bump(cr, db, 10);
        this.addEv([cr, db], { type: 'repaid', a: db.id, b: cr.id, amt: debt.amt, loc }); return;
      }
      bump(db, cr, -12); bump(cr, db, -5); db.humil = (db.humil || 0) + 1;
      this.addEv([cr, db, ...wit], { type: 'demand', a: cr.id, b: db.id, amt: debt.amt, loc });
      this.newRumor('demand', db.id, cr.id, loc, debt.amt, wit.length ? wit[0].id : cr.id, [cr, db, ...wit]);
      if (this.live && wit.length) this.whisper(`At ${LOCS[loc].name}: ${callName(cr.id)} loudly demands ${callName(db.id)} return ₹${debt.amt}.`, 'life');
      return;
    }
    if (!kid && a.money < 350 && a.askDay !== day && oab > -5 && b.money > 1200 && R.chance(.5)) {
      a.askDay = day; const amt = R.pick([500, 1000, 1500, 2000, 3000]);
      if (oba > 20 && R.chance(.55)) {
        b.money -= amt; a.money += amt; this.debts.push({ d: a.id, c: b.id, amt, paid: false }); bump(a, b, 10);
        this.addEv([a, b], { type: 'lent', a: b.id, b: a.id, amt, loc });
        this.newRumor('debt', a.id, b.id, loc, amt, b.id, [a, b]);
      } else {
        bump(a, b, -16); a.refused = (a.refused || 0) + 1;
        this.addEv([a, b, ...wit], { type: 'refused', a: b.id, b: a.id, amt, loc });
        this.newRumor('refused', a.id, b.id, loc, amt, b.id, [a, b, ...wit]);
      }
      return;
    }
    if (!kid && Math.min(oab, oba) < -25 && R.chance(.3)) {
      bump(a, b, -10); bump(b, a, -10);
      const topic = R.pick(['an old boundary wall', 'unpaid money', 'who said what at the last meeting', 'a stray buffalo in the crops', 'the fair committee']);
      this.addEv([a, b, ...wit], { type: 'quarrel', a: a.id, b: b.id, loc, topic });
      this.newRumor('quarrel', a.id, b.id, loc, 0, wit.length ? wit[0].id : a.id, [a, b, ...wit], { topic });
      if (b.id === SEC) bump(a, b, -4);
      if (this.live) this.whisper(`At ${LOCS[loc].name}: ${callName(a.id)} and ${callName(b.id)} are shouting about ${topic}.`, 'life');
      return;
    }
    if (oab < 0 && oba < 0 && Math.max(oab, oba) > -45 && R.chance(.12)) {
      bump(a, b, 15); bump(b, a, 15); this.addEv([a, b], { type: 'makeup', a: a.id, b: b.id, loc });
      if (this.live) this.whisper(`At ${LOCS[loc].name}: ${callName(a.id)} and ${callName(b.id)} share a cup of chai and make up.`, 'life');
      return;
    }
    if (!kid && a.id !== SEC && b.id !== SEC && a.op[SEC] < -30 && loc !== 'dairy' && R.chance(.25) && a.mutterDay !== day) {
      a.mutterDay = day;
      this.addEv([a, b, ...wit], { type: 'mutter', a: a.id, b: b.id, loc });
      this.newRumor('jealous', a.id, SEC, loc, 0, b.id, [a, b, ...wit]);
      return;
    }
    const seller = (loc === 'kirana' && (a.id === SHOP || b.id === SHOP)) ? P[SHOP] : (loc === 'teastall' && (a.id === TEA || b.id === TEA)) ? P[TEA] : null;
    if (seller && R.chance(.5)) {
      const buyer = seller === a ? b : a; const amt = R.int(10, 80);
      if (buyer.money > amt) { buyer.money -= amt; seller.money += amt; bump(buyer, seller, 1); }
      this.addEv([a, b], { type: 'bought', a: buyer.id, b: seller.id, amt, loc });
      return;
    }
    bump(a, b, R.int(1, 3)); bump(b, a, R.int(1, 3));
    this.addEv([a, b], { type: 'chat', a: a.id, b: b.id, loc });
    this.gossip(a, b, loc); this.gossip(b, a, loc);
  }
  gossip(a, b, loc) {
    const R = this.R;
    if (!R.chance(a.gossip)) return;
    const c = [...a.rum.values()].filter(c => !b.rum.has(c.id) && c.about !== b.id && !(a.id === this.culprit && c.about === a.id && MOTIVE_KINDS.has(c.kind)));
    if (!c.length) return;
    let tot = 0; const w = c.map(x => { const v = (JUICE[x.kind] || 1) * (this.t - x.rt < 600 ? 2 : 1); tot += v; return v; });
    let r = R.next() * tot, pick = c[0];
    for (let i = 0; i < c.length; i++) { r -= w[i]; if (r <= 0) { pick = c[i]; break; } }
    const cp = Object.assign({}, pick);
    if (R.chance(a.d.pers === 'gossipy' ? .35 : .18)) this.distort(cp);
    if (this.give(b, this.rumors[pick.id], a.id, pick.hops + 1, cp) && this.live && WHISPER_KINDS.has(pick.kind)) {
      const k = pick.id; this.shown[k] = (this.shown[k] || 0) + 1;
      if (this.shown[k] <= 2) this.whisper(`At ${LOCS[loc] ? LOCS[loc].name : 'the lane'}: ${callName(a.id)} tells ${callName(b.id)} that ${rumorText(cp)}.`, pick.kind);
    }
  }
  distort(c) {
    const R = this.R;
    if (c.amt && R.chance(.7)) { c.amt = Math.round(c.amt * R.pick([1.5, 2]) / 500) * 500; c.dist = true; return; }
    if (c.kind === 'asked') { c.kind = 'suspects'; c.dist = true; return; }
    if (c.kind === 'seen') { c.st = (c.st || c.t) + R.pick([-1, 1]) * R.int(30, 75); c.dist = true; return; }
    if (c.kind === 'quarrel') { c.loc = R.pick(['teastall', 'chowk', 'kirana', 'temple']); c.dist = true; }
  }
  whisper(text, kind) { if (!this.live) return; this.whispers.push({ t: this.t, text, kind }); if (typeof onWhisper === 'function') onWhisper(); }
  /* ---- seeing in the dark ---- */
  litAt(pos) {
    const n = this.P;
    for (const id of ['chowk', 'dairy', 'temple']) { const L = LOCS[id]; if (Math.hypot(L.x - pos.x, L.y - pos.y) < L.lamp) return true; }
    if (n.some(p => p.loc === 'teastall' && p.mode === 'at') && Math.hypot(LOCS.teastall.x - pos.x, LOCS.teastall.y - pos.y) < 100) return true;
    for (const p of n) if (p.mode === 'window' && Math.hypot(p.d.home[0] - pos.x, p.d.home[1] - pos.y) < 55) return true;
    return false;
  }
  nearestPlace(pos) {
    let best = 'chowk', bd = 1e9;
    for (const k of LOC_IDS) { const L = LOCS[k]; if (L.offmap) continue; const d = Math.hypot(L.x - pos.x, L.y - pos.y); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  sightings() {
    const t = this.t, rain = this.raining;
    const vis = this.P.filter(s => s.mode === 'walk' || s.mode === 'at');
    if (!vis.length) return;
    const obs = this.P.filter(o => o.mode === 'walk' || o.mode === 'at' || o.mode === 'window');
    for (const s of vis) {
      const lit = this.litAt(s.pos);
      let place = null;
      for (const o of obs) {
        if (o === s) continue;
        const d = dist(o.pos, s.pos);
        let cr = lit ? 120 : 45, vr = lit ? 270 : 130;
        if (rain) { cr *= .85; vr *= .85; }
        if (o.mode === "window") { cr *= .9; vr *= .95; }
        if (d > vr) continue;
        place ||= this.nearestPlace(s.pos);
        const clear = d <= cr, attire = clear || d <= vr * .85;
        const last = o.lastSaw[s.id];
        if (last && t - last.t1 <= 3 && last.place === place) { last.t1 = t; last.clear ||= clear; last.attire ||= attire; last.minD = Math.min(last.minD, d); }
        else { const e = { kind: 'saw', s: s.id, t0: t, t1: t, place, clear, attire, lit, rain, minD: d }; o.mem.push(e); o.lastSaw[s.id] = e; }
      }
    }
  }
  /* ---- night summaries from the log ---- */
  segs(id, t0, t1) {
    const out = []; let cur = null;
    for (let t = t0; t < t1; t++) {
      const m = this.lm[id][t], l = this.ll[id][t];
      const key = m === 3 ? 'walk' : m + ':' + l;
      if (cur && cur.key === key) { cur.t1 = t + 1; continue; }
      cur = { key, t0: t, t1: t + 1, act: MODE_NAMES[m], loc: m === 3 ? null : LOC_IDS[l] };
      out.push(cur);
    }
    // fold walks into the following stop & merge sleep/window splits shorter than 4 min
    const res = [];
    for (let i = 0; i < out.length; i++) {
      const s = out[i];
      if (s.act === 'walk') { const nx = out[i + 1]; if (nx) nx.from = res.length ? res[res.length - 1].loc : null, nx.walkT = s.t0; continue; }
      const prev = res[res.length - 1];
      if (prev && prev.loc === s.loc && (prev.act === s.act || s.t1 - s.t0 < 4)) { prev.t1 = s.t1; continue; }
      res.push({ t0: s.walkT != null ? s.walkT : s.t0, t1: s.t1, act: s.act, loc: s.loc });
    }
    return res;
  }
}
