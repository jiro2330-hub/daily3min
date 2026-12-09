/* =========================================================================
   3×3 도형·패턴 추리 — 2판 (2026-12-10 회차부터)
   여러 속성(모양·개수·크기·색·채우기)이 동시에 서로 다른 규칙으로 바뀜.
   보기는 '균형 트리' 방식: 바뀌는 속성 k개마다 [정답 값, 그럴듯한 오답 값]을 모두 조합 → 2^k개.
   그래서 보기만 보고 '가장 많이 나온 값'으로 정답을 고를 수 없음.
   생성할 때 다른 규칙(세로줄 규칙 포함)으로도 설명되는지 모두 대입해서, 답이 하나일 때만 출제.
========================================================================= */
const PAT2_SINCE = '2026-12-10';

const PT_ATTRS = {
  shape: { name: '모양', vals: ['circle', 'square', 'triangle', 'diamond', 'hexagon', 'star'], ordinal: false },
  count: { name: '개수', vals: [1, 2, 3, 4, 5, 6], ordinal: true },
  size: { name: '크기', vals: [0.62, 0.81, 1.0], ordinal: true },
  color: { name: '색', vals: [0, 1, 2], ordinal: false },
  fill: { name: '채우기', vals: ['solid', 'light', 'outline', 'dot'], ordinal: false }
};
const PT_SHAPE_KO = { circle: '원', square: '네모', triangle: '세모', diamond: '마름모', hexagon: '육각형', star: '별' };
const PT_POS = {
  1: [[32, 32]],
  2: [[20, 20], [44, 44]],
  3: [[32, 16], [17, 45], [47, 45]],
  4: [[20, 20], [44, 20], [20, 44], [44, 44]],
  5: [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]],
  6: [[19, 14], [45, 14], [19, 32], [45, 32], [19, 50], [45, 50]]
};
const PT_SLOT = { 1: 40, 2: 22, 3: 21, 4: 21, 5: 15.5, 6: 15 };

