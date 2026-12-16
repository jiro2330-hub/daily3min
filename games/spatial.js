/* =========================================================================
   데일리 챌린지 — 공간 지각 8종 (도형 돌리기 · 종이 접기 · 전개도 · 쌓기나무 · 거울 대칭 · 위·앞·옆 모양 · 조각 맞추기 · 입체 돌리기)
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
   ② 종이 접어 구멍 뚫기 — 4×4 종이를 가로·세로·대각선(세모)으로 반씩 접고 구멍을 뚫은 뒤 펼침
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

/* ---------- ②-2 세모로 접기 (대각선 접기가 들어간 문제) ----------
   ops: { kind: 'v'|'h'|'d1'|'d2', sq: {x0,y0,s}(접는 정사각형 영역), keep: 1|-1 }
   d1 = 왼쪽 위→오른쪽 아래 대각선, d2 = 오른쪽 위→왼쪽 아래 대각선 */
function spFoldSide(op, x, y) { // 칸 (x,y) 가운데가 접는 선의 어느 쪽인지 (+1/-1, 선 위면 0)
  const { x0, y0, s } = op.sq, px = x + 0.5 - x0, py = y + 0.5 - y0;
  const d = op.kind === 'v' ? px - s / 2 : op.kind === 'h' ? py - s / 2 : op.kind === 'd1' ? py - px : px + py - s;
  return Math.abs(d) < 1e-9 ? 0 : Math.sign(d);
}
function spFoldMap(op, x, y) { // 접는 선에 대해 거울에 비친 칸
  const { x0, y0, s } = op.sq, rx = x - x0, ry = y - y0;
  if (op.kind === 'v') return [x0 + s - 1 - rx, y];
  if (op.kind === 'h') return [x, y0 + s - 1 - ry];
  if (op.kind === 'd1') return [x0 + ry, y0 + rx];
  return [x0 + s - 1 - ry, y0 + s - 1 - rx];
}
function spUnfoldD(holes, ops) {
  return ops.slice().reverse().reduce((h, op) => {
    const out = new Set(h);
    h.forEach(k => { const [x, y] = k.split(',').map(Number); out.add(spFoldMap(op, x, y).join(',')); });
    return out;
  }, new Set(holes));
}
// 볼록 다각형을 반평면으로 자름 (접고 남은 종이 모양 그리기용)
function spClip(poly, op, keep) {
  const { x0, y0, s } = op.sq;
  const f = ([x, y]) => keep * (op.kind === 'v' ? x - x0 - s / 2 : op.kind === 'h' ? y - y0 - s / 2 : op.kind === 'd1' ? (y - y0) - (x - x0) : (x - x0) + (y - y0) - s);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}
