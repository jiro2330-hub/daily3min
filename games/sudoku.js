/* =========================================================================
   퍼즐 도장깨기 — 스도쿠 9×9
   날짜 시드로 완성판을 만들고, 풀이가 하나뿐일 때만 칸을 지워 문제를 만들어요.
   하루 3판: 하(쉬움)·중(보통)·상(어려움)을 골라서 풀고, 세 판 모두 풀 수 있음.
   한 판이라도 완성하면 허브에서 '완료'로 쳐요.
========================================================================= */

const SDK_LEVELS = {
  easy: { short: '하', label: '하 · 쉬움', clues: 38, weight: 0.8 },
  normal: { short: '중', label: '중 · 보통', clues: 32, weight: 0.9 },
  hard: { short: '상', label: '상 · 어려움', clues: 27, weight: 1 },
  var: { short: '변형', label: '변형 · 특별판', clues: 28, weight: 1 }
};
const SDK_ORDER = ['easy', 'normal', 'hard', 'var'];
// 변형판: 날마다 대각선 스도쿠 또는 짝수 칸 스도쿠
const SDK_VARIANTS = {
  diag: { name: '대각선 스도쿠', rule: '두 대각선(보라 칸)에도 1~9가 한 번씩 들어가요.', clues: 26 },
  even: { name: '짝수 칸 스도쿠', rule: '회색 동그라미 칸에는 짝수(2·4·6·8)만 들어가요.', clues: 25 },
  killer: { name: '킬러 스도쿠', rule: '점선으로 묶인 칸의 합이 왼쪽 위 작은 숫자와 같고, 한 묶음 안에서는 숫자가 겹치지 않아요.', clues: 14 }
};
const SDK_KILLER_SINCE = '2026-12-16';
const sdkMinSum = m => (m * (m + 1)) / 2, sdkMaxSum = m => (m * (19 - m)) / 2;
const sdkOnD1 = i => Math.floor(i / 9) === i % 9;
const sdkOnD2 = i => Math.floor(i / 9) + i % 9 === 8;
const SDK_MAX_HINTS = 3; // 판마다
const SDK_MISTAKE_STEP = 3; // 실수 3번마다 잠김 → 처음부터 다시(또는 광고가 켜져 있으면 광고 보고 이어서)

const sdkBox = i => Math.floor(Math.floor(i / 9) / 3) * 3 + Math.floor((i % 9) / 3);
const sdkBits = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

