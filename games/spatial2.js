/* =========================================================================
   공간 지각 8종 — 2판 (2026-12-10 회차부터, 무한 연습은 바로)
   게임마다 새 형식을 섞고 난이도를 올림. 정답이 하나뿐인지·보기 4개가 서로 다른지는 생성할 때 계산으로 확인.
   (spatial.js의 도우미 함수를 그대로 사용)
========================================================================= */
const SP2_SINCE = '2026-12-10';

function spGenerate(type, meta) {
  if (type === 'weekend') return SPATIAL.weekend.generate(rngFor('weekend', (typeof practice !== 'undefined' && practice) ? meta.seedKey : weekendKey(meta.dateKey)));
  const v2 = (typeof practice !== 'undefined' && practice) || meta.dateKey >= SP2_SINCE;
  return (v2 && SPATIAL2[type] ? SPATIAL2[type] : SPATIAL[type]).generate(rngFor(type, meta.seedKey));
}
// 그림이 따로 없는 문제(보기끼리 비교)의 안내 카드. key는 같은 날 중복 검사용
const spNote = (html, key) => `<div class="sp-frame"><div style="padding:12px 16px;font-weight:800;font-size:0.875rem;color:#475569;text-align:center;line-height:1.55">${html}</div></div><!--${key}-->`;
const spInject = (svg, extra) => svg.replace(/<\/svg>$/, `${extra}</svg>`);

/* ---------- 공용: 돌려서 모두 달라 보이고, 뒤집으면 다른 도형 ---------- */
function spChiralShape(rng, n, marks, maxExt) {
  for (let t = 0; t < 3000; t++) {
    const poly = spRandomPoly(rng, n);
    if (spExtent(poly) > maxExt) continue;
    const shape = spNormM(poly.map(([x, y]) => [x, y, 0]));
    const order = seededShuffle(shape.map((c, i) => i), rng);
    for (let k = 0; k < marks; k++) shape[order[k]][2] = k + 1;
    const rots = spRotsM(shape);
    if (new Set(rots.map(spKeyM)).size < 4) continue;
    if (spCanonM(spFlipM(shape)) === spCanonM(shape)) continue;
    if (rots.some(r => spExtent(r) > maxExt)) continue;
    return shape;
  }
  return null;
}
const spFlipYM = cells => spNormM(cells.map(([x, y, m]) => [x, -y, m]));
const SP_ANG = { 1: '시계 방향으로 90°', 2: '180°', 3: '반시계 방향으로 90°' };

