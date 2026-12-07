/* =========================================================================
   데일리 챌린지 — 공간 지각 4종 (도형 돌리기 · 종이 접기 · 전개도 · 쌓기나무)
   날짜 시드로 쉬움 → 어려움 순서의 5문제씩 자동 생성합니다.
   정답이 정확히 하나인지, 보기 4개가 서로 다른지는 생성할 때 계산으로 확인합니다.
   (index.html의 rngFor, seededShuffle, getActiveMeta, getProgress, setProgress,
    recordGameCompletion, openResultModal, switchScreen, showToast, Sound 를 사용)
========================================================================= */

const SP_INK = '#1e293b';
const spInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const spPick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// 보기 순서를 섞고 정답 위치를 기록
function spMix(items, rng) {
  const s = seededShuffle(items, rng);
  return { choices: s.map(x => x.html), answerIndex: s.findIndex(x => x.correct) };
}
function spCheck(q) {
  // 보기 4개, 정답 1개, 보기끼리 모두 다름
  return q.choices.length === 4 && q.answerIndex >= 0 && new Set(q.choices).size === 4;
}

/* ---------------------------------------------------------------------
   ① 도형 돌리기 — 정사각형 n칸 도형. 정답 = 돌린 것, 오답 = 뒤집은 것을 돌린 것
--------------------------------------------------------------------- */
const spNorm = cells => {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const spKey = cells => cells.map(c => c.join(',')).join(';');
const spRot = cells => spNorm(cells.map(([x, y]) => [-y, x]));
const spFlip = cells => spNorm(cells.map(([x, y]) => [-x, y]));
function spRotations(cells) {
  const out = [spNorm(cells)];
  for (let i = 0; i < 3; i++) out.push(spRot(out[out.length - 1]));
  return out;
}
function spRandomPoly(rng, n) {
  const cells = [[0, 0]], seen = new Set(['0,0']);
  while (cells.length < n) {
    const [x, y] = spPick(rng, cells);
    const [dx, dy] = spPick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const k = `${x + dx},${y + dy}`;
    if (!seen.has(k)) { seen.add(k); cells.push([x + dx, y + dy]); }
  }
  return spNorm(cells);
}
function spPolySvg(cells, fill, box = 104, cell = 20) {
  const w = (Math.max(...cells.map(c => c[0])) + 1) * cell, h = (Math.max(...cells.map(c => c[1])) + 1) * cell;
  const ox = (box - w) / 2, oy = (box - h) / 2;
  const rects = cells.map(([x, y]) => `<rect x="${ox + x * cell}" y="${oy + y * cell}" width="${cell}" height="${cell}" fill="${fill}" stroke="${SP_INK}" stroke-width="1.6"/>`).join('');
  return `<svg viewBox="0 0 ${box} ${box}" width="${box}" height="${box}">${rects}</svg>`;
}
// 표시가 있는 도형: 칸 = [x, y, 표시] (0 없음, 1 주황 칸, 2 검은 점)
const spNormM = cells => {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y, m]) => [x - mx, y - my, m || 0]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const spKeyM = cells => cells.map(c => c.join(',')).join(';');
const spRotM = cells => spNormM(cells.map(([x, y, m]) => [-y, x, m]));
const spFlipM = cells => spNormM(cells.map(([x, y, m]) => [-x, y, m]));
function spRotsM(cells) {
  const out = [spNormM(cells)];
  for (let i = 0; i < 3; i++) out.push(spRotM(out[out.length - 1]));
  return out;
}
const spCanonM = cells => spRotsM(cells).map(spKeyM).sort()[0]; // 돌려서 같으면 같은 값
const spExtent = cells => Math.max(Math.max(...cells.map(c => c[0])), Math.max(...cells.map(c => c[1]))) + 1;
function spConnected(cells) {
  const set = new Set(cells.map(c => `${c[0]},${c[1]}`)), seen = new Set([`${cells[0][0]},${cells[0][1]}`]), st = [cells[0]];
  while (st.length) {
    const [x, y] = st.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (set.has(k) && !seen.has(k)) { seen.add(k); st.push([x + dx, y + dy]); }
    }
  }
  return seen.size === cells.length;
}
function spPolySvgM(cells, fill, box = 104, cell = 20) {
  const w = (Math.max(...cells.map(c => c[0])) + 1) * cell, h = (Math.max(...cells.map(c => c[1])) + 1) * cell;
  const ox = (box - w) / 2, oy = (box - h) / 2;
  const rects = cells.map(([x, y, m]) => `<rect x="${ox + x * cell}" y="${oy + y * cell}" width="${cell}" height="${cell}" fill="${m === 1 ? '#f97316' : fill}" stroke="${SP_INK}" stroke-width="1.6"/>` +
    (m === 2 ? `<circle cx="${ox + x * cell + cell / 2}" cy="${oy + y * cell + cell / 2}" r="${cell * 0.24}" fill="${SP_INK}"/>` : '')).join('');
  return `<svg viewBox="0 0 ${box} ${box}" width="${box}" height="${box}">${rects}</svg>`;
}
// 오답 만들기: 거울상 / 칸 하나 옮기기 / 표시 옮기기 / 두 표시 바꾸기
function spWrongM(rng, shape, kind) {
  if (kind === 'mirror') return spFlipM(shape);
  if (kind === 'cellmirror') { const c = spWrongM(rng, shape, 'cell'); return c && spFlipM(c); }
  if (kind === 'swap') {
    const a = shape.findIndex(c => c[2] === 1), b = shape.findIndex(c => c[2] === 2);
    if (a < 0 || b < 0) return null;
    return spNormM(shape.map((c, i) => [c[0], c[1], i === a ? 2 : i === b ? 1 : c[2]]));
  }
  if (kind === 'mark') {
    const marked = shape.map((c, i) => i).filter(i => shape[i][2]);
    if (!marked.length) return null;
    const from = spPick(rng, marked);
    const to = spPick(rng, shape.map((c, i) => i).filter(i => !shape[i][2]));
    return spNormM(shape.map((c, i) => [c[0], c[1], i === from ? 0 : i === to ? shape[from][2] : c[2]]));
  }
  // cell: 표시 없는 칸 하나를 다른 빈자리로 옮김 (이어진 모양 유지)
  for (let t = 0; t < 40; t++) {
    const idx = spPick(rng, shape.map((c, i) => i).filter(i => !shape[i][2]));
    const rest = shape.filter((c, i) => i !== idx);
    const [x, y] = spPick(rng, rest);
    const [dx, dy] = spPick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (rest.some(c => c[0] === x + dx && c[1] === y + dy) || (x + dx === shape[idx][0] && y + dy === shape[idx][1])) continue;
    const next = rest.concat([[x + dx, y + dy, 0]]);
    if (spConnected(next)) return spNormM(next);
  }
  return null;
}
const SP_ROT_HINTS = {
  mirror: '거울에 비친(뒤집힌) 모양은 아무리 돌려도 원래 도형과 겹치지 않습니다.',
  cell: '칸 수와 모양을 꼼꼼히 비교하세요. 칸 하나만 자리가 다른 보기가 있어요.',
  mark: '색칠한 칸·점이 도형의 어느 끝에 붙어 있는지부터 확인하세요.',
  cellmirror: '칸 하나가 옮겨진 데다 뒤집히기까지 한 보기도 있어요.',
  swap: '주황 칸과 검은 점의 자리가 서로 바뀐 보기가 있어요. 두 표시가 도형의 어느 끝에 있는지 짝지어 보세요.'
};
// n칸, 표시 marks개(0~2), wrongKinds = 오답 종류 3개, maxExt = 한 변 최대 칸 수
function spRotateQuestion(rng, n, marks, wrongKinds, diff, maxExt = 4) {
  for (let t = 0; t < 2000; t++) {
    const poly = spRandomPoly(rng, n);
    if (spExtent(poly) > maxExt) continue;
    const shape = spNormM(poly.map(([x, y]) => [x, y, 0]));
    const order = seededShuffle(shape.map((c, i) => i), rng);
    for (let k = 0; k < marks; k++) shape[order[k]][2] = k + 1;
    const rots = spRotsM(shape), keys = rots.map(spKeyM);
    if (new Set(keys).size < 4) continue;                                   // 돌려서 같아지는 도형 제외
    const canon = spCanonM(shape);
    if (spCanonM(spFlipM(shape)) === canon) continue;                       // 뒤집어도 같은 도형 제외
    if (rots.some(r => spExtent(r) > maxExt)) continue;
    const used = new Set([canon]), wrongs = [];
    for (const kind of wrongKinds) {
      let w = null;
      for (let a = 0; a < 30 && !w; a++) {
        const c = spWrongM(rng, shape, kind);
        if (c && spExtent(c) <= maxExt && !used.has(spCanonM(c))) w = c;
      }
      if (!w) break;
      used.add(spCanonM(w));
      wrongs.push({ kind, cells: spRotsM(w)[spInt(rng, 0, 3)] });
    }
    if (wrongs.length < 3) continue;
    const baseRot = spInt(rng, 0, 3), ansRot = (baseRot + spInt(rng, 1, 3)) % 4;
    const cell = maxExt > 4 ? 18 : 20, scell = maxExt > 4 ? 20 : 22;
    const q = {
      diff,
      prompt: marks ? '왼쪽 도형을 돌려서 만들 수 있는 것은? (뒤집기는 안 됨 · 색칠한 칸과 점의 자리까지 같아야 함)' : '왼쪽 도형을 돌려서 만들 수 있는 것은? (뒤집기는 안 됨)',
      stem: `<div class="sp-frame">${spPolySvgM(rots[baseRot], '#3b82f6', 124, scell)}</div>`,
      ...spMix([{ html: spPolySvgM(rots[ansRot], '#93c5fd', 104, cell), correct: true },
        ...wrongs.map(w => ({ html: spPolySvgM(w.cells, '#93c5fd', 104, cell), correct: false }))], rng),
      hint: [...new Set(wrongKinds)].map(k => SP_ROT_HINTS[k]).join(' ')
    };
    if (spCheck(q)) return q;
  }
  throw new Error('rotate: 생성 실패');
}

