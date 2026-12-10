/* =========================================================================
   데일리 챌린지 — 🖼️ 노노그램 (보너스 퍼즐 · 매일 13종 기록과 별개)
   줄마다 적힌 숫자만큼 연속으로 칸을 칠해 숨은 그림을 완성.
   하루 3판(5×5·8×8·10×10), 날짜 시드로 생성하고 '줄 단위 논리만으로 끝까지 풀리는' 판만 출제
   (= 답이 하나뿐이고 찍지 않아도 풀림).
========================================================================= */
const NONO_SIZES = {
  s: { n: 5, label: '5×5', short: '작은 판', xp: 10 },
  m: { n: 8, label: '8×8', short: '중간 판', xp: 20 },
  l: { n: 10, label: '10×10', short: '큰 판', xp: 30 }
};
const NONO_ORDER = ['s', 'm', 'l'];
const NONO_MAX_HINTS = 3;

function nonoClues(line) {
  const out = [];
  let run = 0;
  line.forEach(v => { if (v === 1) run++; else if (run) { out.push(run); run = 0; } });
  if (run) out.push(run);
  return out.length ? out : [0];
}
// 한 줄 풀기: cells 0=모름 1=칠함 2=빈칸 → 가능한 모든 배치의 공통 부분. 모순이면 null
function nonoLineSolve(cells, clues) {
  const n = cells.length, runs = clues[0] === 0 ? [] : clues;
  const canFill = new Array(n).fill(false), canEmpty = new Array(n).fill(false);
  let found = false;
  const cur = new Array(n).fill(2);
  const place = (ri, start) => {
    if (ri === runs.length) {
      for (let i = start; i < n; i++) if (cells[i] === 1) return;
      found = true;
      for (let i = 0; i < n; i++) { if (cur[i] === 1) canFill[i] = true; else canEmpty[i] = true; }
      return;
    }
    const len = runs[ri], restMin = runs.slice(ri + 1).reduce((a, b) => a + b + 1, 0);
    for (let s = start; s + len + restMin <= n; s++) {
      if (cells[s - 1] === 1 && s - 1 >= start) break; // 앞에 칠한 칸을 건너뛸 수 없음
      let ok = true;
      for (let i = s; i < s + len; i++) if (cells[i] === 2) { ok = false; break; }
      if (ok && s + len < n && cells[s + len] === 1) ok = false;
      if (ok) {
        for (let i = s; i < s + len; i++) cur[i] = 1;
        place(ri + 1, s + len + 1);
        for (let i = s; i < s + len; i++) cur[i] = 2;
      }
      if (cells[s] === 1) break; // 이 칸을 첫 칸으로 쓰지 않으면 덮을 방법이 없음
    }
  };
  place(0, 0);
  if (!found) return null;
  return cells.map((v, i) => (canFill[i] && !canEmpty[i] ? 1 : !canFill[i] && canEmpty[i] ? 2 : v));
}
// 줄 단위 논리로 끝까지 풀리면 판, 아니면 null
function nonoSolve(rows, cols) {
  const R = rows.length, C = cols.length, g = Array.from({ length: R }, () => new Array(C).fill(0));
  let changed = true, guard = 0;
  while (changed && guard++ < 200) {
    changed = false;
    for (let r = 0; r < R; r++) {
      const next = nonoLineSolve(g[r], rows[r]);
      if (!next) return null;
      next.forEach((v, c) => { if (v !== g[r][c]) { g[r][c] = v; changed = true; } });
    }
    for (let c = 0; c < C; c++) {
      const next = nonoLineSolve(g.map(row => row[c]), cols[c]);
      if (!next) return null;
      next.forEach((v, r) => { if (v !== g[r][c]) { g[r][c] = v; changed = true; } });
    }
  }
  return g.every(row => row.every(v => v)) ? g : null;
}
function generateNonogram(seedKey, sizeKey) {
  const n = NONO_SIZES[sizeKey].n, rng = rngFor('nonogram', seedKey, sizeKey);
  for (let t = 0; t < 2000; t++) {
    const dens = 0.5 + rng() * 0.14;
    // 좌우 대칭 그림을 반쯤 섞어 '그림' 느낌이 나게
    const sym = rng() < 0.5;
    const grid = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (sym && c >= Math.ceil(n / 2)) grid[r][c] = grid[r][n - 1 - c];
      else grid[r][c] = rng() < dens ? 1 : 0;
    }
    if (grid.some(row => row.every(v => !v)) || grid[0].map((_, c) => grid.every(row => !row[c])).some(Boolean)) continue;
    const rows = grid.map(nonoClues), cols = grid[0].map((_, c) => nonoClues(grid.map(row => row[c])));
    const solved = nonoSolve(rows, cols);
    if (!solved) continue;
    if (!solved.every((row, r) => row.every((v, c) => (v === 1) === (grid[r][c] === 1)))) continue;
    return { n, grid, rows, cols, sizeKey };
  }
  throw new Error('nonogram: 생성 실패');
}