function ptShapeEl(shape, cx, cy, r, fillAttr) {
  const f = (x, y) => `${(cx + x * r).toFixed(1)},${(cy + y * r).toFixed(1)}`;
  if (shape === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" ${fillAttr}/>`;
  if (shape === 'square') return `<rect x="${(cx - r * 0.86).toFixed(1)}" y="${(cy - r * 0.86).toFixed(1)}" width="${(r * 1.72).toFixed(1)}" height="${(r * 1.72).toFixed(1)}" rx="${(r * 0.18).toFixed(1)}" ${fillAttr}/>`;
  let pts;
  if (shape === 'triangle') pts = [f(0, -1), f(0.95, 0.75), f(-0.95, 0.75)];
  else if (shape === 'diamond') pts = [f(0, -1.05), f(0.8, 0), f(0, 1.05), f(-0.8, 0)];
  else if (shape === 'hexagon') pts = [0, 1, 2, 3, 4, 5].map(i => f(Math.cos(Math.PI / 3 * i), Math.sin(Math.PI / 3 * i)));
  else pts = [...Array(10).keys()].map(i => { const a = -Math.PI / 2 + Math.PI / 5 * i, k = i % 2 ? 0.45 : 1.05; return f(Math.cos(a) * k, Math.sin(a) * k + 0.08); });
  return `<polygon points="${pts.join(' ')}" stroke-linejoin="round" ${fillAttr}/>`;
}

// cell: {shape, count, size, color, fill} / colors: 색 3개
function svgPatCell(cell, colors) {
  const col = colors[cell.color];
  const n = cell.count, slot = PT_SLOT[n];
  const r = (slot / 2) * cell.size;
  const sw = Math.max(1.6, Math.min(3.2, r * 0.22)).toFixed(1);
  const fillAttr = cell.fill === 'solid' ? `fill="${col}"`
    : cell.fill === 'light' ? `fill="${col}" fill-opacity="0.32" stroke="${col}" stroke-width="${sw}"`
    : `fill="none" stroke="${col}" stroke-width="${sw}"`;
  const items = PT_POS[n].map(([x, y]) => ptShapeEl(cell.shape, x, y, r, fillAttr) +
    (cell.fill === 'dot' ? `<circle cx="${x}" cy="${y + (cell.shape === 'triangle' ? r * 0.2 : 0)}" r="${Math.max(1.6, r * 0.26).toFixed(1)}" fill="${col}"/>` : '')).join('');
  return `<svg viewBox="0 0 64 64" class="w-[78%] h-[78%]">${items}</svg>`;
}

/* ---------- 규칙 ---------- */
// 한 속성의 3×3 값(인덱스)을 규칙으로 만듦. 값은 PT_ATTRS[attr].vals의 인덱스.
function ptMakeRule(attr, type, rng) {
  const V = PT_ATTRS[attr].vals.length;
  const ri = n => Math.floor(rng() * n);
  const g = [[], [], []];
  if (type === 'const') { // 가로줄마다 같은 값, 줄끼리는 다름
    const vs = seededShuffle([...Array(V).keys()], rng).slice(0, 3);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g[r][c] = vs[r];
    return { g, type };
  }
  if (type === 'prog') {
    const d = (V >= 5 && rng() < 0.35 ? 2 : 1) * (rng() < 0.5 ? 1 : -1);
    const lo = d > 0 ? 0 : -2 * d, hi = d > 0 ? V - 1 - 2 * d : V - 1;
    if (hi < lo) return null;
    const starts = seededShuffle([...Array(hi - lo + 1).keys()].map(x => x + lo), rng);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g[r][c] = starts[r % starts.length] + c * d;
    return { g, type, d };
  }
  if (type === 'latin') { // 가로줄마다 세 값이 한 번씩
    const S = seededShuffle([...Array(V).keys()], rng).slice(0, 3);
    const sh = rng() < 0.5 ? 1 : 2;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g[r][c] = S[(c + r * sh) % 3];
    return { g, type };
  }
  if (type === 'add' || type === 'sub') { // 개수 전용: 셋째 = 첫째 ± 둘째 (값 = 인덱스+1)
    for (let r = 0; r < 3; r++) {
      let a, b, tries = 0;
      do {
        a = 1 + ri(5); b = 1 + ri(5); tries++;
      } while ((type === 'add' ? a + b > 6 : a - b < 1) || (r > 0 && g.slice(0, r).some(row => row[0] === a - 1 && row[1] === b - 1)) || (tries < 50 && Math.abs(a - b) === 1 && type === 'add'));
      g[r] = [a - 1, b - 1, (type === 'add' ? a + b : a - b) - 1];
    }
    return { g, type };
  }
  return null;
}

// 알려진 8칸으로 설명되는 모든 규칙 가설의 예측값 모음 (가로·세로 모두)
function ptPredictions(g, attr) {
  const V = PT_ATTRS[attr].vals.length, ord = PT_ATTRS[attr].ordinal, isCount = attr === 'count';
  const preds = new Set();
  for (const T of [false, true]) { // T: 세로 방향(전치)
    const at = (r, c) => (T ? g[c][r] : g[r][c]);
    // 같은 값
    if (at(0, 0) === at(0, 1) && at(0, 1) === at(0, 2) && at(1, 0) === at(1, 1) && at(1, 1) === at(1, 2) && at(2, 0) === at(2, 1)) preds.add(at(2, 0));
    // 등차
    if (ord) for (const d of [-3, -2, -1, 1, 2, 3]) {
      const ok = [0, 1].every(r => at(r, 1) - at(r, 0) === d && at(r, 2) - at(r, 1) === d) && at(2, 1) - at(2, 0) === d;
      if (ok && at(2, 1) + d >= 0 && at(2, 1) + d < V) preds.add(at(2, 1) + d);
    }
    // 세 값이 한 번씩
    const S = new Set([at(0, 0), at(0, 1), at(0, 2)]);
    if (S.size === 3 && [at(1, 0), at(1, 1), at(1, 2)].every(v => S.has(v)) && new Set([at(1, 0), at(1, 1), at(1, 2)]).size === 3 &&
      S.has(at(2, 0)) && S.has(at(2, 1)) && at(2, 0) !== at(2, 1)) preds.add([...S].find(v => v !== at(2, 0) && v !== at(2, 1)));
    // 덧셈·뺄셈 (개수)
    if (isCount) {
      const n = (r, c) => at(r, c) + 1;
      if ([0, 1].every(r => n(r, 2) === n(r, 0) + n(r, 1)) && n(2, 0) + n(2, 1) <= V) preds.add(n(2, 0) + n(2, 1) - 1);
      if ([0, 1].every(r => n(r, 2) === n(r, 0) - n(r, 1)) && n(2, 0) - n(2, 1) >= 1) preds.add(n(2, 0) - n(2, 1) - 1);
    }
    // 줄 안 같은 값 집합이 줄마다 반복 (첫 칸 값 = 셋째 칸 값 같은 순환 등)은 위 규칙으로 충분
  }
  return preds;
}

const PT_RULE_TEXT = (attr, rule, col) => {
  const t = PT_RULE_TEXT0(attr, rule);
  return col ? t.replace('가로줄', '세로줄').replace('오른쪽으로', '아래로').replace(/^셋째 칸/, '세로줄마다 셋째 칸') : t;
};
const PT_RULE_TEXT0 = (attr, rule) => {
  const nm = PT_ATTRS[attr].name;
  if (rule.type === 'const') return `가로줄마다 ${brJ(nm, '이가')} 같아요`;
  if (rule.type === 'prog') {
    if (attr === 'count') return `오른쪽으로 갈수록 개수가 ${Math.abs(rule.d)}개씩 ${rule.d > 0 ? '늘어요' : '줄어요'}`;
    return `오른쪽으로 갈수록 크기가 한 단계씩 ${rule.d > 0 ? '커져요' : '작아져요'}`;
  }
  if (rule.type === 'latin') return `가로줄마다 세 가지 ${brJ(nm, '이가')} 한 번씩 나와요`;
  if (rule.type === 'add') return '셋째 칸 개수 = 첫째 칸 + 둘째 칸';
  if (rule.type === 'sub') return '셋째 칸 개수 = 첫째 칸 − 둘째 칸';
  return '';
};

// 속성 조합 하나로 한 문제 생성. vary: 바꿀 속성 목록, k: 보기 트리 깊이
function ptMatrixQuestion(rng, colors, vary, k) {
  const ruleTypes = {
    shape: ['latin', 'latin', 'const'],
    color: ['latin', 'const'],
    fill: ['latin', 'const'],
    count: ['prog', 'latin', 'add', 'sub', 'prog'],
    size: ['prog', 'latin']
  };
  for (let attempt = 0; attempt < 400; attempt++) {
    const rules = {}, grids = {};
    let bad = false;
    for (const a of Object.keys(PT_ATTRS)) {
      if (vary.includes(a)) {
        const types = ruleTypes[a];
        const rule = ptMakeRule(a, types[Math.floor(rng() * types.length)], rng);
        if (!rule) { bad = true; break; }
        rules[a] = rule;
        grids[a] = rule.g;
      } else {
        const v = Math.floor(rng() * PT_ATTRS[a].vals.length);
        grids[a] = [[v, v, v], [v, v, v], [v, v, v]];
      }
    }
    if (bad) continue;
    // 30%는 규칙을 세로줄 방향으로 (표를 뒤집어 놓음)
    const col = rng() < 0.3;
    if (col) for (const a of Object.keys(grids)) { const g = grids[a]; grids[a] = [0, 1, 2].map(r => [0, 1, 2].map(c => g[c][r])); }
    // 바뀌는 속성이 모두 '같은 값' 규칙이면 너무 쉬움
    if (vary.every(a => rules[a].type === 'const')) continue;
    // 개수 6개에 큰 크기는 겹쳐 보임 → 괜찮음(칸 크기에 맞춰 그림)
    // 답이 하나뿐인지: 속성마다 가능한 예측이 정확히 하나
    const ans = {};
    for (const a of Object.keys(PT_ATTRS)) {
      const p = ptPredictions(grids[a], a);
      if (p.size !== 1 || [...p][0] !== grids[a][2][2]) { bad = true; break; }
      ans[a] = grids[a][2][2];
    }
    if (bad) continue;
    // 보기: 바뀌는 속성 중 k개를 골라 [정답, 그럴듯한 오답] 조합
    const pick = seededShuffle(vary.slice(), rng).slice(0, k);
    const alt = {};
    for (const a of pick) {
      const g = grids[a];
      const lures = [g[2][1], g[1][2], g[2][0], g[0][2]].filter(v => v !== ans[a]);
      alt[a] = lures.length ? lures[Math.floor(rng() * lures.length)] : (ans[a] + 1) % PT_ATTRS[a].vals.length;
    }
    const cellOf = idx => Object.fromEntries(Object.keys(PT_ATTRS).map(a => [a, PT_ATTRS[a].vals[idx[a]]]));
    const opts = [];
    for (let m = 0; m < (1 << k); m++) {
      const idx = { ...ans };
      pick.forEach((a, i) => { if (m & (1 << i)) idx[a] = alt[a]; });
      opts.push({ svg: svgPatCell(cellOf(idx), colors), correct: m === 0 });
    }
    const cells = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) { cells.push(null); continue; }
      const idx = Object.fromEntries(Object.keys(PT_ATTRS).map(a => [a, grids[a][r][c]]));
      cells.push(svgPatCell(cellOf(idx), colors));
    }
    const hint = vary.map(a => PT_RULE_TEXT(a, rules[a], col)).join(' · ') + '.';
    return { cells, ...shuffleChoices(opts, rng), hint, kind: col ? 'matrix-col' : 'matrix', vary: vary.slice(), rules: Object.fromEntries(vary.map(a => [a, rules[a].type])) };
  }
  return null;
}