/* ---------------------------------------------------------------------
   ② 종이 접어 구멍 뚫기 — 4×4 종이를 가로·세로로 반씩 접고 구멍을 뚫은 뒤 펼침
--------------------------------------------------------------------- */
const FOLD_N = 4;
const spHoleKey = holes => [...holes].sort().join(';');
function spReflect(holes, op) {
  const out = new Set(holes);
  holes.forEach(k => {
    const [x, y] = k.split(',').map(Number);
    out.add(op.axis === 'v' ? `${2 * op.m - 1 - x},${y}` : `${x},${2 * op.m - 1 - y}`);
  });
  return out;
}
function spUnfold(holes, ops) { return ops.slice().reverse().reduce((h, op) => spReflect(h, op), new Set(holes)); }
const PAPER = ['#fefce8', '#fef08a', '#fde047', '#facc15'];
function spPaperSvg({ region, op, holes, layer = 0, s = 15 }) {
  const W = FOLD_N * s, pad = 9;
  let g = `<rect x="0" y="0" width="${W}" height="${W}" fill="none" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  const { x0, y0, x1, y1 } = region;
  g += `<rect x="${x0 * s}" y="${y0 * s}" width="${(x1 - x0) * s}" height="${(y1 - y0) * s}" fill="${PAPER[Math.min(layer, 3)]}" stroke="#475569" stroke-width="1.8"/>`;
  for (let x = x0 + 1; x < x1; x++) g += `<line x1="${x * s}" y1="${y0 * s}" x2="${x * s}" y2="${y1 * s}" stroke="#e7e5e4" stroke-width="0.8"/>`;
  for (let y = y0 + 1; y < y1; y++) g += `<line x1="${x0 * s}" y1="${y * s}" x2="${x1 * s}" y2="${y * s}" stroke="#e7e5e4" stroke-width="0.8"/>`;
  if (op) {
    const m = op.m * s;
    if (op.axis === 'v') {
      g += `<line x1="${m}" y1="${y0 * s - 5}" x2="${m}" y2="${y1 * s + 5}" stroke="#ef4444" stroke-width="2.2" stroke-dasharray="5 4"/>`;
      const from = op.moving === 'left' ? (x0 * s + m) / 2 : (m + x1 * s) / 2, to = op.moving === 'left' ? (m + x1 * s) / 2 : (x0 * s + m) / 2;
      const cy = (y0 * s + y1 * s) / 2;
      g += `<path d="M${from} ${cy} Q${m} ${cy - (y1 - y0) * s * 0.42} ${to} ${cy}" stroke="#ef4444" stroke-width="2.2" fill="none" marker-end="url(#spah)"/>`;
    } else {
      g += `<line x1="${x0 * s - 5}" y1="${m}" x2="${x1 * s + 5}" y2="${m}" stroke="#ef4444" stroke-width="2.2" stroke-dasharray="5 4"/>`;
      const from = op.moving === 'top' ? (y0 * s + m) / 2 : (m + y1 * s) / 2, to = op.moving === 'top' ? (m + y1 * s) / 2 : (y0 * s + m) / 2;
      const cx = (x0 * s + x1 * s) / 2;
      g += `<path d="M${cx} ${from} Q${cx + (x1 - x0) * s * 0.42} ${m} ${cx} ${to}" stroke="#ef4444" stroke-width="2.2" fill="none" marker-end="url(#spah)"/>`;
    }
  }
  (holes ? [...holes] : []).forEach(k => {
    const [x, y] = k.split(',').map(Number);
    g += `<circle cx="${x * s + s / 2}" cy="${y * s + s / 2}" r="${s * 0.3}" fill="${SP_INK}"/>`;
  });
  return `<svg viewBox="${-pad} ${-pad} ${W + 2 * pad} ${W + 2 * pad}" width="${W + 2 * pad}" height="${W + 2 * pad}"><defs><marker id="spah" markerWidth="7" markerHeight="7" refX="4" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7z" fill="#ef4444"/></marker></defs>${g}</svg>`;
}
function spFoldQuestion(rng, nFolds, nHoles, diff) {
  for (let t = 0; t < 500; t++) {
    let region = { x0: 0, y0: 0, x1: FOLD_N, y1: FOLD_N };
    const ops = [];
    let axis = rng() < 0.5 ? 'v' : 'h';
    for (let i = 0; i < nFolds; i++) {
      if (i > 0) axis = axis === 'v' ? 'h' : 'v';
      const width = axis === 'v' ? region.x1 - region.x0 : region.y1 - region.y0;
      if (width < 2 || width % 2) { axis = axis === 'v' ? 'h' : 'v'; }
      const w2 = axis === 'v' ? region.x1 - region.x0 : region.y1 - region.y0;
      if (w2 < 2 || w2 % 2) break;
      if (axis === 'v') {
        const m = (region.x0 + region.x1) / 2, moving = rng() < 0.5 ? 'left' : 'right';
        ops.push({ axis, m, moving, region: { ...region } });
        region = moving === 'left' ? { ...region, x0: m } : { ...region, x1: m };
      } else {
        const m = (region.y0 + region.y1) / 2, moving = rng() < 0.5 ? 'top' : 'bottom';
        ops.push({ axis, m, moving, region: { ...region } });
        region = moving === 'top' ? { ...region, y0: m } : { ...region, y1: m };
      }
    }
    if (ops.length !== nFolds) continue;
    const cells = [];
    for (let x = region.x0; x < region.x1; x++) for (let y = region.y0; y < region.y1; y++) cells.push(`${x},${y}`);
    const holes = new Set(seededShuffle(cells, rng).slice(0, Math.min(nHoles, cells.length)));
    const answer = spUnfold(holes, ops);
    const aKey = spHoleKey(answer);
    // 오답 후보: 한 번 덜 펼친 것 / 반대 축으로 펼친 것 / 좌우·상하 뒤집은 것 / 한 칸 밀린 것 / 구멍 하나 옮긴 것
    const center = { v: { axis: 'v', m: FOLD_N / 2 }, h: { axis: 'h', m: FOLD_N / 2 } };
    const partial = spUnfold(holes, ops.slice(1));
    const wrongAxis = ops.slice().reverse().reduce((h, op) => spReflect(h, op.axis === 'v' ? center.h : center.v), new Set(holes));
    const mirrorOf = (set, ax) => new Set([...set].map(k => { const [x, y] = k.split(',').map(Number); return ax === 'v' ? `${FOLD_N - 1 - x},${y}` : `${x},${FOLD_N - 1 - y}`; }));
    const shift = (set, dx, dy) => { const arr = [...set].map(k => { const [x, y] = k.split(',').map(Number); return [x + dx, y + dy]; }); return arr.every(([x, y]) => x >= 0 && y >= 0 && x < FOLD_N && y < FOLD_N) ? new Set(arr.map(p => p.join(','))) : null; };
    const moveOne = set => { const arr = [...set]; const all = []; for (let x = 0; x < FOLD_N; x++) for (let y = 0; y < FOLD_N; y++) if (!set.has(`${x},${y}`)) all.push(`${x},${y}`); if (!all.length) return null; arr[spInt(rng, 0, arr.length - 1)] = spPick(rng, all); return new Set(arr); };
    const cands = [partial, wrongAxis, mirrorOf(answer, 'v'), mirrorOf(answer, 'h'), shift(answer, 1, 0), shift(answer, 0, 1), shift(answer, -1, 0), shift(answer, 0, -1), moveOne(answer), moveOne(answer)];
    const wrongs = [], seen = new Set([aKey]);
    for (const c of cands) {
      if (!c || !c.size) continue;
      const k = spHoleKey(c);
      if (seen.has(k)) continue;
      seen.add(k); wrongs.push(c);
      if (wrongs.length === 3) break;
    }
    if (wrongs.length < 3) continue;
    const steps = ops.map((op, i) => spPaperSvg({ region: op.region, op, layer: i }));
    steps.push(spPaperSvg({ region, holes, layer: ops.length }));
    const choiceSvg = set => spPaperSvg({ region: { x0: 0, y0: 0, x1: FOLD_N, y1: FOLD_N }, holes: set, s: 22 });
    const q = {
      diff,
      prompt: `빨간 점선을 따라 ${nFolds}번 접고 구멍을 뚫었습니다. 펼치면?`,
      stem: steps.map(svg => `<div class="sp-frame">${svg}</div>`).join('<span class="sp-arrow">→</span>'),
      ...spMix([{ html: choiceSvg(answer), correct: true }, ...wrongs.map(w => ({ html: choiceSvg(w), correct: false }))], rng),
      hint: `펼칠 때는 접은 순서의 반대로, 접는 선을 기준으로 구멍이 거울처럼 생깁니다. 펼친 종이의 구멍은 모두 ${answer.size}개입니다.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('fold: 생성 실패');
}

/* ---------------------------------------------------------------------
   ③ 정육면체 전개도 — 11종 전개도를 접어 각 면의 방향을 계산
   (색칠한 면이 바깥으로 오도록 접음 = 전개도를 위에서 본 그대로)
--------------------------------------------------------------------- */
// 계산으로 구한 정육면체 전개도 11종 (앞의 6개: 4칸 일렬 + 위아래 1칸씩 → 쉬운 편)
const CUBE_NETS = [
  [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1], [3, 1]], [[0, 0], [0, 1], [1, 1], [1, 2], [2, 1], [3, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [3, 1]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
  [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]], [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]], [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 2]], [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]]
];
const CUBE_EASY = 6;
const CUBE_COLORS = ['#2563eb', '#f97316', '#facc15', '#16a34a', '#a855f7', '#e5e7eb'];
const v3neg = v => v.map(a => -a);
const v3key = v => v.join(',');
function spFoldNet(cells) {
  const idx = new Map(cells.map((c, i) => [c.join(','), i]));
  const frame = new Array(cells.length);
  frame[0] = { N: [0, 0, 1], E: [1, 0, 0], U: [0, 1, 0] };
  const stack = [0];
  while (stack.length) {
    const i = stack.pop(); const { N, E, U } = frame[i]; const [x, y] = cells[i];
    const moves = [[[x + 1, y], () => ({ N: E, E: v3neg(N), U })], [[x - 1, y], () => ({ N: v3neg(E), E: N, U })],
      [[x, y - 1], () => ({ N: U, E, U: v3neg(N) })], [[x, y + 1], () => ({ N: v3neg(U), E, U: N })]];
    for (const [p, f] of moves) {
      const j = idx.get(p.join(','));
      if (j !== undefined && !frame[j]) { frame[j] = f(); stack.push(j); }
    }
  }
  return frame.map(f => v3key(f.N));
}
// 회전 24가지 (부호가 붙은 순열 행렬 중 행렬식 +1)
const CUBE_ROTS = (() => {
  const out = [], perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) for (let s = 0; s < 8; s++) {
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let r = 0; r < 3; r++) M[r][p[r]] = (s >> r) & 1 ? -1 : 1;
    const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    if (det === 1) out.push(M);
  }
  return out;
})();
const mulT = (M, v) => [0, 1, 2].map(c => M[0][c] * v[0] + M[1][c] * v[1] + M[2][c] * v[2]); // Mᵀ·v
function spCubeViews(colorOf) {
  // 보는 위치: 위(+z), 왼쪽 앞(-y), 오른쪽 앞(+x)
  return CUBE_ROTS.map(M => [colorOf[v3key(mulT(M, [0, 0, 1]))], colorOf[v3key(mulT(M, [0, -1, 0]))], colorOf[v3key(mulT(M, [1, 0, 0]))]]);
}
function spShade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = 1 - k;
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => Math.round(c * f).toString(16).padStart(2, '0')).join('');
}
function spCubeSvg([top, left, right], size = 30) {
  const c = size * Math.cos(Math.PI / 6), h = size / 2, ox = c + 6, oy = 6;
  const T = `${ox},${oy} ${ox + c},${oy + h} ${ox},${oy + 2 * h} ${ox - c},${oy + h}`;
  const L = `${ox - c},${oy + h} ${ox},${oy + 2 * h} ${ox},${oy + 2 * h + size} ${ox - c},${oy + h + size}`;
  const R = `${ox},${oy + 2 * h} ${ox + c},${oy + h} ${ox + c},${oy + h + size} ${ox},${oy + 2 * h + size}`;
  const W = 2 * c + 12, H = 2 * h + size + 12;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W * 1.6}" height="${H * 1.6}"><polygon points="${T}" fill="${top}" stroke="${SP_INK}" stroke-width="1.6" stroke-linejoin="round"/><polygon points="${L}" fill="${spShade(left, 0.12)}" stroke="${SP_INK}" stroke-width="1.6" stroke-linejoin="round"/><polygon points="${R}" fill="${spShade(right, 0.26)}" stroke="${SP_INK}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
function spNetSvg(cells, colors, s = 24) {
  const W = (Math.max(...cells.map(c => c[0])) + 1) * s, H = (Math.max(...cells.map(c => c[1])) + 1) * s;
  const g = cells.map(([x, y], i) => `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="${colors[i]}" stroke="${SP_INK}" stroke-width="1.8"/>`).join('');
  return `<svg viewBox="-3 -3 ${W + 6} ${H + 6}" width="${W + 6}" height="${H + 6}">${g}</svg>`;
}
function spCubeQuestion(rng, level, diff) {
  for (let t = 0; t < 300; t++) {
    let net = level === 0 ? spPick(rng, CUBE_NETS.slice(0, CUBE_EASY)) : level === 2 ? spPick(rng, CUBE_NETS.slice(CUBE_EASY)) : spPick(rng, CUBE_NETS);
    // 전개도도 돌리거나 뒤집어서 매일 모양이 달라 보이게
    let cells = net.map(c => c.slice());
    for (let r = spInt(rng, 0, 3); r > 0; r--) cells = cells.map(([x, y]) => [-y, x]);
    if (rng() < 0.5) cells = cells.map(([x, y]) => [-x, y]);
    const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
    cells = cells.map(([x, y]) => [x - mx, y - my]);
    const normals = spFoldNet(cells);
    if (new Set(normals).size !== 6) continue;
    const colors = seededShuffle(CUBE_COLORS, rng);
    const colorOf = {}; normals.forEach((n, i) => { colorOf[n] = colors[i]; });
    const valid = spCubeViews(colorOf), vKeys = new Set(valid.map(v => v.join('|')));
    // 오답 분류: 마주 보는 면이 같이 보이는 것 / 이웃한 세 면이지만 순서가 거꾸로(거울상)인 것
    const opp = c => colorOf[v3key(v3neg(normals[colors.indexOf(c)].split(',').map(Number)))];
    const all = [];
    for (const a of colors) for (const b of colors) for (const c of colors) if (a !== b && b !== c && a !== c) all.push([a, b, c]);
    const hasOpp = v => opp(v[0]) === v[1] || opp(v[0]) === v[2] || opp(v[1]) === v[2];
    const oppWrong = all.filter(v => hasOpp(v));
    const mirrorWrong = all.filter(v => !hasOpp(v) && !vKeys.has(v.join('|')));
    const answer = spPick(rng, valid);
    const nOpp = level === 0 ? 3 : level === 1 ? 2 : 0;
    const wrongs = [...seededShuffle(oppWrong, rng).slice(0, nOpp), ...seededShuffle(mirrorWrong, rng).slice(0, 3 - nOpp)];
    if (wrongs.some(w => vKeys.has(w.join('|')))) throw new Error('cube: 오답이 정답과 겹침');
    const q = {
      diff,
      prompt: '색칠한 면이 바깥이 되도록 전개도를 접었을 때 나올 수 있는 주사위는?',
      stem: `<div class="sp-frame">${spNetSvg(cells, colors)}</div>`,
      ...spMix([{ html: spCubeSvg(answer), correct: true }, ...wrongs.map(w => ({ html: spCubeSvg(w), correct: false }))], rng),
      hint: level === 2
        ? '세 면이 만나는 꼭짓점을 위에서 내려다본다고 생각하고, 전개도에서 세 면이 시계 방향으로 어떤 순서로 놓이는지 비교해 보세요.'
        : '전개도에서 한 칸을 사이에 두고 일직선으로 놓인 두 면은 접으면 서로 마주 봅니다. 마주 보는 두 면은 한 번에 보일 수 없습니다.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('cube: 생성 실패');
}

/* ---------------------------------------------------------------------
   ④ 쌓기나무 — 뒤쪽·왼쪽이 높고 앞쪽·오른쪽이 낮은 계단 모양 (가려지는 기둥 없음)
   보이지 않는 블록은 모두 아래에서 받치고 있다고 보고 개수를 셈
--------------------------------------------------------------------- */
function spBlocksSvg(h, W, D, s = 22) {
  const c = s * Math.cos(Math.PI / 6), hs = s / 2;
  const P = (x, y, z) => [(x + y) * c, (x - y) * hs - z * s];
  const cubes = [];
  for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) for (let z = 0; z < h[x][y]; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]) || a[2] - b[2]);
  const pts = [], polys = [];
  const poly = (arr, fill) => { arr.forEach(p => pts.push(p)); polys.push([arr, fill]); };
  cubes.forEach(([x, y, z]) => {
    poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], '#bfdbfe'); // 윗면
    poly([P(x, y, z), P(x + 1, y, z), P(x + 1, y, z + 1), P(x, y, z + 1)], '#60a5fa');                 // 앞면(왼쪽 아래)
    poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], '#2563eb'); // 오른쪽 면
  });
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs) - 4, minY = Math.min(...ys) - 4, w = Math.max(...xs) - minX + 4, hh = Math.max(...ys) - minY + 4;
  const g = polys.map(([arr, fill]) => `<polygon points="${arr.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="#1e3a8a" stroke-width="1.3" stroke-linejoin="round"/>`).join('');
  return `<svg viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${hh.toFixed(1)}" width="${Math.min(260, w * 1.15).toFixed(0)}">${g}</svg>`;
}
function spBlocksQuestion(rng, W, D, maxH, diff) {
  for (let t = 0; t < 500; t++) {
    const h = Array.from({ length: W }, () => new Array(D).fill(0));
    for (let x = 0; x < W; x++) for (let y = D - 1; y >= 0; y--) {
      const cap = Math.min(x > 0 ? h[x - 1][y] : maxH, y < D - 1 ? h[x][y + 1] : maxH);
      h[x][y] = cap === 0 ? 0 : spInt(rng, Math.max(0, cap - 2), cap);
    }
    if (h[0][D - 1] < 2) continue;
    let total = 0, visible = 0, columns = 0;
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
      if (h[x][y]) columns++;
      for (let z = 0; z < h[x][y]; z++) {
        total++;
        const top = z === h[x][y] - 1, front = y === 0 || z >= h[x][y - 1], right = x === W - 1 || z >= h[x + 1][y];
        if (top || front || right) visible++;
      }
    }
    if (total < W * D || total > W * D * maxH - 2) continue;
    if (diff !== 'EASY' && visible === total) continue; // 보통·어려움은 가려진 블록이 있어야 함
    const cand = [visible, total + 1, total - 1, total + 2, total - 2, columns, total + 3];
    const wrongs = [...new Set(cand)].filter(v => v !== total && v > 0).slice(0, 3);
    if (wrongs.length < 3) continue;
    const num = v => `<span class="sp-num">${v}<small>개</small></span>`;
    const q = {
      diff,
      prompt: '쌓기나무는 모두 몇 개일까요? (보이지 않는 칸도 아래에서 받치고 있어요)',
      stem: `<div class="sp-frame">${spBlocksSvg(h, W, D)}</div>`,
      ...spMix([{ html: num(total), correct: true }, ...wrongs.map(v => ({ html: num(v), correct: false }))], rng),
      hint: `블록이 놓인 기둥은 모두 ${columns}개입니다. 기둥마다 높이를 세어 더해 보세요. 가려진 블록도 위의 블록을 받치고 있어야 합니다.`,
      answerValue: total
    };
    if (spCheck(q)) return q;
  }
  throw new Error('blocks: 생성 실패');
}

/* ---------------------------------------------------------------------
   게임 정의 (각 3문제: 쉬움·보통·어려움)
--------------------------------------------------------------------- */
const SPATIAL = {
  rotate: { icon: '🔄', name: '도형 돌리기', generate: rng => spUnique(rng, [
    r => spRotateQuestion(r, 6, 0, ['mirror', 'cell', 'cell'], 'EASY'),
    r => spRotateQuestion(r, 7, 0, ['mirror', 'cell', 'cellmirror'], 'MEDIUM'),
    r => spRotateQuestion(r, 8, 1, ['mirror', 'mark', 'cell'], 'MEDIUM'),
    r => spRotateQuestion(r, 8, 2, ['mirror', 'swap', 'mark'], 'HARD', 5),
    r => spRotateQuestion(r, 9, 2, ['mirror', 'swap', 'cell'], 'HARD', 5)]) },
  fold: { icon: '✂️', name: '종이 접기', generate: rng => spUnique(rng, [
    r => spFoldQuestion(r, 1, 2, 'EASY'), r => spFoldQuestion(r, 2, 1, 'MEDIUM'), r => spFoldQuestion(r, 2, 2, 'MEDIUM'),
    r => spFoldQuestion(r, 3, 1, 'HARD'), r => spFoldQuestion(r, 3, 1, 'HARD')]) },
  cube: { icon: '🎲', name: '전개도', generate: rng => spUnique(rng, [
    r => spCubeQuestion(r, 0, 'EASY'), r => spCubeQuestion(r, 0, 'EASY'), r => spCubeQuestion(r, 1, 'MEDIUM'),
    r => spCubeQuestion(r, 2, 'HARD'), r => spCubeQuestion(r, 2, 'HARD')]) },
  blocks: { icon: '🧱', name: '쌓기나무', generate: rng => spUnique(rng, [
    r => spBlocksQuestion(r, 2, 3, 3, 'EASY'), r => spBlocksQuestion(r, 3, 3, 3, 'MEDIUM'), r => spBlocksQuestion(r, 3, 3, 4, 'MEDIUM'),
    r => spBlocksQuestion(r, 3, 4, 4, 'HARD'), r => spBlocksQuestion(r, 4, 4, 4, 'HARD')]) }
};
const MC_TOTAL = 5;
// 같은 날 같은 그림의 문제가 두 번 나오지 않게 함
function spUnique(rng, makers) {
  const seen = new Set();
  return makers.map(mk => {
    for (let t = 0; t < 20; t++) { const q = mk(rng); if (!seen.has(q.stem)) { seen.add(q.stem); return q; } }
    return mk(rng);
  });
}

/* ---------------------------------------------------------------------
   공용 화면 엔진 (screen-mc)
--------------------------------------------------------------------- */
let mcState = { type: null, questions: [], step: 0, results: [], hintShown: false, startTime: 0, timerId: null, advanceTimer: null, busy: false, finished: true };

function saveMcProgress() {
  setProgress(mcState.type, { results: mcState.results, hintShown: mcState.hintShown, startTime: mcState.startTime });
}
function updateMcTimer() {
  const sec = Math.floor((Date.now() - mcState.startTime) / 1000);
  document.getElementById('mc-timer').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
function initMcGame(type) {
  const meta = getActiveMeta();
  const saved = getProgress(type);
  mcState = {
    type,
    questions: SPATIAL[type].generate(rngFor(type, meta.seedKey)),
    results: saved ? saved.results.slice() : [],
    hintShown: saved ? Boolean(saved.hintShown) : false,
    startTime: saved ? saved.startTime : Date.now(),
    step: 0, timerId: null, advanceTimer: null, busy: false, finished: false
  };
  mcState.step = mcState.results.length;
  if (mcState.step >= mcState.questions.length) { finishMcGame(); return false; }
  if (saved) showToast('⏸️ 이어서 진행합니다'); else saveMcProgress();
  document.getElementById('mc-title').textContent = `${SPATIAL[type].icon} ${SPATIAL[type].name}`;
  renderMcUI();
  clearInterval(mcState.timerId);
  updateMcTimer();
  mcState.timerId = setInterval(updateMcTimer, 250);
  return true;
}
function renderMcUI() {
  const q = mcState.questions[mcState.step];
  document.getElementById('mc-step-badge').textContent = `${mcState.step + 1}/${mcState.questions.length}`;
  document.getElementById('mc-diff-badge').textContent = q.diff;
  document.getElementById('mc-prompt').textContent = q.prompt;
  document.getElementById('mc-dots').innerHTML = mcState.questions.map((_, i) => {
    if (i < mcState.results.length) return `<span class="w-3 h-3 rounded-full ${mcState.results[i] ? 'bg-blue-500' : 'bg-rose-400'}"></span>`;
    return `<span class="w-3 h-3 rounded-full ${i === mcState.step ? 'bg-indigo-600 ring-2 ring-indigo-300' : 'bg-slate-200 dark:bg-slate-700'}"></span>`;
  }).join('');
  document.getElementById('mc-stem').innerHTML = q.stem;
  document.getElementById('mc-choices').innerHTML = q.choices.map((html, idx) => `
    <button id="mc-choice-${idx}" onclick="selectMcChoice(${idx})" class="tactile relative min-h-[120px] rounded-2xl bg-white dark:bg-slate-100 text-slate-900 border-2 border-slate-200 dark:border-slate-600 hover:border-indigo-500 flex items-center justify-center p-1.5 shadow-sm">
      <span class="absolute top-1.5 left-2.5 text-[0.75rem] font-extrabold text-slate-400">${idx + 1}</span>${html}
    </button>`).join('');
  const box = document.getElementById('mc-hint-box');
  if (mcState.hintShown) { box.textContent = `💡 힌트: ${q.hint}`; box.classList.remove('hidden'); } else box.classList.add('hidden');
  const adBtn = document.getElementById('mc-ad-hint-btn');
  adBtn.disabled = mcState.hintShown;
  adBtn.classList.toggle('opacity-50', mcState.hintShown);
}
function applyMcHint() {
  if (mcState.finished || mcState.hintShown) return;
  mcState.hintShown = true;
  saveMcProgress();
  renderMcUI();
}
function selectMcChoice(idx) {
  if (mcState.busy || mcState.finished) return;
  mcState.busy = true;
  const q = mcState.questions[mcState.step];
  const ok = idx === q.answerIndex;
  mcState.results.push(ok);
  mcState.hintShown = false;
  saveMcProgress();
  const chosen = document.getElementById(`mc-choice-${idx}`);
  if (chosen) chosen.style.borderColor = ok ? '#10b981' : '#f43f5e';
  if (!ok) { const a = document.getElementById(`mc-choice-${q.answerIndex}`); if (a) a.style.borderColor = '#10b981'; }
  if (ok) { Sound.click(); showToast('정답입니다! 🟦'); } else { Sound.wrong(); showToast(`아쉽네요! 정답은 ${q.answerIndex + 1}번 🟥`); }
  mcState.advanceTimer = setTimeout(() => {
    if (mcState.results.length < mcState.questions.length) { mcState.step = mcState.results.length; mcState.busy = false; renderMcUI(); }
    else finishMcGame();
  }, ok ? 650 : 1300);
}
function finishMcGame() {
  if (mcState.finished) return;
  mcState.finished = true;
  clearInterval(mcState.timerId);
  clearTimeout(mcState.advanceTimer);
  const total = mcState.questions.length, results = mcState.results.slice(0, total);
  const score = results.filter(Boolean).length;
  const res = {
    won: score >= Math.ceil(total * 0.6), score, total,
    timeSec: Math.max(1, Math.floor((Date.now() - mcState.startTime) / 1000)),
    emoji: results.map(r => (r ? '🟦' : '🟥')).join(''),
    grade: score === total ? 'S등급' : score >= total - 1 ? 'A등급' : score >= Math.ceil(total * 0.6) ? 'B등급' : 'C등급 · 다시 도전!'
  };
  recordGameCompletion(mcState.type, res);
  showMcResultModal(mcState.type, res);
}
function showMcResultModal(type, res) {
  const meta = getActiveMeta(), g = SPATIAL[type];
  openResultModal({
    icon: res.score === res.total ? '🏅' : g.icon,
    title: `${g.name} ${res.score} / ${res.total} 정답!`,
    subtitle: `소요 시간 ${res.timeSec}초 · ${res.grade}`,
    shareText: `${g.icon} 데일리 챌린지 ${g.name} ${meta.episodeStr}\n${res.emoji} (${res.score}/${res.total} · ${res.timeSec}초)\n🏆 ${res.grade}\n\n공간 지각력, 너는 몇 개 맞힐까? 🧠\n👉 ${GAME_URL}`
  });
}
