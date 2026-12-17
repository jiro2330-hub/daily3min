/* =========================================================================
   데일리 챌린지 — 🌀 미로 (보너스 퍼즐 · 매일 13종 기록과 별개)
   하루 3판(작은 9×9 · 중간 13×13 · 큰 17×17), 날짜 시드로 생성한 '길이 하나뿐인' 미로.
   손가락으로 길을 따라 끌거나 조이스틱·키보드 화살표로 이동. 왼쪽 위 → 오른쪽 아래 출구.
========================================================================= */
const MAZE_SIZES = {
  s: { n: 9, label: '9×9', short: '작은 미로', xp: 10 },
  m: { n: 13, label: '13×13', short: '중간 미로', xp: 15 },
  l: { n: 17, label: '17×17', short: '큰 미로', xp: 25 }
};
const MAZE_ORDER = ['s', 'm', 'l'];

// 미로 만들기(되돌아가기 방식): 갈래가 길고 굽은 '완전 미로' — 두 칸 사이 길은 항상 하나
function generateMaze(seedKey, sizeKey) {
  const n = MAZE_SIZES[sizeKey].n, rng = rngFor('maze', seedKey, sizeKey);
  const right = Array.from({ length: n }, () => new Array(n).fill(true)); // (x,y)와 (x+1,y) 사이 벽
  const down = Array.from({ length: n }, () => new Array(n).fill(true)); // (x,y)와 (x,y+1) 사이 벽
  const seen = Array.from({ length: n }, () => new Array(n).fill(false));
  const stack = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen[b][a]);
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[Math.floor(rng() * nb.length)];
    if (a > x) right[y][x] = false; else if (a < x) right[y][a] = false; else if (b > y) down[y][x] = false; else down[b][x] = false;
    seen[b][a] = true;
    stack.push([a, b]);
  }
  return { n, right, down, sizeKey };
}
const mazeOpen = (M, x, y, a, b) => {
  if (a < 0 || b < 0 || a >= M.n || b >= M.n || Math.abs(a - x) + Math.abs(b - y) !== 1) return false;
  if (a > x) return !M.right[y][x];
  if (a < x) return !M.right[y][a];
  if (b > y) return !M.down[y][x];
  return !M.down[b][x];
};
// 출발→출구 최단 길이(정답 길이)
function mazeSolutionLength(M) {
  const dist = Array.from({ length: M.n }, () => new Array(M.n).fill(-1)), q = [[0, 0]];
  dist[0][0] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (mazeOpen(M, x, y, a, b) && dist[b][a] < 0) { dist[b][a] = dist[y][x] + 1; q.push([a, b]); }
  }
  return dist[M.n - 1][M.n - 1];
}

