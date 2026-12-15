/* =========================================================================
   데일리 챌린지 — 🧠 기억력 매트릭스 (보너스 퍼즐 · 매일 13종 기록과 별개)
   잠깐 켜진 칸들의 위치를 외워서 똑같이 누르기. 12라운드, 갈수록 판이 커지고 칸이 많아짐.
   목숨 3개(틀리면 하나 잃고 같은 라운드를 새 무늬로 다시). 하루 한 번 기록, 연습은 무제한.
========================================================================= */
const MEM_ROUNDS = [[3, 3], [3, 4], [4, 4], [4, 5], [4, 6], [5, 6], [5, 7], [5, 8], [6, 8], [6, 9], [6, 10], [6, 11]];
const MEM_LIVES = 3;

let memState = { finished: true };
function memDayData() {
  if (typeof practice !== 'undefined' && practice) return practice.box;
  appState.memory = appState.memory || {};
  return appState.memory;
}
function openMemory() {
  Sound.click();
  currentGameKey = 'memory';
  withHelp('memory', () => { initMemory(); switchScreen('screen-mem'); });
}
function initMemory() {
  const meta = getActiveMeta(), store = memDayData(), fin = (typeof practice !== 'undefined' && practice) ? store.mem : store[activeDateKey];
  clearTimeout(memState.timer);
  memState = { seed: meta.seedKey, round: 0, lives: MEM_LIVES, attempt: 0, phase: 'ready', cells: [], picked: new Set(), wrong: null, startTime: Date.now(), finished: Boolean(fin), timer: null, result: fin || null };
  document.getElementById('mem-ep').textContent = meta.episodeStr;
  renderMemory();
}
function memPattern() {
  const s = memState, [n, k] = MEM_ROUNDS[s.round], rng = rngFor('memory', s.seed, s.round, s.attempt);
  return { n, cells: seededShuffle([...Array(n * n).keys()], rng).slice(0, k) };
}
function startMemRound() {
  const s = memState;
  if (s.finished) return;
  const P = memPattern();
  s.n = P.n; s.cells = P.cells; s.picked = new Set(); s.wrong = null; s.phase = 'show';
  renderMemory();
  Sound.click();
  // 보여 주는 시간: 1.2초 + 칸 하나당 0.15초
  s.timer = setTimeout(() => { s.phase = 'input'; renderMemory(); }, 1200 + P.cells.length * 150);
}
function memTap(i) {
  const s = memState;
  if (s.phase !== 'input' || s.picked.has(i)) return;
  if (s.cells.includes(i)) {
    s.picked.add(i);
    Sound.click();
    if (s.picked.size === s.cells.length) {
      s.phase = 'ok';
      renderMemory();
      Sound.correct();
      s.timer = setTimeout(() => {
        s.round++; s.attempt = 0;
        if (s.round >= MEM_ROUNDS.length) finishMemory(); else startMemRound();
      }, 700);
      return;
    }
  } else {
    s.wrong = i; s.lives--; s.phase = 'miss';
    Sound.wrong();
    renderMemory();
    s.timer = setTimeout(() => {
      if (s.lives <= 0) finishMemory();
      else { s.attempt++; startMemRound(); }
    }, 1400);
    return;
  }
  renderMemory();
}
function finishMemory() {
  const s = memState;
  s.finished = true; s.phase = 'done';
  const res = { rounds: s.round, timeSec: Math.max(1, Math.floor((Date.now() - s.startTime) / 1000)), lives: s.lives };
  s.result = res;
  const store = memDayData(), isPractice = typeof practice !== 'undefined' && practice;
  if (isPractice) { store.mem = res; appState.practiceCount = (appState.practiceCount || 0) + 1; addXp(5); }
  else if (!store[activeDateKey]) {
    store[activeDateKey] = res;
    appState.memoryBest = Math.max(appState.memoryBest || 0, res.rounds);
    addXp(5 + res.rounds * 2);
    if (res.rounds >= MEM_ROUNDS.length) unlockBadge('memory_master');
  }
  saveState();
  renderMemory();
  if (res.rounds >= 8) Confetti.fire(70);
  const meta = getActiveMeta();
  setTimeout(() => openResultModal({
    icon: '🧠',
    title: res.rounds >= MEM_ROUNDS.length ? `기억력 만점! 12라운드 완주` : `기억력 ${res.rounds}라운드 통과`,
    subtitle: `최고 기록 ${Math.max(appState.memoryBest || 0, res.rounds)}라운드 · ${fmtClock(res.timeSec)}`,
    shareText: `🧠 데일리 챌린지 기억력 매트릭스 ${meta.episodeStr}\n${'🟪'.repeat(res.rounds)}${'⬜'.repeat(MEM_ROUNDS.length - res.rounds)} ${res.rounds}/12라운드\n\n너의 순간 기억력은? 👀\n👉 ${GAME_URL}`
  }), 500);
}
function renderMemory() {
  const s = memState, box = document.getElementById('mem-board');
  const total = MEM_ROUNDS.length;
  document.getElementById('mem-round').textContent = s.finished && s.result ? `${s.result.rounds}/${total}` : `${Math.min(s.round + 1, total)}/${total}`;
  document.getElementById('mem-lives').textContent = s.finished && s.result ? '' : '❤️'.repeat(s.lives) + '🤍'.repeat(MEM_LIVES - s.lives);
  document.getElementById('mem-progress').style.width = `${((s.finished && s.result ? s.result.rounds : s.round) / total) * 100}%`;
  const msg = document.getElementById('mem-msg');
  if (s.finished) {
    const r = s.result;
    msg.textContent = r ? `오늘 기록 ${r.rounds}라운드 · 최고 ${Math.max(appState.memoryBest || 0, r.rounds)}라운드 (내일 새 무늬)` : '';
    box.innerHTML = `<div class="col-span-full text-center py-10 text-[3rem]">${r && r.rounds >= total ? '🏆' : '🧠'}</div>`;
    box.style.gridTemplateColumns = '';
    document.getElementById('mem-start').classList.add('hidden');
    return;
  }
  if (s.phase === 'ready') {
    msg.textContent = '켜지는 칸의 위치를 외웠다가 똑같이 누르세요';
    box.innerHTML = `<div class="col-span-full text-center py-10 text-[3rem]">👀</div>`;
    box.style.gridTemplateColumns = '';
    const b = document.getElementById('mem-start'); b.classList.remove('hidden'); b.textContent = '▶ 시작';
    return;
  }
  document.getElementById('mem-start').classList.add('hidden');
  msg.textContent = s.phase === 'show' ? `${s.cells.length}칸을 외우세요!` : s.phase === 'input' ? `${s.cells.length - s.picked.size}칸 남았어요` : s.phase === 'ok' ? '정답! 👏' : '아쉬워요! 정답 위치예요';
  box.style.gridTemplateColumns = `repeat(${s.n}, minmax(0, 1fr))`;
  box.innerHTML = [...Array(s.n * s.n).keys()].map(i => {
    const on = s.cells.includes(i);
    const cls = s.phase === 'show' && on ? 'lit' : s.picked.has(i) ? 'got' : s.wrong === i ? 'bad' : (s.phase === 'miss' || s.phase === 'ok') && on ? 'lit' : '';
    return `<button class="mem-cell ${cls}" onclick="memTap(${i})" aria-label="칸 ${i + 1}"></button>`;
  }).join('');
}