/* ---------- 점 두 개가 다른 속도로 도는 고리 ---------- */
function svgRing2(p1, p2, c1, c2) {
  const dots = RING.map(([x, y], i) => {
    if (i === p1 && i === p2) return `<circle cx="${x}" cy="${y}" r="8" fill="${c1}"/><circle cx="${x}" cy="${y}" r="4" fill="${c2}"/>`;
    if (i === p1) return `<circle cx="${x}" cy="${y}" r="7.5" fill="${c1}"/>`;
    if (i === p2) return `<rect x="${x - 6.5}" y="${y - 6.5}" width="13" height="13" rx="2.5" fill="${c2}"/>`;
    return `<circle cx="${x}" cy="${y}" r="3" fill="#cbd5e1"/>`;
  }).join('');
  return `<svg viewBox="0 0 64 64" class="w-[78%] h-[78%]">${dots}</svg>`;
}
function ptRingQuestion(rng, colors) {
  const md = v => ((v % 8) + 8) % 8;
  for (let attempt = 0; attempt < 200; attempt++) {
    const speeds = [-3, -2, -1, 1, 2, 3];
    const s1 = speeds[Math.floor(rng() * 6)];
    let s2 = speeds[Math.floor(rng() * 6)];
    if (s2 === s1) continue;
    const st = [0, 1, 2].map(() => [Math.floor(rng() * 8), Math.floor(rng() * 8)]);
    const P = (r, c) => [md(st[r][0] + c * s1), md(st[r][1] + c * s2)];
    // 속도가 하나로만 설명되는지 (가로 기준), 세로로도 규칙이 생기지 않는지
    const fitH = (which, s) => [0, 1].every(r => md(P(r, 1)[which] - P(r, 0)[which]) === md(s) && md(P(r, 2)[which] - P(r, 1)[which]) === md(s)) && md(P(2, 1)[which] - P(2, 0)[which]) === md(s);
    if (speeds.filter(s => fitH(0, s)).length !== 1 || speeds.filter(s => fitH(1, s)).length !== 1) continue;
    const fitV = which => { const d = md(P(1, 0)[which] - P(0, 0)[which]); return [0, 1, 2].every(c => md(P(1, c)[which] - P(0, c)[which]) === d) && [0, 1].every(c => md(P(2, c)[which] - P(1, c)[which]) === d) ? md(P(1, 2)[which] + d) : null; };
    const ans = P(2, 2);
    const v0 = fitV(0), v1 = fitV(1);
    if ((v0 !== null && v0 !== ans[0]) || (v1 !== null && v1 !== ans[1])) continue;
    // 보기 8개: 점 하나는 [정답, 반대 방향], 다른 점은 [정답, 한 칸 덜], 그리고 [정답, 둘째 칸 그대로]
    const a1 = md(P(2, 1)[0] - s1), a2 = md(P(2, 1)[1] + s2 - Math.sign(s2));
    const alts = [[ans[0], a1], [ans[1], a2], [0, 1]];
    if (a1 === ans[0] || a2 === ans[1]) continue;
    const opts = [];
    const seen = new Set();
    for (let m = 0; m < 8; m++) {
      let p1 = m & 1 ? a1 : ans[0], p2 = m & 2 ? a2 : ans[1];
      if (m & 4) { const t = p1; p1 = p2; p2 = t; } // 두 점 자리 바꾼 함정
      const key = `${p1},${p2}`;
      if (seen.has(key)) break;
      seen.add(key);
      opts.push({ svg: svgRing2(p1, p2, colors[0], colors[1]), correct: m === 0 });
    }
    if (opts.length < 8) continue;
    const sp = (s, nm) => `${brJ(nm, '은는')} ${s > 0 ? '시계' : '반시계'} 방향으로 ${Math.abs(s)}칸씩`;
    return {
      cells: [0, 1, 2].flatMap(r => [0, 1, 2].map(c => (r === 2 && c === 2 ? null : svgRing2(...P(r, c), colors[0], colors[1])))),
      ...shuffleChoices(opts, rng),
      hint: `가로줄에서 오른쪽으로 한 칸 갈 때마다 ${sp(s1, '동그라미')}, ${sp(s2, '네모')} 움직여요.`, kind: 'ring2'
    };
  }
  return null;
}