let mazeState = { finished: true };
function mazeDayData() {
  if (typeof practice !== 'undefined' && practice) return (practice.box.maze = practice.box.maze || {});
  appState.maze = appState.maze || {};
  return (appState.maze[activeDateKey] = appState.maze[activeDateKey] || {});
}
function openMaze(sizeKey) {
  Sound.click();
  currentGameKey = 'maze';
  withHelp('maze', () => { initMaze(sizeKey); switchScreen('screen-maze'); });
}
function initMaze(sizeKey) {
  const done = mazeDayData();
  if (!sizeKey) sizeKey = MAZE_ORDER.find(k => !done[k]) || 's';
  if (mazeState.timerId) clearInterval(mazeState.timerId);
  const meta = getActiveMeta(), M = generateMaze(meta.seedKey, sizeKey), fin = done[sizeKey];
  mazeState = { sizeKey, M, path: [[0, 0]], moves: 0, startTime: Date.now(), finished: Boolean(fin), timerId: null, drag: false };
  document.getElementById('maze-ep').textContent = meta.episodeStr;
  if (fin) document.getElementById('maze-timer').textContent = fmtClock(fin.timeSec);
  else { updateMazeTimer(); mazeState.timerId = setInterval(updateMazeTimer, 500); }
  renderMazeTabs();
  drawMaze();
}
function updateMazeTimer() { document.getElementById('maze-timer').textContent = fmtClock((Date.now() - mazeState.startTime) / 1000); }
function switchMazeSize(k) { if (mazeState.sizeKey !== k) { Sound.click(); initMaze(k); } }
function renderMazeTabs() {
  const done = mazeDayData();
  document.getElementById('maze-sizes').innerHTML = MAZE_ORDER.map(k => {
    const r = done[k], cur = k === mazeState.sizeKey;
    return `<button onclick="switchMazeSize('${k}')" class="tactile ${cur ? 'on' : ''}"><div class="text-[0.875rem] font-black ${cur ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}">${MAZE_SIZES[k].label}</div><div class="text-[0.625rem] font-bold ${r ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${r ? `✅ ${fmtClock(r.timeSec)}` : MAZE_SIZES[k].short}</div></button>`;
  }).join('');
}
function mazeGeom() {
  const cv = document.getElementById('maze-canvas'), n = mazeState.M.n;
  const W = Math.min((window.innerWidth || 390) - 32, 420);
  const cell = Math.floor((W - 8) / n);
  return { cv, n, cell, pad: 4, size: cell * n + 8 };
}
function drawMaze() {
  const { cv, n, cell, pad, size } = mazeGeom(), M = mazeState.M;
  const dpr = Math.min(3, window.devicePixelRatio || 1), dark = document.documentElement.classList.contains('dark');
  cv.width = size * dpr; cv.height = size * dpr;
  cv.style.width = `${size}px`; cv.style.height = `${size}px`;
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, size);
  g.fillStyle = dark ? '#0f172a' : '#ffffff';
  g.fillRect(0, 0, size, size);
  // 출구
  g.fillStyle = mazeState.finished ? '#10b981' : '#fde68a';
  g.fillRect(pad + (n - 1) * cell + 2, pad + (n - 1) * cell + 2, cell - 4, cell - 4);
  g.font = `${Math.floor(cell * 0.6)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('🏁', pad + (n - 0.5) * cell, pad + (n - 0.5) * cell + 1);
  // 지나온 길
  const P = mazeState.path, cx = i => pad + (P[i][0] + 0.5) * cell, cy = i => pad + (P[i][1] + 0.5) * cell;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = mazeState.finished ? '#10b981' : '#8b5cf6';
  g.globalAlpha = 0.55;
  g.lineWidth = Math.max(4, cell * 0.42);
  g.beginPath(); P.forEach((_, i) => (i ? g.lineTo(cx(i), cy(i)) : g.moveTo(cx(i), cy(i)))); g.stroke();
  g.globalAlpha = 1;
  // 벽
  g.strokeStyle = dark ? '#cbd5e1' : '#1e293b';
  g.lineWidth = Math.max(2, cell * 0.12);
  g.lineCap = 'square';
  g.beginPath();
  g.rect(pad, pad, n * cell, n * cell);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x < n - 1 && M.right[y][x]) { g.moveTo(pad + (x + 1) * cell, pad + y * cell); g.lineTo(pad + (x + 1) * cell, pad + (y + 1) * cell); }
    if (y < n - 1 && M.down[y][x]) { g.moveTo(pad + x * cell, pad + (y + 1) * cell); g.lineTo(pad + (x + 1) * cell, pad + (y + 1) * cell); }
  }
  g.stroke();
  // 입구 표시 지우기(왼쪽 위 바깥 벽 열기) · 출구 열기
  g.strokeStyle = dark ? '#0f172a' : '#ffffff';
  g.beginPath(); g.moveTo(pad, pad + 2); g.lineTo(pad, pad + cell - 2); g.moveTo(pad + n * cell, pad + (n - 1) * cell + 2); g.lineTo(pad + n * cell, pad + n * cell - 2); g.stroke();
  // 현재 위치
  const h = P.length - 1;
  g.fillStyle = mazeState.finished ? '#10b981' : '#6366f1';
  g.beginPath(); g.arc(cx(h), cy(h), Math.max(4, cell * 0.32), 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  document.getElementById('maze-status').textContent = mazeState.finished ? '탈출 성공!' : `이동 ${mazeState.moves}칸`;
}
// 한 칸 이동(되돌아가기 포함). 성공하면 true
function mazeStep(a, b) {
  const s = mazeState;
  if (s.finished) return false;
  const P = s.path, [x, y] = P[P.length - 1];
  if (!mazeOpen(s.M, x, y, a, b)) return false;
  if (P.length > 1 && P[P.length - 2][0] === a && P[P.length - 2][1] === b) P.pop();
  else {
    const at = P.findIndex(([px, py]) => px === a && py === b);
    if (at >= 0) P.length = at + 1; else P.push([a, b]);
  }
  s.moves++;
  return true;
}
function mazeMoveDir(dx, dy) {
  const P = mazeState.path, [x, y] = P[P.length - 1];
  if (mazeStep(x + dx, y + dy)) { drawMaze(); checkMazeDone(); }
}
// 손가락이 있는 칸 쪽으로, 같은 줄이면 벽에 막힐 때까지 미끄러지듯 이동
function mazeTowards(tx, ty) {
  let moved = false;
  for (let guard = 0; guard < 40; guard++) {
    const P = mazeState.path, [x, y] = P[P.length - 1];
    if (x === tx && y === ty) break;
    let ok = false;
    if (y === ty || x === tx) ok = mazeStep(x + Math.sign(tx - x), y + Math.sign(ty - y));
    else if (Math.abs(tx - x) + Math.abs(ty - y) === 2) ok = mazeStep(x + Math.sign(tx - x), y) || mazeStep(x, y + Math.sign(ty - y));
    if (!ok) break;
    moved = true;
  }
  if (moved) { drawMaze(); checkMazeDone(); }
}
function mazeCellOf(e) {
  const { cv, cell, pad, n } = mazeGeom(), r = cv.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left - pad) / cell), y = Math.floor((e.clientY - r.top - pad) / cell);
  return x >= 0 && y >= 0 && x < n && y < n ? [x, y] : null;
}
function checkMazeDone() {
  const s = mazeState, P = s.path, [x, y] = P[P.length - 1];
  if (s.finished || x !== s.M.n - 1 || y !== s.M.n - 1) return;
  s.finished = true;
  clearInterval(s.timerId);
  const res = { timeSec: Math.max(1, Math.floor((Date.now() - s.startTime) / 1000)), ms: Date.now() - s.startTime, moves: s.moves, best: mazeSolutionLength(s.M) };
  const done = mazeDayData();
  if (!done[s.sizeKey]) {
    done[s.sizeKey] = res;
    if (typeof practice !== 'undefined' && practice) { appState.practiceCount = (appState.practiceCount || 0) + 1; addXp(5); }
    else {
      addXp(MAZE_SIZES[s.sizeKey].xp);
      if (activeDateKey === REAL_TODAY_KEY) Ranking.submit(REAL_TODAY_KEY, `maze:${s.sizeKey}`, { ms: Math.round(res.ms), at: Date.now() });
      if (MAZE_ORDER.every(k => done[k])) unlockBadge('maze_all');
    }
    saveState();
  }
  Sound.correct();
  Confetti.fire(s.sizeKey === 'l' ? 100 : 60);
  drawMaze();
  renderMazeTabs();
  const meta = getActiveMeta(), Z = MAZE_SIZES[s.sizeKey];
  setTimeout(() => openResultModal({
    icon: '🌀',
    title: `미로 ${Z.label} 탈출! ${fmtClock(res.timeSec)}`,
    subtitle: `최단 길 ${res.best}칸`,
    shareText: `🌀 데일리 챌린지 미로 ${meta.episodeStr}\n${Z.label} ${fmtClock(res.timeSec)} 탈출!\n\n너는 몇 초 만에 빠져나올까? 🏃\n👉 ${GAME_URL}`
  }), 600);
}
// 조이스틱: 손잡이를 민 방향으로 한 칸 이동, 계속 밀고 있으면 일정 간격으로 계속 이동
function setupMazeJoystick() {
  const joy = document.getElementById('maze-joy');
  if (!joy) return;
  const knob = joy.querySelector('.joy-knob');
  const arrows = { '0,-1': joy.querySelector('.up'), '0,1': joy.querySelector('.down'), '-1,0': joy.querySelector('.left'), '1,0': joy.querySelector('.right') };
  let pid = null, dir = null, timer = 0;
  const stopRepeat = () => { clearTimeout(timer); timer = 0; };
  const setDir = d => {
    const k = d ? d.join(',') : null, cur = dir ? dir.join(',') : null;
    if (k === cur) return;
    stopRepeat();
    Object.entries(arrows).forEach(([key, el]) => el.classList.toggle('on', key === k));
    dir = d;
    if (!d) return;
    const go = first => {
      if (!dir || mazeState.finished) return;
      mazeMoveDir(dir[0], dir[1]);
      timer = setTimeout(() => go(false), first ? 280 : 150);
    };
    go(true);
  };
  const move = e => {
    const r = joy.getBoundingClientRect(), max = r.width * 0.3;
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (len < max * 0.45) setDir(null);
    else if (Math.abs(dx) > Math.abs(dy)) setDir([Math.sign(dx), 0]);
    else setDir([0, Math.sign(dy)]);
  };
  const end = e => {
    if (e.pointerId !== pid) return;
    pid = null; joy.classList.remove('active'); knob.style.transform = ''; setDir(null);
  };
  joy.addEventListener('pointerdown', e => {
    if (mazeState.finished || pid !== null) return;
    e.preventDefault(); pid = e.pointerId; joy.classList.add('active');
    try { joy.setPointerCapture(pid); } catch (_) {}
    move(e);
  });
  joy.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
  joy.addEventListener('pointerup', end);
  joy.addEventListener('pointercancel', end);
  joy.addEventListener('lostpointercapture', end);
}

document.addEventListener('DOMContentLoaded', () => {
  setupMazeJoystick();
  const cv = document.getElementById('maze-canvas');
  if (!cv) return;
  cv.addEventListener('pointerdown', e => { if (mazeState.finished) return; e.preventDefault(); mazeState.drag = true; const c = mazeCellOf(e); if (c) mazeTowards(c[0], c[1]); });
  window.addEventListener('pointermove', e => { if (!mazeState.drag) return; const c = mazeCellOf(e); if (c) mazeTowards(c[0], c[1]); });
  window.addEventListener('pointerup', () => { mazeState.drag = false; });
  window.addEventListener('pointercancel', () => { mazeState.drag = false; });
  window.addEventListener('keydown', e => {
    if (document.getElementById('screen-maze').classList.contains('hidden')) return;
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d) { e.preventDefault(); mazeMoveDir(d[0], d[1]); }
  });
  window.addEventListener('resize', () => { if (!document.getElementById('screen-maze').classList.contains('hidden')) drawMaze(); });
});
