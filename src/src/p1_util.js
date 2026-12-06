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
  for (const c of kids.flat(Infinity)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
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