// 풀이 개수 세기 (limit개까지만) — 후보가 가장 적은 칸부터 채우는 백트래킹
// opt: { diag: 대각선 규칙, even: 짝수만 들어가는 칸 목록(Set) }
const SDK_EVEN_MASK = (1 << 2) | (1 << 4) | (1 << 6) | (1 << 8);
function sudokuCount(grid, limit = 2, opt = null) {
  const g = grid.slice(), row = new Array(9).fill(0), col = new Array(9).fill(0), box = new Array(9).fill(0);
  const dg = [0, 0], diag = opt && opt.diag, even = opt && opt.even, cg = opt && opt.cages;
  const cUsed = cg ? new Array(cg.sum.length).fill(0) : null, cSum = cg ? new Array(cg.sum.length).fill(0) : null, cLeft = cg ? cg.cells.map(c => c.length) : null;
  const extra = i => (diag ? (sdkOnD1(i) ? dg[0] : 0) | (sdkOnD2(i) ? dg[1] : 0) : 0) | (cg ? cUsed[cg.of[i]] : 0);
  // 칸 묶음 합: 이 칸에 v를 넣고 남은 칸으로 나머지 합을 만들 수 있어야 함
  const cageOk = (i, v) => {
    const k = cg.of[i], rest = cg.sum[k] - cSum[k] - v, m = cLeft[k] - 1;
    return m === 0 ? rest === 0 : rest >= sdkMinSum(m) && rest <= sdkMaxSum(m);
  };
  const allow = i => {
    let m = even && even.has(i) ? SDK_EVEN_MASK : 0x3fe;
    if (cg) for (let v = 1; v <= 9; v++) if ((m & (1 << v)) && !cageOk(i, v)) m &= ~(1 << v);
    return m;
  };
  const put = (i, v, on) => {
    const b = 1 << v, r = Math.floor(i / 9), c = i % 9, x = sdkBox(i);
    if (on) { row[r] |= b; col[c] |= b; box[x] |= b; } else { row[r] &= ~b; col[c] &= ~b; box[x] &= ~b; }
    if (diag) { if (sdkOnD1(i)) dg[0] = on ? dg[0] | b : dg[0] & ~b; if (sdkOnD2(i)) dg[1] = on ? dg[1] | b : dg[1] & ~b; }
    if (cg) { const k = cg.of[i]; cUsed[k] = on ? cUsed[k] | b : cUsed[k] & ~b; cSum[k] += on ? v : -v; cLeft[k] += on ? -1 : 1; }
  };
  for (let i = 0; i < 81; i++) if (g[i]) {
    const b = 1 << g[i], r = Math.floor(i / 9), c = i % 9, x = sdkBox(i);
    if ((row[r] | col[c] | box[x] | extra(i)) & b || !(allow(i) & b)) return 0;
    put(i, g[i], true);
  }
  let count = 0;
  (function rec() {
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const mask = ~(row[Math.floor(i / 9)] | col[i % 9] | box[sdkBox(i)] | extra(i)) & allow(i);
      const n = sdkBits(mask);
      if (n === 0) return;
      if (n < bestN) { best = i; bestMask = mask; bestN = n; if (n === 1) break; }
    }
    if (best < 0) { count++; return; }
    const r = Math.floor(best / 9), c = best % 9, x = sdkBox(best);
    for (let v = 1; v <= 9 && count < limit; v++) {
      const b = 1 << v;
      if (!(bestMask & b)) continue;
      g[best] = v; put(best, v, true);
      rec();
      g[best] = 0; put(best, v, false);
    }
  })();
  return count;
}

// 완성판 만들기 (숫자 순서를 시드로 섞은 백트래킹)
// cap: 되돌아가기(백트래킹) 횟수 상한. 넘으면 처음부터 다시 채움(난수는 이어서 씀) — 대각선판이 가끔 1~2초 걸리던 것 방지
function sudokuFill(rng, diag = false, cap = 0) {
  if (cap) {
    for (let t = 0; t < 200; t++) { const g = sudokuFillOnce(rng, diag, cap); if (g) return g; }
  }
  return sudokuFillOnce(rng, diag, 0);
}
function sudokuFillOnce(rng, diag, cap) {
  let steps = 0;
  const g = new Array(81).fill(0);
  const ok = (i, v) => {
    const r = Math.floor(i / 9), c = i % 9;
    for (let k = 0; k < 9; k++) if (g[r * 9 + k] === v || g[k * 9 + c] === v) return false;
    if (diag && r === c) for (let k = 0; k < 9; k++) if (g[k * 9 + k] === v) return false;
    if (diag && r + c === 8) for (let k = 0; k < 9; k++) if (g[k * 9 + 8 - k] === v) return false;
    const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
    for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) if (g[(br + dr) * 9 + bc + dc] === v) return false;
    return true;
  };
  const done = (function rec(i) {
    if (i === 81) return true;
    if (cap && ++steps > cap) return false;
    for (const v of seededShuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)) {
      if (ok(i, v)) { g[i] = v; if (rec(i + 1)) return true; g[i] = 0; if (cap && steps > cap) return false; }
    }
    return false;
  })(0);
  return done || !cap ? g : null;
}
// 이 날짜부터 대각선판을 상한 있는 방식으로 만듦 (그 전 회차는 예전 방식 그대로 → 지난 문제 불변)
const SDK_FAST_SINCE = '2026-12-24';

