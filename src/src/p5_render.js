/* ================= RENDER: painted village ================= */
let STATIC = null;
function blob(g, x, y, r, col, n, R) { g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x + R.range(-r, r), y + R.range(-r, r) * .8, R.range(r * .25, r * .6), 0, 7); g.fill(); } }
function roofHouse(g, x, y, w, hh, roof, R) {
  g.fillStyle = 'rgba(40,20,5,.28)'; g.fillRect(x - w / 2 + 6, y - hh / 2 + 7, w, hh);
  g.fillStyle = '#e9dcc0'; g.fillRect(x - w / 2, y - hh / 2, w, hh);
  g.fillStyle = roof; g.fillRect(x - w / 2 + 3, y - hh / 2 + 3, w - 6, hh - 6);
  g.strokeStyle = 'rgba(60,20,5,.35)'; g.lineWidth = 1.5;
  for (let yy = y - hh / 2 + 7; yy < y + hh / 2 - 3; yy += 6) { g.beginPath(); g.moveTo(x - w / 2 + 4, yy); g.lineTo(x + w / 2 - 4, yy); g.stroke(); }
  g.strokeStyle = 'rgba(255,220,180,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - w / 2 + 4, y); g.lineTo(x + w / 2 - 4, y); g.stroke();
}
function buildStatic() {
  const c = document.createElement('canvas'); c.width = WW; c.height = WH; const g = c.getContext('2d'); const R = new RNG(7);
  const grd = g.createRadialGradient(800, 500, 100, 800, 500, 900); grd.addColorStop(0, '#d9b47a'); grd.addColorStop(1, '#b98d55'); g.fillStyle = grd; g.fillRect(0, 0, WW, WH);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R.pick(['90,60,30', '120,140,60', '255,230,180'])},${R.range(.04, .12)})`; g.beginPath(); g.arc(R.range(0, WW), R.range(0, WH), R.range(2, 14), 0, 7); g.fill(); }
  // fields
  const field = (x, y, w, hh, col, ang) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.fillRect(-w / 2, -hh / 2, w, hh); g.strokeStyle = 'rgba(60,80,20,.35)'; g.lineWidth = 3; for (let k = -w / 2 + 8; k < w / 2; k += 12) { g.beginPath(); g.moveTo(k, -hh / 2 + 4); g.lineTo(k, hh / 2 - 4); g.stroke(); } g.restore(); };
  field(1390, 190, 260, 150, '#8fae4c', .05); field(1520, 120, 150, 120, '#c9b25a', -.04); field(1530, 290, 120, 110, '#7f9e45', .03);
  field(90, 360, 160, 230, '#9bb552', -.03); field(110, 120, 190, 170, '#c6b15e', .06); field(1500, 950, 200, 90, '#8fae4c', 0);
  // pond
  g.fillStyle = '#5d7d4a'; g.beginPath(); g.ellipse(1330, 840, 150, 100, .2, 0, 7); g.fill();
  const pg = g.createRadialGradient(1320, 830, 10, 1330, 840, 140); pg.addColorStop(0, '#6fb3c8'); pg.addColorStop(1, '#2f6f86'); g.fillStyle = pg; g.beginPath(); g.ellipse(1330, 840, 135, 88, .2, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) { g.fillStyle = '#4f8f3f'; g.beginPath(); g.arc(1260 + R.range(0, 140), 800 + R.range(0, 80), R.range(6, 10), 0, 6); g.fill(); }
  // lanes
  g.lineCap = 'round';
  const lane = (a, b) => { g.strokeStyle = 'rgba(120,80,40,.35)'; g.lineWidth = 30; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#e4c993'; g.lineWidth = 22; g.stroke(); };
  for (const k of LOC_IDS) if (k !== 'chowk') { const L = LOCS[k]; if (dist(L, LOCS.chowk) >= 160) lane(LOCS.chowk, L); }
  for (const a of LOC_IDS) for (const b of LOC_IDS) if (a < b && dist(LOCS[a], LOCS[b]) < 290) lane(LOCS[a], LOCS[b]);
  // chowk
  g.fillStyle = '#e8d3a2'; g.beginPath(); g.arc(800, 500, 110, 0, 7); g.fill(); g.strokeStyle = '#c8a86c'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#c9b089'; g.beginPath(); g.arc(800, 500, 46, 0, 7); g.fill(); // otla platform
  // step-well
  for (let i = 0; i < 7; i++) { const s = 70 - i * 9; g.fillStyle = `hsl(35,30%,${62 - i * 7}%)`; g.fillRect(290 - s, 515 - s * .7, s * 2, s * 1.4); }
  g.fillStyle = '#244a52'; g.fillRect(290 - 10, 515 - 7, 20, 14);
  // temple + storeroom
  roofHouse(g, 455, 200, 60, 48, '#9b6b3c', R);
  g.fillStyle = 'rgba(40,20,5,.3)'; g.fillRect(522, 200, 96, 96);
  for (let i = 0; i < 5; i++) { const s = 46 - i * 9; g.fillStyle = i % 2 ? '#f3e6cf' : '#e8c48a'; g.save(); g.translate(565, 240); g.rotate(i * .39); g.fillRect(-s, -s, s * 2, s * 2); g.restore(); }
  g.fillStyle = '#e2581d'; g.beginPath(); g.moveTo(565, 240); g.lineTo(600, 210); g.lineTo(565, 222); g.fill();
  // dairy
  g.fillStyle = 'rgba(40,20,5,.3)'; g.fillRect(1018, 293, 120, 80); g.fillStyle = '#f1ede2'; g.fillRect(1010, 285, 120, 80); g.fillStyle = '#8aa0b5'; g.fillRect(1016, 291, 108, 68);
  g.fillStyle = '#2d5d9a'; g.fillRect(1060, 357, 22, 10);
  for (let i = 0; i < 4; i++) { g.fillStyle = '#c9ccd0'; g.beginPath(); g.arc(1140 + (i % 2) * 14, 300 + Math.floor(i / 2) * 16, 6, 0, 7); g.fill(); }
  // tea stall
  g.fillStyle = 'rgba(40,20,5,.3)'; g.fillRect(906, 572, 66, 44);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#d84a2b' : '#f3e2b8'; g.fillRect(900 + i * 11, 566, 11, 42); }
  g.fillStyle = '#7a5230'; g.fillRect(900, 616, 66, 7);
  // kirana, school
  roofHouse(g, 680, 625, 80, 50, '#b0603a', R); g.fillStyle = '#d8a24a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(650 + i * 14, 660, 6, 0, 7); g.fill(); }
  roofHouse(g, 1165, 665, 140, 56, '#9e4f2f', R); g.fillStyle = '#d7c49a'; g.fillRect(1100, 700, 130, 40);
  // kiln
  g.fillStyle = '#7a4a2a'; g.beginPath(); g.arc(185, 735, 30, 0, 7); g.fill(); g.fillStyle = '#3a2416'; g.beginPath(); g.arc(185, 735, 14, 0, 7); g.fill();
  for (let i = 0; i < 8; i++) { g.fillStyle = '#b8643a'; g.beginPath(); g.arc(225 + (i % 4) * 14, 715 + Math.floor(i / 4) * 16, 6, 0, 7); g.fill(); }
  // haystack
  for (let i = 0; i < 3; i++) { const x = 1195 + i * 26, y = 112 + (i % 2) * 10; g.fillStyle = 'rgba(40,20,5,.25)'; g.beginPath(); g.arc(x + 5, y + 6, 22, 0, 7); g.fill(); g.fillStyle = '#e1b850'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.strokeStyle = '#b28a2c'; g.lineWidth = 1.5; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k) * 20, y + Math.sin(k) * 20); g.stroke(); } }
  // houses
  const roofs = ['#b5552e', '#a84a2a', '#c0643a', '#9e4a2c'];
  PEOPLE.forEach((p, i) => roofHouse(g, p.home[0], p.home[1] - 6, i === SARP ? 76 : 56, i === SARP ? 52 : 42, roofs[i % 4], R));
  // trees
  const tree = (x, y, r) => { g.fillStyle = 'rgba(30,40,10,.3)'; g.beginPath(); g.arc(x + 8, y + 8, r, 0, 7); g.fill(); blob(g, x, y, r, '#4e7a32', 9, R); blob(g, x - 3, y - 3, r * .8, '#6b9a42', 6, R); };
  for (let i = 0; i < 26; i++) { const x = R.range(30, WW - 30), y = R.range(30, WH - 30); if (LOC_IDS.some(k => dist(LOCS[k], { x, y }) < 110)) continue; tree(x, y, R.range(18, 30)); }
  // banyan
  g.fillStyle = 'rgba(20,30,5,.35)'; g.beginPath(); g.arc(815, 512, 92, 0, 7); g.fill();
  blob(g, 800, 500, 80, '#3f6a2a', 26, R); blob(g, 795, 492, 64, '#55843a', 20, R); blob(g, 790, 485, 40, '#6f9e4a', 12, R);
  g.fillStyle = '#6b4a2a'; g.beginPath(); g.arc(800, 500, 9, 0, 7); g.fill();
  // labels
  g.font = 'bold 17px Georgia'; g.textAlign = 'center';
  const lab = (k, dy) => { const L = LOCS[k]; const s = L.name.replace(/^the /, ''); g.lineWidth = 4; g.strokeStyle = 'rgba(255,240,210,.85)'; g.strokeText(cap(s), L.x, L.y + dy); g.fillStyle = '#4a2a12'; g.fillText(cap(s), L.x, L.y + dy); };
  lab('dairy', -58); lab('temple', -58); lab('store', -32); lab('stepwell', 70); lab('teastall', -40); lab('kirana', -34); lab('school', -38); lab('pond', 0); lab('fields', -82); lab('haystack', -30); lab('kiln', 48);
  g.font = '13px Georgia'; PEOPLE.forEach((p, i) => { const L = LOCS['h' + i]; g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,210,.8)'; g.strokeText(L.name, L.x, L.y - 30); g.fillStyle = '#5a3a1a'; g.fillText(L.name, L.x, L.y - 30); });
  STATIC = c;
}
const LIGHT = document.createElement('canvas'); LIGHT.width = WW / 2; LIGHT.height = WH / 2;
const RAIN = Array.from({ length: 260 }, (_, i) => ({ x: Math.random() * WW, y: Math.random() * WH, v: 9 + Math.random() * 6 }));
function drawVillager(g, p, x, y, sc, hi, tm) {
  const r = (p.build === 'child' ? 7 : p.build === 'tall' ? 10 : p.build === 'short' ? 8 : 9) * sc;
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + 3, y + r * 1.4, r * 1.2, r * .5, 0, 0, 7); g.fill();
  if (hi) { g.strokeStyle = hi; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r * 2.1, 0, 7); g.stroke(); }
  g.fillStyle = p.shawlC || '#888'; g.beginPath(); g.ellipse(x, y + r * .3, r * 1.25, r * 1.05, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = p.skin; g.beginPath(); g.arc(x, y - r * .25, r * .62, 0, 7); g.fill();
  g.fillStyle = p.sex === 'f' ? '#1d1410' : p.id === PRIEST ? '#e9e2d0' : '#2a1a10'; g.beginPath(); g.arc(x, y - r * .4, r * .55, Math.PI * 1.05, Math.PI * 1.95); g.fill();
}
function drawWorld(g, w, opts) {
  const t = opts.t, dk = darkness(t);
  g.drawImage(STATIC, 0, 0);
  // villagers
  const pos = opts.pos;
  for (const p of w.P) {
    const s = pos(p.id); if (!s || !s.show) continue;
    const hi = opts.highlight && opts.highlight[p.id];
    drawVillager(g, { ...p.d, id: p.id, shawlC: p.shawl.c }, s.x, s.y, 1.25, hi, t);
  }
  // night overlay with light pools
  if (dk > 0.02) {
    const L = LIGHT.getContext('2d'); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, LIGHT.width, LIGHT.height);
    L.fillStyle = `rgba(12,16,42,${0.72 * dk})`; L.fillRect(0, 0, LIGHT.width, LIGHT.height);
    L.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { const gr = L.createRadialGradient(x / 2, y / 2, 0, x / 2, y / 2, r / 2); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = gr; L.beginPath(); L.arc(x / 2, y / 2, r / 2, 0, 7); L.fill(); };
    const lamps = [['chowk', 150], ['dairy', 110], ['temple', 90]];
    for (const [k, r] of lamps) hole(LOCS[k].x, LOCS[k].y, r * 1.3, .85);
    if (opts.teaOpen) hole(LOCS.teastall.x, LOCS.teastall.y, 130, .85);
    for (const id of opts.windows || []) hole(PEOPLE[id].home[0], PEOPLE[id].home[1], 90, .8);
    g.drawImage(LIGHT, 0, 0, WW, WH);
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,190,90,${a})`); gr.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (const [k, r] of lamps) glow(LOCS[k].x, LOCS[k].y, r * .7, .35 * dk);
    if (opts.teaOpen) glow(LOCS.teastall.x, LOCS.teastall.y, 70, .35 * dk);
    for (const id of opts.windows || []) { const [x, y] = PEOPLE[id].home; glow(x, y - 6, 45, .45 * dk); }
    g.globalCompositeOperation = 'source-over';
    for (const id of opts.windows || []) { const [x, y] = PEOPLE[id].home; g.fillStyle = `rgba(255,214,120,${dk})`; g.fillRect(x - 14, y + 10, 8, 6); g.fillRect(x + 6, y + 10, 8, 6); }
    for (const [k] of lamps) { g.fillStyle = `rgba(255,230,150,${dk})`; g.beginPath(); g.arc(LOCS[k].x + 30, LOCS[k].y + 30, 4, 0, 7); g.fill(); }
  }
  if (opts.rain) {
    g.strokeStyle = 'rgba(190,210,255,.45)'; g.lineWidth = 1.4; g.beginPath();
    for (const d of RAIN) { d.y += d.v; d.x -= 2; if (d.y > WH) { d.y = -20; d.x = Math.random() * WW; } if (d.x < 0) d.x = WW; g.moveTo(d.x, d.y); g.lineTo(d.x - 3, d.y - 14); }
    g.stroke();
  }
  // names
  g.font = 'bold 15px "Segoe UI",sans-serif'; g.textAlign = 'center';
  const placed = [];
  const list = w.P.map(p => ({ p, s: pos(p.id) })).filter(o => o.s && o.s.show).sort((a, b) => a.s.y - b.s.y || a.s.x - b.s.x);
  for (const { p, s } of list) {
    const tw = g.measureText(p.d.short).width + 6, th = 17;
    let ly = s.y + 30, lx = s.x;
    const hit = (x, y) => placed.some(r => Math.abs(r.x - x) < (r.w + tw) / 2 && Math.abs(r.y - y) < th);
    const tries = [[0, 30], [0, 47], [0, -24], [0, 64], [0, -41], [tw * .6, 30], [-tw * .6, 30], [0, 81]];
    for (const [dx, dy] of tries) { if (!hit(s.x + dx, s.y + dy)) { lx = s.x + dx; ly = s.y + dy; break; } }
    placed.push({ x: lx, y: ly, w: tw });
    if (Math.abs(ly - (s.y + 30)) > 1 || lx !== s.x) { g.strokeStyle = 'rgba(255,240,210,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s.x, s.y + 10); g.lineTo(lx, ly - 12); g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = 'rgba(30,15,5,.85)'; g.strokeText(p.d.short, lx, ly); g.fillStyle = '#fff3d6'; g.fillText(p.d.short, lx, ly);
  }
}