/* ---------------------------------------------------------------------
   화면
--------------------------------------------------------------------- */
let nonoState = { finished: true };
function nonoDayData() {
  if (typeof practice !== 'undefined' && practice) return (practice.box.nono = practice.box.nono || {});
  appState.nonogram = appState.nonogram || {};
  return (appState.nonogram[activeDateKey] = appState.nonogram[activeDateKey] || {});
}
function saveNonoProgress() {
  const s = nonoState;
  if (s.finished) return;
  setProgress(`nono:${s.sizeKey}`, { cells: s.cells, mistakes: s.mistakes, hints: s.hints, startTime: s.startTime });
}
function openNonogram(sizeKey) {
  Sound.click();
  currentGameKey = 'nonogram';
  withHelp('nonogram', () => { initNonogram(sizeKey); switchScreen('screen-nono'); });
}
function initNonogram(sizeKey) {
  const done = nonoDayData();
  if (!sizeKey) sizeKey = NONO_ORDER.find(k => getProgress(`nono:${k}`)) || NONO_ORDER.find(k => !done[k]) || 's';
  if (nonoState.timerId) clearInterval(nonoState.timerId);
  const meta = getActiveMeta(), P = generateNonogram(meta.seedKey, sizeKey), saved = getProgress(`nono:${sizeKey}`), fin = done[sizeKey];
  nonoState = {
    sizeKey, P, n: P.n,
    cells: fin ? P.grid.map(row => row.map(v => (v ? 1 : 2))) : saved ? saved.cells.map(r => r.slice()) : Array.from({ length: P.n }, () => new Array(P.n).fill(0)),
    mistakes: fin ? fin.mistakes : saved ? saved.mistakes : 0,
    hints: fin ? fin.hints : saved ? saved.hints : 0,
    startTime: saved ? saved.startTime : Date.now(),
    mode: 'fill', finished: Boolean(fin), timerId: null, drag: null
  };
  document.getElementById('nono-ep').textContent = meta.episodeStr;
  if (fin) document.getElementById('nono-timer').textContent = fmtClock(fin.timeSec);
  else {
    if (!saved) saveNonoProgress();
    updateNonoTimer();
    nonoState.timerId = setInterval(updateNonoTimer, 500);
  }
  renderNonogram();
}
function updateNonoTimer() { document.getElementById('nono-timer').textContent = fmtClock((Date.now() - nonoState.startTime) / 1000); }
function switchNonoSize(k) { if (nonoState.sizeKey !== k) { Sound.click(); initNonogram(k); } }
function setNonoMode(m) { nonoState.mode = m; Sound.click(); renderNonogram(); }