function sudokuVariantFor(seedKey) {
  const r = rngFor('sudoku-var', seedKey)();
  const meta = getActiveMeta();
  // 2026-12-16부터 킬러 스도쿠도 돌아가며 (그 전 회차는 대각선·짝수 칸 그대로)
  if ((typeof practice !== 'undefined' && practice) || meta.dateKey >= SDK_KILLER_SINCE) return r < 0.34 ? 'killer' : r < 0.67 ? 'diag' : 'even';
  return r < 0.5 ? 'diag' : 'even';
}
// 킬러 스도쿠 칸 묶음: 이웃한 칸을 2~4개씩 묶음, 묶음 안 숫자가 겹치지 않게
function sudokuCages(rng, solution) {
  for (let t = 0; t < 200; t++) {
    const of = new Array(81).fill(-1), cells = [];
    const order = seededShuffle([...Array(81).keys()], rng);
    let ok = true;
    for (const st of order) {
      if (of[st] >= 0) continue;
      const k = cells.length, want = [2, 2, 3, 3, 3, 4][Math.floor(rng() * 6)], cage = [st];
      of[st] = k;
      while (cage.length < want) {
        const nb = [];
        cage.forEach(i => { const r = Math.floor(i / 9), c = i % 9; [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => { if (y >= 0 && y < 9 && x >= 0 && x < 9) { const j = y * 9 + x; if (of[j] < 0 && !cage.some(q => solution[q] === solution[j])) nb.push(j); } }); });
        if (!nb.length) break;
        const j = nb[Math.floor(rng() * nb.length)];
        of[j] = k; cage.push(j);
      }
      cells.push(cage);
    }
    // 홀로 남은 1칸 묶음은 이웃 묶음에 붙임
    for (let k = 0; k < cells.length; k++) if (cells[k].length === 1) {
      const i = cells[k][0], r = Math.floor(i / 9), c = i % 9;
      const nbK = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && y < 9 && x >= 0 && x < 9).map(([y, x]) => of[y * 9 + x])
        .filter(q => q !== k && cells[q].length < 5 && !cells[q].some(j => solution[j] === solution[i]));
      if (!nbK.length) { ok = false; break; }
      const q = nbK[0]; cells[q].push(i); of[i] = q; cells[k] = [];
    }
    if (!ok) continue;
    const used = cells.filter(c => c.length);
    const of2 = new Array(81);
    used.forEach((c, k) => c.forEach(i => { of2[i] = k; }));
    return { of: of2, cells: used, sum: used.map(c => c.reduce((a, i) => a + solution[i], 0)) };
  }
  return null;
}
function generateSudoku(seedKey, levelKey) {
  const rng = rngFor('sudoku', seedKey, levelKey);
  let level = { key: levelKey, ...SDK_LEVELS[levelKey] }, opt = null;
  if (levelKey === 'var') {
    const vk = sudokuVariantFor(seedKey), V = SDK_VARIANTS[vk];
    level = { ...level, clues: V.clues, variant: vk, vname: V.name, rule: V.rule };
    opt = { diag: vk === 'diag' };
  }
  const sk = String(seedKey), fast = !/^\d{4}-\d{2}-\d{2}/.test(sk) || sk.slice(0, 10) >= SDK_FAST_SINCE;
  const solution = sudokuFill(rng, Boolean(opt && opt.diag), opt && opt.diag && fast ? 4000 : 0);
  if (opt && level.variant === 'killer') opt.cages = sudokuCages(rng, solution);
  if (opt && level.variant === 'even') {
    // 짝수 칸 표시: 짝수가 들어간 칸 중 일부(약 3분의 2)를 회색 동그라미로
    opt.even = new Set(seededShuffle(solution.map((v, i) => (v % 2 ? -1 : i)).filter(i => i >= 0), rng).slice(0, 24));
  }
  const puzzle = solution.slice();
  let clues = 81;
  // 가운데를 기준으로 대칭인 두 칸씩 지움 (보기 좋은 모양) — 풀이가 하나일 때만
  for (const i of seededShuffle([...Array(41).keys()], rng)) {
    if (clues <= level.clues) break;
    const j = 80 - i;
    const a = puzzle[i], b = puzzle[j];
    puzzle[i] = 0; puzzle[j] = 0;
    if (sudokuCount(puzzle, 2, opt) === 1) clues -= i === j ? 1 : 2;
    else { puzzle[i] = a; puzzle[j] = b; }
  }
  return { puzzle, solution, clues, level, opt };
}