/* ---------- 4×4 칸 겹치기 (여러 연산 중 하나) ---------- */
function svgBits16(bits, color) {
  const cells = bits.map((b, i) => `<rect x="${5 + (i % 4) * 14}" y="${5 + Math.floor(i / 4) * 14}" width="12" height="12" rx="2" fill="${b ? color : 'none'}" stroke="${b ? color : '#cbd5e1'}" stroke-width="1.3"/>`).join('');
  return `<svg viewBox="0 0 64 64" class="w-[78%] h-[78%]">${cells}</svg>`;
}
const PT_OPS = {
  xor: { f: (a, b) => a ^ b, txt: '첫째·둘째 칸을 겹쳐서 한쪽만 칠해진 칸만 남겨요 (둘 다 칠해진 칸은 지워짐)' },
  or: { f: (a, b) => a | b, txt: '첫째·둘째 칸을 그대로 겹쳐요 (어느 한쪽이라도 칠해진 칸은 모두 칠함)' },
  and: { f: (a, b) => a & b, txt: '첫째·둘째 칸에서 둘 다 칠해진 칸만 남겨요' },
  sub: { f: (a, b) => a & (1 - b), txt: '첫째 칸에서 둘째 칸에 칠해진 칸을 지워요' }
};
const PT_SEGS = [[10, 10, 54, 10], [10, 54, 54, 54], [10, 10, 10, 54], [54, 10, 54, 54], [10, 10, 54, 54], [54, 10, 10, 54], [10, 32, 54, 32], [32, 10, 32, 54]];
function svgSegs(bits, color) {
  const base = PT_SEGS.map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#e2e8f0" stroke-width="2"/>`).join('');
  const on = PT_SEGS.map(([a, b, c, d], i) => (bits[i] ? `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-width="5" stroke-linecap="round"/>` : '')).join('');
  return `<svg viewBox="0 0 64 64" class="w-[78%] h-[78%]">${base}${on}</svg>`;
}
function ptLinesQuestion(rng, color) {
  return ptBitsQuestion(rng, color, { len: 8, draw: svgSegs, p: 0.5, minAB: 3, minX: 2, maxX: 7, word: '선' });
}
function ptBitsQuestion(rng, color, cfg = { len: 16, draw: svgBits16, p: 0.45, minAB: 4, minX: 3, maxX: 13, word: '칸' }) {
  const opNames = Object.keys(PT_OPS);
  const op = opNames[Math.floor(rng() * opNames.length)];
  const L = cfg.len;
  const rb = () => Array.from({ length: L }, () => (rng() < cfg.p ? 1 : 0));
  const key = a => a.join('');
  for (let attempt = 0; attempt < 300; attempt++) {
    const rows = [0, 1, 2].map(() => { const a = rb(), b = rb(); return [a, b, a.map((v, i) => PT_OPS[op].f(v, b[i]))]; });
    if (rows.some(([a, b, x]) => x.filter(Boolean).length < cfg.minX || x.filter(Boolean).length > cfg.maxX || a.filter(Boolean).length < cfg.minAB || b.filter(Boolean).length < cfg.minAB)) continue;
    // 다른 연산으로는 1·2줄이 설명되지 않아야 함
    const fits = opNames.filter(o => rows.slice(0, 2).every(([a, b, x]) => key(a.map((v, i) => PT_OPS[o].f(v, b[i]))) === key(x)));
    if (fits.length !== 1) continue;
    const [a, b, x] = rows[2];
    const cands = opNames.filter(o => o !== op).map(o => a.map((v, i) => PT_OPS[o].f(v, b[i])));
    cands.push(b.map((v, i) => PT_OPS[op].f(v, a[i]))); // 순서 바꾼 함정
    for (let t = 0; t < 10; t++) { const f = x.slice(); const k1 = Math.floor(rng() * L); f[k1] ^= 1; if (t % 2) f[(k1 + 3) % L] ^= 1; cands.push(f); }
    const seen = new Set([key(x)]);
    const wrong = [];
    for (const c of cands) { if (!seen.has(key(c)) && c.some(Boolean)) { seen.add(key(c)); wrong.push(c); } if (wrong.length === 7) break; }
    if (wrong.length < 7) continue;
    return {
      cells: [0, 1, 2].flatMap(r => [0, 1, 2].map(c => (r === 2 && c === 2 ? null : cfg.draw(rows[r][c], color)))),
      ...shuffleChoices([{ svg: cfg.draw(x, color), correct: true }, ...wrong.map(w => ({ svg: cfg.draw(w, color), correct: false }))], rng),
      hint: `가로줄마다 ${PT_OPS[op].txt.replace(/칸/g, cfg.word)}.`, kind: L === 8 ? 'lines' : 'bits', op
    };
  }
  return null;
}