/* ① 도형 돌리기 — (가) 정해진 각도만큼 돌리기 */
function spRotateAngleQuestion(rng, n, marks, diff, maxExt = 4) {
  for (let t = 0; t < 400; t++) {
    const shape = spChiralShape(rng, n, marks, maxExt);
    if (!shape) continue;
    const rots = spRotsM(shape), base = spInt(rng, 0, 3), k = spPick(rng, [1, 2, 3]);
    const ans = rots[(base + k) % 4];
    const wrongs = [1, 2, 3].filter(j => j !== k).map(j => rots[(base + j) % 4]);
    wrongs.push(spRotsM(spFlipM(ans))[0]);
    const cell = maxExt > 4 ? 18 : 20;
    const q = {
      diff,
      prompt: `왼쪽 도형을 ${SP_ANG[k]} 돌린 모양은?`,
      stem: `<div class="sp-frame">${spPolySvgM(rots[base], '#3b82f6', 124, maxExt > 4 ? 20 : 22)}</div><span class="sp-arrow">${k === 1 ? '↻ 90°' : k === 2 ? '↻ 180°' : '↺ 90°'}</span>`,
      ...spMix([{ html: spPolySvgM(ans, '#93c5fd', 104, cell), correct: true }, ...wrongs.map(w => ({ html: spPolySvgM(w, '#93c5fd', 104, cell), correct: false }))], rng),
      hint: `보기에는 다른 각도로 돌린 모양과 뒤집힌 모양이 섞여 있어요. 맨 위 줄이 ${k === 1 ? '오른쪽 세로줄' : k === 2 ? '맨 아래 줄(거꾸로)' : '왼쪽 세로줄'}로 가는지 확인하세요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('rotate-angle: 생성 실패');
}
/* (나) 셋은 같은 도형, 하나만 뒤집힌 도형 */
function spRotateOddQuestion(rng, n, marks, diff, maxExt = 4) {
  for (let t = 0; t < 400; t++) {
    const shape = spChiralShape(rng, n, marks, maxExt);
    if (!shape) continue;
    const rots = spRotsM(shape), idx = seededShuffle([0, 1, 2, 3], rng);
    const odd = spRotsM(spFlipM(shape))[spInt(rng, 0, 3)];
    const cell = maxExt > 4 ? 17 : 19;
    const q = {
      diff,
      prompt: '셋은 같은 도형을 돌린 것이고, 하나는 뒤집은 도형이에요. 뒤집은 하나는?',
      stem: spNote('🔄 돌리기만 한 같은 도형 3개<br>🪞 뒤집은 도형 1개', spCanonM(shape)),
      ...spMix([{ html: spPolySvgM(odd, '#fca5a5', 104, cell), correct: true }, ...idx.slice(0, 3).map(i => ({ html: spPolySvgM(rots[i], '#fca5a5', 104, cell), correct: false }))], rng),
      hint: '보기 하나를 기준으로 잡고, 나머지를 머릿속으로 돌려 겹쳐 보세요. 색칠한 칸과 점이 같은 쪽 끝에 붙어 있는지 비교하면 빨라요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('rotate-odd: 생성 실패');
}
/* (다) 돌린 다음 뒤집기 (순서가 중요) */
function spRotateTwoStepQuestion(rng, n, marks, diff, maxExt = 4) {
  for (let t = 0; t < 400; t++) {
    const shape = spChiralShape(rng, n, marks, maxExt);
    if (!shape) continue;
    const k = spPick(rng, [1, 3]), fy = rng() < 0.5;
    const flip = fy ? spFlipYM : spFlipM, flipName = fy ? '위아래로 뒤집기' : '좌우로 뒤집기';
    const rots = spRotsM(shape);
    const ans = flip(rots[k]);
    const cands = [spRotsM(flip(shape))[k], rots[k], flip(rots[4 - k]), (fy ? spFlipM : spFlipYM)(rots[k]), flip(rots[2])];
    const seen = new Set([spKeyM(ans)]), wrongs = [];
    for (const c of cands) { if (!c) continue; const key = spKeyM(c); if (!seen.has(key)) { seen.add(key); wrongs.push(c); } if (wrongs.length === 3) break; }
    if (wrongs.length < 3) continue;
    const cell = maxExt > 4 ? 18 : 20;
    const q = {
      diff,
      prompt: `왼쪽 도형을 ① ${SP_ANG[k]} 돌린 뒤 ② ${flipName} 하면?`,
      stem: `<div class="sp-frame">${spPolySvgM(shape, '#3b82f6', 124, 22)}</div><span class="sp-arrow">${k === 1 ? '↻' : '↺'} → ${fy ? '⇅' : '⇆'}</span>`,
      ...spMix([{ html: spPolySvgM(ans, '#93c5fd', 104, cell), correct: true }, ...wrongs.map(w => ({ html: spPolySvgM(w, '#93c5fd', 104, cell), correct: false }))], rng),
      hint: `순서가 중요해요. 먼저 돌리고 나서 뒤집어야 해요. 뒤집은 뒤에 돌린 모양, 돌리기만 한 모양, 반대로 뒤집은 모양이 함정이에요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('rotate-two: 생성 실패');
}

/* ② 종이 접기 — 접기 단계 만들기 (spFoldDiagQuestion과 같은 방식의 ops) */
function spFoldOps(rng, plan) {
  const full = { x0: 0, y0: 0, s: FOLD_N }, ops = [];
  const kp = () => (rng() < 0.5 ? 1 : -1);
  const d1 = rng() < 0.5 ? 'd1' : 'd2', d2 = d1 === 'd1' ? 'd2' : 'd1';
  if (plan === 'v') ops.push({ kind: rng() < 0.5 ? 'v' : 'h', sq: full, keep: kp() });
  else if (plan === 'd') ops.push({ kind: d1, sq: full, keep: kp() });
  else if (plan === 'dd') { ops.push({ kind: d1, sq: full, keep: kp() }); ops.push({ kind: d2, sq: full, keep: kp() }); }
  else if (plan === 'vh') { const a = rng() < 0.5; ops.push({ kind: a ? 'v' : 'h', sq: full, keep: kp() }); ops.push({ kind: a ? 'h' : 'v', sq: full, keep: kp() }); }
  else { // vhd
    const kv = kp(), kh = kp();
    ops.push({ kind: 'v', sq: full, keep: kv }, { kind: 'h', sq: full, keep: kh });
    ops.push({ kind: d1, sq: { x0: kv > 0 ? 2 : 0, y0: kh > 0 ? 2 : 0, s: 2 }, keep: kp() });
  }
  const cand = [];
  for (let x = 0; x < FOLD_N; x++) for (let y = 0; y < FOLD_N; y++) if (ops.every(op => spFoldSide(op, x, y) === op.keep)) cand.push([x, y]);
  let poly = [[0, 0], [FOLD_N, 0], [FOLD_N, FOLD_N], [0, FOLD_N]];
  const steps = [];
  ops.forEach((op, i) => { steps.push(spPaperPolySvg(poly, { op, layer: i })); poly = spClip(poly, op, op.keep); });
  return { ops, cand, poly, steps };
}
/* (가) 거꾸로: 펼친 모양을 보고 어디에 구멍을 뚫었는지 */
function spFoldReverseQuestion(rng, plan, nHoles, diff) {
  for (let t = 0; t < 300; t++) {
    const F = spFoldOps(rng, plan);
    if (F.cand.length < nHoles + 2) continue;
    const keys = F.cand.map(c => c.join(','));
    const pickSet = () => new Set(seededShuffle(keys, rng).slice(0, nHoles));
    const holes = pickSet(), answer = spUnfoldD(holes, F.ops);
    if (answer.size !== nHoles * 2 ** F.ops.length) continue;
    const seen = new Set([spHoleKey(holes)]), wrongs = [];
    for (let a = 0; a < 60 && wrongs.length < 3; a++) {
      // 정답 구멍 하나는 남기고 하나만 옮긴 그럴듯한 오답 위주
      let w;
      if (nHoles > 1 && rng() < 0.7) { const arr = [...holes]; arr[spInt(rng, 0, arr.length - 1)] = spPick(rng, keys); w = new Set(arr); }
      else w = pickSet();
      if (w.size !== nHoles || seen.has(spHoleKey(w))) continue;
      seen.add(spHoleKey(w)); wrongs.push(w);
    }
    if (wrongs.length < 3) continue;
    const draw = set => spPaperPolySvg(F.poly, { holes: set, layer: F.ops.length, s: 20 });
    const opened = spPaperSvg({ region: { x0: 0, y0: 0, x1: FOLD_N, y1: FOLD_N }, holes: answer, s: 17 });
    const q = {
      diff,
      prompt: `빨간 점선을 따라 ${F.ops.length}번 접고 구멍을 ${nHoles}개 뚫었더니, 펼쳤을 때 오른쪽 끝 모양이 됐어요. 접은 종이의 어디에 뚫었을까요?`,
      stem: F.steps.map(svg => `<div class="sp-frame">${svg}</div>`).join('<span class="sp-arrow">→</span>') + `<span class="sp-arrow">⇒ 펼침</span><div class="sp-frame">${opened}</div>`,
      ...spMix([{ html: draw(holes), correct: true }, ...wrongs.map(w => ({ html: draw(w), correct: false }))], rng),
      hint: '펼친 종이의 구멍 중 접힌 종이 안쪽(마지막 그림에서 남은 부분)에 있는 것만 보면 돼요. 접힌 종이는 겹친 모든 층이 같은 자리에 구멍이 나요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('fold-reverse: 생성 실패');
}
/* (나) 세모 모양(방향이 있는) 구멍 — 펼치면 구멍 방향도 거울처럼 뒤집힘 */
const SP_NOTCH_MAP = { v: [1, 0, 3, 2], h: [3, 2, 1, 0], d1: [0, 3, 2, 1], d2: [2, 1, 0, 3] };
const spNotchKey = arr => arr.map(h => h.join(',')).sort().join(';');
function spUnfoldN(holes, ops, copy = false) {
  return ops.slice().reverse().reduce((hs, op) => {
    const out = new Map(hs.map(h => [h.join(','), h]));
    hs.forEach(([x, y, c]) => { const [mx, my] = spFoldMap(op, x, y); const m = [mx, my, copy ? c : SP_NOTCH_MAP[op.kind][c]]; out.set(m.join(','), m); });
    return [...out.values()];
  }, holes.map(h => h.slice()));
}
function spNotchPolys(holes, s) {
  const P = [[0, 0], [1, 0], [1, 1], [0, 1]];
  return holes.map(([x, y, c]) => {
    const [cx, cy] = P[c], [ax, ay] = P[(c + 1) % 4], [bx, by] = P[(c + 3) % 4];
    const pt = (u, v) => `${((x + 0.14 + 0.72 * u) * s).toFixed(1)},${((y + 0.14 + 0.72 * v) * s).toFixed(1)}`;
    return `<polygon points="${pt(cx, cy)} ${pt(ax, ay)} ${pt(bx, by)}" fill="${SP_INK}"/>`;
  }).join('');
}
function spFoldNotchQuestion(rng, plan, nHoles, diff) {
  for (let t = 0; t < 300; t++) {
    const F = spFoldOps(rng, plan);
    if (F.cand.length < nHoles) continue;
    const holes = seededShuffle(F.cand, rng).slice(0, nHoles).map(([x, y]) => [x, y, spInt(rng, 0, 3)]);
    const answer = spUnfoldN(holes, F.ops);
    if (answer.length !== nHoles * 2 ** F.ops.length) continue;
    const swapDiag = op => ({ ...op, kind: op.kind === 'd1' ? 'd2' : op.kind === 'd2' ? 'd1' : op.kind === 'v' ? 'h' : 'v' });
    const mirrorAll = (arr, kind) => arr.map(([x, y, c]) => kind === 'v' ? [FOLD_N - 1 - x, y, SP_NOTCH_MAP.v[c]] : [x, FOLD_N - 1 - y, SP_NOTCH_MAP.h[c]]);
    const turnOne = arr => { const a = arr.map(h => h.slice()); const i = spInt(rng, 0, a.length - 1); a[i][2] = (a[i][2] + spPick(rng, [1, 2, 3])) % 4; return a; };
    const cands = [spUnfoldN(holes, F.ops, true), turnOne(answer), spUnfoldN(holes, F.ops.map(swapDiag)), mirrorAll(answer, 'v'), mirrorAll(answer, 'h'), turnOne(answer)];
    const seen = new Set([spNotchKey(answer)]), wrongs = [];
    for (const c of cands) { const k = spNotchKey(c); if (!seen.has(k)) { seen.add(k); wrongs.push(c); } if (wrongs.length === 3) break; }
    if (wrongs.length < 3) continue;
    const blank = spPaperSvg({ region: { x0: 0, y0: 0, x1: FOLD_N, y1: FOLD_N }, s: 22 });
    const draw = arr => spInject(blank, spNotchPolys(arr, 22));
    const last = spInject(spPaperPolySvg(F.poly, { layer: F.ops.length }), spNotchPolys(holes, 15));
    const q = {
      diff,
      prompt: `빨간 점선을 따라 ${F.ops.length}번 접고 ◣ 모양 구멍을 뚫었어요. 펼치면? (구멍 방향까지 보세요)`,
      stem: F.steps.map(svg => `<div class="sp-frame">${svg}</div>`).join('<span class="sp-arrow">→</span>') + `<span class="sp-arrow">→</span><div class="sp-frame">${last}</div>`,
      ...spMix([{ html: draw(answer), correct: true }, ...wrongs.map(w => ({ html: draw(w), correct: false }))], rng),
      hint: '펼치면 구멍이 접는 선을 거울로 비친 자리에 생기고, 세모의 방향도 거울처럼 뒤집혀요. 방향을 그대로 복사한 보기가 함정이에요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('fold-notch: 생성 실패');
}

/* ③ 전개도 — 주사위 그림 여러 개를 보고 마주 보는 면 찾기 */
function spSymCubeSvg([top, left, right], size = 30) {
  const c = size * Math.cos(Math.PI / 6), h = size / 2, ox = c + 6, oy = 6;
  const T = [[ox, oy], [ox + c, oy + h], [ox, oy + 2 * h], [ox - c, oy + h]];
  const L = [[ox - c, oy + h], [ox, oy + 2 * h], [ox, oy + 2 * h + size], [ox - c, oy + h + size]];
  const R = [[ox, oy + 2 * h], [ox + c, oy + h], [ox + c, oy + h + size], [ox, oy + 2 * h + size]];
  const W = 2 * c + 12, H = 2 * h + size + 12;
  const face = (pts, fill, sym) => { const [cx, cy] = spCentroid(pts); return `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${SP_INK}" stroke-width="1.6" stroke-linejoin="round"/><text x="${cx}" y="${cy + 1}" text-anchor="middle" dominant-baseline="central" font-size="${size * 0.5}" font-weight="800" fill="${SP_INK}">${sym}</text>`; };
  return `<svg viewBox="0 0 ${W} ${H}" width="${(W * 1.45).toFixed(0)}" height="${(H * 1.45).toFixed(0)}">${face(T, '#ffffff', top)}${face(L, '#eef2ff', left)}${face(R, '#e0e7ff', right)}</svg>`;
}
const SP_NORMALS = ['0,0,1', '0,0,-1', '1,0,0', '-1,0,0', '0,1,0', '0,-1,0'];
const SP_PERMS6 = (() => { const out = []; const go = (a, rest) => { if (!rest.length) { out.push(a); return; } rest.forEach((v, i) => go(a.concat([v]), rest.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3, 4, 5]); return out; })();
const spOppN = n => v3key(v3neg(n.split(',').map(Number)));
function spCubeDiceOppQuestion(rng, nViews, diff) {
  const box = sym => `<svg viewBox="0 0 60 60" width="64" height="64"><rect x="4" y="4" width="52" height="52" rx="6" fill="#fff" stroke="${SP_INK}" stroke-width="2.5"/><text x="30" y="32" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="800" fill="${SP_INK}">${sym}</text></svg>`;
  for (let t = 0; t < 300; t++) {
    const syms = seededShuffle(SP_SYMS, rng);
    const symOf = {}; SP_NORMALS.forEach((n, i) => { symOf[n] = syms[i]; });
    const all = spCubeViews(symOf);
    const views = seededShuffle(all, rng).slice(0, nViews);
    if (new Set(views.map(v => v.join())).size < nViews) continue;
    // 보이는 기호가 모두 6개여야 함
    if (new Set(views.flat()).size < (nViews > 2 ? 6 : 5)) continue;
    const vk = views.map(v => v.join('|'));
    // 보이는 그림과 맞는 모든 기호 배치
    const consistent = SP_PERMS6.filter(p => {
      const L = {}; SP_NORMALS.forEach((n, i) => { L[n] = syms[p[i]]; });
      const s = new Set(spCubeViews(L).map(v => v.join('|')));
      return vk.every(k => s.has(k));
    }).map(p => { const L = {}; SP_NORMALS.forEach((n, i) => { L[syms[p[i]]] = n; }); return L; });
    const targets = syms.filter(S => {
      const opp = new Set(consistent.map(L => { const on = spOppN(L[S]); return syms.find(x => L[x] === on); }));
      if (opp.size !== 1) return false;
      const together = new Set(views.filter(v => v.includes(S)).flat());
      together.delete(S);
      const neighborsSeen = together.size;
      return diff === 'EXPERT' ? neighborsSeen < 4 && views.some(v => v.includes(S)) : neighborsSeen >= 3;
    });
    if (!targets.length) continue;
    const S = spPick(rng, targets);
    const L0 = consistent[0], oppSym = syms.find(x => L0[x] === spOppN(L0[S]));
    const wrongs = seededShuffle(syms.filter(x => x !== S && x !== oppSym), rng).slice(0, 3);
    const q = {
      diff,
      prompt: `같은 주사위를 여러 방향에서 본 그림이에요. ${S} 기호와 마주 보는 면의 기호는?`,
      stem: views.map(v => `<div class="sp-frame">${spSymCubeSvg(v, 28)}</div>`).join(''),
      ...spMix([{ html: box(oppSym), correct: true }, ...wrongs.map(w => ({ html: box(w), correct: false }))], rng),
      hint: diff === 'EXPERT'
        ? `${S} 옆에 함께 보이는 기호는 마주 볼 수 없어요. 남은 후보는 주사위를 돌려 그림끼리 같은 꼭짓점을 맞춰 보며 시계 방향 순서로 가려내세요.`
        : `${S} 기호와 한 그림에 같이 나온 기호는 모두 옆면이에요. 한 번도 같이 나오지 않은 기호를 찾으세요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('cube-dice: 생성 실패');
}

/* ④ 쌓기나무 — 계단 모양 만들기 + 새 질문 2가지 */
function spStairs(rng, W, D, maxH) {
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
    return { h, total, visible, columns };
  }
  return null;
}
const spNum = v => `<span class="sp-num">${v}<small>개</small></span>`;
function spBlocksHiddenQuestion(rng, W, D, maxH, diff) {
  for (let t = 0; t < 300; t++) {
    const S = spStairs(rng, W, D, maxH);
    if (!S) continue;
    const hidden = S.total - S.visible;
    if (hidden < 2) continue;
    const wrongs = [...new Set([hidden + 1, hidden - 1, hidden + 2, hidden - 2, S.total - S.columns])].filter(v => v !== hidden && v >= 0).slice(0, 3);
    if (wrongs.length < 3) continue;
    const q = {
      diff,
      prompt: '이 그림에서 보이지 않는(완전히 가려진) 쌓기나무는 몇 개일까요?',
      stem: `<div class="sp-frame">${spBlocksSvg(S.h, W, D)}</div>`,
      ...spMix([{ html: spNum(hidden), correct: true }, ...wrongs.map(v => ({ html: spNum(v), correct: false }))], rng),
      hint: `전체 개수를 기둥별로 세고(모두 ${S.total}개), 한 면이라도 보이는 쌓기나무 수를 빼 보세요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('blocks-hidden: 생성 실패');
}
function spBlocksFillQuestion(rng, N, maxH, diff) {
  for (let t = 0; t < 300; t++) {
    const S = spStairs(rng, N, N, maxH);
    if (!S) continue;
    const need = N ** 3 - S.total;
    const wrongs = [...new Set([N ** 3 - S.visible, need + 1, need - 1, need + 2, need - 2])].filter(v => v !== need && v > 0).slice(0, 3);
    if (wrongs.length < 3) continue;
    const q = {
      diff,
      prompt: `쌓기나무를 더 쌓아 가로·세로·높이가 모두 ${N}개인 큰 정육면체(${N ** 3}개)를 만들려면 몇 개가 더 필요할까요?`,
      stem: `<div class="sp-frame">${spBlocksSvg(S.h, N, N)}</div>`,
      ...spMix([{ html: spNum(need), correct: true }, ...wrongs.map(v => ({ html: spNum(v), correct: false }))], rng),
      hint: `${N ** 3}개에서 지금 있는 쌓기나무 수를 빼면 돼요. 가려진 쌓기나무도 꼭 세세요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('blocks-fill: 생성 실패');
}

/* ⑤ 거울 대칭 — (가) 점대칭  (나) 대각선 거울 */
function spMirrorPointQuestion(rng, w, h, nCol, diff) {
  for (let t = 0; t < 400; t++) {
    const half = Array.from({ length: h }, () => Array.from({ length: w }, () => (rng() < 0.45 ? spInt(rng, 1, nCol) : 0)));
    const filled = half.flat().filter(Boolean).length;
    if (filled < Math.ceil(w * h * 0.3) || filled > Math.floor(w * h * 0.65)) continue;
    const flipX = g => g.map(r => r.slice().reverse()), flipY = g => g.slice().reverse();
    const joinX = (a, b) => a.map((r, i) => r.concat(b[i]));
    const full = joinX(half, flipY(flipX(half)));
    const oneOff = () => { const g = full.map(r => r.slice()); const y = spInt(rng, 0, h - 1), x = spInt(rng, w, 2 * w - 1); g[y][x] = g[y][x] ? 0 : spInt(rng, 1, nCol); return g; };
    const cands = [joinX(half, flipX(half)), joinX(half, flipY(half)), joinX(half, half), oneOff(), oneOff()];
    const seen = new Set([spGridKey(full)]), wrongs = [];
    for (const c of cands) { const k = spGridKey(c); if (!seen.has(k)) { seen.add(k); wrongs.push(c); } if (wrongs.length === 3) break; }
    if (wrongs.length < 3 || spGridKey(cands[0]) === spGridKey(full)) continue;
    const stemGrid = full.map(r => r.map((v, x) => (x < w ? v : null)));
    const dot = `<circle cx="${w * 18}" cy="${h * 9}" r="5" fill="#ef4444" stroke="#fff" stroke-width="1.5"/>`;
    const q = {
      diff,
      prompt: '빨간 점을 중심으로 180° 돌려도 똑같아 보이도록(점대칭) 오른쪽을 채우면?',
      stem: `<div class="sp-frame">${spInject(spGridSvg(stemGrid, 18), dot)}</div>`,
      ...spMix([{ html: spGridSvg(full, 14), correct: true }, ...wrongs.map(g => ({ html: spGridSvg(g, 14), correct: false }))], rng),
      hint: '점대칭은 좌우로도, 위아래로도 뒤집힌 모양이에요. 왼쪽 맨 위 칸은 오른쪽 맨 아래 칸과 짝이에요. 거울(좌우만) 대칭이 함정이에요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('mirror-point: 생성 실패');
}
function spMirrorDiagQuestion(rng, n, nCol, diff) {
  for (let t = 0; t < 400; t++) {
    const g = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let y = 0; y < n; y++) for (let x = 0; x <= y; x++) g[y][x] = rng() < 0.45 ? spInt(rng, 1, nCol) : 0;
    const lowerCount = g.flat().filter(Boolean).length;
    if (lowerCount < n + 1) continue;
    const full = g.map((r, y) => r.map((v, x) => (x <= y ? v : g[x][y])));
    const alt = map => full.map((r, y) => r.map((v, x) => { if (x <= y) return v; const [sx, sy] = map(x, y); return sx <= sy && sx >= 0 && sy >= 0 && sx < n && sy < n ? g[sy][sx] : v; }));
    const oneOff = () => { const a = full.map(r => r.slice()); let x, y; do { x = spInt(rng, 0, n - 1); y = spInt(rng, 0, n - 1); } while (x <= y); a[y][x] = a[y][x] ? 0 : spInt(rng, 1, nCol); return a; };
    const cands = [alt((x, y) => [y, n - 1 - x]), alt((x, y) => [n - 1 - y, n - 1 - x]), alt((x, y) => [n - 1 - x, y]), oneOff(), oneOff()];
    const seen = new Set([spGridKey(full)]), wrongs = [];
    for (const c of seededShuffle(cands, rng)) { const k = spGridKey(c); if (!seen.has(k)) { seen.add(k); wrongs.push(c); } if (wrongs.length === 3) break; }
    if (wrongs.length < 3) continue;
    const stemGrid = full.map((r, y) => r.map((v, x) => (x <= y ? v : null)));
    const q = {
      diff,
      prompt: '빨간 대각선이 거울이에요. 왼쪽 아래 무늬를 거울에 비춰 오른쪽 위를 채우면?',
      stem: `<div class="sp-frame">${spGridSvg(stemGrid, 20, [[-0.3, -0.3, n + 0.3, n + 0.3]])}</div>`,
      ...spMix([{ html: spGridSvg(full, n > 4 ? 13 : 15), correct: true }, ...wrongs.map(a => ({ html: spGridSvg(a, n > 4 ? 13 : 15), correct: false }))], rng),
      hint: '대각선 거울은 가로줄과 세로줄을 바꿔요. 왼쪽 첫 세로줄(위→아래)이 맨 위 가로줄(왼→오른)로 옮겨 가요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('mirror-diag: 생성 실패');
}

/* ⑥ 위·앞·옆 — (가) 뒤·왼쪽에서 본 모양  (나) 세 방향 그림을 보고 쌓기나무 찾기 */
function spViewBackQuestion(rng, kind, W, D, maxH, diff) {
  for (let t = 0; t < 300; t++) {
    const S = spStairs(rng, W, D, maxH);
    if (!S) continue;
    const v = spViewsOf(S.h, W, D), mx = Math.max(...v.front);
    const base = kind === 'back' ? v.front : v.side, other = kind === 'back' ? v.side : v.front;
    const ans = base.slice().reverse();
    if (ans.join() === base.join()) continue;
    const bump = (arr, i, d) => { const a = arr.slice(); a[i] = Math.min(mx, Math.max(1, a[i] + d)); return a; };
    const pool = [base, other, other.slice().reverse(), bump(ans, spInt(rng, 0, ans.length - 1), -1), bump(ans, spInt(rng, 0, ans.length - 1), 1)];
    const seen = new Set([ans.join()]), wrongs = [];
    for (const p of pool) { const k = p.join(); if (!seen.has(k) && p.every(n => n >= 1)) { seen.add(k); wrongs.push(p); } if (wrongs.length === 3) break; }
    if (wrongs.length < 3) continue;
    const prof = c => spProfileSvg(c, mx);
    const q = {
      diff,
      prompt: `쌓기나무를 ${kind === 'back' ? '뒤' : '왼쪽 옆'}에서 본 모양은?`,
      stem: `<div class="sp-frame">${spBlocksLabeledSvg(S.h, W, D)}</div>`,
      ...spMix([{ html: prof(ans), correct: true }, ...wrongs.map(w => ({ html: prof(w), correct: false }))], rng),
      hint: kind === 'back' ? '뒤에서 보면 앞에서 본 모양이 좌우로 뒤집혀 보여요(오른쪽 줄이 왼쪽에).' : '왼쪽에서 보면 오른쪽 옆에서 본 모양이 좌우로 뒤집혀 보여요(뒤쪽이 왼쪽에).'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('view-back: 생성 실패');
}
function spViewReverseQuestion(rng, W, D, maxH, diff) {
  const keyOf = (h) => { const v = spViewsOf(h, W, D); return JSON.stringify([v.front, v.side, v.top.map(r => r.map(n => (n ? 1 : 0)))]); };
  const okStairs = h => { for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) { if (x > 0 && h[x][y] > h[x - 1][y]) return false; if (y < D - 1 && h[x][y] > h[x][y + 1]) return false; if (h[x][y] < 0 || h[x][y] > maxH) return false; } return true; };
  for (let t = 0; t < 300; t++) {
    const S = spStairs(rng, W, D, maxH);
    if (!S) continue;
    const aKey = keyOf(S.h);
    const seenH = new Set([JSON.stringify(S.h)]), wrongs = [];
    for (let a = 0; a < 200 && wrongs.length < 3; a++) {
      const h = S.h.map(c => c.slice());
      const n = spPick(rng, [1, 1, 2]);
      for (let k = 0; k < n; k++) { const x = spInt(rng, 0, W - 1), y = spInt(rng, 0, D - 1); h[x][y] += spPick(rng, [-1, 1]); }
      if (!okStairs(h) || h.flat().filter(Boolean).length < W * D - 2) continue;
      const hk = JSON.stringify(h);
      if (seenH.has(hk) || keyOf(h) === aKey) continue;
      seenH.add(hk); wrongs.push(h);
    }
    if (wrongs.length < 3) continue;
    const v = spViewsOf(S.h, W, D), mx = Math.max(...v.front);
    const lab = (t, svg) => `<div style="display:flex;flex-direction:column;align-items:center;gap:2px"><span style="font-size:11px;font-weight:800;color:#ef4444">${t}</span>${svg}</div>`;
    const draw = h => spBlocksSvg(h, W, D, 15).replace(/width="\d+"/, 'width="118"');
    const q = {
      diff,
      prompt: '앞·오른쪽 옆·위에서 본 모양이 모두 이렇게 되는 쌓기나무는? (보기의 왼쪽 아래가 앞)',
      stem: `<div class="sp-frame" style="gap:10px">${lab('앞', spProfileSvg(v.front, mx, 14))}${lab('오른쪽', spProfileSvg(v.side, mx, 14))}${lab('위', spTopSvg(v.top.map(r => r.map(n => (n ? 1 : 0))), false, 16))}</div>`,
      ...spMix([{ html: draw(S.h), correct: true }, ...wrongs.map(h => ({ html: draw(h), correct: false }))], rng),
      hint: '보기마다 앞에서 본 높이(왼쪽부터 각 줄의 가장 높은 기둥)를 먼저 확인해 지우고, 남은 것은 오른쪽 옆 모양으로 비교하세요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('view-reverse: 생성 실패');
}

/* ⑦ 조각 맞추기 — 빈자리에 들어갈 마지막 한 조각 */
const spRotKey = cells => spRotations(cells).map(spKey).sort()[0];
function spLastPieceQuestion(rng, sizes, rotOnly, diff) {
  for (let t = 0; t < 600; t++) {
    const occ = new Set(), pieces = [];
    let ok = true;
    for (const sz of sizes) {
      let placed = null;
      for (let a = 0; a < 60 && !placed; a++) {
        const o = spPick(rng, spOrients(spRandomPoly(rng, sz)));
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
    const all = [...occ].map(k => k.split(',').map(Number));
    const mx = Math.min(...all.map(c => c[0])), my = Math.min(...all.map(c => c[1]));
    if (Math.max(...all.map(c => c[0])) - mx > 4 || Math.max(...all.map(c => c[1])) - my > 4) continue;
    const last = spNorm(pieces[pieces.length - 1]);
    if (new Set(spOrients(last).map(spKey)).size < (rotOnly ? 8 : 4)) continue; // 모양이 너무 단순하면 제외 (rotOnly는 뒤집으면 다른 모양)
    const fits = c => (rotOnly ? spRotKey(c) === spRotKey(last) : spShapeKey(c) === spShapeKey(last));
    const wrongs = [], seen = new Set([rotOnly ? spRotKey(last) : spShapeKey(last)]);
    if (rotOnly) { const m = spFlip(last); seen.add(spRotKey(m)); wrongs.push(m); }
    for (let a = 0; a < 300 && wrongs.length < 3; a++) {
      // 같은 칸 수, 한 칸만 옮긴 비슷한 조각 위주
      let c = rng() < 0.75 ? spWrongM(rng, spNormM(last.map(([x, y]) => [x, y, 0])), 'cell') : spNormM(spRandomPoly(rng, last.length).map(([x, y]) => [x, y, 0]));
      if (!c) continue;
      c = spNorm(c.map(([x, y]) => [x, y]));
      const k = rotOnly ? spRotKey(c) : spShapeKey(c);
      if (seen.has(k) || fits(c)) continue;
      seen.add(k); wrongs.push(c);
    }
    if (wrongs.length < 3) continue;
    const s = 20, W = (Math.max(...all.map(c => c[0])) - mx + 1) * s, H = (Math.max(...all.map(c => c[1])) - my + 1) * s;
    let g = '';
    pieces.forEach((p, i) => p.forEach(([x, y]) => {
      const isLast = i === pieces.length - 1;
      g += `<rect x="${(x - mx) * s}" y="${(y - my) * s}" width="${s}" height="${s}" fill="${isLast ? '#ede9fe' : SP_PIECE_COLS[i % 3]}" stroke="${isLast ? '#7c3aed' : SP_INK}" stroke-width="${isLast ? 1.4 : 1.5}" ${isLast ? 'stroke-dasharray="3 2"' : ''}/>`;
    }));
    const stem = `<svg viewBox="-3 -3 ${W + 6} ${H + 6}" width="${W + 6}" height="${H + 6}">${g}</svg>`;
    const show = c => spPolySvg(rotOnly ? spPick(rng, spRotations(c)) : spPick(rng, spOrients(c)), '#c4b5fd', 104, 18);
    const q = {
      diff,
      prompt: rotOnly ? '점선 빈자리에 꼭 맞는 조각은? (돌리기만 가능 · 뒤집기는 안 됨)' : '점선 빈자리에 꼭 맞는 조각은? (돌리거나 뒤집어도 됨)',
      stem: `<div class="sp-frame">${stem}</div>`,
      ...spMix([{ html: show(last), correct: true }, ...wrongs.map(w => ({ html: show(w), correct: false }))], rng),
      hint: rotOnly ? '뒤집으면 맞는 조각이 함정이에요. 빈자리의 튀어나온 칸이 시계 방향으로 어느 쪽에 붙는지 비교하세요.' : `빈자리는 ${last.length}칸이에요. 빈자리의 가장 긴 줄과 꺾이는 곳을 보기 조각과 맞춰 보세요.`
    };
    if (spCheck(q)) return q;
  }
  throw new Error('pieces-last: 생성 실패');
}

/* ⑧ 입체 돌리기 — 셋은 같은 입체, 하나는 거울상 */
function spRotate3dOddQuestion(rng, n, diff) {
  for (let t = 0; t < 600; t++) {
    const shape = sp3Random(rng, n);
    const ext = [0, 1, 2].map(i => Math.max(...shape.map(c => c[i])) + 1);
    if (ext.filter(e => e > 1).length < 3) continue;
    if (sp3Canon(shape) === sp3Canon(sp3Mirror(shape))) continue;
    const renders = [], keys = new Set();
    for (const M of seededShuffle(CUBE_ROTS, rng)) {
      const r = sp3Rot(shape, M), k = sp3Key(r);
      if (keys.has(k)) continue;
      const rr = sp3Render(r);
      if (rr.ok) { keys.add(k); renders.push(rr); }
      if (renders.length === 3) break;
    }
    if (renders.length < 3) continue;
    let odd = null;
    for (const M of seededShuffle(CUBE_ROTS, rng)) { const rr = sp3Render(sp3Rot(sp3Mirror(shape), M)); if (rr.ok) { odd = rr; break; } }
    if (!odd) continue;
    const q = {
      diff,
      prompt: '셋은 같은 입체를 돌린 것이고, 하나는 거울에 비친(뒤집힌) 입체예요. 다른 하나는?',
      stem: spNote('🧊 같은 입체 3개 + 🪞 거울상 1개', sp3Canon(shape)),
      ...spMix([{ html: odd.svg, correct: true }, ...renders.map(r => ({ html: r.svg, correct: false }))], rng),
      hint: '정육면체 3개가 일직선인 뼈대를 찾고, 양 끝에 붙은 가지가 서로 어느 방향(시계/반시계)으로 꺾이는지 비교하세요.'
    };
    if (spCheck(q)) return q;
  }
  throw new Error('rotate3d-odd: 생성 실패');
}

/* ---------------------------------------------------------------------
   2판 출제표 — 각 5문제 (보통 → 최상)
--------------------------------------------------------------------- */
const SPATIAL2 = {
  rotate: { generate: rng => spUnique(rng, [
    r => spRotateAngleQuestion(r, 7, 1, 'MEDIUM'),
    r => spRotateOddQuestion(r, 8, 1, 'MEDIUM'),
    r => spRotateQuestion(r, 9, 2, ['mirror', 'swap', 'mark'], 'HARD', 5),
    r => spRotateTwoStepQuestion(r, 8, 2, 'HARD', 5),
    r => (r() < 0.5 ? spRotateTwoStepQuestion(r, 10, 2, 'EXPERT', 5) : spRotateQuestion(r, 10, 2, ['mirror', 'swap', 'cellmirror'], 'EXPERT', 5))]) },
  fold: { generate: rng => spUnique(rng, [
    r => (r() < 0.5 ? spFoldDiagQuestion(r, 'd', 2, 'MEDIUM') : spFoldNotchQuestion(r, 'v', 2, 'MEDIUM')),
    r => spFoldReverseQuestion(r, r() < 0.5 ? 'd' : 'v', 2, 'MEDIUM'),
    r => spFoldNotchQuestion(r, r() < 0.5 ? 'd' : 'vh', 1, 'HARD'),
    r => (r() < 0.5 ? spFoldDiagQuestion(r, 'vhd', 1, 'HARD') : spFoldReverseQuestion(r, 'vh', 2, 'HARD')),
    r => (r() < 0.5 ? spFoldNotchQuestion(r, 'vh', 2, 'EXPERT') : spFoldNotchQuestion(r, 'dd', 1, 'EXPERT'))]) },
  cube: { generate: rng => spUnique(rng, [
    r => spCubeOppositeQuestion(r, 'MEDIUM'),
    r => spCubeDiceOppQuestion(r, 2, 'HARD'),
    r => spPick(r, [() => spCubePickNetQuestion(r, 'HARD'), () => spCubeNotNetQuestion(r, 'HARD')])(),
    r => spCubeQuestion(r, 2, 'HARD'),
    r => spCubeDiceOppQuestion(r, 3, 'EXPERT')]) },
  blocks: { generate: rng => spUnique(rng, [
    r => spBlocksQuestion(r, 3, 3, 4, 'MEDIUM'),
    r => spBlocksHiddenQuestion(r, 3, 3, 4, 'HARD'),
    r => spBlocksFillQuestion(r, 3, 3, 'HARD'),
    r => spBlocksQuestion(r, 4, 4, 5, 'HARD'),
    r => (r() < 0.5 ? spBlocksHiddenQuestion(r, 4, 4, 5, 'EXPERT') : spBlocksFillQuestion(r, 4, 4, 'EXPERT'))]) },
  mirror: { generate: rng => spUnique(rng, [
    r => spMirrorQuestion(r, r() < 0.5 ? 'v' : 'h', 4, 4, 2, 'MEDIUM'),
    r => spMirrorPointQuestion(r, 3, 4, 1, 'MEDIUM'),
    r => spMirrorDiagQuestion(r, 4, 1, 'HARD'),
    r => spMirrorQuestion(r, 'vh', 3, 3, 2, 'HARD'),
    r => (r() < 0.5 ? spMirrorDiagQuestion(r, 5, 2, 'EXPERT') : spMirrorPointQuestion(r, 3, 4, 2, 'EXPERT'))]) },
  view: { generate: rng => spUnique(rng, [
    r => spViewQuestion(r, 'side', 3, 3, 3, 'MEDIUM'),
    r => spViewBackQuestion(r, r() < 0.5 ? 'back' : 'left', 3, 3, 3, 'MEDIUM'),
    r => spViewQuestion(r, 'topnum', 3, 3, 4, 'HARD'),
    r => spViewReverseQuestion(r, 3, 3, 3, 'HARD'),
    r => (r() < 0.5 ? spViewBackQuestion(r, r() < 0.5 ? 'back' : 'left', 4, 3, 4, 'EXPERT') : spViewReverseQuestion(r, 3, 3, 4, 'EXPERT'))]) },
  pieces: { generate: rng => spUnique(rng, [
    r => spPiecesQuestion(r, [4, 4], 'MEDIUM'),
    r => spLastPieceQuestion(r, [3, 4, 5], false, 'MEDIUM'),
    r => spPiecesQuestion(r, [3, 3, 3], 'HARD'),
    r => spLastPieceQuestion(r, [4, 4, 5], true, 'HARD'),
    r => spPiecesQuestion(r, [4, 4, 4], 'EXPERT')]) },
  rotate3d: { generate: rng => spUnique(rng, [
    r => spRotate3dQuestion(r, 5, ['mirror', 'move', 'movemirror'], 'MEDIUM'),
    r => spRotate3dOddQuestion(r, 5, 'MEDIUM'),
    r => spRotate3dQuestion(r, 6, ['mirror', 'movemirror', 'move'], 'HARD'),
    r => spRotate3dOddQuestion(r, 6, 'HARD'),
    r => spRotate3dQuestion(r, 7, ['mirror', 'movemirror', 'movemirror'], 'EXPERT')]) }
};

/* ---------------------------------------------------------------------
   🏅 주말 공간 마스터 — 토·일에만 열리는 특별전: 8종에서 최상(EXPERT) 1문제씩 = 8문제
   토·일 같은 문제, 한 번만 도전, 정답률 100%면 주말 랭킹(토요일 날짜로 저장)
--------------------------------------------------------------------- */
function weekendKey(dateKey) { // 그 주의 토요일 (일요일이면 전날)
  const [y, m, d] = dateKey.split('-').map(Number), dt = new Date(y, m - 1, d), wd = dt.getDay();
  if (wd === 0) dt.setDate(dt.getDate() - 1);
  else if (wd !== 6) return null;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
const WEEKEND_TYPES = ['rotate', 'rotate3d', 'fold', 'cube', 'blocks', 'view', 'mirror', 'pieces'];
SPATIAL.weekend = {
  icon: '🏅', name: '주말 공간 마스터',
  generate: rng => WEEKEND_TYPES.map(t => {
    const q = SPATIAL2[t].generate(rngFor('weekend-q', String(rng()), t))[4];
    return { ...q, prompt: `[${SPATIAL[t].name}] ${q.prompt}` };
  })
};
function weekendOpen() { return Boolean(weekendKey(REAL_TODAY_KEY)); }
function startWeekend() {
  const wk = weekendKey(REAL_TODAY_KEY);
  if (!wk) { showToast('주말 공간 마스터는 토·일에 열려요'); return; }
  Sound.click();
  activeDateKey = REAL_TODAY_KEY;
  weekendActiveKey = wk;
  // 예전 버전은 진행 상황을 그날(토·일) 기록 안에 저장 → 주말 키 아래로 옮김
  [REAL_TODAY_KEY, wk].forEach(dk => { // 더 최근(오늘) 진행을 먼저
    const old = appState.days[dk] && appState.days[dk].progress && appState.days[dk].progress.weekend;
    if (old) { if (!weekendStore()[wk]) weekendStore()[wk] = old; delete appState.days[dk].progress.weekend; }
  });
  const done = (appState.weekend || {})[wk];
  currentGameKey = 'weekend';
  if (done) { reviewMc('weekend', done); return; }
  withHelp('weekend', () => { if (initMcGame('weekend')) switchScreen('screen-mc'); });
}
function recordWeekend(res) {
  if (typeof practice !== 'undefined' && practice) { appState.practiceCount = (appState.practiceCount || 0) + 1; saveState(); return; }
  const wk = weekendActiveKey || weekendKey(REAL_TODAY_KEY); // 시작한 주 기준 (일요일 자정을 넘겨도 기록)
  appState.weekend = appState.weekend || {};
  if (!wk || appState.weekend[wk]) return;
  appState.weekend[wk] = res;
  clearProgress('weekend');
  if (res.score === res.total) {
    Ranking.submit(wk, 'weekend', { ms: Math.round(res.ms), at: Date.now() });
    unlockBadge('weekend_master');
  }
  addXp(30 + 10 * res.score);
  if (res.score >= 6) Confetti.fire(90);
  saveState();
}