/* ---------------------------------------------------------------------
   화면
--------------------------------------------------------------------- */
let sudokuState = { finished: true };

function fmtClock(sec) {
  sec = Math.floor(sec);
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
function sudokuDayLevels(dayData = getDayData()) {
  return (dayData.sudoku && dayData.sudoku.levels) || {};
}
function sudokuInProgress(dayData = getDayData()) {
  return SDK_ORDER.filter(k => (dayData.progress || {})[`sudoku:${k}`]);
}
function saveSudokuProgress() {
  const s = sudokuState;
  if (s.finished) return;
  setProgress(`sudoku:${s.levelKey}`, { values: s.values, notes: s.notes, mistakes: s.mistakes, hints: s.hints, startTime: s.startTime, mistakeLimit: s.mistakeLimit });
}
function updateSudokuTimer() {
  document.getElementById('sudoku-timer').textContent = fmtClock((Date.now() - sudokuState.startTime) / 1000);
}

function initSudokuGame(levelKey) {
  const meta = getActiveMeta();
  const done = sudokuDayLevels();
  if (!levelKey) {
    // 진행 중인 판 → 아직 안 푼 가장 쉬운 판 → 하
    levelKey = sudokuInProgress()[0] || SDK_ORDER.find(k => !done[k]) || 'easy';
  }
  if (sudokuState && sudokuState.timerId) clearInterval(sudokuState.timerId);
  const gen = generateSudoku(meta.seedKey, levelKey);
  const saved = getProgress(`sudoku:${levelKey}`);
  const finishedRes = done[levelKey];
  sudokuState = {
    levelKey, puzzle: gen.puzzle, solution: gen.solution, level: gen.level, opt: gen.opt,
    values: finishedRes ? gen.solution.slice() : saved ? saved.values.slice() : gen.puzzle.slice(),
    notes: saved && !finishedRes ? saved.notes.slice() : new Array(81).fill(0),
    mistakes: finishedRes ? finishedRes.mistakes : saved ? saved.mistakes : 0,
    hints: finishedRes ? finishedRes.hints : saved ? saved.hints : 0,
    startTime: saved ? saved.startTime : Date.now(),
    mistakeLimit: saved && saved.mistakeLimit ? saved.mistakeLimit : SDK_MISTAKE_STEP,
    selected: null, noteMode: false, finished: Boolean(finishedRes), timerId: null
  };
  document.getElementById('sudoku-ep-badge').textContent = meta.episodeStr;
  if (finishedRes) {
    document.getElementById('sudoku-timer').textContent = fmtClock(finishedRes.timeSec);
  } else {
    if (saved) showToast(`${gen.level.short} 단계를 이어서 풀어요`);
    else saveSudokuProgress();
    const firstEmpty = sudokuState.values.findIndex((v, i) => v !== sudokuState.solution[i]);
    sudokuState.selected = firstEmpty >= 0 ? firstEmpty : null;
    updateSudokuTimer();
    sudokuState.timerId = setInterval(updateSudokuTimer, 500);
  }
  renderSudoku();
}

function switchSudokuLevel(levelKey) {
  if (sudokuState.levelKey === levelKey) return;
  Sound.click();
  initSudokuGame(levelKey);
}

function renderSudokuLevels() {
  const done = sudokuDayLevels(), prog = sudokuInProgress();
  document.getElementById('sudoku-levels').innerHTML = SDK_ORDER.map(k => {
    const lv = SDK_LEVELS[k], cur = sudokuState.levelKey === k, r = done[k];
    const vname = k === 'var' ? SDK_VARIANTS[sudokuVariantFor(getActiveMeta().seedKey)].name.replace(' 스도쿠', '') : '';
    const sub = r ? `✅ ${fmtClock(r.timeSec)}` : prog.includes(k) ? '⏸ 진행 중' : k === 'var' ? vname : `빈칸 ${81 - lv.clues}`;
    return `<button onclick="switchSudokuLevel('${k}')" class="tactile ${cur ? 'on' : ''}">
      <div class="text-[0.875rem] font-black ${cur ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}">${lv.short}${k === 'var' ? ' ✨' : ` <span class="text-[0.6875rem] font-bold opacity-75">${lv.label.split(' · ')[1]}</span>`}</div>
      <div class="text-[0.625rem] font-bold ${r ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${sub}</div>
    </button>`;
  }).join('');
}

function renderSudoku() {
  renderSudokuLevels();
  const s = sudokuState, sel = s.selected;
  const vnote = document.getElementById('sudoku-var-note');
  if (vnote) { vnote.classList.toggle('hidden', !s.level.variant); vnote.textContent = s.level.variant ? `✨ ${s.level.vname}: ${s.level.rule}` : ''; }
  const diag = Boolean(s.opt && s.opt.diag), evenSet = s.opt && s.opt.even;
  const onDiag = i => diag && (sdkOnD1(i) || sdkOnD2(i));
  // 킬러: 묶음 테두리(점선)와 합 표시 칸(묶음에서 가장 위·왼쪽)
  const cages = s.opt && s.opt.cages;
  const cageHead = {};
  if (cages) cages.cells.forEach((c, k) => { cageHead[Math.min(...c)] = k; });
  const cageCls = i => {
    const k = cages.of[i], r = Math.floor(i / 9), c = i % 9, same = (y, x) => y >= 0 && y < 9 && x >= 0 && x < 9 && cages.of[y * 9 + x] === k;
    return 'kc' + (same(r - 1, c) ? '' : ' kc-t') + (same(r, c + 1) ? '' : ' kc-r') + (same(r + 1, c) ? '' : ' kc-b') + (same(r, c - 1) ? '' : ' kc-l');
  };
  const selVal = sel !== null ? s.values[sel] : 0;
  const cellHtml = i => {
    const r = Math.floor(i / 9), c = i % 9, v = s.values[i];
    const given = s.puzzle[i] !== 0;
    const wrong = !given && v && v !== s.solution[i];
    const related = sel !== null && (Math.floor(sel / 9) === r || sel % 9 === c || sdkBox(sel) === sdkBox(i) ||
      (diag && ((sdkOnD1(sel) && sdkOnD1(i)) || (sdkOnD2(sel) && sdkOnD2(i)))) || (cages && cages.of[sel] === cages.of[i]));
    const same = selVal && v === selVal;
    const kc = cages ? cageCls(i) : '';
    const cls = ['sdk-cell', i === sel ? 'sel' : wrong ? 'bad' : same ? 'same' : related ? 'rel' : '', onDiag(i) ? 'sdk-diag' : '', evenSet && evenSet.has(i) ? 'sdk-even' : '', kc].join(' ');
    let inner = cages && cageHead[i] !== undefined ? `<span class="kc-sum">${cages.sum[cageHead[i]]}</span>` : '';
    if (v) inner += `<span class="sdk-v${given ? ' given' : wrong ? ' wrong' : ''}">${v}</span>`;
    else if (s.notes[i]) {
      inner += `<span class="sdk-notes">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<i${s.notes[i] & (1 << n) && n === selVal ? ' class="sdk-note-hit"' : ''}>${s.notes[i] & (1 << n) ? n : ''}</i>`).join('')}</span>`;
    }
    return `<button class="${cls}" onclick="selectSudokuCell(${i})" aria-label="${r + 1}행 ${c + 1}열">${inner}</button>`;
  };
  const boxes = [];
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3, bc = (b % 3) * 3, idx = [];
    for (let k = 0; k < 9; k++) idx.push((br + Math.floor(k / 3)) * 9 + bc + (k % 3));
    boxes.push(`<div class="sdk-box">${idx.map(cellHtml).join('')}</div>`);
  }
  const grid = document.getElementById('sudoku-grid');
  grid.innerHTML = boxes.join('');
  grid.classList.toggle('sdk-solved', Boolean(s.finished));

  // 숫자판: 다 채운 숫자는 흐리게
  const counts = new Array(10).fill(0);
  s.values.forEach((v, i) => { if (v && v === s.solution[i]) counts[v]++; });
  const locked = sudokuLocked();
  document.getElementById('sudoku-pad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `
    <button onclick="inputSudoku(${n})" ${counts[n] >= 9 || locked || s.finished ? 'disabled' : ''} class="${counts[n] >= 9 || locked || s.finished ? '' : 'tactile '}sdk-key ${counts[n] >= 9 ? 'sdk-key-done' : locked ? 'opacity-40' : ''}">
      <b>${n}</b><small>${9 - counts[n]}</small>
    </button>`).join('');
  document.getElementById('sudoku-mistakes').textContent = s.finished ? `완성! 실수 ${s.mistakes} · 힌트 ${s.hints}` : `실수 ${s.mistakes}/${s.mistakeLimit} · 힌트 ${s.hints}/${SDK_MAX_HINTS}`;
  const lockBox = document.getElementById('sudoku-lock');
  lockBox.classList.toggle('hidden', !locked || s.finished);
  // 잠기면 숫자판 대신 잠금 안내를 보여 줌(입력도 막혀 있어서) — 작은 폰에서도 한 화면에
  document.getElementById('sudoku-pad').classList.toggle('hidden', Boolean(locked && !s.finished));
  document.getElementById('sudoku-lock-count').textContent = s.mistakes;
  const noteBtn = document.getElementById('sudoku-note-btn');
  document.getElementById('sudoku-note-label').textContent = s.noteMode ? '메모 ON' : '메모';
  noteBtn.classList.toggle('on', s.noteMode);
  const hintBtn = document.getElementById('sudoku-ad-hint-btn');
  const noHint = s.finished || locked || s.hints >= SDK_MAX_HINTS;
  hintBtn.disabled = noHint;
  hintBtn.classList.toggle('opacity-50', noHint);
}

function selectSudokuCell(i) {
  if (sudokuState.finished) return;
  sudokuState.selected = i;
  renderSudoku();
}

function toggleSudokuNotes() {
  if (sudokuState.finished) return;
  Sound.click();
  sudokuState.noteMode = !sudokuState.noteMode;
  renderSudoku();
}

function clearPeerNotes(i, v) {
  const s = sudokuState, r = Math.floor(i / 9), c = i % 9, b = sdkBox(i), diag = s.opt && s.opt.diag, cg = s.opt && s.opt.cages;
  for (let k = 0; k < 81; k++) {
    if (Math.floor(k / 9) === r || k % 9 === c || sdkBox(k) === b || (diag && ((sdkOnD1(i) && sdkOnD1(k)) || (sdkOnD2(i) && sdkOnD2(k)))) || (cg && cg.of[i] === cg.of[k])) s.notes[k] &= ~(1 << v);
  }
}

function sudokuLocked() {
  const s = sudokuState;
  return Boolean(s && !s.finished && s.mistakeLimit && s.mistakes >= s.mistakeLimit);
}
function sudokuDigitDone(n) {
  const s = sudokuState;
  return s.values.filter((v, i) => v === n && v === s.solution[i]).length >= 9;
}
function continueSudokuAfterAd() {
  const s = sudokuState;
  if (!sudokuLocked()) return;
  s.mistakeLimit = s.mistakes + SDK_MISTAKE_STEP;
  saveSudokuProgress();
  renderSudoku();
  showToast(`실수 ${SDK_MISTAKE_STEP}번을 더 할 수 있어요. 힘내세요! 💪`);
}
// 실수 한도에 닿았을 때 광고 없이 고르는 길: 판을 처음 상태로 되돌리고 실수 3번을 더 줌
// (시간과 누적 실수 수는 그대로 이어짐 — 기록이 공정하게 남도록)
function restartSudokuBoard() {
  const s = sudokuState;
  if (!sudokuLocked()) return;
  Sound.click();
  s.values = s.puzzle.slice();
  s.notes = new Array(81).fill(0);
  s.mistakeLimit = s.mistakes + SDK_MISTAKE_STEP;
  s.selected = s.values.findIndex((v, i) => v !== s.solution[i]);
  saveSudokuProgress();
  renderSudoku();
  showToast('처음부터 다시 풀어요. 실수는 3번 더 할 수 있어요');
}
function inputSudoku(n) {
  const s = sudokuState;
  if (s.finished || s.selected === null) return;
  if (sudokuLocked()) { showToast(MONEY.ads ? '실수 한도에 닿았어요. 처음부터 다시 풀거나 광고를 보고 이어서 풀 수 있어요' : '실수 한도에 닿았어요. 처음부터 다시 풀 수 있어요'); return; }
  if (sudokuDigitDone(n)) return;
  const i = s.selected;
  if (s.puzzle[i]) { showToast('처음부터 있던 숫자는 바꿀 수 없어요'); return; }
  if (s.values[i] && s.values[i] === s.solution[i]) return; // 이미 맞힌 칸
  if (s.noteMode) {
    Sound.click();
    s.values[i] = 0;
    s.notes[i] ^= 1 << n;
  } else {
    s.values[i] = n;
    s.notes[i] = 0;
    if (n !== s.solution[i]) {
      s.mistakes += 1;
      Sound.wrong();
      if (sudokuLocked()) showToast(`실수 ${s.mistakes}번이에요. 아래에서 다시 풀 수 있어요`);
    } else {
      Sound.click();
      clearPeerNotes(i, n);
    }
  }
  saveSudokuProgress();
  renderSudoku();
  checkSudokuDone();
}

function eraseSudoku() {
  const s = sudokuState;
  if (s.finished || s.selected === null || sudokuLocked()) return;
  const i = s.selected;
  if (s.puzzle[i] || (s.values[i] && s.values[i] === s.solution[i])) return;
  Sound.click();
  s.values[i] = 0;
  s.notes[i] = 0;
  saveSudokuProgress();
  renderSudoku();
}

function sudokuHintTarget() {
  const s = sudokuState;
  if (s.selected !== null && s.values[s.selected] !== s.solution[s.selected]) return s.selected;
  const k = s.values.findIndex((v, i) => v !== s.solution[i]);
  return k >= 0 ? k : null;
}

function applySudokuHint() {
  const s = sudokuState;
  if (s.finished || s.hints >= SDK_MAX_HINTS) return;
  const i = sudokuHintTarget();
  if (i === null) return;
  s.values[i] = s.solution[i];
  s.notes[i] = 0;
  clearPeerNotes(i, s.solution[i]);
  s.hints += 1;
  s.selected = i;
  saveSudokuProgress();
  renderSudoku();
  showToast(`💡 ${Math.floor(i / 9) + 1}행 ${i % 9 + 1}열을 채웠어요`);
  checkSudokuDone();
}

function checkSudokuDone() {
  const s = sudokuState;
  if (s.finished || !s.values.every((v, i) => v === s.solution[i])) return;
  s.finished = true;
  clearInterval(s.timerId);
  const lvRes = { timeSec: Math.max(1, Math.floor((Date.now() - s.startTime) / 1000)), ms: Date.now() - s.startTime, mistakes: s.mistakes, hints: s.hints };
  recordSudokuLevel(s.levelKey, lvRes);
  renderSudoku();
  setTimeout(() => showSudokuResultModal(s.levelKey), 400);
}

// 첫 판: 오늘 기록(연속 출석·완료 수)에 반영. 두 번째 판부터는 단계 기록만 추가.
function recordSudokuLevel(levelKey, lvRes) {
  const dayData = getDayData(activeDateKey);
  clearProgress(`sudoku:${levelKey}`);
  if (!dayData.sudoku) {
    recordGameCompletion('sudoku', {
      won: true, levels: { [levelKey]: lvRes }, level: SDK_LEVELS[levelKey].label,
      timeSec: lvRes.timeSec, mistakes: lvRes.mistakes, hints: lvRes.hints, usedAd: lvRes.hints > 0
    });
    return;
  }
  if (!dayData.sudoku.levels) dayData.sudoku.levels = {};
  if (dayData.sudoku.levels[levelKey]) return;
  dayData.sudoku.levels[levelKey] = lvRes;
  if (!practice) {
    submitRank(`sudoku:${levelKey}`, lvRes);
    if (lvRes.hints === 0) unlockBadge('no_hint');
    if (levelKey === 'hard') unlockBadge('sudoku_hard');
    addXp(20);
  }
  Sound.correct();
  Confetti.fire(SDK_ORDER.every(k => dayData.sudoku.levels[k]) ? 110 : 55);
  saveState();
  renderHub();
}

function sudokuShareLine(r) {
  const L = (r && r.levels) || {};
  const cleared = SDK_ORDER.filter(k => L[k]);
  return `${SDK_ORDER.map(k => (L[k] ? '🟩' : '⬜')).join('')} ${cleared.map(k => `${SDK_LEVELS[k].short} ${fmtClock(L[k].timeSec)}`).join(' · ')}`;
}

function showSudokuResultModal(levelKey) {
  const meta = getActiveMeta();
  const L = sudokuDayLevels(getDayData(activeDateKey)), res = L[levelKey];
  const left = SDK_ORDER.filter(k => !L[k]).map(k => SDK_LEVELS[k].short);
  const grade = res.mistakes === 0 && res.hints === 0 ? '완벽한 풀이 🏅' : res.mistakes + res.hints <= 2 ? '깔끔한 풀이' : '완주 성공';
  openResultModal({
    icon: left.length ? '🧮' : '👑',
    title: `스도쿠 ${levelKey === 'var' ? SDK_VARIANTS[sudokuVariantFor(meta.seedKey)].name : SDK_LEVELS[levelKey].short} 완성! ${fmtClock(res.timeSec)}`,
    subtitle: `${SDK_LEVELS[levelKey].label} · 실수 ${res.mistakes} · 힌트 ${res.hints} · ${grade}` +
      (left.length ? ` · 남은 단계: ${left.join('·')} (허브에서 스도쿠를 다시 누르면 이어서 도전)` : ' · 4판 모두 완주!'),
    shareText: `🧮 퍼즐 도장깨기 스도쿠 ${meta.episodeStr}\n${sudokuShareLine(getDayData(activeDateKey).sudoku)}\n🏆 ${grade}\n\n오늘 스도쿠 상 단계, 몇 분 만에 풀 수 있어? ⏱${SHARE_TAIL}`
  });
}

// 키보드(PC): 숫자, 지우기, 방향키, N=메모
document.addEventListener('keydown', e => {
  const scr = document.getElementById('screen-sudoku');
  if (!scr || scr.classList.contains('hidden') || sudokuState.finished) return;
  if (/^[1-9]$/.test(e.key)) { inputSudoku(Number(e.key)); e.preventDefault(); }
  else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { eraseSudoku(); e.preventDefault(); }
  else if (e.key === 'n' || e.key === 'N') toggleSudokuNotes();
  else if (e.key.startsWith('Arrow') && sudokuState.selected !== null) {
    const i = sudokuState.selected, r = Math.floor(i / 9), c = i % 9;
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    selectSudokuCell(((r + d[0] + 9) % 9) * 9 + ((c + d[1] + 9) % 9));
    e.preventDefault();
  }
});