/* ---------- 하루 3문제 ---------- */
function generateDailyPatterns2(rng) {
  const palette = seededShuffle(['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#0ea5e9'], rng);
  const colors = palette.slice(0, 3);
  const pick = (arr, n) => seededShuffle(arr.slice(), rng).slice(0, n);
  const ATTR = ['shape', 'count', 'size', 'color', 'fill'];
  const mq = (n, k) => { let q = null; while (!q) q = ptMatrixQuestion(rng, colors, pick(ATTR, n), k); return q; };
  // 1번(보통): 속성 2개가 동시에 바뀜, 보기 4개
  const q1 = mq(2, 2);
  // 2번(어려움): 속성 3개, 보기 8개 — 또는 점 두 개가 다른 속도로 도는 고리
  const r2 = rng();
  const q2 = r2 < 0.55 ? mq(3, 3) : r2 < 0.78 ? (ptRingQuestion(rng, [palette[3], palette[4]]) || mq(3, 3)) : (ptLinesQuestion(rng, palette[4]) || mq(3, 3));
  // 3번(최상): 속성 4개, 보기 8개 — 또는 4×4 칸 겹치기 연산
  const r3 = rng();
  const q3 = r3 < 0.6 ? mq(4, 3) : r3 < 0.8 ? (ptBitsQuestion(rng, palette[5]) || mq(4, 3)) : (ptLinesQuestion(rng, palette[5]) || mq(4, 3));
  return [{ diff: 'MEDIUM', ...q1 }, { diff: 'HARD', ...q2 }, { diff: 'EXPERT', ...q3 }];
}