const spCentroid = poly => [poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length];
let spClipSeq = 0;
function spPaperPolySvg(poly, { op, holes, layer = 0, s = 15 }) {
  const W = FOLD_N * s, pad = 9, P = p => `${(p[0] * s).toFixed(1)},${(p[1] * s).toFixed(1)}`;
  const id = 'spc' + (++spClipSeq);
  let g = `<rect x="0" y="0" width="${W}" height="${W}" fill="none" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  g += `<clipPath id="${id}"><polygon points="${poly.map(P).join(' ')}"/></clipPath>`;
  g += `<polygon points="${poly.map(P).join(' ')}" fill="${PAPER[Math.min(layer, 3)]}"/>`;
  let grid = '';
  for (let k = 1; k < FOLD_N; k++) grid += `<line x1="${k * s}" y1="0" x2="${k * s}" y2="${W}" stroke="#e7e5e4" stroke-width="0.8"/><line x1="0" y1="${k * s}" x2="${W}" y2="${k * s}" stroke="#e7e5e4" stroke-width="0.8"/>`;
  g += `<g clip-path="url(#${id})">${grid}</g><polygon points="${poly.map(P).join(' ')}" fill="none" stroke="#475569" stroke-width="1.8" stroke-linejoin="round"/>`;
  if (op) {
    const { x0, y0, s: q } = op.sq;
    const ln = op.kind === 'v' ? [[x0 + q / 2, y0 - 0.3], [x0 + q / 2, y0 + q + 0.3]] : op.kind === 'h' ? [[x0 - 0.3, y0 + q / 2], [x0 + q + 0.3, y0 + q / 2]]
      : op.kind === 'd1' ? [[x0 - 0.2, y0 - 0.2], [x0 + q + 0.2, y0 + q + 0.2]] : [[x0 + q + 0.2, y0 - 0.2], [x0 - 0.2, y0 + q + 0.2]];
    g += `<line x1="${ln[0][0] * s}" y1="${ln[0][1] * s}" x2="${ln[1][0] * s}" y2="${ln[1][1] * s}" stroke="#ef4444" stroke-width="2.2" stroke-dasharray="5 4"/>`;
    const from = spCentroid(spClip(poly, op, -op.keep)), to = spCentroid(spClip(poly, op, op.keep));
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], dx = to[0] - from[0], dy = to[1] - from[1];
    const ctrl = [mid[0] - dy * 0.45, mid[1] + dx * 0.45];
    g += `<path d="M${from[0] * s} ${from[1] * s} Q${ctrl[0] * s} ${ctrl[1] * s} ${to[0] * s} ${to[1] * s}" stroke="#ef4444" stroke-width="2.2" fill="none" marker-end="url(#spah)"/>`;
  }
  (holes ? [...holes] : []).forEach(k => {
    const [x, y] = k.split(',').map(Number);
    g += `<circle cx="${x * s + s / 2}" cy="${y * s + s / 2}" r="${s * 0.3}" fill="${SP_INK}"/>`;
  });
  return `<svg viewBox="${-pad} ${-pad} ${W + 2 * pad} ${W + 2 * pad}" width="${W + 2 * pad}" height="${W + 2 * pad}"><defs><marker id="spah" markerWidth="7" markerHeight="7" refX="4" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7z" fill="#ef4444"/></marker></defs>${g}</svg>`;
}
// plan: 'd' (세모 1번) / 'dd' (세모 2번) / 'vhd' (가로·세로 반 접고 세모)
function spFoldDiagQuestion(rng, plan, nHoles, diff) {
  const full = { x0: 0, y0: 0, s: FOLD_N };
  for (let t = 0; t < 500; t++) {
    const ops = [];
    const d1 = rng() < 0.5 ? 'd1' : 'd2', d2 = d1 === 'd1' ? 'd2' : 'd1';
    if (plan === 'd') ops.push({ kind: d1, sq: full, keep: rng() < 0.5 ? 1 : -1 });
    else if (plan === 'dd') { ops.push({ kind: d1, sq: full, keep: rng() < 0.5 ? 1 : -1 }); ops.push({ kind: d2, sq: full, keep: rng() < 0.5 ? 1 : -1 }); }
    else {
      const kv = rng() < 0.5 ? 1 : -1, kh = rng() < 0.5 ? 1 : -1;
      ops.push({ kind: 'v', sq: full, keep: kv });
      ops.push({ kind: 'h', sq: full, keep: kh });
      const sq = { x0: kv > 0 ? 2 : 0, y0: kh > 0 ? 2 : 0, s: 2 };
      ops.push({ kind: d1, sq, keep: rng() < 0.5 ? 1 : -1 });
    }
    // 구멍은 접힌 모든 층이 겹치는 칸(접는 선 위가 아닌 곳)에만
    const cand = [];
    for (let x = 0; x < FOLD_N; x++) for (let y = 0; y < FOLD_N; y++) if (ops.every(op => spFoldSide(op, x, y) === op.keep)) cand.push(`${x},${y}`);
    if (cand.length < nHoles) continue;
    const holes = new Set(seededShuffle(cand, rng).slice(0, nHoles));
    const answer = spUnfoldD(holes, ops);
    if (answer.size !== nHoles * 2 ** ops.length) continue;
    const swapDiag = op => ({ ...op, kind: op.kind === 'd1' ? 'd2' : op.kind === 'd2' ? 'd1' : op.kind });
    const flipVH = op => ({ ...op, kind: op.kind === 'v' ? 'h' : op.kind === 'h' ? 'v' : op.kind });
    const mirror = (set, ax) => new Set([...set].map(k => { const [x, y] = k.split(',').map(Number); return ax === 'v' ? `${FOLD_N - 1 - x},${y}` : ax === 'h' ? `${x},${FOLD_N - 1 - y}` : `${y},${x}`; }));
    const moveOne = set => { const arr = [...set]; const free = []; for (let x = 0; x < FOLD_N; x++) for (let y = 0; y < FOLD_N; y++) if (!set.has(`${x},${y}`)) free.push(`${x},${y}`); if (!free.length) return null; arr[spInt(rng, 0, arr.length - 1)] = spPick(rng, free); return new Set(arr); };
    const cands = seededShuffle([
      spUnfoldD(holes, ops.slice(1)), spUnfoldD(holes, ops.map(swapDiag)), spUnfoldD(holes, ops.map(flipVH)),
      mirror(answer, 'v'), mirror(answer, 'h'), mirror(answer, 'd'), spUnfoldD(holes, ops.slice(0, -1)), moveOne(answer), moveOne(answer)
    ], rng);
    const seen = new Set([spHoleKey(answer)]), wrongs = [];
    for (const c of cands) {
      if (!c || !c.size) continue;
      const k = spHoleKey(c);
      if (seen.has(k)) continue;
      seen.add(k); wrongs.push(c);
      if (wrongs.length === 3) break;
    }
    if (wrongs.length < 3) continue;
    let poly = [[0, 0], [FOLD_N, 0], [FOLD_N, FOLD_N], [0, FOLD_N]];
    const steps = [];
    ops.forEach((op, i) => { steps.push(spPaperPolySvg(poly, { op, layer: i })); poly = spClip(poly, op, op.keep); });
    steps.push(spPaperPolySvg(poly, { holes, layer: ops.length }));
    const choiceSvg = set => spPaperSvg({ region: { x0: 0, y0: 0, x1: FOLD_N, y1: FOLD_N }, holes: set, s: 22 });
    const q = {
      diff,
      prompt: `빨간 점선을 따라 ${ops.length}번 접고(세모 접기 포함) 구멍을 뚫었습니다. 펼치면?`,
      stem: steps.map(svg => `<div class="sp-frame">${svg}</div>`).join('<span class="sp-arrow">→</span>'),
      ...spMix([{ html: choiceSvg(answer), correct: true }, ...wrongs.map(w => ({ html: choiceSvg(w), correct: false }))], rng),
      hint: `대각선으로 접은 종이를 펼치면 구멍은 대각선을 거울로 삼아 비칩니다(가로·세로가 서로 바뀜). 펼친 종이의 구멍은 모두 ${answer.size}개입니다.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('fold-diag: 생성 실패');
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

/* ---------- ③-2 전개도 문제 여러 형식 ---------- */
// 전개도 하나를 무작위로 돌리거나 뒤집어 놓기
function spRandomNet(rng, pool) {
  let cells = spPick(rng, pool).map(c => c.slice());
  for (let r = spInt(rng, 0, 3); r > 0; r--) cells = cells.map(([x, y]) => [-y, x]);
  if (rng() < 0.5) cells = cells.map(([x, y]) => [-x, y]);
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]);
}
const spNetKey = cells => spNorm(cells.map(c => c.slice())).map(c => c.join(',')).join(';');
const spNetShapeKey = cells => { // 돌리거나 뒤집어도 같은 모양이면 같은 값
  const keys = [];
  let c = cells.map(x => x.slice());
  for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) { keys.push(spNetKey(c)); c = c.map(([x, y]) => [-y, x]); } c = c.map(([x, y]) => [-x, y]); }
  return keys.sort()[0];
};
function spNetSymSvg(cells, labels, s = 26, fills) {
  const W = (Math.max(...cells.map(c => c[0])) + 1) * s, H = (Math.max(...cells.map(c => c[1])) + 1) * s;
  const g = cells.map(([x, y], i) => `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="${fills ? fills[i] : '#fff'}" stroke="${SP_INK}" stroke-width="1.8"/>` +
    (labels ? `<text x="${x * s + s / 2}" y="${y * s + s / 2 + 1}" text-anchor="middle" dominant-baseline="central" font-size="${s * 0.6}" font-weight="800" fill="${labels[i] === '?' ? '#e11d48' : SP_INK}">${labels[i]}</text>` : '')).join('');
  return `<svg viewBox="-3 -3 ${W + 6} ${H + 6}" width="${W + 6}" height="${H + 6}">${g}</svg>`;
}
const SP_SYMS = ['●', '▲', '■', '★', '♥', '◆'];
// (가) 마주 보는 면 찾기
function spCubeOppositeQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    const cells = spRandomNet(rng, diff === 'EASY' ? CUBE_NETS.slice(0, CUBE_EASY) : CUBE_NETS.slice(CUBE_EASY));
    const normals = spFoldNet(cells);
    if (new Set(normals).size !== 6) continue;
    const syms = seededShuffle(SP_SYMS, rng);
    const q0 = spInt(rng, 0, 5);
    const oppIdx = normals.indexOf(v3key(v3neg(normals[q0].split(',').map(Number))));
    // 쉬움: 일직선 마주 보기도 섞임 / 어려움: 일직선이 아닌 마주 보기만
    const [ax, ay] = cells[q0], [bx, by] = cells[oppIdx];
    const straight = (ax === bx && Math.abs(ay - by) === 2) || (ay === by && Math.abs(ax - bx) === 2);
    if (diff !== 'EASY' && straight) continue;
    const adj = [0, 1, 2, 3, 4, 5].filter(i => i !== q0 && i !== oppIdx);
    const wrongs = seededShuffle(adj, rng).slice(0, 3);
    const box = sym => `<svg viewBox="0 0 60 60" width="64" height="64"><rect x="4" y="4" width="52" height="52" rx="6" fill="#fff" stroke="${SP_INK}" stroke-width="2.5"/><text x="30" y="32" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="800" fill="${SP_INK}">${sym}</text></svg>`;
    const labels = syms.map((x, i) => (i === q0 ? x : x));
    const fills = cells.map((c, i) => (i === q0 ? '#fde68a' : '#fff'));
    const qq = {
      diff,
      prompt: `전개도를 접어 정육면체를 만들 때, 노란 칸(${syms[q0]})과 마주 보는 면은?`,
      stem: `<div class="sp-frame">${spNetSymSvg(cells, labels, 30, fills)}</div>`,
      ...spMix([{ html: box(syms[oppIdx]), correct: true }, ...wrongs.map(w => ({ html: box(syms[w]), correct: false }))], rng),
      hint: straight ? '한 칸을 사이에 두고 일직선으로 놓인 두 면은 마주 봅니다.' : '노란 칸과 변이 닿아 있거나 꼭짓점에서 만나는 면은 모두 옆면이에요. 남는 하나가 마주 보는 면입니다.'
    };
    if (spCheck(qq)) return qq;
  }
  throw new Error('cube-opp: 생성 실패');
}
// (나) 정육면체 전개도가 아닌 것 찾기
function spCubeNotNetQuestion(rng, diff) {
  const has2x2 = cells => { const k = new Set(cells.map(c => c.join(','))); return cells.some(([x, y]) => k.has(`${x + 1},${y}`) && k.has(`${x},${y + 1}`) && k.has(`${x + 1},${y + 1}`)); };
  const longRow = cells => { const k = new Set(cells.map(c => c.join(','))); return cells.some(([x, y]) => [1, 2, 3, 4].every(d => k.has(`${x + d},${y}`)) || [1, 2, 3, 4].every(d => k.has(`${x},${y + d}`))); };
  for (let t = 0; t < 400; t++) {
    const bad = spRandomPoly(rng, 6);
    if (Math.max(...bad.map(c => c[0])) > 4 || Math.max(...bad.map(c => c[1])) > 4) continue;
    if (new Set(spFoldNet(bad)).size === 6) continue; // 진짜 전개도면 안 됨
    const obvious = has2x2(bad) || longRow(bad);
    if ((diff === 'EASY') !== obvious) continue;
    const goods = [], seen = new Set([spNetShapeKey(bad)]);
    for (let k = 0; k < 40 && goods.length < 3; k++) {
      const g = spRandomNet(rng, CUBE_NETS), key = spNetShapeKey(g);
      if (!seen.has(key)) { seen.add(key); goods.push(g); }
    }
    if (goods.length < 3) continue;
    const draw = c => spNetSymSvg(c, null, 17, c.map(() => '#c7d2fe'));
    const q = {
      diff,
      prompt: '다음 중 접어서 정육면체를 만들 수 <b>없는</b> 것은?'.replace(/<\/?b>/g, ''),
      stem: `<div class="sp-frame">${spCubeSvg(['#c7d2fe', '#c7d2fe', '#c7d2fe'], 34)}</div>`,
      ...spMix([{ html: draw(bad), correct: true }, ...goods.map(g => ({ html: draw(g), correct: false }))], rng),
      hint: diff === 'EASY' ? '네 칸이 2×2로 모여 있거나 다섯 칸이 일직선이면 접었을 때 면이 겹칩니다.' : '한 칸씩 머릿속으로 접어 올려 보세요. 두 칸이 같은 자리(같은 면)로 접히면 정육면체가 되지 않습니다.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('cube-notnet: 생성 실패');
}
// (다) 주사위를 보고 알맞은 전개도 고르기
function spCubePickNetQuestion(rng, diff) {
  for (let t = 0; t < 300; t++) {
    const colors = seededShuffle(CUBE_COLORS, rng);
    const mk = () => { const cells = spRandomNet(rng, CUBE_NETS); const normals = spFoldNet(cells); const cols = seededShuffle(colors, rng); const colorOf = {}; normals.forEach((n, i) => { colorOf[n] = cols[i]; }); return { cells, cols, views: new Set(spCubeViews(colorOf).map(v => v.join('|'))) }; };
    const ans = mk();
    const view = spPick(rng, [...ans.views]).split('|');
    const wrongs = [], seen = new Set([spNetKey(ans.cells) + ans.cols.join()]);
    for (let k = 0; k < 200 && wrongs.length < 3; k++) {
      const w = mk();
      if (w.views.has(view.join('|'))) continue;
      // 어려움: 세 색이 서로 이웃하는(그래서 그럴듯한) 오답만
      if (diff === 'HARD') {
        const near = [...w.views].some(v => { const a = v.split('|'); return a.includes(view[0]) && a.includes(view[1]) && a.includes(view[2]); });
        if (!near) continue;
      }
      const key = spNetKey(w.cells) + w.cols.join();
      if (seen.has(key)) continue;
      seen.add(key); wrongs.push(w);
    }
    if (wrongs.length < 3) continue;
    const draw = n => spNetSvg(n.cells, n.cols, 16);
    const q = {
      diff,
      prompt: '왼쪽 주사위를 만들 수 있는 전개도는? (색칠한 면이 바깥)',
      stem: `<div class="sp-frame">${spCubeSvg(view, 34)}</div>`,
      ...spMix([{ html: draw(ans), correct: true }, ...wrongs.map(w => ({ html: draw(w), correct: false }))], rng),
      hint: '먼저 보이는 세 색 중 두 색이 전개도에서 마주 보는 자리(한 칸 건너 일직선)에 있으면 탈락입니다. 남은 것은 세 면이 시계 방향으로 놓인 순서를 비교하세요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('cube-pick: 생성 실패');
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
   ⑤ 거울 대칭 (데칼코마니) — 반쪽(또는 1/4) 무늬를 거울선에 비춰 완성한 모양 고르기
--------------------------------------------------------------------- */
const SP_MIRROR_COLS = ['#3b82f6', '#f97316'];
function spGridSvg(grid, s = 14, lines = []) {
  const H = grid.length, W = grid[0].length;
  let g = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = grid[y][x];
    g += `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="${v === null ? 'none' : v ? SP_MIRROR_COLS[v - 1] : '#fff'}" stroke="${v === null ? '#cbd5e1' : '#94a3b8'}" stroke-width="${v === null ? 0.8 : 1}" ${v === null ? 'stroke-dasharray="2 2"' : ''}/>`;
  }
  g += `<rect x="0" y="0" width="${W * s}" height="${H * s}" fill="none" stroke="${SP_INK}" stroke-width="1.6"/>`;
  lines.forEach(([x1, y1, x2, y2]) => { g += `<line x1="${x1 * s}" y1="${y1 * s}" x2="${x2 * s}" y2="${y2 * s}" stroke="#ef4444" stroke-width="2.4" stroke-dasharray="5 3"/>`; });
  return `<svg viewBox="-4 -4 ${W * s + 8} ${H * s + 8}" width="${W * s + 8}" height="${H * s + 8}">${g}</svg>`;
}
const spGridKey = g => g.map(r => r.join('')).join('/');
function spMirrorQuestion(rng, mode, w, h, nCol, diff) {
  // mode: 'v' 세로 거울선(왼쪽 반 → 오른쪽) / 'h' 가로 거울선(위 반 → 아래) / 'vh' 두 거울선(1/4 → 전체)
  for (let t = 0; t < 400; t++) {
    const half = Array.from({ length: h }, () => Array.from({ length: w }, () => (rng() < 0.45 ? spInt(rng, 1, nCol) : 0)));
    const filled = half.flat().filter(Boolean).length;
    if (filled < Math.ceil(w * h * 0.3) || filled > Math.floor(w * h * 0.65)) continue;
    const flipX = g => g.map(r => r.slice().reverse()), flipY = g => g.slice().reverse();
    const joinX = (a, b) => a.map((r, i) => r.concat(b[i])), joinY = (a, b) => a.concat(b);
    // 거울선 방향과 상관없이 같아지는(대칭) 무늬는 제외
    if (spGridKey(flipX(half)) === spGridKey(half) || spGridKey(flipY(half)) === spGridKey(half)) continue;
    let full, cands;
    if (mode === 'v') {
      full = joinX(half, flipX(half));
      cands = [joinX(half, half), joinX(half, flipY(flipX(half))), joinX(half, flipY(half))];
    } else if (mode === 'h') {
      full = joinY(half, flipY(half));
      cands = [joinY(half, half), joinY(half, flipX(flipY(half))), joinY(half, flipX(half))];
    } else {
      const top = joinX(half, flipX(half));
      full = joinY(top, flipY(top));
      cands = [joinY(top, top), joinY(joinX(half, half), flipY(joinX(half, half))), joinY(top, flipX(flipY(top))), joinY(joinX(half, flipY(flipX(half))), flipY(top))];
    }
    // 칸 하나만 다른 오답
    const oneOff = () => { const g = full.map(r => r.slice()); const y = spInt(rng, 0, g.length - 1), x = spInt(rng, 0, g[0].length - 1); g[y][x] = g[y][x] ? 0 : spInt(rng, 1, nCol); return g; };
    cands.push(oneOff(), oneOff());
    if (nCol > 1) cands.push(full.map(r => r.map(v => (v ? 3 - v : 0)))); // 색이 서로 바뀐 것
    const seen = new Set([spGridKey(full)]), wrongs = [];
    for (const c of seededShuffle(cands, rng)) { const k = spGridKey(c); if (!seen.has(k)) { seen.add(k); wrongs.push(c); } if (wrongs.length === 3) break; }
    if (wrongs.length < 3) continue;
    // 문제 그림: 반쪽만 칠하고 나머지는 빈 점선 칸
    const FH = full.length, FW = full[0].length;
    const stemGrid = full.map((r, y) => r.map((v, x) => (x < w && y < h ? half[y][x] : null)));
    const lines = mode === 'v' ? [[w, -0.4, w, FH + 0.4]] : mode === 'h' ? [[-0.4, h, FW + 0.4, h]] : [[w, -0.4, w, FH + 0.4], [-0.4, h, FW + 0.4, h]];
    const cs = FW > 6 ? 12 : 14;
    const q = {
      diff,
      prompt: mode === 'vh' ? '빨간 점선 두 개가 거울입니다. 왼쪽 위 무늬를 두 거울에 모두 비추면 완성되는 모양은?' : '빨간 점선이 거울입니다. 칠한 무늬를 거울에 비춰 완성하면?',
      stem: `<div class="sp-frame">${spGridSvg(stemGrid, 18, lines)}</div>`,
      ...spMix([{ html: spGridSvg(full, cs), correct: true }, ...wrongs.map(g => ({ html: spGridSvg(g, cs), correct: false }))], rng),
      hint: mode === 'h' ? '거울선에 가장 가까운 줄부터 비춰 보세요. 거울에 붙은 줄은 거울 건너편에도 붙어 있어야 해요.' : '거울선에 붙은 칸은 건너편에서도 거울선에 붙어 있어야 합니다. 그냥 옆으로 옮긴(복사한) 모양에 속지 마세요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('mirror: 생성 실패');
}

/* ---------------------------------------------------------------------
   ⑥ 위·앞·옆에서 본 모양 — 쌓기나무를 보고 한 방향에서 본 모양 고르기
--------------------------------------------------------------------- */
function spViewsOf(h, W, D) {
  const front = [...Array(W).keys()].map(x => Math.max(...h[x]));                       // 앞(왼쪽→오른쪽 = x)
  const side = [...Array(D).keys()].map(y => Math.max(...h.map(col => col[y])));        // 오른쪽 옆(왼쪽→오른쪽 = 앞→뒤)
  const top = [...Array(D).keys()].reverse().map(y => [...Array(W).keys()].map(x => h[x][y])); // 위(아래쪽이 앞)
  return { front, side, top };
}
function spProfileSvg(cols, maxH, s = 17) {
  const W = cols.length;
  let g = '';
  cols.forEach((n, x) => { for (let z = 0; z < n; z++) g += `<rect x="${x * s}" y="${(maxH - 1 - z) * s}" width="${s}" height="${s}" fill="#60a5fa" stroke="#1e3a8a" stroke-width="1.2"/>`; });
  g += `<line x1="-3" y1="${maxH * s}" x2="${W * s + 3}" y2="${maxH * s}" stroke="#64748b" stroke-width="1.5"/>`;
  return `<svg viewBox="-5 -3 ${W * s + 10} ${maxH * s + 8}" width="${W * s + 10}" height="${maxH * s + 8}">${g}</svg>`;
}
function spTopSvg(top, numbers, s = 21) {
  const D = top.length, W = top[0].length;
  let g = '';
  top.forEach((row, y) => row.forEach((n, x) => {
    if (!n) return;
    g += `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="#bfdbfe" stroke="#1e3a8a" stroke-width="1.2"/>`;
    if (numbers) g += `<text x="${x * s + s / 2}" y="${y * s + s / 2 + 1}" text-anchor="middle" dominant-baseline="central" font-size="${s * 0.62}" font-weight="800" fill="#1e3a8a">${n}</text>`;
  }));
  g += `<rect x="0" y="0" width="${W * s}" height="${D * s}" fill="none" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3 2"/>`;
  g += `<text x="${W * s / 2}" y="${D * s + 10}" text-anchor="middle" font-size="8" font-weight="700" fill="#64748b">앞</text>`;
  return `<svg viewBox="-4 -4 ${W * s + 8} ${D * s + 18}" width="${W * s + 8}" height="${D * s + 18}">${g}</svg>`;
}
function spBlocksLabeledSvg(h, W, D) {
  const svg = spBlocksSvg(h, W, D);
  // 앞(왼쪽 아래)·오른쪽(오른쪽 아래) 표시
  return `<div style="position:relative;display:inline-block;padding:0 26px 18px">${svg}<span style="position:absolute;left:0;bottom:0;font-size:12px;font-weight:800;color:#ef4444">↗ 앞</span><span style="position:absolute;right:0;bottom:0;font-size:12px;font-weight:800;color:#ef4444">오른쪽 ↖</span></div>`;
}
function spViewQuestion(rng, kind, W, D, maxH, diff) {
  const names = { front: '앞', side: '오른쪽 옆', top: '위', topnum: '위' };
  for (let t = 0; t < 500; t++) {
    const h = Array.from({ length: W }, () => new Array(D).fill(0));
    for (let x = 0; x < W; x++) for (let y = D - 1; y >= 0; y--) {
      const cap = Math.min(x > 0 ? h[x - 1][y] : maxH, y < D - 1 ? h[x][y + 1] : maxH);
      h[x][y] = cap === 0 ? 0 : spInt(rng, Math.max(0, cap - 2), cap);
    }
    if (h[0][D - 1] < 2) continue;
    const v = spViewsOf(h, W, D), mx = Math.max(...v.front);
    const prof = c => spProfileSvg(c, mx);
    let ans, wrongs = [];
    const keyOf = x => JSON.stringify(x);
    const bump = (arr, i, d) => { const a = arr.slice(); a[i] = Math.min(mx, Math.max(1, a[i] + d)); return a; };
    if (kind === 'front' || kind === 'side') {
      const main = v[kind], other = kind === 'front' ? v.side : v.front;
      ans = main;
      const pool = [other, main.slice().reverse(), other.slice().reverse(), bump(main, spInt(rng, 0, main.length - 1), 1), bump(main, spInt(rng, 0, main.length - 1), -1), bump(main, spInt(rng, 0, main.length - 1), -2)];
      const seen = new Set([keyOf(main)]);
      for (const p of seededShuffle(pool, rng)) { const k = keyOf(p); if (!seen.has(k) && p.every(n => n >= 1)) { seen.add(k); wrongs.push(p); } if (wrongs.length === 3) break; }
      if (wrongs.length < 3 || main.every(n => n === main[0])) continue;
      ans = prof(main); wrongs = wrongs.map(prof);
    } else {
      const numbers = kind === 'topnum';
      const top = v.top;
      if (!numbers && top.flat().every(n => n > 0)) continue; // 빈칸이 있어야 모양이 드러남
      const mk = g => spTopSvg(g, numbers);
      const pool = [];
      const flipX = g => g.map(r => r.slice().reverse()), flipY = g => g.slice().reverse();
      pool.push(flipX(top), flipY(top));
      if (numbers) {
        for (let k = 0; k < 4; k++) { const g = top.map(r => r.slice()); const cells = []; g.forEach((r, y) => r.forEach((n, x) => { if (n) cells.push([x, y]); })); const [x, y] = spPick(rng, cells); g[y][x] = Math.max(1, g[y][x] + spPick(rng, [-1, 1])); pool.push(g); }
      } else {
        for (let k = 0; k < 3; k++) { const g = top.map(r => r.map(n => (n ? 1 : 0))); const y = spInt(rng, 0, g.length - 1), x = spInt(rng, 0, g[0].length - 1); g[y][x] = g[y][x] ? 0 : 1; if (g.flat().some(Boolean)) pool.push(g); }
      }
      const norm = g => (numbers ? g : g.map(r => r.map(n => (n ? 1 : 0))));
      const seen = new Set([keyOf(norm(top))]);
      for (const p of seededShuffle(pool, rng)) { const k = keyOf(norm(p)); if (!seen.has(k)) { seen.add(k); wrongs.push(norm(p)); } if (wrongs.length === 3) break; }
      if (wrongs.length < 3) continue;
      ans = mk(norm(top)); wrongs = wrongs.map(mk);
    }
    const q = {
      diff,
      prompt: kind === 'topnum' ? '위에서 본 모양에 각 칸에 쌓인 개수를 쓴 것으로 알맞은 것은? (아래쪽이 앞)' : `쌓기나무를 ${names[kind]}에서 본 모양은?${kind === 'top' ? ' (아래쪽이 앞)' : ''}`,
      stem: `<div class="sp-frame">${spBlocksLabeledSvg(h, W, D)}</div>`,
      ...spMix([{ html: ans, correct: true }, ...wrongs.map(w => ({ html: w, correct: false }))], rng),
      hint: kind === 'front' ? '앞에서 보면 앞뒤로 겹친 줄은 가장 높은 것만 보입니다. 왼쪽 줄부터 가장 높은 높이를 세어 보세요.'
        : kind === 'side' ? '오른쪽에서 보면 왼쪽이 앞, 오른쪽이 뒤가 됩니다. 각 줄에서 가장 높은 높이만 보여요.'
          : '위에서 보면 높이와 상관없이 쌓기나무가 놓인 자리만 보입니다. 아래쪽이 앞이에요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('view: 생성 실패');
}

/* ---------------------------------------------------------------------
   ⑦ 조각 맞추기 — 조각을 돌리거나 뒤집어 왼쪽 모양을 빈틈없이 채우는 묶음 고르기
--------------------------------------------------------------------- */
function spOrients(cells) { // 돌리기·뒤집기 8가지 (중복 제거)
  const out = new Map();
  let c = spNorm(cells.map(x => x.slice()));
  for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) { out.set(spKey(c), c); c = spRot(c); } c = spFlip(c); }
  return [...out.values()];
}
const spShapeKey = cells => spOrients(cells).map(spKey).sort()[0];
function spCanTile(target, pieces) {
  const T = new Set(target.map(c => c.join(',')));
  if (pieces.reduce((a, p) => a + p.length, 0) !== T.size) return false;
  const opts = pieces.map(spOrients);
  const used = new Set();
  const go = k => {
    if (k === pieces.length) return true;
    // 남은 칸 중 첫 칸(위→아래, 왼→오른)을 반드시 덮도록 배치
    const first = target.filter(c => !used.has(c.join(','))).sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
    for (let i = 0; i < pieces.length; i++) {
      if (go.done[i]) continue;
      for (const o of opts[i]) for (const [ax, ay] of o) {
        const dx = first[0] - ax, dy = first[1] - ay;
        const placed = o.map(([x, y]) => `${x + dx},${y + dy}`);
        if (placed.every(p => T.has(p) && !used.has(p))) {
          placed.forEach(p => used.add(p)); go.done[i] = true;
          if (go(k + 1)) return true;
          placed.forEach(p => used.delete(p)); go.done[i] = false;
        }
      }
      // 이 조각으로 첫 칸을 못 덮으면 다른 조각 시도
    }
    return false;
  };
  go.done = new Array(pieces.length).fill(false);
  return go(0);
}
const SP_PIECE_COLS = ['#60a5fa', '#f59e0b', '#34d399'];
function spPiecesSvg(pieces, s = 16) {
  return `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;max-width:160px">${pieces.map((p, i) => {
    const W = (Math.max(...p.map(c => c[0])) + 1) * s, H = (Math.max(...p.map(c => c[1])) + 1) * s;
    return `<svg viewBox="-2 -2 ${W + 4} ${H + 4}" width="${W + 4}" height="${H + 4}">${p.map(([x, y]) => `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}" fill="${SP_PIECE_COLS[i]}" stroke="${SP_INK}" stroke-width="1.3"/>`).join('')}</svg>`;
  }).join('')}</div>`;
}
function spPiecesQuestion(rng, sizes, diff) {
  const n = sizes.reduce((a, b) => a + b, 0);
  for (let t = 0; t < 600; t++) {
    // 조각을 하나씩 이어 붙여 목표 모양을 만듦
    const occ = new Set(), pieces = [];
    let ok = true;
    for (const sz of sizes) {
      let placed = null;
      for (let a = 0; a < 60 && !placed; a++) {
        const shape = spRandomPoly(rng, sz);
        const o = spPick(rng, spOrients(shape));
        let dx = 0, dy = 0;
        if (occ.size) {
          const [ox, oy] = spPick(rng, [...occ].map(k => k.split(',').map(Number)));
          const [nx, ny] = spPick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
          const [ax, ay] = spPick(rng, o);
          dx = ox + nx - ax; dy = oy + ny - ay;
        }
        const cells = o.map(([x, y]) => [x + dx, y + dy]);
        if (cells.every(c => !occ.has(c.join(',')))) placed = cells;
      }
      if (!placed) { ok = false; break; }
      placed.forEach(c => occ.add(c.join(',')));
      pieces.push(placed);
    }
    if (!ok) continue;
    const target = spNorm([...occ].map(k => k.split(',').map(Number)));
    if (Math.max(...target.map(c => c[0])) > 4 || Math.max(...target.map(c => c[1])) > 4) continue;
    const setKey = ps => ps.map(spShapeKey).sort().join('|');
    const ansKey = setKey(pieces);
    const wrongs = [], seen = new Set([ansKey]);
    for (let a = 0; a < 200 && wrongs.length < 3; a++) {
      let alt;
      if (rng() < 0.5) {
        const i = spInt(rng, 0, pieces.length - 1);
        alt = pieces.map((p, k) => (k === i ? spRandomPoly(rng, p.length) : p));
      } else {
        // 칸 수 합은 같지만 크기 나눔이 다른 조각 묶음
        const sz = pieces.map(p => p.length), i = spInt(rng, 0, sz.length - 1), j = (i + 1) % sz.length;
        if (sz[j] > 2 && sz[i] < 5) { sz[i]++; sz[j]--; }
        alt = sz.map(k => spRandomPoly(rng, k));
      }
      const key = setKey(alt);
      if (seen.has(key) || spCanTile(target, alt)) continue;
      seen.add(key); wrongs.push(alt);
    }
    if (wrongs.length < 3) continue;
    // 보기의 조각은 무작위로 돌리고 뒤집어서 보여 줌
    const show = ps => spPiecesSvg(ps.map(p => spPick(rng, spOrients(p))));
    const q = {
      diff,
      prompt: `조각 ${sizes.length}개를 돌리거나 뒤집어서 왼쪽 모양을 빈틈없이 채울 수 있는 것은?`,
      stem: `<div class="sp-frame">${spPolySvg(target, '#e2e8f0', 124, 20)}</div>`,
      ...spMix([{ html: show(pieces), correct: true }, ...wrongs.map(w => ({ html: show(w), correct: false }))], rng),
      hint: `칸 수는 모든 보기가 ${n}칸으로 같아요. 왼쪽 모양에서 툭 튀어나온 칸이나 좁은 통로를 어떤 조각이 채울 수 있을지부터 보세요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('pieces: 생성 실패');
}

/* ---------------------------------------------------------------------
   ⑧ 입체 돌리기 — 작은 정육면체를 붙인 덩어리를 돌린 것 찾기 (뒤집은 것·한 칸 옮긴 것이 함정)
--------------------------------------------------------------------- */
const sp3Norm = cubes => {
  const m = [0, 1, 2].map(i => Math.min(...cubes.map(c => c[i])));
  return cubes.map(c => c.map((v, i) => v - m[i])).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
};
const sp3Key = cubes => sp3Norm(cubes).map(c => c.join(',')).join(';');
const sp3Rot = (cubes, M) => sp3Norm(cubes.map(c => [0, 1, 2].map(r => M[r][0] * c[0] + M[r][1] * c[1] + M[r][2] * c[2])));
const sp3Canon = cubes => CUBE_ROTS.map(M => sp3Key(sp3Rot(cubes, M))).sort()[0];
const sp3Mirror = cubes => sp3Norm(cubes.map(([x, y, z]) => [-x, y, z]));
function sp3Random(rng, n) {
  const cubes = [[0, 0, 0]], seen = new Set(['0,0,0']);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  while (cubes.length < n) {
    const c = spPick(rng, cubes), d = spPick(rng, dirs), p = [c[0] + d[0], c[1] + d[1], c[2] + d[2]];
    if (!seen.has(p.join(','))) { seen.add(p.join(',')); cubes.push(p); }
  }
  return sp3Norm(cubes);
}
// 등각 투영 그리기 + 정육면체마다 적어도 두 면이 보이는지 검사
function sp3Render(cubes, s = 20, palette = ['#ddd6fe', '#a78bfa', '#7c3aed']) {
  const c = s * Math.cos(Math.PI / 6), hs = s / 2;
  const P = (x, y, z) => [(x + y) * c, (x - y) * hs - z * s];
  const set = new Set(cubes.map(q => q.join(',')));
  const has = (x, y, z) => set.has(`${x},${y},${z}`);
  const depth = ([x, y, z]) => x - y + z;
  const faces = q => {
    const [x, y, z] = q;
    return {
      top: { poly: [P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], center: P(x + 0.5, y + 0.5, z + 1), hidden: has(x, y, z + 1), fill: palette[0] },
      front: { poly: [P(x, y, z), P(x + 1, y, z), P(x + 1, y, z + 1), P(x, y, z + 1)], center: P(x + 0.5, y, z + 0.5), hidden: has(x, y - 1, z), fill: palette[1] },
      right: { poly: [P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], center: P(x + 1, y + 0.5, z + 0.5), hidden: has(x + 1, y, z), fill: palette[2] }
    };
  };
  const inQuad = (pt, quad) => { // 볼록 사각형 안쪽(경계에서 조금 떨어진 곳)
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const a = quad[i], b = quad[(i + 1) % 4];
      const cr = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
      if (Math.abs(cr) < 1e-6 * s * s + 0.5) return false;
      const sg = Math.sign(cr);
      if (sign && sg !== sign) return false;
      sign = sg;
    }
    return true;
  };
  let allVisible = true;
  cubes.forEach(q => {
    const f = faces(q), dq = depth(q);
    let vis = 0;
    for (const k of ['top', 'front', 'right']) {
      if (f[k].hidden) continue;
      const covered = cubes.some(o => depth(o) > dq && Object.values(faces(o)).some(ff => inQuad(f[k].center, ff.poly)));
      if (!covered) vis++;
    }
    if (vis < 2) allVisible = false;
  });
  const sorted = cubes.slice().sort((a, b) => depth(a) - depth(b) || a[2] - b[2]);
  const pts = [];
  const g = sorted.map(q => Object.values(faces(q)).filter(f => !f.hidden).map(f => {
    f.poly.forEach(p => pts.push(p));
    return `<polygon points="${f.poly.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${f.fill}" stroke="#3b0764" stroke-width="1.3" stroke-linejoin="round"/>`;
  }).join('')).join('');
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs) - 3, minY = Math.min(...ys) - 3, w = Math.max(...xs) - minX + 3, hh = Math.max(...ys) - minY + 3;
  return { ok: allVisible, svg: `<svg viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${hh.toFixed(1)}" width="${Math.min(96, w * 1.1).toFixed(0)}" style="max-height:96px">${g}</svg>`, w, hh };
}
function sp3MoveOne(rng, cubes) {
  for (let t = 0; t < 40; t++) {
    const i = spInt(rng, 0, cubes.length - 1), rest = cubes.filter((_, k) => k !== i);
    const c = spPick(rng, rest), d = spPick(rng, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);
    const p = [c[0] + d[0], c[1] + d[1], c[2] + d[2]];
    if (rest.some(r => r.join(',') === p.join(',')) || p.join(',') === cubes[i].join(',')) continue;
    const next = rest.concat([p]);
    // 이어져 있는지
    const S = new Set(next.map(q => q.join(','))), seen = new Set([next[0].join(',')]), st = [next[0]];
    while (st.length) { const [x, y, z] = st.pop(); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const k = `${x + dx},${y + dy},${z + dz}`; if (S.has(k) && !seen.has(k)) { seen.add(k); st.push(k.split(',').map(Number)); } } }
    if (seen.size === next.length) return sp3Norm(next);
  }
  return null;
}
function spRotate3dQuestion(rng, n, wrongKinds, diff) {
  for (let t = 0; t < 800; t++) {
    const shape = sp3Random(rng, n);
    const ext = [0, 1, 2].map(i => Math.max(...shape.map(c => c[i])) + 1);
    if (ext.filter(e => e > 1).length < 3 && n > 4) continue; // 납작한 모양은 어려움에서 제외
    const canon = sp3Canon(shape), mirrorCanon = sp3Canon(sp3Mirror(shape));
    if (canon === mirrorCanon) continue; // 뒤집어도 같은 모양 제외
    const stem = sp3Render(shape, 24, ['#e9d5ff', '#c084fc', '#9333ea']);
    if (!stem.ok) continue;
    // 정답: 처음과 다르게 보이도록 돌린 것
    const rots = seededShuffle(CUBE_ROTS, rng);
    let ans = null;
    for (const M of rots) { const r = sp3Rot(shape, M); if (sp3Key(r) === sp3Key(shape)) continue; const rr = sp3Render(r); if (rr.ok) { ans = rr; break; } }
    if (!ans) continue;
    const used = new Set([canon]), wrongs = [];
    for (const kind of wrongKinds) {
      let w = null;
      for (let a = 0; a < 30 && !w; a++) {
        const base = kind === 'mirror' ? sp3Mirror(shape) : kind === 'move' ? sp3MoveOne(rng, shape) : (() => { const m = sp3MoveOne(rng, shape); return m && sp3Mirror(m); })();
        if (!base) continue;
        const cn = sp3Canon(base);
        if (used.has(cn)) continue;
        for (const M of seededShuffle(CUBE_ROTS, rng)) { const rr = sp3Render(sp3Rot(base, M)); if (rr.ok) { w = rr; break; } }
        if (w) used.add(cn);
      }
      if (!w) break;
      wrongs.push(w);
    }
    if (wrongs.length < 3) continue;
    const q = {
      diff,
      prompt: '왼쪽 입체를 돌려서 만들 수 있는 것은? (뒤집은 것·정육면체 한 개를 옮긴 것은 안 됨)',
      stem: `<div class="sp-frame">${stem.svg.replace(/width="\d+" style="max-height:96px"/, 'width="130" style="max-height:130px"')}</div>`,
      ...spMix([{ html: ans.svg, correct: true }, ...wrongs.map(w => ({ html: w.svg, correct: false }))], rng),
      hint: '정육면체가 가장 많이 이어진 긴 줄(뼈대)을 먼저 찾고, 거기에 붙은 가지가 어느 방향으로 꺾이는지 차례로 비교해 보세요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('rotate3d: 생성 실패');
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
    r => (r() < 0.5 ? spFoldQuestion(r, 1, 2, 'EASY') : spFoldDiagQuestion(r, 'd', 1, 'EASY')),
    r => spFoldDiagQuestion(r, 'd', 2, 'MEDIUM'),
    r => (r() < 0.5 ? spFoldQuestion(r, 2, 2, 'MEDIUM') : spFoldDiagQuestion(r, 'dd', 1, 'MEDIUM')),
    r => (r() < 0.5 ? spFoldDiagQuestion(r, 'dd', 2, 'HARD') : spFoldDiagQuestion(r, 'vhd', 1, 'HARD')),
    r => (r() < 0.5 ? spFoldQuestion(r, 3, 1, 'HARD') : spFoldDiagQuestion(r, 'vhd', 1, 'HARD'))]) },
  cube: { icon: '🎲', name: '전개도', generate: rng => spUnique(rng, [
    r => spPick(r, [() => spCubeQuestion(r, 0, 'EASY'), () => spCubeOppositeQuestion(r, 'EASY')])(),
    r => spPick(r, [() => spCubeNotNetQuestion(r, 'EASY'), () => spCubeOppositeQuestion(r, 'MEDIUM')])(),
    r => spPick(r, [() => spCubeQuestion(r, 1, 'MEDIUM'), () => spCubePickNetQuestion(r, 'MEDIUM')])(),
    r => spPick(r, [() => spCubePickNetQuestion(r, 'HARD'), () => spCubeNotNetQuestion(r, 'HARD')])(),
    r => spCubeQuestion(r, 2, 'HARD')]) },
  blocks: { icon: '🧱', name: '쌓기나무', generate: rng => spUnique(rng, [
    r => spBlocksQuestion(r, 2, 3, 3, 'EASY'), r => spBlocksQuestion(r, 3, 3, 3, 'MEDIUM'), r => spBlocksQuestion(r, 3, 3, 4, 'MEDIUM'),
    r => spBlocksQuestion(r, 3, 4, 4, 'HARD'), r => spBlocksQuestion(r, 4, 4, 4, 'HARD')]) },
  mirror: { icon: '🪞', name: '거울 대칭', generate: rng => spUnique(rng, [
    r => spMirrorQuestion(r, 'v', 3, 4, 1, 'EASY'), r => spMirrorQuestion(r, 'h', 4, 3, 1, 'EASY'),
    r => spMirrorQuestion(r, r() < 0.5 ? 'v' : 'h', 4, 4, 2, 'MEDIUM'), r => spMirrorQuestion(r, 'vh', 3, 3, 1, 'HARD'), r => spMirrorQuestion(r, 'vh', 3, 3, 2, 'HARD')]) },
  view: { icon: '👀', name: '위·앞·옆 모양', generate: rng => spUnique(rng, [
    r => spViewQuestion(r, 'front', 3, 2, 3, 'EASY'), r => spViewQuestion(r, 'top', 3, 3, 3, 'EASY'),
    r => spViewQuestion(r, 'side', 3, 3, 3, 'MEDIUM'), r => spViewQuestion(r, r() < 0.5 ? 'front' : 'side', 4, 3, 4, 'HARD'), r => spViewQuestion(r, 'topnum', 3, 3, 4, 'HARD')]) },
  pieces: { icon: '🔷', name: '조각 맞추기', generate: rng => spUnique(rng, [
    r => spPiecesQuestion(r, [3, 3], 'EASY'), r => spPiecesQuestion(r, [2, 4], 'EASY'),
    r => spPiecesQuestion(r, [4, 4], 'MEDIUM'), r => spPiecesQuestion(r, [3, 3, 3], 'HARD'), r => spPiecesQuestion(r, [3, 4, 4], 'HARD')]) },
  rotate3d: { icon: '🧊', name: '입체 돌리기', generate: rng => spUnique(rng, [
    r => spRotate3dQuestion(r, 4, ['mirror', 'move', 'move'], 'EASY'), r => spRotate3dQuestion(r, 5, ['mirror', 'move', 'move'], 'MEDIUM'),
    r => spRotate3dQuestion(r, 5, ['mirror', 'move', 'movemirror'], 'MEDIUM'), r => spRotate3dQuestion(r, 6, ['mirror', 'move', 'movemirror'], 'HARD'),
    r => spRotate3dQuestion(r, 6, ['mirror', 'movemirror', 'move'], 'HARD')]) }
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
  setProgress(mcState.type, { results: mcState.results, picks: mcState.picks, hintShown: mcState.hintShown, startTime: mcState.startTime });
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
    questions: spGenerate(type, meta),
    results: saved ? saved.results.slice() : [],
    picks: saved && saved.picks ? saved.picks.slice() : [],
    hintShown: saved ? Boolean(saved.hintShown) : false,
    startTime: saved ? saved.startTime : Date.now(),
    step: 0, timerId: null, advanceTimer: null, busy: false, finished: false
  };
  mcState.step = mcState.results.length;
  if (mcState.step >= mcState.questions.length) { finishMcGame(); return false; }
  if (saved) showToast('⏸️ 이어서 진행합니다'); else saveMcProgress();
  document.getElementById('mc-title').textContent = `${SPATIAL[type].icon} ${SPATIAL[type].name}`;
  document.getElementById('mc-review-nav').classList.add('hidden');
  document.getElementById('mc-ad-hint-btn').classList.remove('hidden');
  renderMcUI();
  clearInterval(mcState.timerId);
  updateMcTimer();
  mcState.timerId = setInterval(updateMcTimer, 250);
  return true;
}
function renderMcUI() {
  const q = mcState.questions[mcState.step], total = mcState.questions.length, rv = mcState.review;
  document.getElementById('mc-step-badge').textContent = `${mcState.step + 1}/${total}`;
  document.getElementById('mc-progress').style.width = `${((rv ? mcState.step + 1 : mcState.results.length) / total) * 100}%`;
  document.getElementById('mc-diff-badge').textContent = q.diff;
  document.getElementById('mc-prompt').textContent = q.prompt;
  document.getElementById('mc-dots').innerHTML = mcState.questions.map((_, i) => {
    const ring = i === mcState.step ? ' ring-2 ring-offset-1 ring-indigo-400 dark:ring-offset-slate-900' : '';
    if (i < mcState.results.length) return `<span class="w-3 h-3 rounded-full ${mcState.results[i] ? 'bg-blue-500' : 'bg-rose-400'}${ring}"></span>`;
    return `<span class="w-3 h-3 rounded-full ${i === mcState.step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}${ring}"></span>`;
  }).join('');
  document.getElementById('mc-stem').innerHTML = q.stem;
  const pick = rv ? mcState.picks[mcState.step] : undefined;
  document.getElementById('mc-choices').innerHTML = q.choices.map((html, idx) => {
    let ring = 'border-transparent', tag = '';
    if (rv && idx === q.answerIndex) { ring = 'border-emerald-500'; tag = '<span class="absolute top-1.5 right-2 text-[0.6875rem] font-extrabold text-emerald-600">정답</span>'; }
    else if (rv && idx === pick) { ring = 'border-rose-400'; tag = '<span class="absolute top-1.5 right-2 text-[0.6875rem] font-extrabold text-rose-500">내 답</span>'; }
    return `
    <button id="mc-choice-${idx}" onclick="selectMcChoice(${idx})" class="tactile mc-choice relative min-h-[120px] rounded-[22px] bg-white dark:bg-slate-100 text-slate-900 border-2 ${ring} hover:border-indigo-400 flex items-center justify-center p-1.5 shadow-[0_10px_22px_-16px_rgba(15,23,42,0.55)]">
      <span class="absolute top-1.5 left-2 w-5 h-5 rounded-full bg-slate-100 text-[0.6875rem] font-extrabold text-slate-500 flex items-center justify-center">${idx + 1}</span>${tag}${html}
    </button>`;
  }).join('');
  const box = document.getElementById('mc-hint-box');
  if (rv) {
    const mine = pick === undefined ? '' : pick === q.answerIndex ? ' · 맞혔어요 🟦' : ` · 내 답 ${pick + 1}번 🟥`;
    box.textContent = `✅ 정답 ${q.answerIndex + 1}번${mine} — ${q.hint}`;
    box.classList.remove('hidden');
  } else if (mcState.hintShown) { box.textContent = `💡 힌트: ${q.hint}`; box.classList.remove('hidden'); } else box.classList.add('hidden');
  const adBtn = document.getElementById('mc-ad-hint-btn');
  adBtn.disabled = mcState.hintShown;
  adBtn.classList.toggle('opacity-50', mcState.hintShown);
}
// 다 푼 게임의 문제·정답 다시 보기 (광고·기록과 무관)
function reviewMc(type, res) {
  const meta = getActiveMeta();
  clearInterval(mcState.timerId);
  mcState = {
    type, review: true, questions: spGenerate(type, meta),
    results: (res && res.picks) ? res.picks.map((p, i) => p === undefined ? null : p === null ? null : true) : [],
    picks: (res && res.picks) || [], step: 0, hintShown: false, finished: true, busy: false, timerId: null
  };
  if (res && res.picks) mcState.results = res.picks.map((p, i) => p === mcState.questions[i].answerIndex);
  document.getElementById('mc-title').textContent = `📖 ${SPATIAL[type].name} 다시 보기`;
  document.getElementById('mc-timer').textContent = res ? `${res.timeSec}초` : '';
  document.getElementById('mc-review-nav').classList.remove('hidden');
  document.getElementById('mc-ad-hint-btn').classList.add('hidden');
  renderMcUI();
  switchScreen('screen-mc');
}
function stepMcReview(d) {
  if (!mcState.review) return;
  const n = mcState.questions.length;
  mcState.step = (mcState.step + d + n) % n;
  Sound.click();
  renderMcUI();
}
function applyMcHint() {
  if (mcState.finished || mcState.hintShown) return;
  mcState.hintShown = true;
  saveMcProgress();
  renderMcUI();
}
function selectMcChoice(idx) {
  if (mcState.review || mcState.busy || mcState.finished) return;
  mcState.busy = true;
  const q = mcState.questions[mcState.step];
  const ok = idx === q.answerIndex;
  mcState.results.push(ok);
  mcState.picks.push(idx);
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
    ms: Date.now() - mcState.startTime,
    emoji: results.map(r => (r ? '🟦' : '🟥')).join(''),
    picks: mcState.picks.slice(0, total),
    grade: score === total ? 'S등급' : score >= total - 1 ? 'A등급' : score >= Math.ceil(total * 0.6) ? 'B등급' : 'C등급 · 다시 도전!'
  };
  if (mcState.type === 'weekend') recordWeekend(res);
  else recordGameCompletion(mcState.type, res);
  showMcResultModal(mcState.type, res);
}
function showMcResultModal(type, res) {
  const meta = getActiveMeta(), g = SPATIAL[type];
  openResultModal({
    icon: res.score === res.total ? '🏅' : g.icon,
    title: `${g.name} ${res.score} / ${res.total} 정답!`,
    subtitle: `소요 시간 ${res.timeSec}초 · ${res.grade}`,
    review: () => reviewMc(type, res),
    shareText: `${g.icon} 데일리 챌린지 ${g.name} ${meta.episodeStr}\n${res.emoji} (${res.score}/${res.total} · ${res.timeSec}초)\n🏆 ${res.grade}\n\n공간 지각력, 너는 몇 개 맞힐까? 🧠\n👉 ${GAME_URL}`
  });
}
