'use strict';
/* ================= 1. UTIL ================= */
const WW = 1600, WH = 1000, DAY = 1440;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
class RNG {
  constructor(s) { this.f = mulberry32(s >>> 0); }
  next() { return this.f(); }
  int(a, b) { return a + Math.floor(this.f() * (b - a + 1)); }
  range(a, b) { return a + this.f() * (b - a); }
  pick(a) { return a[Math.floor(this.f() * a.length)]; }
  chance(p) { return this.f() < p; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
function hashSeed(...parts) { let h = 2166136261 >>> 0; const s = parts.join('|'); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const hourOf = t => ((t % DAY) + DAY) % DAY / 60;
const dayOf = t => Math.floor(t / DAY) + 1;
const T = (day, h, m = 0) => (day - 1) * DAY + h * 60 + m;
function clockStr(t) {
  const m = ((Math.round(t) % DAY) + DAY) % DAY; let h = Math.floor(m / 60); const mm = m % 60;
  const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`;
}
const HOURW = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function hourWord(h) { h = ((h % 24) + 24) % 24; if (h === 0) return 'midnight'; return HOURW[h % 12]; }
function approxTime(t, r) {
  const m = ((Math.round(t / 15) * 15) % DAY + DAY) % DAY; const h = Math.floor(m / 60), mm = m % 60;
  let s;
  if (mm === 0) s = h === 0 ? 'midnight' : `${hourWord(h)} o'clock`;
  else if (mm === 15) s = `quarter past ${hourWord(h)}`;
  else if (mm === 30) s = `half past ${hourWord(h)}`;
  else s = `quarter to ${hourWord(h + 1)}`;
  const pre = r ? r.pick(['around', 'about', 'maybe', 'near', 'around']) : 'around';
  return `${pre} ${s}`;
}
function shortTime(t) { const m = ((Math.round(t / 5) * 5) % DAY + DAY) % DAY; let h = Math.floor(m / 60); const mm = m % 60; const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return mm ? `${h}:${String(mm).padStart(2, '0')}${ap}` : `${h}${ap}`; }
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) { const v = attrs[k]; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (v !== false && v != null) e.setAttribute(k, v); }
  for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= 2. DATA ================= */
const LOCS = {
  chowk: { name: 'the chowk', x: 800, y: 500, lamp: 150 },
  dairy: { name: 'the dairy', x: 1075, y: 335, lamp: 110 },
  temple: { name: 'the temple', x: 565, y: 240, lamp: 90 },
  store: { name: 'the temple storeroom', x: 455, y: 200, hide: 1 },
  stepwell: { name: 'the step-well', x: 290, y: 515, hide: 1 },
  teastall: { name: 'the tea stall', x: 935, y: 600, lamp: 100 },
  kirana: { name: 'the kirana shop', x: 680, y: 625 },
  school: { name: 'the school', x: 1165, y: 665 },
  pond: { name: 'the pond', x: 1330, y: 835 },
  fields: { name: 'the fields', x: 1390, y: 185 },
  haystack: { name: 'the haystack', x: 1215, y: 112, hide: 1 },
  kiln: { name: "the potter's kiln", x: 185, y: 735 },
  road: { name: 'the Gandhinagar road', x: 1590, y: 470, offmap: 1 },
};
const PEOPLE = [
  { name: 'Hasmukh Patel', short: 'Hasmukh', hon: 'bhai', role: 'dairy co-op secretary', pers: 'proud', home: [1195, 470], sex: 'm', build: 'medium', skin: '#a8714a' },
  { name: 'Bhikhabhai Rabari', short: 'Bhikhabhai', hon: '', role: 'milkman', pers: 'grumpy', home: [1310, 585], sex: 'm', build: 'tall', skin: '#8a5a36' },
  { name: 'Kanta Shah', short: 'Kanta', hon: 'ben', role: 'tea-stall owner', pers: 'gossipy', home: [1005, 735], sex: 'f', build: 'short', skin: '#b07a52' },
  { name: 'Ramesh Chaudhary', short: 'Ramesh', hon: 'bhai', role: 'farmer', pers: 'grumpy', home: [1455, 330], sex: 'm', build: 'tall', skin: '#7d4f2e' },
  { name: 'Jivan Prajapati', short: 'Jivan', hon: 'bhai', role: 'potter', pers: 'nervous', home: [300, 850], sex: 'm', build: 'medium', skin: '#8f5d3a' },
  { name: 'Savita Vankar', short: 'Savita', hon: 'ben', role: 'weaver', pers: 'nervous', home: [420, 390], sex: 'f', build: 'short', skin: '#9a6842' },
  { name: 'Dinesh Joshi', short: 'Dinesh', hon: 'maharaj', role: 'temple priest', pers: 'proud', home: [665, 135], sex: 'm', build: 'medium', skin: '#b8835a' },
  { name: 'Meena Trivedi', short: 'Meena', hon: 'ben', role: 'schoolteacher', pers: 'proud', home: [1070, 875], sex: 'f', build: 'medium', skin: '#b3805a' },
  { name: 'Govind Desai', short: 'Govind', hon: 'bhai', role: 'sarpanch', pers: 'proud', home: [700, 365], sex: 'm', build: 'tall', skin: '#a06a42' },
  { name: 'Mahesh Modi', short: 'Mahesh', hon: 'bhai', role: 'kirana shopkeeper', pers: 'nervous', home: [555, 655], sex: 'm', build: 'short', skin: '#b4805a' },
  { name: 'Nathu Darji', short: 'Nathu', hon: 'bhai', role: 'tailor', pers: 'gossipy', home: [830, 835], sex: 'm', build: 'medium', skin: '#94603c' },
  { name: 'Chintu', short: 'Chintu', hon: '', role: 'curious child', pers: 'curious', home: [470, 835], sex: 'm', build: 'child', skin: '#a56f47' },
];
const SEC = 0, MILK = 1, TEA = 2, FARM = 3, POT = 4, WEAVE = 5, PRIEST = 6, TEACH = 7, SARP = 8, SHOP = 9, TAILOR = 10, KID = 11;
PEOPLE.forEach((p, i) => { LOCS['h' + i] = { name: i === KID ? "Chintu's house" : `${p.short}'s house`, x: p.home[0], y: p.home[1], home: i }; });
const callName = i => { const p = PEOPLE[i]; return p.hon ? `${p.short}-${p.hon}` : p.short; };
const SHAWLS = [
  { k: 'red', c: '#b3262a' }, { k: 'maroon', c: '#6e1f2a' }, { k: 'saffron', c: '#e07b1a' }, { k: 'indigo', c: '#2e3f7f' },
  { k: 'green', c: '#3f7a3a' }, { k: 'white', c: '#ece6d6' }, { k: 'brown', c: '#7a5230' }, { k: 'grey', c: '#7d7d7d' }, { k: 'pink', c: '#d65a8a' },
];
const SHOES = ['rubber chappals', 'leather mojaris', 'kolhapuri chappals', 'canvas shoes', 'gumboots'];
const ITEMS_M = ['a brass snuff tin', 'a bidi bundle tied with red thread', 'a copper ring etched with Ambe Ma', 'a folded bus ticket from Mehsana', 'a rudraksha bead on a broken string', 'a carved wooden comb', 'a small brass key on a black cord'];
const ITEMS_F = ['a piece of broken green glass bangle', 'a silver toe-ring', 'a red-and-gold hair clip', 'a tiny brass Krishna locket'];
const BUILDW = { tall: 'a tall figure', medium: 'someone of middling height', short: 'a short figure', child: 'a small figure, a child maybe' };
// routine: [hour, dest] ; 'home','social','rounds' resolved per day
const ROUTINES = {
  [SEC]: { wake: 6, sleep: 22, r: [[6.5, 'home'], [7, 'dairy'], [12.5, 'home'], [14, 'dairy'], [18, 'teastall'], [19, 'dairy'], [20.75, 'home']] },
  [MILK]: { wake: 4, sleep: 21, r: [[4, 'home'], [5.5, 'dairy'], [7, 'rounds'], [10, 'home'], [16, 'dairy'], [17.5, 'teastall'], [19, 'home']] },
  [TEA]: { wake: 5, sleep: 23.5, r: [[5.5, 'teastall'], [13, 'home'], [15, 'teastall'], [22.9, 'home']] },
  [FARM]: { wake: 5, sleep: 21.5, r: [[5.5, 'fields'], [12, 'home'], [14, 'fields'], [17.5, 'teastall'], [19.5, 'home']] },
  [POT]: { wake: 6, sleep: 22, r: [[6.5, 'kiln'], [12, 'home'], [13, 'kiln'], [17, 'social'], [19.5, 'home']] },
  [WEAVE]: { wake: 6, sleep: 22, r: [[6, 'home'], [11, 'kirana'], [11.6, 'home'], [17.5, 'social'], [19.5, 'home']] },
  [PRIEST]: { wake: 4, sleep: 21.5, r: [[4.5, 'temple'], [10, 'home'], [11, 'temple'], [13, 'home'], [16.5, 'temple'], [20.5, 'home']] },
  [TEACH]: { wake: 6, sleep: 22.5, r: [[7.5, 'school'], [13.5, 'school'], [16, 'kirana'], [16.7, 'social'], [19, 'home']] },
  [SARP]: { wake: 6, sleep: 22.5, r: [[7, 'chowk'], [9, 'dairy'], [10, 'home'], [16, 'chowk'], [18, 'teastall'], [20, 'home']] },
  [SHOP]: { wake: 6, sleep: 22, r: [[7, 'kirana'], [13, 'home'], [14, 'kirana'], [20, 'home']] },
  [TAILOR]: { wake: 7, sleep: 22.5, r: [[8, 'home'], [16, 'teastall'], [17.5, 'social'], [20, 'home']] },
  [KID]: { wake: 6.5, sleep: 21, r: [[7.5, 'school'], [13, 'home'], [14, 'pond'], [15.5, 'chowk'], [17, 'social'], [19, 'home']] },
};
const SOCIAL = ['teastall', 'temple', 'chowk', 'teastall', 'kirana'];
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
  for (const s of pick) if (s !== segs[i]) lines.push((s.t0 < segs[i].t0 ? 'Before that, ' : 'After that, ') + segText(w, id, s, R).replace(/^I/, 'I'));
  return { lines, clues: pick.map(s => ({ key: `claim:${id}:${s.t0}:${s.act}`, cat: 'testimony', type: 'claim', who: id, seg: { t0: s.t0, t1: s.t1, act: s.act, loc: s.loc, with: s.with }, text: `${N(id)} says: ${s.act === 'cards' ? (id === w.culprit ? `at ${N(s.with)}'s house playing cards` : `with ${N(s.with)} playing cards at home`) : s.act === 'sleep' ? 'asleep at home' : s.act === 'window' ? 'awake at home' : s.act === 'away' ? 'away in Mehsana' : 'at ' + LN(s.loc)} (${shortTime(s.t0)}–${shortTime(s.t1)})` })) };
}
function ansSaw(w, id, R) {
  const p = w.P[id], lines = [], clues = [];
  if (id === w.culprit) { lines.push(R.pick(["Nobody. I was asleep. Who goes out in such rain?", "See? What is there to see in the dark, saheb? I was sleeping.", "Nothing, nobody. I told you, I was " + (w.friend >= 0 ? `at ${N(w.friend)}'s` : 'asleep') + "."])); return { lines, clues }; }
  if (p.cover) { lines.push(`Only ${N(p.cover.who)}. ${cap(pro(p.cover.who))} was at my place playing cards, till ${approxTime(p.cover.t1, R)}.`); clues.push({ key: `vouch:${id}`, cat: 'testimony', type: 'vouch', who: p.cover.who, src: id, text: `${N(id)} vouches: ${N(p.cover.who)} was playing cards at ${obj(id)} house until ${shortTime(p.cover.t1)}` }); }
  const mem = p.mem.filter(e => (e.kind === 'saw' && e.attire || e.kind === 'sound') && e.t0 >= T(2, 21, 0) && e.t0 < T(3, 5, 30) && !(p.cover && e.s === p.cover.who));
  mem.sort((a, b) => a.t0 - b.t0);
  for (const e of mem.slice(0, 6)) {
    const tr = e.t0 + p.timeErr, at = approxTime(tr, R), pl = LN(e.place);
    if (e.kind === 'sound') { lines.push(R.pick([`I heard a clank from the dairy, like a lock giving way, ${at}.`, `${cap(at)} there was a metal sound from the dairy side. I thought it was the wind.`])); clues.push({ key: `sound:${id}`, cat: 'opportunity', type: 'sound', src: id, tRep: tr, text: `${N(id)} heard a lock-breaking clank at the dairy ${at}` }); continue; }
    const s = w.P[e.s];
    const light = e.lit ? R.pick(['in the lamp light', 'under the lantern']) : R.pick(['in the dark', 'through the rain']);
    if (e.clear) lines.push(R.pick([`I saw ${N(e.s)} near ${pl}, ${at}, ${light}.`, `${cap(at)}, ${N(e.s)} went by near ${pl}. Clear as day, ${light}.`, `${N(e.s)}, near ${pl}, ${at}. I'm certain.`]));
    else lines.push(R.pick([`Someone near ${pl}, ${at}: ${descOf(s.shawl.k, s.d.build)}. Couldn't see the face.`, `${cap(at)} there was ${descOf(s.shawl.k, s.d.build)} near ${pl}, ${light}. Who? I can't say.`]));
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
      lines.push(R.pick([`And between us (${src}): ${rumorText(c)}.`, `${cap(src)}: ${rumorText(c)}.`]));
      clues.push({ key: `mot:${about}:${c.id}:${id}`, cat: 'motive', type: 'motive', about, kind: c.kind, src: id, first: c.first, text: `${c.first ? '' : '(secondhand) '}${rumorText(c)}, says ${N(id)}` });
    }
  } else lines.push(`Whatever people say, ${pro(about)} would never steal. Never!`);
  return { lines, clues };
}
function ansHeard(w, id, R) {
  const p = w.P[id];
  let rs = [...p.rum.values()].filter(c => c.about !== id && !p.told.has(c.id) && !(id === w.culprit && MOTIVE_KINDS.has(c.kind) && c.about === id) && !(id === w.friend && c.about === w.culprit && MOTIVE_KINDS.has(c.kind)));
  rs.sort((a, b) => (JUICE[b.kind] || 1) - (JUICE[a.kind] || 1) || b.rt - a.rt);
  rs = rs.slice(0, 3);
  const lines = [], clues = [];
  for (const c of rs) {
    p.told.add(c.id);
    const lead = c.first ? R.pick(['I saw it with my own eyes:', 'I know this myself:']) : c.from === c.about ? `${N(c.from)} ${PEOPLE[c.from].sex === 'f' ? 'herself' : 'himself'} told me` : `${N(c.from)} told me${c.via.length ? ` (${pro(c.from)} had it from ${N(c.via[c.via.length - 1])})` : ''} that`;
    lines.push(`${lead} ${rumorText(c)}.`);
    const cat = MOTIVE_KINDS.has(c.kind) ? 'motive' : c.kind === 'seen' || c.kind === 'away' ? 'opportunity' : 'testimony';
    clues.push({ key: `rum:${c.id}:${id}`, cat, type: c.kind === 'away' ? 'away' : MOTIVE_KINDS.has(c.kind) ? 'motive' : 'rumor', about: c.about, kind: c.kind, src: id, first: c.first, desc: c.kind === 'seen' && !c.clear ? { shawl: c.shawl, build: c.build } : null, subj: c.kind === 'seen' && c.clear ? c.about : null, text: `${c.first ? '' : '(secondhand) '}${rumorText(c)}, says ${N(id)}` });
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
    lines.push(`Muddy footprints: ${x.size} ${x.shoe}, ${x.rain ? 'half-washed by the rain, so made while it was still raining' : 'sharp-edged, made after the rain stopped'}${tw}.`);
    clues.push({ key: `fp:${loc}:${k}`, cat: 'evidence', type: 'footprint', loc, shoe: x.shoe, size: x.size, rain: x.rain, toward: x.toward, text: `${x.size} ${x.shoe} prints at ${LN(loc)} (${x.rain ? 'made in the rain' : 'after the rain'})${x.toward ? ', heading to ' + LN(x.toward) : ''}` });
  }
  for (const d of (w.drops[loc] || [])) { lines.push(`Half-buried in the mud: ${d.item}.`); clues.push({ key: `item:${loc}`, cat: 'evidence', type: 'item', loc, owner: d.owner, item: d.item, text: `Found ${d.item} at ${LN(loc)}` }); }
  if (w.box.loc === loc && !w.box.found) { w.box.found = true; lines.push(`THE CASHBOX! Stuffed ${loc === 'haystack' ? 'deep inside the haystack' : loc === 'stepwell' ? 'in a niche on the third landing of the step-well' : loc === 'store' ? 'behind sacks of ghee lamps' : 'under the grain bin'}. The lock is broken, the money still inside.`); clues.push({ key: 'box', cat: 'evidence', type: 'cashbox', loc, text: `Cashbox found at ${LN(loc)}` }); }
  if (!lines.length) lines.push(R.pick(['Nothing out of place.', 'You look carefully. Nothing here.', 'Just the usual dust and dung.']));
  return { lines, clues };
}
for (const seed of [42,1,2,3]) {
 const w=new World(seed,'easy'); const t0=Date.now(); w.runUntil(T(3,8,0));
 const c=w.P[w.culprit];
 console.log('seed',seed,'ms',Date.now()-t0,'culprit',c.d.short,'hide',w.hide0,'box',w.box.loc,'theft',w.theftT&&clockStr(w.theftT),'friend',w.friend,'away',w.away,'drop',JSON.stringify(w.drops.dairy));
 console.log(' prints dairy',JSON.stringify((w.prints.dairy||[]).map(p=>[w.P[p.who].d.short,p.shoe,p.size,p.rain,p.toward])));
 const wit=[]; for(const o of w.P) for(const e of o.mem) if(e.kind==='saw'&&e.s===c.id&&e.t0>T(2,23,0)&&e.t0<T(3,4,0)) wit.push([o.d.short,e.place,clockStr(e.t0),e.clear,e.attire]);
 console.log(' witnesses',JSON.stringify(wit));
 console.log(' alibi',JSON.stringify(c.alibi.map(s=>[shortTime(s.t0),shortTime(s.t1),s.act,s.loc])));
 const mot=w.P.filter(p=>p.id!==c.id).filter(p=>[...p.rum.values()].some(r=>r.about===c.id&&MOTIVE_KINDS.has(r.kind))).map(p=>p.d.short);
 console.log(' motive known by',mot.join(','));
}