function renderNonogram() {
  const s = nonoState, { n, P } = s, done = nonoDayData();
  document.getElementById('nono-sizes').innerHTML = NONO_ORDER.map(k => {
    const r = done[k], cur = k === s.sizeKey, prog = getProgress(`nono:${k}`);
    return `<button onclick="switchNonoSize('${k}')" class="tactile ${cur ? 'on' : ''}"><div class="text-[0.875rem] font-black ${cur ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}">${NONO_SIZES[k].label}</div><div class="text-[0.625rem] font-bold ${r ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${r ? `✅ ${fmtClock(r.timeSec)}` : prog ? '⏸ 진행 중' : NONO_SIZES[k].short}</div></button>`;
  }).join('');
  // 줄이 다 맞으면 숫자를 흐리게
  const lineDone = (arr, sol) => arr.every((v, i) => (sol[i] === 1) === (v === 1));
  const rowDone = P.grid.map((row, r) => lineDone(s.cells[r], row));
  const colDone = P.grid[0].map((_, c) => lineDone(s.cells.map(row => row[c]), P.grid.map(row => row[c])));
  const maxRow = Math.max(...P.rows.map(x => x.length)), maxCol = Math.max(...P.cols.map(x => x.length));
  const W = Math.min(window.innerWidth || 390, 430) - 32;
  const clueW = Math.max(26, maxRow * (n > 8 ? 13 : 15) + 6);
  const cell = Math.floor((W - clueW) / n);
  const fs = Math.max(10, Math.min(14, cell * 0.45));
  let html = `<div style="display:grid;grid-template-columns:${clueW}px repeat(${n}, ${cell}px);">`;
  html += `<div></div>`;
  P.cols.forEach((cl, c) => {
    html += `<div class="nono-cclue ${colDone[c] ? 'done' : ''} ${c % 5 === 4 && c < n - 1 ? 'b5' : ''}" style="font-size:${fs}px;min-height:${maxCol * (fs + 3) + 6}px">${cl.map(v => `<span>${v}</span>`).join('')}</div>`;
  });
  P.rows.forEach((cl, r) => {
    html += `<div class="nono-rclue ${rowDone[r] ? 'done' : ''} ${r % 5 === 4 && r < n - 1 ? 'b5' : ''}" style="font-size:${fs}px;height:${cell}px">${cl.map(v => `<span>${v}</span>`).join('')}</div>`;
    for (let c = 0; c < n; c++) {
      const v = s.cells[r][c], wrong = v === 3;
      html += `<div class="nono-cell ${v === 1 ? 'fill' : v === 2 || wrong ? 'x' : ''} ${wrong ? 'wrong' : ''} ${c % 5 === 4 && c < n - 1 ? 'br5' : ''} ${r % 5 === 4 && r < n - 1 ? 'bb5' : ''}" data-r="${r}" data-c="${c}" style="width:${cell}px;height:${cell}px"></div>`;
    }
  });
  html += '</div>';
  const board = document.getElementById('nono-board');
  board.innerHTML = html;
  board.classList.toggle('nono-solved', s.finished);
  document.getElementById('nono-mode-fill').classList.toggle('on', s.mode === 'fill');
  document.getElementById('nono-mode-x').classList.toggle('on', s.mode === 'x');
  document.getElementById('nono-status').textContent = s.finished ? `완성! 실수 ${s.mistakes} · 힌트 ${s.hints}` : `실수 ${s.mistakes} · 힌트 ${s.hints}/${NONO_MAX_HINTS}`;
  const hb = document.getElementById('nono-hint-btn');
  hb.disabled = s.finished || s.hints >= NONO_MAX_HINTS;
  hb.classList.toggle('opacity-50', hb.disabled);
}
// 칸 하나에 지금 모드 적용. 틀리면 실수 + 정답 상태로 고정
function nonoApply(r, c, action) {
  const s = nonoState;
  if (s.finished) return false;
  const v = s.cells[r][c], sol = s.P.grid[r][c];
  if (v === 1 || v === 3) return false; // 이미 확정된 칸
  if (action === 'clear') { if (v === 2) { s.cells[r][c] = 0; return true; } return false; }
  if (action === 'x') {
    if (v === 2) return false;
    if (sol === 1) { s.mistakes++; s.cells[r][c] = 1; Sound.wrong(); return true; }
    s.cells[r][c] = 2; return true;
  }
  // fill
  if (v === 2) return false;
  if (sol === 0) { s.mistakes++; s.cells[r][c] = 3; Sound.wrong(); return true; }
  s.cells[r][c] = 1; return true;
}
function nonoCellFromEvent(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY);
  if (!el || !el.classList || !el.classList.contains('nono-cell')) return null;
  return [Number(el.dataset.r), Number(el.dataset.c)];
}
function nonoPointerDown(e) {
  const rc = nonoCellFromEvent(e);
  if (!rc || nonoState.finished) return;
  e.preventDefault();
  const [r, c] = rc, v = nonoState.cells[r][c];
  // X 모드에서 X 칸을 누르면 지우기로 끌기
  const action = nonoState.mode === 'x' && v === 2 ? 'clear' : nonoState.mode;
  nonoState.drag = { action, seen: new Set() };
  nonoDragTo(r, c);
}
function nonoDragTo(r, c) {
  const d = nonoState.drag;
  if (!d || d.seen.has(`${r},${c}`)) return;
  d.seen.add(`${r},${c}`);
  if (nonoApply(r, c, d.action)) {
    if (d.action === 'fill') Sound.click();
    saveNonoProgress();
    renderNonogram();
    checkNonoDone();
  }
}
function nonoPointerMove(e) {
  if (!nonoState.drag) return;
  const rc = nonoCellFromEvent(e);
  if (rc) nonoDragTo(rc[0], rc[1]);
}
function nonoPointerUp() { nonoState.drag = null; }
function nonoHint() {
  const s = nonoState;
  if (s.finished || s.hints >= NONO_MAX_HINTS) return;
  // 아직 안 칠한 칸이 가장 많이 남은 줄의 한 칸을 칠해 줌
  const cand = [];
  s.P.grid.forEach((row, r) => row.forEach((v, c) => { if (v === 1 && s.cells[r][c] !== 1) cand.push([r, c]); }));
  if (!cand.length) return;
  const [r, c] = cand[Math.floor(Math.random() * cand.length)];
  s.cells[r][c] = 1;
  s.hints++;
  saveNonoProgress();
  renderNonogram();
  showToast(`💡 ${r + 1}행 ${c + 1}열을 칠했어요`);
  checkNonoDone();
}
function checkNonoDone() {
  const s = nonoState;
  if (s.finished || !s.P.grid.every((row, r) => row.every((v, c) => v !== 1 || s.cells[r][c] === 1))) return;
  s.finished = true;
  clearInterval(s.timerId);
  s.cells = s.cells.map((row, r) => row.map((v, c) => (s.P.grid[r][c] ? 1 : v === 3 ? 3 : 2)));
  const res = { timeSec: Math.max(1, Math.floor((Date.now() - s.startTime) / 1000)), ms: Date.now() - s.startTime, mistakes: s.mistakes, hints: s.hints };
  const done = nonoDayData();
  clearProgress(`nono:${s.sizeKey}`);
  if (!done[s.sizeKey]) {
    done[s.sizeKey] = res;
    if (typeof practice !== 'undefined' && practice) { appState.practiceCount = (appState.practiceCount || 0) + 1; addXp(5); }
    else {
      addXp(NONO_SIZES[s.sizeKey].xp);
      if (activeDateKey === REAL_TODAY_KEY && res.mistakes === 0 && res.hints === 0) Ranking.submit(REAL_TODAY_KEY, `nono:${s.sizeKey}`, { ms: Math.round(res.ms), at: Date.now() });
      if (NONO_ORDER.every(k => done[k])) unlockBadge('nono_all');
    }
    saveState();
  }
  Sound.correct();
  Confetti.fire(s.sizeKey === 'l' ? 100 : 60);
  renderNonogram();
  setTimeout(() => showNonoResult(s.sizeKey, res), 700);
}
function showNonoResult(k, res) {
  const meta = getActiveMeta(), Z = NONO_SIZES[k];
  const perfect = res.mistakes === 0 && res.hints === 0;
  openResultModal({
    icon: '🖼️',
    title: `노노그램 ${Z.label} 완성! ${fmtClock(res.timeSec)}`,
    subtitle: `실수 ${res.mistakes} · 힌트 ${res.hints}${perfect ? ' · 완벽한 풀이 🏅' : ''}`,
    shareText: `🖼️ 데일리 챌린지 노노그램 ${meta.episodeStr}\n${Z.label} ${fmtClock(res.timeSec)}${perfect ? ' · 실수 0' : ''}\n\n숨은 그림, 너는 몇 분 만에 찾을까? 🎨\n👉 ${GAME_URL}`
  });
}
// 끌어서 칠하기 (손가락·펜·마우스)
document.addEventListener('DOMContentLoaded', () => {
  const board = document.getElementById('nono-board');
  if (!board) return;
  board.addEventListener('pointerdown', nonoPointerDown);
  window.addEventListener('pointermove', nonoPointerMove);
  window.addEventListener('pointerup', nonoPointerUp);
  window.addEventListener('pointercancel', nonoPointerUp);
});
