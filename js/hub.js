/* 퍼즐 도장깨기 — 허브·게임 목록·기록·랭킹·대결·설정·통계
   (index.html에서 나눈 파일: core → hub → classic → init 순서로 읽음) */
/* =========================================================================
   4. THEME, SOUND, NAVIGATION & COMMON UI
========================================================================= */
const FONT_SCALES = { m: '100%', l: '106.25%', xl: '112.5%' };
function applyPreferences() {
  document.documentElement.style.fontSize = FONT_SCALES[appState.fontScale || 'm'] || '100%';
  Sound.enabled = appState.sound !== false;
  document.getElementById('btn-sound').textContent = Sound.enabled ? '🔊' : '🔇';
  // 예전 기본값 'light'(직접 고른 적 없음)는 기기 설정을 따르게 바꿈
  if (appState.theme === 'light' && !appState.themeChosen) appState.theme = 'system';
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = appState.theme === 'dark' || (appState.theme === 'system' && sysDark);
  document.documentElement.classList.toggle('dark', isDark);
  document.getElementById('btn-theme').textContent = isDark ? '☀️' : '🌙';
}

function toggleSound() {
  appState.sound = !Sound.enabled;
  applyPreferences();
  saveState();
  if (Sound.enabled) Sound.click();
  showToast(Sound.enabled ? '소리를 켰어요' : '소리를 껐어요');
}

function toggleTheme() {
  Sound.click();
  // 기기 설정 → 라이트 → 다크 → 기기 설정 …
  // 기기 설정 → (지금과 반대 색) → (같은 색) → 기기 설정 … — 처음 누르면 화면이 바로 바뀌게
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const flip = sysDark ? 'light' : 'dark', same = sysDark ? 'dark' : 'light';
  appState.theme = appState.theme === 'system' ? flip : appState.theme === flip ? same : 'system';
  appState.themeChosen = true;
  applyPreferences();
  saveState();
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  // 아래쪽 버튼을 가리지 않도록 머리줄 아래에 띄움
  const modalOpen = Boolean(document.querySelector('[id^="modal-"]:not(.hidden)'));
  el.style.top = `calc(env(safe-area-inset-top, 0px) + ${modalOpen ? 8 : 44}px)`;
  el.style.bottom = 'auto';
  el.classList.remove('opacity-0', 'translate-y-2');
  el.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-2');
    el.classList.remove('opacity-100', 'translate-y-0');
  }, 2200);
}

function copyToClipboard(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) {
      showToast('복사 완료! 카톡방에 붙여넣기 하세요 💬');
      return;
    }
  } catch (e) {}
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast('복사 완료! 카톡방에 붙여넣기 하세요 💬')).catch(() => {});
  }
}

function switchScreen(screenId) {
  ['screen-main', 'screen-pattern', 'screen-number', 'screen-sudoku', 'screen-mc', 'screen-brainy', 'screen-nono', 'screen-maze', 'screen-mem'].forEach(id => {
    const el = document.getElementById(id);
    if (id === screenId) {
      el.classList.remove('hidden');
      el.classList.add('flex');
    } else {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }
  });
  document.body.dataset.game = screenId === 'screen-main' ? '' : (currentGameKey || '');
  window.scrollTo(0, 0);
  const cur = document.getElementById(screenId); if (cur && screenId !== 'screen-main') cur.scrollTop = 0;
}

function stopAllTimers() {
  clearInterval(sudokuState.timerId);
  clearInterval(mcState.timerId);
  clearTimeout(mcState.advanceTimer);
  clearInterval(brState.timerId);
  clearInterval(patternState.timerId);
  clearTimeout(patternState.advanceTimer);
  if (typeof nonoState !== 'undefined') clearInterval(nonoState.timerId);
  if (typeof mazeState !== 'undefined') clearInterval(mazeState.timerId);
  if (typeof memState !== 'undefined') clearTimeout(memState.timer);
  clearInterval(numberState.timerId);
}

function goHub() {
  Sound.click();
  stopAllTimers();
  if (practice) {
    practice = null;
    if (pendingRollover) applyRollover(pendingRollover);
    renderHub();
    switchScreen('screen-main');
    switchHubTab('today', true);
    return;
  }
  if (pendingRollover) applyRollover(pendingRollover);
  renderHub();
  switchScreen('screen-main');
  maybeShowDayEnd();
}

function switchHubTab(tab, quiet) {
  if (!quiet) Sound.click();
  const isToday = tab === 'today';
  document.getElementById('tab-today').classList.toggle('hidden', !isToday);
  document.getElementById('tab-archive').classList.toggle('hidden', tab !== 'archive');
  document.getElementById('tab-records').classList.toggle('hidden', tab !== 'records');

  const on = 'tactile seg-on flex items-center justify-center gap-1.5 py-2 rounded-xl font-extrabold text-xs';
  const off = 'tactile flex items-center justify-center gap-1.5 py-2 rounded-xl text-slate-500 dark:text-slate-400 font-bold text-xs';
  document.getElementById('nav-today').className = isToday ? on : off;
  document.getElementById('nav-archive').className = tab === 'archive' ? on : off;
  document.getElementById('nav-records').className = tab === 'records' ? on : off;

  if (tab === 'archive') renderArchiveList();
  if (tab === 'records') renderRecords();
}

function switchToTodayDate() {
  Sound.click();
  activeDateKey = REAL_TODAY_KEY;
  renderHub();
  showToast('오늘의 챌린지로 돌아왔어요');
}

/* =========================================================================
   5. 보상형 광고 자리
   - MONEY.ads가 꺼져 있으면(지금) 광고 없이 바로 보상을 줌 (힌트 무료)
   - 켜면 토스 애즈 SDK를 불러야 함. 아래 showRewardedAd의 개발용 대체 화면은 출시 빌드에서 쓰지 않음
========================================================================= */
let adBusy = false;

// 토스 애즈 SDK(loadFullScreenAd / showFullScreenAd)로 바꿀 자리.
// 반드시 SDK의 보상 지급(userEarnedReward) 이벤트를 받은 뒤 resolve(true), 닫기·실패는 resolve(false).
function showRewardedAd() {
  if (typeof window.D3_SHOW_REWARDED_AD === 'function') return window.D3_SHOW_REWARDED_AD();
  return Promise.resolve(false); // SDK가 없으면 보상 없음 (아래 대체 화면은 쓰지 않음)
}
function showRewardedAdPlaceholder() {
  return new Promise(resolve => {
    const modal = document.getElementById('modal-ad');
    const bar = document.getElementById('ad-progress-bar');
    const label = document.getElementById('ad-timer-label');
    bar.style.width = '0%';
    modal.classList.remove('hidden');

    const duration = 2500;
    const start = Date.now();
    const iv = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      const left = Math.max(0, (duration - elapsed) / 1000).toFixed(1);
      bar.style.width = `${pct}%`;
      label.textContent = `${left}초 남음`;
      if (elapsed >= duration) {
        clearInterval(iv);
        modal.classList.add('hidden');
        resolve(true);
      }
    }, 60);
  });
}

// 지금 이 보상을 받을 수 있는 상태인지 (연타·게임 종료 후 보상 방지)
function canReceiveReward(action) {
  switch (action) {
    case 'sudoku': return !sudokuState.finished && !sudokuLocked() && sudokuState.hints < SDK_MAX_HINTS && sudokuHintTarget() !== null;
    case 'sudoku-continue': return MONEY.ads && !sudokuState.finished && sudokuLocked();
    case 'mc': return !mcState.finished && !mcState.busy && !mcState.hintShown;
    case 'brainy': return !brState.finished && brState.phase === 'answer' && !brState.hintShown;
    case 'pattern': return !patternState.finished && !patternState.busy && !patternState.hintShown;
    case 'number': return !numberState.finished && !numberState.hintShown;
    case 'archive-unlock': return Boolean(pendingUnlockDateKey);
    default: return false;
  }
}

async function triggerAd(targetAction) {
  if (adBusy || !canReceiveReward(targetAction)) return;
  Sound.click();
  adBusy = true;
  try {
    const ok = (!MONEY.ads || appState.hasPass) ? true : await showRewardedAd();
    if (ok && canReceiveReward(targetAction)) completeAdReward(targetAction);
  } finally {
    adBusy = false;
  }
}

// 힌트를 쓴 게임은 그날 랭킹에 올리지 않음 (힌트가 무료라 공정하게)
const HINT_ACTIONS = { mc: () => currentGameKey, brainy: () => 'brainy', pattern: () => 'pattern', number: () => 'number', sudoku: () => 'sudoku' };
function markHintUsed(action) {
  const f = HINT_ACTIONS[action];
  if (!f) return;
  const d = getDayData();
  d.hintUsed = d.hintUsed || {};
  const k = f();
  if (!d.hintUsed[k] && activeDateKey === REAL_TODAY_KEY && !practice) showToast('힌트를 쓰면 이 게임은 오늘 랭킹에 오르지 않아요');
  d.hintUsed[k] = true;
  saveState();
}
function hintUsedToday(board) {
  const d = appState.days[REAL_TODAY_KEY];
  const k = board.startsWith('sudoku:') ? null : board;
  return Boolean(k && d && d.hintUsed && d.hintUsed[k]);
}
function completeAdReward(action) {
  Sound.hint();
  markHintUsed(action);
  if (action === 'sudoku') applySudokuHint();
  else if (action === 'sudoku-continue') continueSudokuAfterAd();
  else if (action === 'mc') applyMcHint();
  else if (action === 'brainy') applyBrainyHint();
  else if (action === 'pattern') applyPatternAdHint();
  else if (action === 'number') applyNumberAdHint();
  else if (action === 'archive-unlock' && pendingUnlockDateKey) {
    if (!appState.unlockedArchives.includes(pendingUnlockDateKey)) {
      appState.unlockedArchives.push(pendingUnlockDateKey);
      unlockBadge('archive_exp');
      saveState();
    }
    activeDateKey = pendingUnlockDateKey;
    pendingUnlockDateKey = null;
    renderHub();
    switchHubTab('today');
    showToast('지난 회차를 열었어요');
  }
}

/* =========================================================================
   6. HUB & ARCHIVE RENDERING
========================================================================= */
/* ---------- 게임 목록: 허브 카드·공유 문구·성적표·통계·등급이 모두 이 목록을 따름 ---------- */
const SPATIAL_INFO = {
  rotate: { bg: 'bg-violet-50 dark:bg-violet-500/15', idle: '돌려서 같은 모양 찾기 · 5문제' },
  fold: { bg: 'bg-amber-50 dark:bg-amber-500/15', idle: '접어서 뚫은 구멍, 펼치면? · 5문제' },
  cube: { bg: 'bg-orange-50 dark:bg-orange-500/15', idle: '전개도를 접으면 어떤 주사위? · 5문제' },
  blocks: { bg: 'bg-teal-50 dark:bg-teal-500/15', idle: '쌓기나무는 모두 몇 개? · 5문제' },
  mirror: { bg: 'bg-sky-50 dark:bg-sky-500/15', idle: '거울에 비춰 완성하면? · 5문제' },
  view: { bg: 'bg-blue-50 dark:bg-blue-500/15', idle: '위·앞·옆에서 보면 어떤 모양? · 5문제' },
  pieces: { bg: 'bg-cyan-50 dark:bg-cyan-500/15', idle: '조각으로 빈틈없이 채우기 · 5문제' },
  rotate3d: { bg: 'bg-purple-50 dark:bg-purple-500/15', idle: '입체를 돌린 모양 찾기 · 5문제' }
};
const GAMES = [
  {
    key: 'brainy', group: 'brain', icon: '💡', bg: 'bg-yellow-50 dark:bg-yellow-500/15', name: '번뜩 사고력',
    idle: () => '50가지 넘는 스타일 창의 문제 5개',
    done: r => `${r.score}/${r.total || 3} 정답 · ${fmtClock(r.timeSec)}`,
    share: r => `${r.emoji} (${r.score}/${r.total || 3})`,
    score: r => (r.score + (r.firstTry || 0) * 0.1) / ((r.total || 3) * 1.1),
    stat: rs => `평균 정답률 ${Math.round(rs.reduce((a, r) => a + r.score / (r.total || 3), 0) / rs.length * 100)}% · 만점 ${rs.filter(r => r.score === (r.total || 3)).length}회`,
    show: r => showBrainyResultModal(r),
    open: () => { if (initBrainyGame()) switchScreen('screen-brainy'); }
  },
  {
    key: 'sudoku', group: 'brain', icon: '🧮', bg: 'bg-sky-50 dark:bg-sky-500/15', name: '스도쿠 9×9',
    idle: () => '하·중·상 + 변형판 골라서 풀기 · 하루 4판',
    done: r => { const L = r.levels || {}; const n = SDK_ORDER.filter(k => L[k]).length; return `${SDK_ORDER.filter(k => L[k]).map(k => `${SDK_LEVELS[k].short} ${fmtClock(L[k].timeSec)}`).join(' · ')}${n < SDK_ORDER.length ? ` · ${SDK_ORDER.length - n}판 더 도전 가능` : ` · ${SDK_ORDER.length}판 완주 👑`}`; },
    share: r => sudokuShareLine(r),
    score: r => { const L = r.levels || {}; const ks = SDK_ORDER.filter(k => L[k]); if (!ks.length) return 0;
      const best = Math.max(...ks.map(k => SDK_LEVELS[k].weight * Math.max(0.4, 1 - 0.1 * L[k].mistakes - 0.15 * L[k].hints)));
      return Math.min(1, best + 0.05 * (ks.length - 1)); },
    stat: rs => { const all = rs.flatMap(r => Object.entries(r.levels || {})); const hard = all.filter(([k]) => k === 'hard').map(([, v]) => v.timeSec);
      return `총 ${all.length}판${hard.length ? ` · 상 최고 ${fmtClock(Math.min(...hard))}` : ''}`; },
    progressing: prog => SDK_ORDER.some(k => prog[`sudoku:${k}`]),
    alwaysOpen: true,
    show: () => {},
    open: () => { initSudokuGame(); switchScreen('screen-sudoku'); }
  },
  {
    key: 'pattern', group: 'brain', icon: '🧩', bg: 'bg-indigo-50 dark:bg-indigo-500/15', name: '3x3 도형·패턴 추리',
    idle: () => '숨겨진 규칙을 찾는 IQ 3문제',
    done: r => `${r.score}/3 정답 · ${r.timeSec}초`,
    share: r => `${r.emoji} (${r.score}/3)`,
    score: r => r.score / 3,
    stat: rs => `평균 ${(rs.reduce((a, r) => a + r.score, 0) / rs.length).toFixed(1)}/3 · 만점 ${rs.filter(r => r.score === 3).length}회`,
    show: r => showPatternResultModal(r),
    open: () => { if (initPatternGame()) switchScreen('screen-pattern'); }
  },
  {
    key: 'number', group: 'brain', icon: '🔢', bg: 'bg-emerald-50 dark:bg-emerald-500/15', name: '타겟 넘버 숫자조합',
    idle: meta => numberPlanLabel(meta.dateKey),
    done: r => r.won === false ? `정답을 봤어요 · 목표 ${r.target}` : `${r.timeSec}초 컷 · 목표 ${r.target}`,
    share: r => r.won === false ? '🟥 정답 봄' : `⚡ ${r.timeSec}초`,
    score: r => (r.won ? (parseFloat(r.timeSec) < 20 ? 1 : parseFloat(r.timeSec) < 60 ? 0.85 : 0.7) : 0),
    stat: rs => { const t = rs.filter(r => r.won !== false).map(r => parseFloat(r.timeSec)); return t.length ? `평균 ${(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1)}초 · 최고 ${Math.min(...t).toFixed(1)}초` : '아직 푼 기록이 없어요'; },
    show: r => showNumberResultModal(r),
    open: () => { initNumberGame(); switchScreen('screen-number'); }
  },
  ...['rotate', 'rotate3d', 'fold', 'cube', 'blocks', 'view', 'mirror', 'pieces'].map(k => ({
    key: k, group: 'space', icon: SPATIAL[k].icon, bg: SPATIAL_INFO[k].bg, name: SPATIAL[k].name,
    idle: () => SPATIAL_INFO[k].idle,
    done: r => `${r.score}/${r.total || 3} 정답 · ${r.timeSec}초`,
    share: r => `${r.emoji} (${r.score}/${r.total || 3})`,
    score: r => r.score / (r.total || 3),
    stat: rs => `평균 정답률 ${Math.round(rs.reduce((a, r) => a + r.score / (r.total || 3), 0) / rs.length * 100)}% · 만점 ${rs.filter(r => r.score === (r.total || 3)).length}회`,
    show: r => showMcResultModal(k, r),
    open: () => { if (initMcGame(k)) switchScreen('screen-mc'); }
  }))
];
const GAME_BY_KEY = Object.fromEntries(GAMES.map(g => [g.key, g]));

const TILE_GRAD = {
  brainy: 'from-amber-300 to-orange-500', sudoku: 'from-sky-400 to-indigo-500', pattern: 'from-indigo-400 to-violet-500',
  number: 'from-emerald-400 to-teal-500', rotate: 'from-violet-400 to-purple-600',
  rotate3d: 'from-purple-400 to-fuchsia-500', fold: 'from-amber-200 to-yellow-400', cube: 'from-orange-300 to-red-400',
  blocks: 'from-teal-300 to-cyan-500', view: 'from-blue-300 to-sky-500', mirror: 'from-sky-200 to-blue-400', pieces: 'from-cyan-300 to-blue-500'
};
// 이어 하는 게임 → 아직 안 한 게임 순서로 다음 도전을 고름
/* ---------- 오늘의 3판 (1-C) ----------
   날짜마다 ① 두뇌 1종(번뜩·패턴·타겟 넘버, 스도쿠는 판이 4개라 뺌) ②③ 서로 다른 공간 2종을 고름.
   문제 자체는 바꾸지 않고 '어떤 게임을 오늘의 3판으로 보여 줄지'만 정함 → 지난 회차도 그대로. */
const TRIO_BRAIN = ['brainy', 'pattern', 'number'];
const TRIO_SPACE = ['rotate', 'rotate3d', 'fold', 'cube', 'blocks', 'view', 'mirror', 'pieces'];
function trioFor(dateKey) {
  // 12-26부터: 두뇌 1(번뜩·도형 추리, 타겟 넘버는 쉬운 월요일만) + 그날 도장 공간 지각 2
  if (isDaily7(dateKey)) {
    const r = rngFor('trio7', dateKey);
    const mon = new Date(`${dateKey}T00:00:00`).getDay() === 1;
    const brain = mon ? 'number' : ['brainy', 'pattern'][Math.floor(r() * 2)];
    const sp = dailySpaceFor(dateKey).slice();
    const a = sp.splice(Math.floor(r() * sp.length), 1)[0], b = sp[Math.floor(r() * sp.length)];
    return [brain, a, b];
  }
  const r = rngFor('trio', dateKey);
  const brain = TRIO_BRAIN[Math.floor(r() * TRIO_BRAIN.length)];
  const sp = TRIO_SPACE.slice();
  const a = sp.splice(Math.floor(r() * sp.length), 1)[0];
  return [brain, a, sp[Math.floor(r() * sp.length)]];
}
function trioDone(t, dateKey) { return trioFor(dateKey).filter(k => t && t[k]).length; }
function isInProgress(g, prog) { return Boolean(g.progressing ? g.progressing(prog) : prog[g.key]); }
function nextGameToPlay(t, dateKey = activeDateKey) {
  const prog = t.progress || {};
  // 오늘의 3판부터: 이어 하던 것 → 안 한 것
  const trio = trioFor(dateKey).map(k => GAME_BY_KEY[k]);
  const tIn = trio.find(g => isInProgress(g, prog) && !t[g.key]);
  const tNew = trio.find(g => !t[g.key]);
  if (tIn || tNew) return tIn || tNew;
  const inProg = GAMES.find(g => (g.progressing ? g.progressing(prog) : prog[g.key]) && !(g.alwaysOpen && t[g.key]));
  return inProg || GAMES.find(g => !t[g.key]) || null;
}
function openNextGame() {
  const t = getDayData(activeDateKey);
  const next = nextGameToPlay(t);
  if (next) openGame(next.key); else openHubShareModal();
}

/* ---------- 오늘의 목표 (두 단계) ----------
   ① 오늘 완료: 오늘의 3판(두뇌·공간)을 풀면 — 연속 기록·'오늘 완료' 집계 기준
   ② 오늘 완주: 그날 도장을 모두 깨면 — 앱의 최종 목표 */
const CLEAR_RULES = { trio: { name: '오늘의 3판', desc: '두뇌·공간 3판을 풀면 오늘 완료 (약 5분)' } };
function clearInfo(d) {
  const n = trioDone(d, activeDateKey);
  return { rule: 'trio', target: 3, progress: n, ok: n >= 3 };
}
function fullInfo(d) {
  const keys = dailyKeysFor(activeDateKey), n = countDone(d, activeDateKey);
  return { done: n, total: keys.length, ok: n >= keys.length };
}
function fullClearDays() { return Object.entries(appState.days || {}).filter(([dk, d]) => d && dailyKeysFor(dk).every(k => d[k])).length; }

/* ---------- 경험치·레벨 ---------- */
function levelInfo(xp) {
  let level = 1, need = 100, cur = Math.max(0, Math.floor(xp));
  while (cur >= need) { cur -= need; level += 1; need = 100 + 25 * (level - 1); }
  return { level, cur, need };
}
function gameXp(key, res) {
  const g = GAME_BY_KEY[key];
  let sc = 0;
  try { sc = Math.max(0, Math.min(1, g.score(res))); } catch (e) {}
  return Math.round(10 + 40 * sc);
}
function addXp(n) {
  const before = levelInfo(appState.xp || 0).level;
  appState.xp = (appState.xp || 0) + n;
  const after = levelInfo(appState.xp).level;
  if (after > before) {
    setTimeout(() => { showToast(`🎉 레벨 업! Lv.${after}`); Confetti.fire(80); }, 900);
    if (after >= 5) unlockBadge('level_5');
    if (after >= 10) unlockBadge('level_10');
  }
}
function backfillXp() {
  if (appState.xp != null) return;
  let xp = 0;
  Object.values(appState.days || {}).forEach(d => GAMES.forEach(g => { if (d && d[g.key]) xp += gameXp(g.key, d[g.key]); }));
  appState.xp = xp;
}

/* ---------- 게임 방법 안내 ---------- */
let currentGameKey = null, helpThen = null;
const HOW = {
  maze: ['왼쪽 위에서 출발해 오른쪽 아래 🏁 출구까지 가세요. 길은 하나뿐이에요.', '길을 따라 손가락으로 끌면 벽에 막힐 때까지 쭉 미끄러져요. 아래 조이스틱을 밀면 그 방향으로 한 칸씩, 계속 밀고 있으면 쭉 이동해요. 키보드 화살표도 돼요.', '지나온 길로 되돌아가면 선이 지워져요. 9×9·13×13·17×17 하루 3판, 빨리 탈출하면 랭킹에 올라요.'],
  memory: ['잠깐 켜지는 칸들의 위치를 외웠다가, 꺼지면 똑같이 누르세요.', '라운드마다 판이 커지고 외울 칸이 늘어나요(12라운드).', '틀리면 목숨 하나를 잃고 같은 라운드를 새 무늬로 다시 해요. 목숨은 3개, 하루 한 번 기록돼요.'],
  nonogram: ['줄 옆·위의 숫자는 그 줄에서 연속으로 칠할 칸 수예요. "3 1"이면 3칸 덩어리, 한 칸 이상 띄우고 1칸.', '숫자가 큰 줄부터 겹치는 칸을 찾아 칠하고, 확실히 빈 칸은 ✕로 표시하세요.', '끌면 여러 칸을 한 번에 칠해요. 틀리면 바로 알려 주고 실수로 세요.', '5×5·8×8·10×10 하루 3판, 실수·힌트 없이 풀면 랭킹에 올라요.'],
  weekend: ['토·일에만 열리는 특별전. 공간지각 8종의 최상 문제를 1개씩, 모두 8문제예요.', '주말마다 한 번만 도전할 수 있고, 8문제 모두 맞히면 주말 랭킹에 올라요.'],
  brainy: ['하루 5문제, 쉬움 → 어려움. 50가지가 넘는 스타일이 날마다 섞여 나와요.', '답은 직접 입력하고, 문제마다 기회는 3번(같은 오답은 안 셈).', '아래 메모장에 손으로 쓰고, 계산기를 펼쳐 계산할 수 있어요.', (MONEY.ads ? '막히면 하트 옆 📺 힌트. ' : '막히면 하트 옆 힌트를 눌러요. ') + '힌트를 쓰면 그날 랭킹에는 오르지 않아요. 풀고 나면 해설이 나와요.'],
  sudoku: ['가로줄·세로줄·3×3 칸에 1~9가 한 번씩 들어가게 채우세요.', '하·중·상·변형 4판 중 골라서 풀고, 한 판만 풀어도 완료예요. 변형판은 날마다 대각선·짝수 칸·킬러 스도쿠 중 하나가 나와요.', '✏️ 메모를 켜면 작은 후보 숫자를 적을 수 있어요.', MONEY.ads ? '실수는 3번까지. 더 하려면 처음부터 다시 풀거나 광고를 보고 이어 풀어요.' : '실수는 3번까지. 넘으면 처음부터 다시 풀 수 있어요(시간·실수 수는 이어져요).'],
  pattern: ['3×3 표에서 모양·개수·크기·색·채우기가 각각 어떤 규칙으로 바뀌는지 찾으세요.', '규칙은 여러 개가 동시에 적용돼요. 가로줄을 기준으로 보세요.', '3문제: 1번은 보기 4개, 2·3번은 보기 8개. 보기끼리 비교해서는 답을 알 수 없어요.'],
  number: ['숫자 카드(4장 또는 5장)를 모두 써서 목표 숫자를 만드세요. 분수가 필요한 날도 있어요.', '카드 → 연산 기호 → 카드 순서로 누르면 두 카드가 합쳐져요.', '↩️로 한 단계 되돌리고, 🔄로 처음부터 다시 할 수 있어요.'],
  rotate: ['왼쪽 도형을 돌리기만 한(뒤집지 않은) 모양을 고르세요.', '뒤집은 모양, 칸 하나 옮긴 모양, 표시 자리가 바뀐 모양이 함정이에요.', '정해진 각도만큼 돌리기, 뒤집힌 하나 찾기, 돌린 뒤 뒤집기 문제도 나와요.'],
  rotate3d: ['작은 정육면체를 붙인 입체를 돌린 모양을 찾으세요.', '뒤집은(거울상) 입체와 한 개만 옮긴 입체가 함정이에요.', '셋은 같고 하나만 거울상인 입체를 찾는 문제도 나와요.'],
  fold: ['빨간 점선을 따라 차례로 접고(세모 접기 포함) 구멍을 뚫었어요.', '종이를 다 펼쳤을 때 구멍이 뚫린 모양을 고르세요.', '◣ 모양 구멍(펼치면 방향도 뒤집힘), 펼친 모양을 보고 뚫은 자리 찾기 문제도 나와요.'],
  cube: ['전개도와 주사위 문제 4가지 형식이 섞여 나와요.', '접어서 만들 수 있는 주사위 / 알맞은 전개도 / 전개도가 아닌 것 / 마주 보는 면.', '같은 주사위를 여러 방향에서 본 그림으로 마주 보는 면을 찾는 문제도 나와요.'],
  blocks: ['보이지 않는 뒤쪽·아래쪽까지 생각해서 쌓기나무 개수를 세세요.', '뒤쪽이 높게 쌓인 계단 모양이라 보이는 기둥만으로 셀 수 있어요.', '가려진 쌓기나무 개수, 큰 정육면체를 만들려면 더 필요한 개수 문제도 나와요.'],
  view: ['쌓기나무를 앞·오른쪽 옆·위에서 본 모양을 고르세요.', '그림의 빨간 글자 ‘앞’, ‘오른쪽’ 방향을 기준으로 봐요.', '뒤·왼쪽에서 본 모양, 세 방향 그림을 보고 쌓기나무 찾기 문제도 나와요.'],
  mirror: ['빨간 점선이 거울이에요. 반쪽 무늬를 비춰 완성한 모양을 고르세요.', '그냥 옆으로 옮긴(복사한) 모양이 함정이에요.', '점대칭(180° 돌려도 같은 모양), 대각선 거울 문제도 나와요.'],
  pieces: ['조각을 돌리거나 뒤집어서 왼쪽 모양을 빈틈없이 채울 수 있는 묶음을 고르세요.', '모든 보기의 칸 수가 같아서 모양으로만 판단해야 해요.', '점선 빈자리에 맞는 마지막 조각 찾기(뒤집기 금지 포함) 문제도 나와요.']
};
const EXTRA_GAMES = { nonogram: { icon: '🖼️', name: '노노그램' }, maze: { icon: '🌀', name: '미로' }, memory: { icon: '🧠', name: '기억력 매트릭스' }, weekend: { icon: '🏅', name: '주말 공간 마스터' } };
function showHelp(key, then) {
  // 게임 화면이 열려 있으면 화면 위 튜토리얼로 보여 줌
  if (!then && typeof startTutorial === 'function' && startTutorial(key)) return;
  const g = GAME_BY_KEY[key] || EXTRA_GAMES[key];
  if (!g) return;
  helpThen = then || null;
  document.getElementById('help-icon').className = `mx-auto mb-2 w-16 h-16 rounded-3xl bg-gradient-to-br ${TILE_GRAD[key] || 'from-indigo-400 to-violet-500'} flex items-center justify-center text-4xl shadow-lg`;
  document.getElementById('help-icon').textContent = g.icon;
  document.getElementById('help-title').textContent = `${g.name} — 게임 방법`;
  document.getElementById('help-body').innerHTML = (HOW[key] || []).map(l => `<li class="flex gap-2"><span class="text-indigo-500 font-black">•</span><span>${esc(l)}</span></li>`).join('');
  document.getElementById('help-go').textContent = then ? '시작하기 ▶' : '확인';
  document.getElementById('modal-help').classList.remove('hidden');
}
function closeHelp() {
  document.getElementById('modal-help').classList.add('hidden');
  const fn = helpThen; helpThen = null;
  if (fn) fn();
}
// 처음 여는 게임이면 방법 안내를 먼저 보여 주고 시작
function withHelp(key, start) {
  appState.seenHelp = appState.seenHelp || {};
  if (!appState.seenHelp[key] && HOW[key]) {
    start();
    // 게임 화면이 열린 뒤 그 위에서 튜토리얼 (리뷰 화면 등으로 열리면 다음에 다시)
    if (startTutorial(key)) { appState.seenHelp[key] = true; saveState(); }
  } else start();
}
function resetHelp() {
  appState.seenHelp = {};
  saveState();
  showToast('게임을 처음 열 때 튜토리얼이 다시 나와요');
}

/* ---------- 설정 ---------- */
function openSettings() { Sound.click(); renderSettings(); document.getElementById('modal-settings').classList.remove('hidden'); }
function closeSettings() { document.getElementById('modal-settings').classList.add('hidden'); }
function renderSettings() {
  document.getElementById('set-sound').textContent = Sound.enabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
  document.getElementById('set-theme').textContent = { system: '📱 기기 설정 따름', light: '☀️ 라이트 모드', dark: '🌙 다크 모드' }[appState.theme] || '📱 기기 설정 따름';
  const fs = appState.fontScale || 'm';
  document.getElementById('set-font').innerHTML = [['m', '보통'], ['l', '크게'], ['xl', '아주 크게']].map(([k, n]) =>
    `<button onclick="setFontScale('${k}')" class="tactile ${fs === k ? 'on' : ''}"><span class="font-extrabold ${k === 'm' ? 'text-[0.8125rem]' : k === 'l' ? 'text-[0.9375rem]' : 'text-[1.0625rem]'}">가 ${n}</span></button>`).join('');
}
function setFontScale(k) { appState.fontScale = k; applyPreferences(); saveState(); renderSettings(); Sound.click(); }

/* ---------- 무한 연습 ---------- */
// 최근 14일 평균 점수가 낮은 게임 3개
function weakGames() {
  const keys = Object.keys(appState.days).sort().slice(-14);
  return GAMES.map(g => {
    const sc = keys.map(k => appState.days[k] && appState.days[k][g.key]).filter(Boolean).map(r => scoreOf(g, r));
    return { g, n: sc.length, avg: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null };
  }).filter(x => x.n > 0 && x.avg < 0.95).sort((a, b) => a.avg - b.avg).slice(0, 3);
}
function renderPractice() {
  document.getElementById('practice-count').textContent = appState.practiceCount || 0;
  const weak = weakGames();
  const wb = document.getElementById('practice-weak');
  wb.classList.toggle('hidden', !weak.length);
  wb.innerHTML = weak.length ? `<div class="text-[0.8125rem] font-black mb-2">🎯 나에게 필요한 연습 <span class="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400">최근 기록에서 점수가 낮은 게임</span></div>
    <div class="grid grid-cols-3 gap-2">${weak.map(x => `<button onclick="startPractice('${x.g.key}')" class="tactile rounded-2xl px-2 py-2.5 bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-500/30 text-center"><div class="text-[1.375rem]">${x.g.icon}</div><div class="text-[0.6875rem] font-extrabold truncate">${x.g.name}</div><div class="text-[0.625rem] font-bold text-amber-600 dark:text-amber-300">평균 ${Math.round(x.avg * 100)}점</div></button>`).join('')}</div>` : '';
  document.getElementById('practice-weekend').innerHTML = `<div class="grid grid-cols-2 gap-2 mb-2"><button onclick="startPracticeMaze()" class="tactile flex items-center gap-2 rounded-2xl px-3 py-3 text-left text-white bg-gradient-to-r from-emerald-500 to-teal-500 shadow"><span class="text-[1.375rem]">🌀</span><span class="text-[0.8125rem] font-black leading-tight">미로 연습<span class="block text-[0.625rem] font-bold opacity-90">새 미로 3판</span></span></button><button onclick="startPracticeMemory()" class="tactile flex items-center gap-2 rounded-2xl px-3 py-3 text-left text-white bg-gradient-to-r from-fuchsia-500 to-purple-500 shadow"><span class="text-[1.375rem]">🧠</span><span class="text-[0.8125rem] font-black leading-tight">기억력 연습<span class="block text-[0.625rem] font-bold opacity-90">새 무늬 12라운드</span></span></button></div>` + `<button onclick="startPracticeNono()" class="tactile w-full flex items-center gap-3 rounded-2xl px-4 py-3 mb-2 text-left text-white bg-gradient-to-r from-sky-500 to-indigo-500 shadow"><span class="text-[1.5rem]">🖼️</span><span class="flex-1"><span class="block text-[0.8125rem] font-black">노노그램 연습</span><span class="block text-[0.6875rem] font-bold opacity-90">새 그림 3판 · 기록에 남지 않음</span></span><span class="font-black">›</span></button>` + `<button onclick="startPracticeWeekend()" class="tactile w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-white bg-gradient-to-r from-amber-500 to-rose-500 shadow"><span class="text-[1.5rem]">🏅</span><span class="flex-1"><span class="block text-[0.8125rem] font-black">주말 공간 마스터 연습</span><span class="block text-[0.6875rem] font-bold opacity-90">8종 최상 문제 8개 · 기록에 남지 않음</span></span><span class="font-black">›</span></button>`;
  document.getElementById('cards-practice').innerHTML = GAMES.map(g => `
    <div onclick="startPractice('${g.key}')" class="tile tactile">
      <div class="flex items-start justify-between gap-2">
        <div class="tile-icon bg-gradient-to-br ${TILE_GRAD[g.key] || 'from-slate-300 to-slate-400'}">${g.icon}</div>
        <span class="chip bg-indigo-600 text-white shadow-sm">새 문제 ▶</span>
      </div>
      <h3 class="font-extrabold text-[0.9375rem] leading-tight text-slate-900 dark:text-white">${g.name}</h3>
    </div>`).join('');
}
function startPractice(key) {
  const g = GAME_BY_KEY[key];
  if (!g) return;
  Sound.click();
  stopAllTimers();
  practice = { key, seed: Math.floor(Math.random() * 1e6), box: { allClearRecorded: false, progress: {} } };
  currentGameKey = key;
  withHelp(key, () => { g.open(); showToast('🔁 연습 모드 — 기록에 남지 않아요'); });
}
function startPracticeBonus(key, open) {
  Sound.click();
  stopAllTimers();
  practice = { key, seed: Math.floor(Math.random() * 1e6), box: { allClearRecorded: false, progress: {} } };
  currentGameKey = key;
  withHelp(key, () => { open(); showToast('🔁 연습 모드 — 기록에 남지 않아요'); });
}
function startPracticeMaze() { startPracticeBonus('maze', () => { initMaze('s'); switchScreen('screen-maze'); }); }
function startPracticeMemory() { startPracticeBonus('memory', () => { initMemory(); switchScreen('screen-mem'); }); }
function startPracticeNono() {
  Sound.click();
  stopAllTimers();
  practice = { key: 'nonogram', seed: Math.floor(Math.random() * 1e6), box: { allClearRecorded: false, progress: {} } };
  currentGameKey = 'nonogram';
  withHelp('nonogram', () => { initNonogram('s'); switchScreen('screen-nono'); showToast('🔁 연습 모드 — 기록에 남지 않아요'); });
}
function startPracticeWeekend() {
  Sound.click();
  stopAllTimers();
  practice = { key: 'weekend', seed: Math.floor(Math.random() * 1e6), box: { allClearRecorded: false, progress: {} } };
  currentGameKey = 'weekend';
  if (initMcGame('weekend')) { switchScreen('screen-mc'); showToast('🔁 연습 모드 — 기록에 남지 않아요'); }
}
function practiceAgain() {
  if (!practice) return;
  const key = practice.key;
  document.getElementById('modal-result').classList.add('hidden');
  if (key === 'weekend') startPracticeWeekend(); else if (key === 'nonogram') startPracticeNono(); else if (key === 'maze') startPracticeMaze(); else if (key === 'memory') startPracticeMemory(); else startPractice(key);
}

/* ---------- 일일 랭킹 ----------
   게임마다 '정답률 100%로 모든 문제를 푼 시간'으로 하루 순위를 매김.
   지금은 서버가 없어서 Ranking 안의 두 함수가 이 기기에만 저장하고, 내 기록만 보여 줌(다른 사람 기록을 지어내지 않음).
   서버(Supabase 등)를 붙일 때는 Ranking.submit / Ranking.fetch 두 개만 바꾸면 됨. */
const RANK_BOARDS = () => GAMES.flatMap(g => g.key === 'sudoku' ? SDK_ORDER.map(k => `sudoku:${k}`) : [g.key]);
const RANK_BASE = { brainy: 250, 'sudoku:easy': 320, 'sudoku:normal': 560, 'sudoku:hard': 900, 'sudoku:var': 800, pattern: 120, number: 70, weekend: 420, 'nono:s': 45, 'nono:m': 150, 'nono:l': 320, 'maze:s': 25, 'maze:m': 55, 'maze:l': 110, rotate: 70, rotate3d: 95, fold: 85, cube: 80, blocks: 65, view: 80, mirror: 55, pieces: 90 };
// ▼ 진짜 랭킹 서버(Supabase): 프로젝트 주소와 공개(anon) 키를 넣으면 예시 대신 실제 기록을 씀. 설정 방법은 tools/supabase_ranking.sql
const RANK_SERVER = window.D3_RANK_SERVER || { url: '', key: '' };
const Ranking = {
  demo: !RANK_SERVER.url,
  cache: {}, loading: {},
  headers() { return { apikey: RANK_SERVER.key, Authorization: `Bearer ${RANK_SERVER.key}`, 'Content-Type': 'application/json' }; },
  submit(dateKey, board, entry) {
    const R = rankStore();
    R.mine[dateKey] = R.mine[dateKey] || {};
    if (!R.mine[dateKey][board] || entry.ms < R.mine[dateKey][board].ms) R.mine[dateKey][board] = { ...entry, sent: false };
    const keep = Object.keys(R.mine).sort().slice(-14);
    Object.keys(R.mine).forEach(k => { if (!keep.includes(k)) delete R.mine[k]; });
    saveState();
    if (!this.demo) this.flush();
  },
  // 아직 서버에 못 보낸 내 기록 보내기 (오늘·어제만)
  async flush() {
    if (this.demo || this.flushing) return;
    this.flushing = true;
    try {
      const R = rankStore();
      if (!R.nickname) { this.flushing = false; return; } // 닉네임을 정한 뒤에 보냄
      for (const [day, boards] of Object.entries(R.mine)) for (const [board, e] of Object.entries(boards)) {
        if (e.sent || day < yesterdayKey()) continue;
        const res = await fetch(`${RANK_SERVER.url}/rest/v1/scores?on_conflict=day,board,device`, {
          method: 'POST', headers: { ...this.headers(), Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: JSON.stringify({ day, board, device: R.id, nick: R.nickname || '익명', ms: Math.round(e.ms) })
        });
        if (res.ok || res.status === 409) { e.sent = true; saveState(); delete this.cache[`${day}|${board}`]; }
      }
    } catch (err) { /* 오프라인이면 다음에 다시 */ }
    this.flushing = false;
  },
  async load(dateKey, board) {
    const k = `${dateKey}|${board}`;
    if (this.loading[k]) return;
    this.loading[k] = true;
    try {
      const q = `select=nick,ms,device&day=eq.${dateKey}&board=eq.${encodeURIComponent(board)}&order=ms.asc&limit=100`;
      const res = await fetch(`${RANK_SERVER.url}/rest/v1/scores?${q}`, { headers: this.headers() });
      if (res.ok) {
        this.cache[k] = { t: Date.now(), list: await res.json() };
        if (!document.getElementById('modal-rank').classList.contains('hidden')) renderRanking();
        renderResultRank();
      }
    } catch (err) { this.cache[k] = { t: Date.now() - 20000, list: (this.cache[k] || {}).list || [], err: true }; }
    this.loading[k] = false;
    this.flush();
  },
  fetch(dateKey, board) {
    if (!this.demo) {
      const k = `${dateKey}|${board}`, c = this.cache[k];
      if (!c || Date.now() - c.t > 30000) this.load(dateKey, board);
      const R = rankStore();
      const list = ((c && c.list) || []).map(e => ({ name: e.nick, ms: e.ms, me: e.device === R.id }));
      const mine = (R.mine[dateKey] || {})[board];
      if (mine && !list.some(e => e.me)) list.push({ name: R.nickname || '나', ms: mine.ms, me: true });
      list.forEach(e => { if (e.me) e.name = R.nickname || e.name; });
      return list.sort((a, b) => a.ms - b.ms);
    }
    // 서버(또는 토스 리더보드)가 없으면 다른 사람 기록을 지어내지 않고 내 기록만 보여 줌 (예시 기록은 기만으로 볼 수 있음)
    const list = [];
    const mine = (rankStore().mine[dateKey] || {})[board];
    if (mine) list.push({ name: rankStore().nickname || '나', ms: mine.ms, me: true });
    return list.sort((a, b) => a.ms - b.ms);
  }
};
function lastWeekendKey(dateKey) { // 평일이면 지난 토요일
  const [y, m, d] = dateKey.split('-').map(Number), dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 1) % 7));
  return formatDateKey(dt);
}
function rankStore() {
  appState.rank = appState.rank || { nickname: '', mine: {} };
  if (!appState.rank.mine) appState.rank.mine = {};
  if (!appState.rank.id) appState.rank.id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  return appState.rank;
}
function rankMs(r) { return r && (r.ms != null ? Math.round(r.ms) : Math.round(parseFloat(r.timeSec || 0) * 1000)); }
function fmtRank(ms) {
  const t = Math.max(0, ms) / 1000, m = Math.floor(t / 60), sec = t - m * 60;
  return m ? `${m}:${sec.toFixed(1).padStart(4, '0')}` : `${sec.toFixed(1)}초`;
}
// 정답률 100%로 다 풀었는지
function rankEligible(board, r) {
  if (!r) return false;
  if (board.startsWith('sudoku:')) return r.mistakes === 0 && !r.hints;
  if (hintUsedToday(board)) return false;
  if (board === 'number') return Boolean(r.won);
  if (board === 'brainy') return Array.isArray(r.results) && r.results.length === (r.total || 5) && r.results.every(x => x === 'first');
  return r.score === (r.total || (board === 'pattern' ? 3 : 5));
}
function rankBoardFor(key) { return key === 'sudoku' ? `sudoku:${(typeof sudokuState !== 'undefined' && sudokuState.levelKey) || 'easy'}` : key; }
function rankResultOf(dateKey, board) {
  const d = appState.days[dateKey];
  if (!d) return null;
  if (board.startsWith('sudoku:')) return d.sudoku && d.sudoku.levels ? d.sudoku.levels[board.slice(7)] : null;
  return d[board];
}
// 오늘 회차를 다 풀면 자동으로 랭킹에 올림 (연습·지난 회차는 제외)
function submitRank(board, r) {
  if (practice || activeDateKey !== REAL_TODAY_KEY || !rankEligible(board, r)) return;
  Ranking.submit(REAL_TODAY_KEY, board, { ms: rankMs(r), at: Date.now() });
}
function myRank(dateKey, board) {
  const list = Ranking.fetch(dateKey, board);
  const i = list.findIndex(e => e.me);
  return i < 0 ? null : { rank: i + 1, total: list.length };
}
let resRankBoard = null;
function renderResultRank() {
  renderResultRankInner();
  // 랭킹 서버가 없을 때는 순위(1위/1명)를 보여 주지 않음
  const el = document.getElementById('res-rank');
  if (Ranking.demo && / \d+위 \/ \d+명/.test(el.textContent)) el.textContent = '🏆 내 기록이 저장됐어요 · 랭킹은 준비 중이에요 ›';
}
function renderResultRankInner() {
  const el = document.getElementById('res-rank');
  const key = currentGameKey;
  if (key === 'weekend' && !practice && weekendKey(REAL_TODAY_KEY)) {
    const wk = weekendKey(REAL_TODAY_KEY), mr = myRank(wk, 'weekend');
    resRankBoard = 'weekend';
    el.className = 'tactile mt-2.5 mx-auto rounded-full px-3.5 py-1.5 text-[0.75rem] font-extrabold ' + (mr ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300');
    el.textContent = mr ? `🏅 주말 랭킹 ${mr.rank}위 / ${mr.total}명 ›` : '🏅 8문제 모두 맞혀야 주말 랭킹에 올라요 ›';
    return;
  }
  if ((key === 'maze' || key === 'memory') && !practice) {
    if (key === 'memory') { el.classList.add('hidden'); return; }
    const sk = mazeState.sizeKey, mr = activeDateKey === REAL_TODAY_KEY ? myRank(REAL_TODAY_KEY, `maze:${sk}`) : null;
    resRankBoard = `maze:${sk}`;
    el.className = 'tactile mt-2.5 mx-auto rounded-full px-3.5 py-1.5 text-[0.75rem] font-extrabold ' + (mr ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300');
    el.textContent = mr ? `🏆 오늘 ${MAZE_SIZES[sk].label} 미로 랭킹 ${mr.rank}위 / ${mr.total}명 ›` : '📅 지난 회차는 랭킹에 들어가지 않아요';
    return;
  }
  if (key === 'nonogram' && !practice) {
    const sk = nonoState.sizeKey, r = (((appState.nonogram || {})[activeDateKey]) || {})[sk];
    const mr = activeDateKey === REAL_TODAY_KEY && r && r.mistakes === 0 && r.hints === 0 ? myRank(REAL_TODAY_KEY, `nono:${sk}`) : null;
    resRankBoard = `nono:${sk}`;
    el.className = 'tactile mt-2.5 mx-auto rounded-full px-3.5 py-1.5 text-[0.75rem] font-extrabold ' + (mr ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300');
    el.textContent = mr ? `🏆 오늘 ${NONO_SIZES[sk].label} 랭킹 ${mr.rank}위 / ${mr.total}명 ›` : activeDateKey !== REAL_TODAY_KEY ? '📅 지난 회차는 랭킹에 들어가지 않아요' : '🏆 실수·힌트 없이 풀면 랭킹에 올라요 ›';
    return;
  }
  if (practice || !key || !GAME_BY_KEY[key]) { el.classList.add('hidden'); return; }
  const board = rankBoardFor(key);
  resRankBoard = board;
  const base = 'hidden tactile mt-2.5 mx-auto rounded-full px-3.5 py-1.5 text-[0.75rem] font-extrabold ';
  let cls, txt;
  if (activeDateKey !== REAL_TODAY_KEY) { cls = 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'; txt = '📅 지난 회차는 랭킹에 들어가지 않아요'; }
  else {
    const mr = myRank(REAL_TODAY_KEY, board);
    if (mr) { cls = 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow'; txt = `🏆 오늘 랭킹 ${mr.rank}위 / ${mr.total}명 ›`; }
    else { cls = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'; txt = hintUsedToday(board) ? '힌트를 써서 오늘 랭킹에는 오르지 않아요 ›' : '🏆 정답률 100%일 때만 랭킹에 올라요 ›'; }
  }
  el.className = base.replace('hidden ', '') + cls;
  el.textContent = txt;
}

let rankView = { day: 0, board: 'brainy' };
function openRanking(board) {
  Sound.click();
  rankView.board = board || rankView.board || 'brainy';
  if (typeof board === 'string') rankView.day = 0;
  document.getElementById('modal-rank').classList.remove('hidden');
  renderRanking();
  if (!rankStore().nickname) askNickname();
}
function closeRanking() { document.getElementById('modal-rank').classList.add('hidden'); }
function setRankView(k, v) { rankView[k] = v; Sound.click(); renderRanking(); }
function renderRanking() {
  const dk = (() => { const d = new Date(`${REAL_TODAY_KEY}T00:00:00`); d.setDate(d.getDate() - rankView.day); return formatDateKey(d); })();
  document.getElementById('rank-nick').textContent = rankStore().nickname || '닉네임 정하기';
  document.getElementById('rank-day').innerHTML = [[0, '오늘'], [1, '어제']].map(([v, n]) =>
    `<button onclick="setRankView('day', ${v})" class="tactile text-[0.8125rem] font-extrabold ${rankView.day === v ? 'on' : 'text-slate-500'}">${n}</button>`).join('');
  const cur = rankView.board.startsWith('sudoku:') ? 'sudoku' : rankView.board;
  const wkChip = `<button onclick="setRankView('board', 'weekend')" class="tactile shrink-0 rounded-full px-3 py-1.5 text-[0.75rem] font-extrabold whitespace-nowrap ${cur === 'weekend' ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow' : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300'}">🏅 주말</button>`;
  const nonoB = cur.startsWith('nono:') ? rankView.board : 'nono:s';
  const nonoChip = `<button onclick="setRankView('board', '${nonoB}')" class="tactile shrink-0 rounded-full px-3 py-1.5 text-[0.75rem] font-extrabold whitespace-nowrap ${cur.startsWith('nono:') ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow' : 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300'}">🖼️ 노노그램</button>`;
  const mazeB = cur.startsWith('maze:') ? rankView.board : 'maze:s';
  const mazeChip = `<button onclick="setRankView('board', '${mazeB}')" class="tactile shrink-0 rounded-full px-3 py-1.5 text-[0.75rem] font-extrabold whitespace-nowrap ${cur.startsWith('maze:') ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'}">🌀 미로</button>`;
  document.getElementById('rank-games').innerHTML = wkChip + nonoChip + mazeChip + GAMES.map(g => {
    const b = g.key !== 'sudoku' ? g.key : cur === 'sudoku' ? rankView.board : 'sudoku:easy';
    const on = g.key === cur;
    const has = g.key === 'sudoku' ? SDK_ORDER.some(k => ((rankStore().mine[dk] || {})[`sudoku:${k}`])) : Boolean((rankStore().mine[dk] || {})[g.key]);
    return `<button onclick="setRankView('board', '${b}')" class="tactile shrink-0 rounded-full px-3 py-1.5 text-[0.75rem] font-extrabold whitespace-nowrap ${on ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}">${g.icon} ${g.name}${has ? ' ✓' : ''}</button>`;
  }).join('');
  const lv = document.getElementById('rank-levels');
  lv.style.display = cur === 'sudoku' || cur.startsWith('nono:') || cur.startsWith('maze:') ? '' : 'none';
  lv.innerHTML = cur.startsWith('maze:') ? MAZE_ORDER.map(k => `<button onclick="setRankView('board', 'maze:${k}')" class="tactile text-[0.8125rem] font-extrabold ${rankView.board === 'maze:' + k ? 'on' : 'text-slate-500'}">${MAZE_SIZES[k].label}</button>`).join('') : cur.startsWith('nono:') ? NONO_ORDER.map(k => `<button onclick="setRankView('board', 'nono:${k}')" class="tactile text-[0.8125rem] font-extrabold ${rankView.board === 'nono:' + k ? 'on' : 'text-slate-500'}">${NONO_SIZES[k].label}</button>`).join('') : SDK_ORDER.map(k => `<button onclick="setRankView('board', 'sudoku:${k}')" class="tactile text-[0.8125rem] font-extrabold ${rankView.board === 'sudoku:' + k ? 'on' : 'text-slate-500'}">${SDK_LEVELS[k].label}</button>`).join('');
  document.getElementById('rank-demo').classList.toggle('hidden', !Ranking.demo);
  const isWk = rankView.board === 'weekend';
  const dkB = isWk ? (weekendKey(dk) || lastWeekendKey(dk)) : dk;
  const list = Ranking.fetch(dkB, rankView.board);
  const meIdx = list.findIndex(e => e.me);
  const medal = i => Ranking.demo ? '<span class="text-[0.75rem] font-black text-slate-400">내 기록</span>' : ['🥇', '🥈', '🥉'][i] || `<span class="text-[0.8125rem] font-black text-slate-400">${i + 1}</span>`;
  const row = (e, i) => `
    <div class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${e.me ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg' : 'bg-slate-50 dark:bg-slate-800/70'}">
      <span class="w-7 text-center text-[1.125rem]">${medal(i)}</span>
      <span class="flex-1 truncate text-[0.875rem] font-extrabold">${esc(e.name)}${e.me ? ' <span class="text-[0.6875rem] font-bold opacity-80">(나)</span>' : ''}</span>
      <span class="font-mono text-[0.875rem] font-black ${e.me ? '' : 'text-slate-600 dark:text-slate-300'}">${fmtRank(e.ms)}</span>
    </div>`;
  const top = list.slice(0, 20).map(row).join('');
  const tail = meIdx >= 20 ? `<div class="text-center text-slate-400 text-xs py-1">⋯</div>${row(list[meIdx], meIdx)}` : '';
  let note = '';
  if (meIdx < 0) {
    const r = isWk ? (appState.weekend || {})[dkB] : rankView.board.startsWith('maze:') ? (((appState.maze || {})[dk]) || {})[rankView.board.slice(5)] : rankView.board.startsWith('nono:') ? (((appState.nonogram || {})[dk]) || {})[rankView.board.slice(5)] : rankResultOf(dk, rankView.board);
    note = `<div class="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 px-3.5 py-3 text-center text-[0.75rem] font-bold text-slate-500 dark:text-slate-400 mb-1">${
      isWk ? `${dkB} 주말 랭킹 · ${r ? '8문제를 모두 맞히지 못해 랭킹에 오르지 않았어요' : '토·일에 8문제를 모두 맞히면 올라가요'}`
      : r ? '이 게임은 정답률 100%가 아니어서 랭킹에 오르지 않았어요' : rankView.day === 0 ? '아직 기록이 없어요 · 모든 문제를 맞히면 자동으로 올라가요' : '어제는 이 게임 기록이 없어요'}</div>`;
  }
  document.getElementById('rank-list').innerHTML = note + top + tail;
}
function askNickname() {
  document.getElementById('nick-input').value = rankStore().nickname || '';
  document.getElementById('nick-err').classList.add('hidden');
  document.getElementById('modal-nick').classList.remove('hidden');
  setTimeout(() => document.getElementById('nick-input').focus(), 50);
}
function saveNickname(ev) {
  if (ev) ev.preventDefault();
  const v = document.getElementById('nick-input').value.trim().replace(/\s+/g, ' ');
  const err = document.getElementById('nick-err');
  if (v.length < 2 || v.length > 10) { err.textContent = '2~10글자로 정해 주세요'; err.classList.remove('hidden'); return; }
  rankStore().nickname = v;
  saveState();
  Ranking.flush();
  document.getElementById('modal-nick').classList.add('hidden');
  if (!document.getElementById('modal-rank').classList.contains('hidden')) renderRanking();
  renderResultRank();
}


/* ---------- 기록 백업·복원 ---------- */
// 백업 코드: 다시 쓰지 않는 기록(끝내지 못한 진행·랭킹 전송 상태 등)을 빼고 압축해 짧게 만듦
function backupPayload() {
  const st = JSON.parse(JSON.stringify(appState));
  const today = REAL_TODAY_KEY;
  Object.entries(st.days || {}).forEach(([dk, d]) => {
    if (dk !== today) d.progress = {};
    GAME_KEYS.forEach(g => { const r = d[g]; if (r && dk !== today) ['picks', 'log', 'refs'].forEach(f => delete r[f]); });
  });
  delete st.hasPass; delete st.dayEndShown; delete st.visits; delete st.weekendProg;
  if (st.rank) st.rank = { id: st.rank.id, nickname: st.rank.nickname, mine: st.rank.mine && st.rank.mine[today] ? { [today]: st.rank.mine[today] } : {} };
  return JSON.stringify(st);
}
const bytesToB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64ToBytes = str => { const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
async function streamBytes(u8, stream) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
async function makeBackupCode() {
  const json = backupPayload();
  if (typeof CompressionStream === 'function') {
    try { return 'D3B2:' + bytesToB64(await streamBytes(new TextEncoder().encode(json), new CompressionStream('deflate-raw'))); } catch (e) {}
  }
  return 'D3B1:' + b64e(json);
}
async function parseBackupCode(raw) {
  if (raw.startsWith('D3B1:')) return JSON.parse(b64d(raw.slice(5)));
  if (raw.startsWith('D3B2:') && typeof DecompressionStream !== 'function') throw new Error('unsupported');
  if (raw.startsWith('D3B2:')) return JSON.parse(new TextDecoder().decode(await streamBytes(b64ToBytes(raw.slice(5)), new DecompressionStream('deflate-raw'))));
  throw 0;
}
async function copyBackup() {
  saveState();
  const code = await makeBackupCode();
  copyToClipboard(code);
  // 복사가 막힌 환경(일부 앱 안 브라우저)에서도 길게 눌러 복사할 수 있게 코드를 화면에도 보여 줌
  const view = document.getElementById('backup-view');
  if (view) { view.value = code; view.classList.remove('hidden'); }
  showToast('백업 코드를 복사했어요. 메모장이나 카톡 나에게 보내기에 붙여 두세요');
}
let restoreArmed = false;
function toggleRestore() {
  restoreArmed = false;
  document.getElementById('restore-btn').textContent = '이 코드로 복원 (지금 기록을 덮어씀)';
  document.getElementById('restore-box').classList.toggle('hidden');
}
let restoreArmedCode = '', restoreBusy = false;
async function restoreBackup() {
  if (restoreBusy) return;
  const raw = document.getElementById('restore-input').value.replace(/\s+/g, '');
  let data;
  restoreBusy = true;
  try {
    data = await parseBackupCode(raw);
    if (!isObj(data) || !isObj(data.days)) throw 0;
    data = sanitizeState(data);
  } catch (e) {
    restoreBusy = false;
    showToast(e && e.message === 'unsupported' ? '이 기기에서는 이 백업 코드를 열 수 없어요. 앱을 최신으로 업데이트해 주세요' : '백업 코드가 올바르지 않아요');
    return;
  }
  restoreBusy = false;
  // 확인 문구를 본 그 코드일 때만 덮어씀 (확인 뒤 코드를 바꿔 넣으면 다시 확인)
  if (!restoreArmed || restoreArmedCode !== raw) {
    restoreArmed = true; restoreArmedCode = raw;
    document.getElementById('restore-btn').textContent = `기록 ${Object.keys(data.days).length}일치로 덮어쓸까요? 한 번 더 누르세요`;
    return;
  }
  restoreArmed = false; restoreArmedCode = '';
  appState = data;
  appState.hasPass = false; // 결제 권한은 백업 코드로 옮기지 않음 (인앱결제 구매 내역으로만 다시 확인)
  saveState();
  document.getElementById('restore-box').classList.add('hidden');
  document.getElementById('restore-input').value = '';
  refreshStreak();
  applyPreferences();
  closeSettings();
  renderHub();
  showToast('✅ 기록을 복원했어요');
}

/* =========================================================================
   친구 대결 — 서버 없이 링크로: 내 오늘 기록을 링크에 담아 보내면,
   받은 사람이 같은 회차 문제를 풀고 게임별로 비교함
========================================================================= */
const b64e = str => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = str => decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/'))));
function vsRecordOf(dateKey) {
  const d = appState.days[dateKey] || {}, r = {};
  GAMES.forEach(g => { if (d[g.key]) r[g.key] = [Math.round(scoreOf(g, d[g.key]) * 100), rankMs(d[g.key]) || 0]; });
  return r;
}
function vsLink(dateKey = REAL_TODAY_KEY) {
  const payload = { v: 1, d: dateKey, n: rankStore().nickname || '친구', r: vsRecordOf(dateKey) };
  return `${GAME_URL}?vs=${b64e(JSON.stringify(payload))}`;
}
// 승패: 점수가 높으면 승, 같으면 빠른 쪽 승
function vsCompare(a, b) {
  if (!a && !b) return 0;
  if (!b) return 1;
  if (!a) return -1;
  if (a[0] !== b[0]) return a[0] > b[0] ? 1 : -1;
  if (a[1] && b[1] && a[1] !== b[1]) return a[1] < b[1] ? 1 : -1;
  return 0;
}
function vsTally(ch) {
  const mine = vsRecordOf(ch.d);
  let w = 0, l = 0, t = 0;
  GAME_KEYS.forEach(k => { if (!mine[k] || !ch.r[k]) return; const c = vsCompare(mine[k], ch.r[k]); if (c > 0) w++; else if (c < 0) l++; else t++; });
  return { w, l, t, mine };
}
function receiveVs(param) {
  try {
    const p = JSON.parse(b64d(param));
    if (p.v !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(p.d) || typeof p.r !== 'object') throw 0;
    const n = String(p.n || '친구').slice(0, 10);
    const r = {};
    GAME_KEYS.forEach(k => { const x = p.r[k]; if (Array.isArray(x) && x.length === 2) r[k] = [Math.max(0, Math.min(100, Number(x[0]) || 0)), Math.max(0, Number(x[1]) || 0)]; });
    appState.challenges = (appState.challenges || []).filter(c => !(c.n === n && c.d === p.d));
    appState.challenges.unshift({ n, d: p.d, r, at: Date.now() });
    appState.challenges = appState.challenges.slice(0, 10);
    saveState();
    return appState.challenges[0];
  } catch (e) { showToast('도전장 링크를 읽을 수 없어요'); return null; }
}
function fmtVsRow(x) {
  if (!x) return '<span class="text-slate-400">—</span>';
  return `<b>${x[0]}점</b>${x[1] ? ` <span class="text-slate-400">${fmtRank(x[1])}</span>` : ''}`;
}
let vsOpen = null;
function openVs(idx = 0) {
  const ch = (appState.challenges || [])[idx];
  if (!ch) return;
  vsOpen = idx;
  const meta = getDateMeta(ch.d), { w, l, t, mine } = vsTally(ch);
  const isToday = ch.d === REAL_TODAY_KEY, future = ch.d > REAL_TODAY_KEY;
  const rows = GAMES.map(g => {
    const a = mine[g.key], b = ch.r[g.key], c = a && b ? vsCompare(a, b) : null;
    const mark = c === null ? '' : c > 0 ? '🟢' : c < 0 ? '🔴' : '⚪';
    return `<div class="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 rounded-xl px-3 py-2 ${c > 0 ? 'bg-emerald-50 dark:bg-emerald-500/10' : c < 0 ? 'bg-rose-50 dark:bg-rose-500/10' : 'bg-slate-50 dark:bg-slate-800'} text-[0.75rem]">
      <span class="font-extrabold truncate">${g.icon} ${g.name}</span><span class="text-right w-24">${fmtVsRow(a)}</span><span class="w-5 text-center">${mark}</span><span class="text-right w-24">${fmtVsRow(b)}</span></div>`;
  }).join('');
  const played = Object.keys(mine).length;
  document.getElementById('vs-body').innerHTML = `
    <div class="rounded-3xl p-4 text-white bg-gradient-to-br from-rose-500 via-fuchsia-500 to-indigo-500 shadow-lg">
      <div class="text-[0.75rem] font-bold opacity-90">${esc(ch.n)}님의 도전장 · ${meta.episodeStr} (${ch.d})</div>
      <div class="flex items-center justify-between mt-2">
        <div class="text-center"><div class="text-[0.6875rem] font-bold opacity-80">나</div><div class="text-[2rem] font-black leading-none">${w}</div></div>
        <div class="text-[0.875rem] font-black opacity-90">${t ? `무 ${t}` : 'VS'}</div>
        <div class="text-center"><div class="text-[0.6875rem] font-bold opacity-80 truncate max-w-[110px]">${esc(ch.n)}</div><div class="text-[2rem] font-black leading-none">${l}</div></div>
      </div>
      <div class="text-[0.75rem] font-bold mt-2 text-center">${played === 0 ? '같은 회차 문제를 풀면 게임별로 승패가 나와요' : w > l ? '지금은 내가 앞서요! 🔥' : w < l ? '조금 더 분발! 💪' : '팽팽해요! ⚖️'}</div>
    </div>
    <div class="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-3 mt-3 mb-1 text-[0.625rem] font-bold text-slate-400"><span>게임</span><span class="w-24 text-right">나</span><span class="w-5"></span><span class="w-24 text-right truncate">${esc(ch.n)}</span></div>
    <div class="space-y-1.5">${rows}</div>
    <p class="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-3">점수가 높으면 승, 같으면 빠른 쪽이 이겨요. 친구 기록은 링크를 보낸 순간의 기록이에요.</p>
    <div class="grid grid-cols-2 gap-2 mt-3">
      ${future ? '<div class="col-span-2 text-center text-[0.75rem] text-slate-500">아직 열리지 않은 회차예요</div>'
        : `<button onclick="playVs()" class="tactile py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-extrabold text-sm">${isToday ? '▶ 오늘 문제 풀기' : '▶ 그 회차 풀기'}</button>
           <button onclick="shareVs('${ch.d}')" class="vs-only tactile py-3 rounded-2xl bg-[#FEE500] text-[#191919] font-extrabold text-sm">⚔️ 내 기록 보내기</button>`}
    </div>`;
  document.getElementById('modal-vs').classList.remove('hidden');
}
function closeVs() { document.getElementById('modal-vs').classList.add('hidden'); }
function playVs() {
  const ch = (appState.challenges || [])[vsOpen];
  closeVs();
  if (!ch) return;
  if (ch.d === REAL_TODAY_KEY) { activeDateKey = REAL_TODAY_KEY; renderHub(); switchHubTab('today'); openNextGame(); }
  else handleArchiveClick(ch.d);
}
async function shareVs(dateKey = REAL_TODAY_KEY) {
  if (!GAME_URL) { showToast('도전장은 곧 열려요'); return; }
  Sound.click();
  if (!rankStore().nickname) { askNickname(); showToast('닉네임을 정하면 도전장에 이름이 들어가요'); return; }
  const recs = vsRecordOf(dateKey);
  if (!Object.keys(recs).length) { showToast('먼저 1개 이상 풀어야 도전장을 보낼 수 있어요'); return; }
  const meta = getDateMeta(dateKey);
  const text = `⚔️ ${rankStore().nickname}의 도전장! 퍼즐 도장깨기 ${meta.episodeStr}\n나는 ${Object.keys(recs).length}종을 풀었어. 같은 문제로 붙어 보자!\n👉 ${vsLink(dateKey)}`;
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copyToClipboard(text);
}
/* ---------- 기록 탭 ---------- */
function renderRecords() {
  const lv = levelInfo(appState.xp || 0);
  const box = document.getElementById('records-box');
  const sh = appState.shields || 0;
  box.innerHTML = `
    <div class="rec-card">
      <p class="rec-kicker">연속 기록</p>
      <div class="flex items-end gap-1.5 mt-1"><span class="text-[2rem] font-black leading-none">${appState.streak || 0}</span><span class="text-[0.9375rem] font-extrabold tc-weak mb-0.5">일째</span></div>
      <div class="grid grid-cols-3 gap-2 mt-3 text-center">
        <div class="rec-mini"><b>${appState.bestStreak || 0}일</b><span>최고 기록</span></div>
        <div class="rec-mini"><b>${appState.attendDays || 0}일</b><span>누적 출석</span></div>
        <div class="rec-mini"><b>${sh} / ${SHIELD_MAX}장</b><span>보호권</span></div>
      </div>
      <p class="text-[0.75rem] tc-weak mt-2.5 leading-snug">7일 연속마다 보호권을 1장 받아요(최대 ${SHIELD_MAX}장). 하루를 놓치면 자동으로 써서 연속 기록을 지켜 줘요.</p>
    </div>
    ${stampBoardHtml(REAL_TODAY_KEY.slice(0, 7))}
    <div class="rec-card">
      <div class="flex items-center justify-between"><p class="rec-kicker">레벨</p><span class="text-[0.75rem] font-bold tc-weak">누적 ${appState.xp || 0} XP</span></div>
      <p class="text-[1.375rem] font-black mt-0.5">Lv.${lv.level}</p>
      <div class="h-2 rounded-full tc-track overflow-hidden mt-2"><div class="h-full rounded-full tc-bar" style="width:${Math.round(lv.cur / lv.need * 100)}%"></div></div>
      <p class="text-[0.75rem] tc-weak mt-1.5">다음 레벨까지 ${lv.need - lv.cur} XP</p>
    </div>
    <div class="rec-list">
      <button onclick="openRanking()" class="tactile rec-row"><span>🏆</span><span class="flex-1">오늘의 랭킹</span><span class="tc-weak">›</span></button>
      <button onclick="openStatsModal()" class="tactile rec-row"><span>📊</span><span class="flex-1">통계 · 배지 · 주간 리포트</span><span class="tc-weak">›</span></button>
      <button onclick="if (activeDateKey !== REAL_TODAY_KEY) { activeDateKey = REAL_TODAY_KEY; renderHub(); } openHubShareModal()" class="tactile rec-row"><span>📋</span><span class="flex-1">오늘 성적표 공유</span><span class="tc-weak">›</span></button>
      <button onclick="shareVs(REAL_TODAY_KEY)" class="vs-only tactile rec-row"><span>⚔️</span><span class="flex-1">친구에게 도전장 보내기</span><span class="tc-weak">›</span></button>
    </div>`;
}

/* ---------- 오늘의 끝 (3판을 다 풀면 한 번) ---------- */
// 결과 한 줄을 워들처럼 칸으로: 맞힘 🟩 · 다시 맞힘 🟨 · 틀림 🟥
function gridOf(key, r) {
  if (!r) return '⬜⬜⬜⬜⬜';
  if (key === 'number') return r.won ? '🟩' : '🟥';
  if (r.emoji) return r.emoji.replace(/🟦|✅/gu, '🟩').replace(/❌/gu, '🟥');
  return r.won === false ? '🟥' : '🟩';
}
// 도장판에 쓰는 짧은 이름
const STAMP_NAMES = { brainy: '번뜩', pattern: '도형', number: '타겟', sudoku: '스도쿠', rotate: '돌리기', rotate3d: '입체', fold: '종이접기', mirror: '거울', blocks: '쌓기', view: '위앞옆', cube: '전개도', pieces: '조각' };
function trioStatus(k, r) {
  if (k === 'number') return r.won === false ? '정답 봄' : `${r.timeSec}초`;
  return r.score != null ? `${r.score}/${r.total || (k === 'pattern' ? 3 : 5)}` : '완료';
}
function trioScore(t, dateKey) {
  const ks = trioFor(dateKey);
  return Math.round(ks.reduce((a, k) => a + (t[k] ? scoreOf(GAME_BY_KEY[k], t[k]) : 0), 0) / ks.length * 100);
}
function trioShareLines(t, dateKey) {
  return trioFor(dateKey).map(k => `${GAME_BY_KEY[k].icon} ${gridOf(k, t[k])}`);
}

/* ---------- 이달의 도장판 (오늘의 3판을 끝낸 날마다 도장 1개, 한 달에 22개면 완성) ----------
   그날 직접 끝낸 날만 진한 도장. 지난 회차(아카이브)로 나중에 채운 날은 흐린 도장으로만 보이고 완성 개수에는 안 들어감
   (아카이브는 광고·결제로 열 수 있으므로 돈으로 기록을 메우지 못하게) */
const STAMP_GOAL = 22;
const STAMP_THEMES = ['새해 해돋이', '눈꽃 언덕', '봄바람 들판', '벚꽃 길', '초록 숲', '여름 바다', '반딧불 밤', '해바라기 밭', '가을 하늘', '단풍 산', '낙엽 거리', '겨울 마을'];
function stampOf(dk) {
  const d = appState.days[dk];
  if (!d || trioDone(d, dk) < 3) return null;
  const sc = trioScore(d, dk);
  return { live: Boolean(d.stampLive || d.allClearRecorded), tier: sc >= 90 ? 's' : sc >= 70 ? 'a' : 'b', score: sc };
}
function stampMonthInfo(ym) {
  const [y, m] = ym.split('-').map(Number), last = new Date(y, m, 0).getDate();
  const days = [];
  let live = 0, any = 0;
  for (let i = 1; i <= last; i++) {
    const dk = `${ym}-${String(i).padStart(2, '0')}`, st = stampOf(dk);
    if (st) { any++; if (st.live) live++; }
    days.push({ dk, day: i, st, wd: new Date(y, m - 1, i).getDay() });
  }
  return { ym, y, m, days, live, any, done: live >= STAMP_GOAL, theme: STAMP_THEMES[m - 1] };
}
function stampBoardHtml(ym) {
  const info = stampMonthInfo(ym);
  const pad = info.days[0].wd;
  const cells = Array(pad).fill('<span></span>').concat(info.days.map(x => {
    const cls = x.st ? `stamp on ${x.st.tier}${x.st.live ? '' : ' faint'}` : `stamp${x.dk === REAL_TODAY_KEY ? ' today' : ''}${x.dk > REAL_TODAY_KEY ? ' future' : ''}`;
    return `<span class="${cls}" title="${x.dk}">${x.st ? '✓' : x.day}</span>`;
  })).join('');
  return `<div class="rec-card">
      <div class="flex items-center justify-between"><p class="rec-kicker">이달의 도장판 · ${info.m}월 ${info.theme}</p><span class="text-[0.75rem] font-extrabold ${info.done ? 'tc-ok' : 'tc-weak'}">${info.done ? '완성!' : `${info.live} / ${STAMP_GOAL}`}</span></div>
      <div class="stamp-grid mt-2.5">${cells}</div>
      <p class="stamp-legend mt-2"><span class="stamp-key s"></span>90점 이상 <span class="stamp-key a"></span>70점 이상 <span class="stamp-key b"></span>그 밖</p>
      <p class="text-[0.75rem] tc-weak mt-1.5 leading-snug">오늘의 3판을 끝낸 날마다 도장이 찍혀요. 한 달에 ${STAMP_GOAL}개 모으면 이달의 도장판 완성이에요. 지난 회차로 나중에 푼 날은 흐린 도장이에요.</p>
    </div>`;
}
// 7일 카드: 연속 기록이 7일마다 보호권 1장
function weekCardHtml() {
  const s = appState.streak || 0, filled = s ? ((s - 1) % 7) + 1 : 0, sh = appState.shields || 0;
  const dots = [...Array(7).keys()].map(i => `<span class="wk-dot ${i < filled ? 'on' : ''}"></span>`).join('');
  const msg = `🔥 ${s}일째 · ` + (filled === 7 ? (appState.shieldGotOn === REAL_TODAY_KEY ? '7일 연속! 보호권 1장을 받았어요' : '보호권은 이미 가득해요')
    : sh >= SHIELD_MAX ? '보호권이 가득해요' : `${7 - filled}일 더 이어 가면 보호권 1장`);
  return `<div class="wk-row">${dots}</div><p class="wk-msg">${msg}</p>`;
}
function maybeShowDayEnd() {
  if (window.D3_NO_DAYEND || activeDateKey !== REAL_TODAY_KEY || practice) return; // D3_NO_DAYEND: 자동 검사용
  const t = getDayData(REAL_TODAY_KEY);
  if (trioDone(t, REAL_TODAY_KEY) < 3) return;
  appState.dayEndShown = appState.dayEndShown || {};
  if (appState.dayEndShown[REAL_TODAY_KEY]) return;
  appState.dayEndShown[REAL_TODAY_KEY] = true;
  const ks = Object.keys(appState.dayEndShown).sort().slice(-14); // 오래된 표시는 지움
  appState.dayEndShown = Object.fromEntries(ks.map(k => [k, true]));
  saveState();
  const score = trioScore(t, REAL_TODAY_KEY);
  document.getElementById('de-score').textContent = score;
  const yk = yesterdayKey(), yt = appState.days[yk];
  const ys = yt && trioDone(yt, yk) === 3 ? trioScore(yt, yk) : null;
  document.getElementById('de-compare').textContent = ys == null ? '' : score > ys ? `어제보다 ${score - ys}점 올랐어요` : score < ys ? `어제는 ${ys}점이었어요` : '어제와 같아요';
  document.getElementById('de-grid').textContent = trioShareLines(t, REAL_TODAY_KEY).join('\n');
  fillDayEndExtras();
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  document.getElementById('de-tomorrow').innerHTML = trioFor(formatDateKey(tm)).map(k => `<span class="de-next">${GAME_BY_KEY[k].icon}</span>`).join('');
  setTimeout(() => { Sound.fanfare && Sound.fanfare(); document.getElementById('modal-dayend').classList.remove('hidden'); }, 350);
}
function fillDayEndExtras() {
  document.getElementById('de-streak').innerHTML = weekCardHtml();
  const info = stampMonthInfo(REAL_TODAY_KEY.slice(0, 7));
  document.getElementById('de-stamp').innerHTML = info.done ? `<b>이달의 도장판 완성!</b> 도장 ${info.live}개` : `오늘 도장을 찍었어요 · 이달 <b>${info.live} / ${STAMP_GOAL}</b>`;
}
// 화면 검사용: 오늘의 끝 창을 내용이 가장 많은 상태로 띄움 (기록은 바꾸지 않음)
function openDayEndPreview() {
  document.getElementById('de-score').textContent = 100;
  document.getElementById('de-compare').textContent = '어제보다 12점 올랐어요';
  document.getElementById('de-grid').textContent = ['📝 🟩🟩🟩🟨🟥', '💡 🟩🟨🟩🟩🟥', '🧊 🟩🟩🟩🟩🟩'].join('\n');
  fillDayEndExtras();
  document.getElementById('de-tomorrow').innerHTML = trioFor(REAL_TODAY_KEY).map(k => `<span class="de-next">${GAME_BY_KEY[k].icon}</span>`).join('');
  document.getElementById('modal-dayend').classList.remove('hidden');
}
function closeDayEnd() { document.getElementById('modal-dayend').classList.add('hidden'); }

function renderBonusCards() {
  const done = ((appState.nonogram || {})[activeDateKey]) || {};
  const n = NONO_ORDER.filter(k => done[k]).length;
  const mz = ((appState.maze || {})[activeDateKey]) || {}, mzN = MAZE_ORDER.filter(k => mz[k]).length;
  const mem = (appState.memory || {})[activeDateKey];
  const bc = document.getElementById('sec-bonus-count');
  if (bc) bc.textContent = (n || mzN || mem) ? `${n + mzN + (mem ? 1 : 0)}/7` : '';
  const small = (fn, icon, grad, title, sub, chip, chipCls, bars) => `<div onclick="${fn}" class="tile tactile" style="min-height:auto">
      <div class="flex items-start justify-between gap-2"><div class="tile-icon bg-gradient-to-br ${grad}">${icon}</div>${chip ? `<span class="chip ${chipCls}">${chip}</span>` : ''}</div>
      <h3 class="font-extrabold text-[0.875rem] leading-tight text-slate-900 dark:text-white">${title}</h3>
      <p class="text-[0.6875rem] text-slate-500 dark:text-slate-400 -mt-1">${sub}</p>${bars || ''}</div>`;
  const bonus2 = `<div class="grid grid-cols-2 gap-2.5 mt-2.5">${
    small('openMaze()', '🌀', 'from-emerald-400 to-teal-500', '미로 탈출', mzN ? MAZE_ORDER.filter(k => mz[k]).map(k => `${MAZE_SIZES[k].label} ${fmtClock(mz[k].timeSec)}`).join(' · ') : '9×9 · 13×13 · 17×17', mzN === 3 ? '완료' : mzN ? `${mzN}/3` : '', mzN === 3 ? 'bg-emerald-500 text-white' : 'bg-teal-500 text-white',
      `<div class="flex gap-1">${MAZE_ORDER.map(k => `<span class="flex-1 h-1.5 rounded-full ${mz[k] ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-slate-200 dark:bg-slate-700'}"></span>`).join('')}</div>`)}${
    small('openMemory()', '🧠', 'from-fuchsia-400 to-purple-500', '기억력 매트릭스', mem ? `오늘 ${mem.rounds}/12라운드 · 최고 ${appState.memoryBest || mem.rounds}` : '켜진 칸 외워 누르기 · 12라운드', mem ? '완료' : '', mem ? 'bg-emerald-500 text-white' : 'bg-purple-500 text-white')}</div>`;
  document.getElementById('cards-bonus').innerHTML = bonus2.replace('<div class="grid grid-cols-2 gap-2.5 mt-2.5">', '<div class="grid grid-cols-2 gap-2.5 mb-2.5">') + `<div onclick="openNonogram()" class="tile tactile ${n === 3 ? 'done' : ''}" style="min-height:auto">
    <div class="flex items-center gap-3">
      <div class="tile-icon bg-gradient-to-br from-sky-400 to-indigo-500">🖼️</div>
      <div class="flex-1 min-w-0"><h3 class="font-extrabold text-[0.9375rem] leading-tight text-slate-900 dark:text-white">노노그램 · 숨은 그림 칠하기</h3>
      <p class="text-[0.75rem] text-slate-500 dark:text-slate-400 mt-0.5">${n ? NONO_ORDER.filter(k => done[k]).map(k => `${NONO_SIZES[k].label} ${fmtClock(done[k].timeSec)}`).join(' · ') : '5×5 · 8×8 · 10×10 하루 3판'}</p></div>
      <span class="chip ${n === 3 ? 'bg-emerald-500 text-white' : 'bg-sky-500 text-white'} shadow-sm">${n === 3 ? '완료' : n ? `${n}/3` : ''}</span>
    </div>
    <div class="flex gap-1 mt-2.5">${NONO_ORDER.map(k => `<span class="flex-1 h-1.5 rounded-full ${done[k] ? 'bg-gradient-to-r from-sky-400 to-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}"></span>`).join('')}</div>
  </div>`;
}
function renderHubWeekend() {
  const box = document.getElementById('hub-weekend');
  const wk = weekendKey(REAL_TODAY_KEY);
  if (!wk || activeDateKey !== REAL_TODAY_KEY || practice) { box.className = 'hidden'; return; }
  const r = (appState.weekend || {})[wk];
  const mr = r && r.score === r.total ? myRank(wk, 'weekend') : null;
  box.className = 'mt-2.5';
  box.innerHTML = `<button onclick="startWeekend()" class="tactile w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left tc-strip">
    <span class="text-[1.25rem]">🏅</span>
    <span class="flex-1 min-w-0"><span class="block text-[0.875rem] font-black">주말 공간 마스터</span>
    <span class="block text-[0.6875rem] font-bold opacity-90">${r ? `완료 ${r.score}/${r.total} · ${fmtRank(rankMs(r))}${mr && !Ranking.demo ? ` · ${mr.rank}위` : ''} — 다시 보기` : '공간지각 8종 최상 문제 8개 · 토·일 한 번만 도전'}</span></span>
    <span class="text-[1rem] font-black">›</span></button>`;
}
function renderHubVs() {
  const box = document.getElementById('hub-vs');
  const list = (appState.challenges || []).map((c, i) => ({ ...c, i })).filter(c => c.d === activeDateKey).slice(0, 2);
  const canSend = !practice && countDone(getDayData(activeDateKey)) > 0;
  if (!list.length && !canSend) { box.className = 'hidden'; box.innerHTML = ''; return; }
  box.className = 'mt-3 space-y-2';
  box.innerHTML = (canSend && GAME_URL ? `<button onclick="shareVs(activeDateKey)" class="tactile w-full rounded-2xl px-4 py-2.5 bg-white/80 dark:bg-slate-800/80 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 font-extrabold text-[0.8125rem] shadow-sm">⚔️ 친구에게 도전장 보내기 (내 ${countDone(getDayData(activeDateKey))}종 기록)</button>` : '') + list.map(c => { const { w, l } = vsTally(c); return `<button onclick="openVs(${c.i})" class="tactile w-full flex items-center justify-between rounded-2xl px-4 py-3 bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white shadow-lg"><span class="text-[0.8125rem] font-extrabold truncate">⚔️ ${esc(c.n)}님과 대결 중</span><span class="text-[0.9375rem] font-black">${w} : ${l} ›</span></button>`; }).join('');
}

function calcBrainTier(dayData) {
  const done = GAMES.filter(g => dayData && dayData[g.key]);
  if (done.length === 0) return { label: '측정 전', pct: null };
  // 실제 사용자 분포가 없으므로 백분위 대신 점수 구간 등급으로 표시
  const normalized = Math.round((done.reduce((acc, g) => acc + g.score(dayData[g.key]), 0) / done.length) * 100);
  const grade = normalized >= 92 ? 'S' : normalized >= 80 ? 'A' : normalized >= 65 ? 'B' : normalized >= 50 ? 'C' : 'D';
  return { label: `${grade}등급 두뇌`, grade, score: normalized };
}

function renderBadgePill(doneObj, inProgress) {
  if (inProgress) {
    return `<span class="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-extrabold">⏸️ 이어하기</span>`;
  }
  if (!doneObj) {
    return `<span class="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold shadow-sm">도전</span>`;
  }
  if (doneObj.won === false) {
    return `<span class="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-extrabold">❌ 실패</span>`;
  }
  return `<span class="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">✅ 완료</span>`;
}

let spaceMore = false;
function toggleSpaceMore() { Sound.click(); spaceMore = !spaceMore; renderHub(); }
function renderHub() {
  const meta = getActiveMeta();
  const t = getDayData(activeDateKey);
  const prog = t.progress || {};

  document.getElementById('hub-episode').textContent = meta.episodeStr;
  renderHubVs();
  renderHubWeekend();
  document.getElementById('hub-date-text').textContent = `${meta.displayDate} · 두뇌 운동`;
  document.getElementById('hub-streak').textContent = `${appState.streak}일`;

  const banner = document.getElementById('archive-active-banner');
  if (activeDateKey !== REAL_TODAY_KEY) {
    banner.classList.remove('hidden');
    document.getElementById('archive-banner-text').textContent = `🕰️ 아카이브 플레이 중 (${meta.episodeStr} · ${meta.dateKey})`;
  } else {
    banner.classList.add('hidden');
  }

  const trioKeys = trioFor(activeDateKey);
  const tDone = trioDone(t, activeDateKey);
  const ci = clearInfo(t);
  document.getElementById('hub-progress-text').textContent = `${tDone} / 3 완료`;
  document.getElementById('hub-progress-bar').style.width = `${Math.round(tDone / 3 * 100)}%`;
  document.getElementById('hub-ring').setAttribute('stroke-dashoffset', (263.9 * (1 - tDone / 3)).toFixed(1));
  document.getElementById('hub-ring-num').textContent = tDone;
  document.getElementById('hub-ring-total').textContent = '/ 3';
  document.getElementById('hub-hero').classList.toggle('allclear', ci.ok);
  const wd = new Date(`${activeDateKey}T00:00:00`).getDay();
  const hardDay = trioKeys.includes('number') && (wd === 0 || wd === 6); // 주말 타겟 넘버는 최상 난이도
  document.getElementById('hub-progress-msg').textContent = tDone >= 3 ? '오늘의 3판을 다 풀었어요' : tDone ? `3판 중 ${3 - tDone}판 남았어요` : hardDay ? '오늘은 어려운 날이에요 · 천천히 풀어도 돼요' : '오늘의 3판, 약 5분이면 돼요';
  // 최종 목표: 그날 도장을 모두 깨면 오늘 완주
  const fi = fullInfo(t);
  const note = document.getElementById('hub-rule-note');
  note.innerHTML = fi.ok ? `🏅 <b>오늘 완주!</b> 도장 ${fi.total}개를 모두 깼어요`
    : `도장 <b>${fi.done}/${fi.total}</b> · 모두 깨면 <b>오늘 완주</b>예요`;
  note.classList.remove('hidden');
  note.classList.toggle('full', fi.ok);
  const lv = levelInfo(appState.xp || 0);
  document.getElementById('hub-level').textContent = `Lv.${lv.level}`;
  document.getElementById('hub-xp-bar').style.width = `${Math.round((lv.cur / lv.need) * 100)}%`;
  document.getElementById('hub-xp-text').textContent = `${lv.cur} / ${lv.need} XP`;
  const next = nextGameToPlay(t);
  const nextIsTrio = next && trioKeys.includes(next.key);
  document.getElementById('hub-next-text').textContent = next
    ? `${isInProgress(next, prog) ? '이어서 하기' : tDone || countDone(t) ? (nextIsTrio ? '다음 판 하기' : '더 풀기') : '시작하기'} · ${next.name}`
    : '오늘 성적표 공유하기';
  document.getElementById('hub-share-mini').classList.toggle('hidden', countDone(t) === 0);
  // 오늘의 도장판: 3판(번호 표시)이 앞, 그 뒤로 그날 완주에 필요한 나머지 도장, 마지막 칸은 완주
  const stampKeys = trioKeys.concat(dailyKeysFor(activeDateKey).filter(k => !trioKeys.includes(k)));
  const trioBox = document.getElementById('hub-trio');
  trioBox.classList.toggle('many', stampKeys.length + 1 > 8);
  trioBox.innerHTML = stampKeys.map((k, i) => {
    const g = GAME_BY_KEY[k], r = t[k], inP = isInProgress(g, prog) && !r, no = i < trioKeys.length ? i + 1 : 0;
    const cls = r ? (r.won === false ? 'fail' : 'done') : inP ? 'going' : '';
    const st = r ? (r.won === false ? (r.gaveUp ? '정답 봄' : '실패') : `✓ ${trioStatus(k, r)}`) : inP ? '이어 하기' : '';
    const label = `${g.name}${no ? ` · 오늘의 3판 ${no}번` : ''} · ${st || '아직 안 풂'}`;
    return `<button onclick="openGame('${k}')" data-key="${k}" aria-label="${label}" class="tactile stamp ${no ? 'tc-row' : ''} ${cls}">${no ? `<span class="tc-num">${no}</span>` : ''}<span class="tc-ico">${g.icon}</span><span class="tc-name">${STAMP_NAMES[k] || g.name}</span>${st ? `<span class="tc-st">${st}</span>` : ''}</button>`;
  }).join('') + `<div class="stamp goal ${fi.ok ? 'done' : ''}" aria-label="오늘 완주"><span class="tc-ico">🏅</span><span class="tc-name">완주</span></div>`;
  const grp = gk => GAMES.filter(g => g.group === gk);
  document.getElementById('sec-brain-count').textContent = `${grp('brain').filter(g => t[g.key]).length}/${grp('brain').length}`;
  document.getElementById('sec-space-count').textContent = `${grp('space').filter(g => t[g.key]).length}/${grp('space').length}`;

  const tier = calcBrainTier(t);
  document.getElementById('hub-tier-badge').textContent = tier.label;

  const cardHtml = g => {
    const r = t[g.key], inProg = isInProgress(g, prog);
    const showProg = inProg && !(g.alwaysOpen && r);
    const sub = showProg ? '진행 중 · 눌러서 이어 풀기' : (r ? g.done(r) : g.idle(meta));
    const chip = inProg ? '<span class="chip tc-chip">이어 하기</span>'
      : r ? (r.won === false ? '<span class="chip tc-chip-bad">실패</span>' : '<span class="chip tc-chip-ok">✓ 완료</span>')
        : trioKeys.includes(g.key) ? '<span class="chip tc-chip">오늘의 3판</span>'
        : isDaily7(activeDateKey) && !dailyKeysFor(activeDateKey).includes(g.key) ? '<span class="chip tc-chip-mute">도장 밖</span>' : '';
    const p = prog[g.key];
    let dots = '';
    const dotRow = (n, total, cls) => `<div class="flex gap-1 mt-auto">${[...Array(total).keys()].map(i => `<span class="h-1.5 flex-1 rounded-full ${i < n ? cls : 'tc-track'}"></span>`).join('')}</div>`;
    if (g.key === 'sudoku') { const L = (r && r.levels) || {}; dots = dotRow(SDK_ORDER.filter(k => L[k]).length, SDK_ORDER.length, 'tc-bar'); }
    else if (p && p.results && !r) dots = dotRow(p.results.length, 5, 'tc-bar');
    return `
      <div onclick="openGame('${g.key}')" class="tile tactile ${r && !showProg && r.won !== false ? 'done' : ''}" data-key="${g.key}">
        <div class="flex items-start justify-between gap-2">
          <div class="tile-icon">${g.icon}</div>
          ${chip}
        </div>
        <div class="min-w-0">
          <h3 class="font-extrabold text-[0.9375rem] leading-tight">${g.name}</h3>
          <p class="mt-1 text-[0.75rem] leading-snug tc-weak line-2">${sub}</p>
        </div>
        ${dots}
      </div>`;
  };
  // 한 게임을 다 푼 카드는 뒤로, 공간 지각은 처음엔 4개만
  const rank = g => t[g.key] ? 3 : trioKeys.includes(g.key) ? 0 : isInProgress(g, prog) ? 1 : 2; // 3판 → 하던 것 → 안 한 것 → 다 푼 것
  const order = list => list.map((g, i) => [g, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
  const moreBtn = document.getElementById('space-more-btn');
  if (isDaily7(activeDateKey)) {
    // 하루 도장 7개: 두뇌 4 + 공간 3. 나머지 공간 지각은 '도장 밖'으로 접어 둠
    const daily = dailyKeysFor(activeDateKey);
    const br = order(GAMES.filter(g => daily.includes(g.key) && g.group === 'brain'));
    const spd = order(GAMES.filter(g => daily.includes(g.key) && g.group === 'space'));
    const extra = order(GAMES.filter(g => !daily.includes(g.key)));
    document.getElementById('sec-brain-count').textContent = `${br.filter(g => t[g.key]).length}/${br.length}`;
    document.getElementById('sec-space-count').textContent = `${spd.filter(g => t[g.key]).length}/${spd.length}`;
    document.getElementById('sec-space-note').textContent = '오늘의 도장 3개';
    document.getElementById('cards-brain').innerHTML = br.map(cardHtml).join('');
    document.getElementById('cards-space').innerHTML = spd.map(cardHtml).join('') + (spaceMore ? `<p class="col-span-2 text-[0.75rem] font-extrabold tc-weak px-1 mt-3">도장 밖 퍼즐 · 하고 싶을 때만</p>` + extra.map(cardHtml).join('') : '');
    moreBtn.textContent = spaceMore ? '접기' : `도장 밖 퍼즐 ${extra.length}개 더 보기`;
  } else {
    document.getElementById('sec-space-note').textContent = '쉬움 → 어려움 5문제씩';
    document.getElementById('cards-brain').innerHTML = order(grp('brain')).map(cardHtml).join('');
    const sp = order(grp('space'));
    document.getElementById('cards-space').innerHTML = (spaceMore ? sp : sp.slice(0, 4)).map(cardHtml).join('');
    moreBtn.textContent = spaceMore ? '접기' : `공간 지각 ${sp.length - 4}개 더 보기`;
  }
  renderBonusCards();
}

// 직접 플레이한 날은 광고 없이 다시 열람 가능. 광고·결제가 꺼져 있으면 지난 7일은 모두 무료
function isArchiveUnlocked(dateKey) {
  return (!MONEY.ads && !MONEY.pass) || appState.hasPass || appState.unlockedArchives.includes(dateKey) || hasAnyPlay(appState.days[dateKey]);
}

function renderArchiveList() {
  const listEl = document.getElementById('archive-list');
  const items = [];
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    const meta = getDateMeta(key);
    if (meta.preLaunch) continue;
    const doneCount = countDone(appState.days[key], key), dayTotal = dailyKeysFor(key).length;
    const unlocked = isArchiveUnlocked(key);

    items.push(`
      <div onclick="handleArchiveClick('${key}')" class="tactile cursor-pointer bg-white dark:bg-slate-800/90 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between shadow-sm">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-2xl ${unlocked ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'} flex items-center justify-center text-xl">
            ${unlocked ? (doneCount === dayTotal ? '🏆' : '🔓') : '🔒'}
          </div>
          <div>
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-sm">${meta.episodeStr} 회차</span>
              <span class="text-[0.75rem] text-slate-400">${meta.dateKey}</span>
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${unlocked ? `도장 ${doneCount} / ${dayTotal}` : (MONEY.ads ? '광고를 보면 무료로 열려요' : '잠겨 있어요')}</p>
          </div>
        </div>
        <span class="px-3 py-1.5 rounded-xl text-xs font-extrabold ${unlocked ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}">
          ${unlocked ? '플레이' : '잠금'}
        </span>
      </div>
    `);
  }
  listEl.innerHTML = items.length
    ? items.join('')
    : `<div class="text-center text-xs text-slate-400 py-10 leading-relaxed">아직 지난 회차가 없어요.<br/>내일부터 이곳에 차곡차곡 쌓여요.</div>`;
}

function handleArchiveClick(dateKey) {
  Sound.click();
  if (isArchiveUnlocked(dateKey)) {
    if (dateKey !== REAL_TODAY_KEY) unlockBadge('archive_exp');
    activeDateKey = dateKey;
    renderHub();
    switchHubTab('today');
  } else {
    pendingUnlockDateKey = dateKey;
    const meta = getDateMeta(dateKey);
    document.getElementById('unlock-title').textContent = `${meta.episodeStr} (${meta.displayDate}) 열기`;
    document.getElementById('unlock-desc').textContent = MONEY.ads ? '짧은 광고를 끝까지 보면 이 날짜의 퍼즐을 모두 풀 수 있어요.' : '아카이브 패스로 지난 7일 회차를 열 수 있어요.';
    document.getElementById('modal-archive-unlock').classList.remove('hidden');
  }
}

function closeArchiveUnlockModal() {
  document.getElementById('modal-archive-unlock').classList.add('hidden');
}

function confirmArchiveAdUnlock() {
  closeArchiveUnlockModal();
  triggerAd('archive-unlock');
}

function openPassModal() {
  if (!MONEY.pass) return;
  Sound.click();
  document.getElementById('modal-pass').classList.remove('hidden');
}

function openPassModalFromUnlock() {
  closeArchiveUnlockModal();
  openPassModal();
}

function closePassModal() {
  document.getElementById('modal-pass').classList.add('hidden');
}

// 토스 인앱결제 SDK로 바꿀 자리. 결제 완료와 보유 여부는 SDK(구매 내역 조회)로 확인해야 하며,
// 그전에는 MONEY.pass가 꺼져 있어 이 함수에 닿지 않음.
async function activateSimulatedPass() {
  if (!MONEY.pass) return;
  let ok = false;
  try { ok = await window.D3_BUY_PASS(); } catch (e) { ok = false; }
  if (!ok) { showToast('결제를 마치지 못했어요'); return; }
  appState.hasPass = true;
  unlockBadge('archive_exp');
  saveState();
  closePassModal();
  Sound.fanfare();
  Confetti.fire(80);
  renderArchiveList();
  showToast('아카이브 패스를 시작했어요');
}

/* --- 자정 넘김 처리: 앱을 켜 둔 채 날짜가 바뀌어도 새 회차로 전환 --- */
function isHubVisible() {
  return !document.getElementById('screen-main').classList.contains('hidden');
}

function checkDayRollover() {
  const k = todayKey();
  if (k === REAL_TODAY_KEY) return;
  const oldKey = REAL_TODAY_KEY;
  REAL_TODAY_KEY = k;
  // 게임 중이면 허브로 돌아올 때 전환. 연속 기록 판정도 그때 함 —
  // 자정 전에 시작한 게임을 자정 뒤에 끝내도 시작한 날 출석으로 치기 위해
  if (isHubVisible()) applyRollover(oldKey);
  else if (!pendingRollover) pendingRollover = oldKey;
}

function applyRollover(oldKey) {
  pendingRollover = null;
  refreshStreak();
  recordVisit();
  if (activeDateKey === oldKey) activeDateKey = REAL_TODAY_KEY;
  renderHub();
  if (!document.getElementById('tab-archive').classList.contains('hidden')) renderArchiveList();
  showToast('새 회차가 열렸어요');
  if (appState.shieldJustUsed) {
    const n = appState.shieldJustUsed; delete appState.shieldJustUsed; saveState();
    setTimeout(() => showToast(`못 푼 ${n}일은 보호권으로 메워 연속 기록을 지켰어요`), 1600);
  }
}

function updateMidnightCountdown() {
  checkDayRollover();
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diff = Math.max(0, Math.floor((midnight - now) / 1000));
  const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const ss = String(diff % 60).padStart(2, '0');
  document.getElementById('midnight-timer').textContent = `${hh}:${mm}:${ss}`;
}

/* =========================================================================
   7. STATS & ACHIEVEMENTS MODAL
========================================================================= */
function openStatsModal() {
  Sound.click();
  document.getElementById('stat-total-cleared').textContent = appState.totalCleared || 0;
  document.getElementById('stat-streak').textContent = appState.streak || 0;
  document.getElementById('stat-best-streak').textContent = appState.bestStreak || 0;
  document.getElementById('stat-allclear').textContent = fullClearDays();

  renderPersonalStats();

  document.getElementById('badges-title').textContent = `업적 배지 ${BADGE_DEFS.filter(b => appState.badges.includes(b.id)).length} / ${BADGE_DEFS.length}`;
  const grid = document.getElementById('badges-grid');
  grid.innerHTML = BADGE_DEFS.map(b => {
    const earned = appState.badges.includes(b.id);
    return `
      <div class="rounded-2xl p-3 border ${earned ? 'bg-blue-50/70 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/30' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60 opacity-55'}">
        <div class="text-xl mb-1">${earned ? b.icon : '🔒'}</div>
        <div class="text-xs font-extrabold">${b.name}</div>
        <div class="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-0.5">${b.desc}</div>
      </div>
    `;
  }).join('');

  document.getElementById('modal-stats').classList.remove('hidden');
}

const CAL_SHADES = [
  'bg-slate-100 dark:bg-slate-800',
  'bg-blue-100 dark:bg-blue-900',
  'bg-blue-200 dark:bg-blue-800',
  'bg-blue-300 dark:bg-blue-700',
  'bg-blue-500 dark:bg-blue-500',
  'bg-indigo-600 dark:bg-indigo-400'
];

// 0~1 점수 목록 → 작은 꺾은선 그래프
function sparkline(vals) {
  if (vals.length < 2) return '';
  const w = 64, h = 20, n = vals.length;
  const pts = vals.map((v, i) => `${(i / (n - 1) * w).toFixed(1)},${(h - 2 - v * (h - 4)).toFixed(1)}`).join(' ');
  const last = pts.split(' ').pop().split(',');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="shrink-0"><polyline points="${pts}" fill="none" stroke="#6366f1" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="2.4" fill="#6366f1"/></svg>`;
}
function scoreOf(g, r) { try { return Math.max(0, Math.min(1, g.score(r))); } catch (e) { return 0; } }

function renderWeekReport() {
  const lv = levelInfo(appState.xp || 0);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    days.push({ key, label: '일월화수목금토'[d.getDay()], n: countDone(appState.days[key], key), total: dailyKeysFor(key).length, today: i === 0 });
  }
  const total = days.reduce((a, d) => a + d.n, 0);
  const active = days.filter(d => d.n > 0).length;
  // 이번 주 게임별 평균 점수 → 강점·약점
  const per = GAMES.map(g => {
    const sc = days.map(d => appState.days[d.key] && appState.days[d.key][g.key]).filter(Boolean).map(r => scoreOf(g, r));
    return { g, avg: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null };
  }).filter(x => x.avg != null).sort((a, b) => b.avg - a.avg);
  const best = per[0], worst = per.length > 1 ? per[per.length - 1] : null;
  const max = Math.max(...days.map(x => x.total || GAME_KEYS.length));
  document.getElementById('stats-week').innerHTML = `
    <div class="rounded-3xl p-4 text-white bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-lg mb-3">
      <div class="flex items-center justify-between">
        <div><div class="text-[0.6875rem] font-bold opacity-80">내 레벨</div><div class="text-[1.625rem] font-black leading-none mt-0.5">Lv.${lv.level}</div></div>
        <div class="text-right text-[0.6875rem] font-bold opacity-90">누적 ${(appState.xp || 0).toLocaleString()} XP<br>다음 레벨까지 ${lv.need - lv.cur} XP</div>
      </div>
      <div class="mt-2.5 h-2 rounded-full bg-white/25 overflow-hidden"><div class="h-full rounded-full bg-white" style="width:${Math.round(lv.cur / lv.need * 100)}%"></div></div>
    </div>
    <div class="soft-card p-4">
      <div class="flex items-baseline justify-between mb-3">
        <h3 class="text-[0.8125rem] font-extrabold">📅 주간 리포트</h3>
        <span class="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-bold">7일 중 ${active}일 · ${total}판</span>
      </div>
      <div class="flex items-end justify-between gap-1.5 h-24">
        ${days.map(d => `<div class="flex-1 flex flex-col items-center gap-1 h-full justify-end">
          <span class="text-[0.625rem] font-black text-slate-500 dark:text-slate-400">${d.n || ''}</span>
          <div class="w-full rounded-lg ${d.n ? 'bg-gradient-to-t from-indigo-500 to-violet-400' : 'bg-slate-100 dark:bg-slate-800'}" style="height:${Math.max(6, Math.round(d.n / max * 100))}%"></div>
          <span class="text-[0.6875rem] font-extrabold ${d.today ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400'}">${d.label}</span>
        </div>`).join('')}
      </div>
      ${best ? `<div class="grid grid-cols-2 gap-2 mt-3 text-[0.75rem]">
        <div class="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2"><div class="text-[0.6875rem] font-bold text-emerald-600 dark:text-emerald-300">💪 강한 게임</div><div class="font-extrabold mt-0.5">${best.g.icon} ${best.g.name} ${Math.round(best.avg * 100)}점</div></div>
        <div class="rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2"><div class="text-[0.6875rem] font-bold text-amber-600 dark:text-amber-300">🎯 연습할 게임</div><div class="font-extrabold mt-0.5">${worst ? `${worst.g.icon} ${worst.g.name} ${Math.round(worst.avg * 100)}점` : '더 풀어 보세요'}</div></div>
      </div>` : '<p class="mt-3 text-[0.75rem] text-slate-500 dark:text-slate-400">이번 주 기록이 아직 없어요.</p>'}
    </div>`;
}

function renderPersonalStats() {
  renderWeekReport();
  // 최근 30일 달력
  const cells = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    const n = countDone(appState.days[key], key), tot = dailyKeysFor(key).length;
    const shade = n === 0 ? 0 : Math.max(1, Math.round((n / tot) * 5));
    const today = i === 0 ? ' ring-2 ring-amber-400' : '';
    cells.push(`<div title="${key} · ${n}/${tot}" class="aspect-square rounded-md ${CAL_SHADES[shade]}${today}"></div>`);
  }
  document.getElementById('stats-calendar').innerHTML = cells.join('');

  // 게임별 기록
  const days = Object.values(appState.days);
  const rows = GAMES.map(g => {
    const keys = Object.keys(appState.days).sort();
    const rs = keys.map(k => appState.days[k] && appState.days[k][g.key]).filter(Boolean);
    const recent = rs.slice(-10).map(r => scoreOf(g, r));
    // 풀이 시간(최근 10번 평균) — 하루 분량·난이도를 실제 기록으로 맞추기 위한 측정
    const ts = g.key === 'sudoku' ? [] : rs.slice(-10).map(r => Number(r.timeSec)).filter(t => t > 0 && isFinite(t)); // 스도쿠는 하·중·상이 섞여 평균이 의미 없음
    const avgT = ts.length ? ts.reduce((a, b) => a + b, 0) / ts.length : null;
    return { icon: g.icon, name: g.name, plays: rs.length, text: rs.length ? g.stat(rs) : '', avgT, spark: sparkline(recent), avg: recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length * 100) : null };
  });
  document.getElementById('stats-games').innerHTML = rows.map(r => `
    <div class="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
      <div class="min-w-0"><div class="font-extrabold">${r.icon} ${r.name}${r.avg != null ? ` <span class="text-indigo-500 dark:text-indigo-300">${r.avg}점</span>` : ''}</div>
      <div class="text-[0.6875rem] text-slate-500 dark:text-slate-400 leading-snug">${r.plays ? `${r.plays}회 · ${r.text}${r.avgT != null ? ` · 평균 시간 ${fmtClock(r.avgT)}` : ''}` : '아직 기록 없음'}</div></div>
      ${r.spark}
    </div>`).join('');
}

function closeStatsModal() {
  document.getElementById('modal-stats').classList.add('hidden');
}

function randomizeDateSeed() {
  Sound.click();
  appState.seedOffset = (appState.seedOffset || 0) + 1;
  activeDateKey = REAL_TODAY_KEY;
  delete appState.days[REAL_TODAY_KEY];
  saveState();
  closeStatsModal();
  renderHub();
  showToast('새로운 문제 세트로 바꿨어요');
}

function resetTodayProgress() {
  Sound.click();
  stopAllTimers();
  delete appState.days[activeDateKey];
  saveState();
  closeStatsModal();
  renderHub();
  showToast('이번 회차 기록을 지웠어요');
}

/* =========================================================================
   8. SHARE RESULT MODAL & HIGH-DPI PNG CARD GENERATOR (800x1000)
========================================================================= */
let currentShareText = '';

function openResultModal({ icon, title, subtitle, trivia = '', shareText, cardContext, review = null }) {
  document.getElementById('res-again-btn').classList.toggle('hidden', !practice);
  document.getElementById('res-vs-btn').classList.toggle('hidden', !GAME_URL || Boolean(practice) || currentGameKey === 'weekend' || ['nonogram', 'maze', 'memory'].includes(currentGameKey));
  renderResultRank();
  const rv = document.getElementById('res-review-btn');
  rv.classList.toggle('hidden', !review);
  rv.onclick = review ? () => { document.getElementById('modal-result').classList.add('hidden'); review(); } : null;
  const icoEl = document.getElementById('res-icon');
  icoEl.textContent = icon;
  // 도장 쾅: 창을 열 때마다 다시 찍음. 실패한 판은 회색 도장
  const hubCard = Boolean(cardContext && cardContext.mode === 'hub');
  const mine = !hubCard && GAME_KEYS.includes(currentGameKey) ? getDayData(activeDateKey)[currentGameKey] : null;
  icoEl.classList.toggle('miss', !practice && Boolean(mine) && mine.won === false);
  icoEl.classList.remove('slam'); void icoEl.offsetWidth; icoEl.classList.add('slam');
  document.querySelector('#modal-result .res-sheet').dataset.game = hubCard ? '' : (currentGameKey || '');
  // 다음 판: 오늘 회차의 도장 게임을 막 끝냈을 때만
  const next = !practice && mine ? nextGameToPlay(getDayData(activeDateKey)) : null;
  const nb = document.getElementById('res-next-btn');
  const showNext = Boolean(next) && next.key !== currentGameKey;
  nb.classList.toggle('hidden', !showNext);
  nb.dataset.next = showNext ? next.key : '';
  nb.textContent = showNext ? `다음 도장 · ${next.name} ▶` : '';
  document.getElementById('res-title').textContent = title;
  document.getElementById('res-subtitle').textContent = subtitle;
  const triviaEl = document.getElementById('res-trivia');
  if (trivia) {
    triviaEl.textContent = `💡 ${trivia}`;
    triviaEl.classList.remove('hidden');
  } else {
    triviaEl.classList.add('hidden');
  }
  // 화면 미리보기에는 주소 줄을 숨김 (복사되는 텍스트에는 포함)
  document.getElementById('res-share-preview').textContent = shareText.replace(`${SHARE_TAIL}`, '');

  currentShareText = shareText;
  currentShareContext = cardContext;
  document.getElementById('modal-result').classList.remove('hidden');
}

function copyResultText() {
  Sound.click();
  copyToClipboard(currentShareText);
}

function closeResultModalAndGoHub() {
  document.getElementById('modal-result').classList.add('hidden');
  goHub();
}

function playNextFromResult() {
  const key = document.getElementById('res-next-btn').dataset.next;
  closeResultModalAndGoHub();
  // 3판을 막 채워 '오늘의 끝' 창이 뜨면 그 창을 먼저 보여 줌
  if (key && document.getElementById('modal-dayend').classList.contains('hidden')) openGame(key);
}

function openHubShareModal() {
  Sound.click();
  const meta = getActiveMeta();
  const t = getDayData(activeDateKey);
  const doneCount = countDone(t, activeDateKey);
  const total = dailyKeysFor(activeDateKey).length;
  const allClear = clearInfo(t).ok;
  if (doneCount === 0) {
    showToast('먼저 1개 이상 풀어 주세요');
    return;
  }

  const lines = GAMES.map((g, k) => `${k + 1}. ${g.icon} ${g.name}: ${t[g.key] ? g.share(t[g.key]) : '⬜ 미도전'}`);
  const tier = calcBrainTier(t);

  // 워들처럼: 오늘의 3판 칸 + 시간·연속 기록, 그 밖에 푼 게임 수 한 줄
  const trioK = trioFor(activeDateKey), tN = trioDone(t, activeDateKey);
  const tSec = trioK.reduce((a, k) => a + (t[k] ? parseFloat(t[k].timeSec) || 0 : 0), 0);
  const extra = dailyKeysFor(activeDateKey).filter(k => t[k] && !trioK.includes(k)).length;
  const shareText = `퍼즐 도장깨기 ${meta.episodeStr} · 오늘의 3판 ${tN}/3\n${trioShareLines(t, activeDateKey).join('\n')}\n⏱ ${fmtClock(tSec)} · 🔥 ${appState.streak}일${doneCount >= total ? `\n🏅 도장 ${total}개 완주` : extra ? `\n+ 도장 ${extra}개 더` : ''}${SHARE_TAIL}`;

  openResultModal({
    icon: doneCount >= total ? '🏅' : allClear ? '🏆' : '📋',
    title: doneCount >= total ? `오늘의 성적표 · 도장 ${total}개 완주` : `오늘의 성적표 · 3판 ${tN}/3${extra ? ` + ${extra}종` : ''}`,
    subtitle: `${meta.displayDate} · ${tier.label}`,
    shareText,
    cardContext: { mode: 'hub', meta, dayData: t, tier }
  });
}

async function openImageShareModal() {
  Sound.click();
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
  const canvas = document.getElementById('share-card-canvas');
  const ctx = canvas.getContext('2d');
  const W = 800, H = 1700;
  const meta = getActiveMeta();
  const t = getDayData(activeDateKey);
  const tier = calcBrainTier(t);

  // Dark premium gradient background
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e1b4b');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle glowing orbs
  const orb = ctx.createRadialGradient(650, 140, 10, 650, 140, 260);
  orb.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
  orb.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, W, H);

  // Border frame
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(36, 36, W - 72, H - 72, 36);
  ctx.stroke();

  // Header branding
  ctx.fillStyle = '#93c5fd';
  ctx.font = '800 24px Pretendard, sans-serif';
  ctx.fillText(`DAILY CHALLENGE  ${meta.episodeStr}`, 72, 110);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px Pretendard, sans-serif';
  ctx.fillText('퍼즐 도장깨기 성적표', 72, 172);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px Pretendard, sans-serif';
  ctx.fillText(`${meta.displayDate}  ·  🔥 ${appState.streak}일 연속 출석`, 72, 215);

  // Tier Badge Pill
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.beginPath();
  ctx.roundRect(72, 250, 320, 64, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 28px Pretendard, sans-serif';
  ctx.fillText(`🧠 ${tier.label}`, 100, 292);

  // 게임별 결과 (8줄)
  const rows = GAMES.map(g => ({ icon: g.icon, name: g.name, val: t[g.key] ? g.share(t[g.key]) : '미도전' }));

  rows.forEach((r, i) => {
    const y = 350 + i * 92;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(72, y, W - 144, 76, 22);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px Pretendard, sans-serif';
    ctx.fillText(`${r.icon}  ${r.name}`, 102, y + 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = r.val === '미도전' ? '#64748b' : '#e2e8f0';
    ctx.font = '700 24px Pretendard, sans-serif';
    ctx.fillText(r.val, W - 102, y + 48);
    ctx.textAlign = 'left';
  });

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '700 22px Pretendard, sans-serif';
  ctx.fillText('나보다 잘할 수 있어? 퍼즐 도장깨기에서 도전해 봐!', 72, H - 90);

  const dataUrl = canvas.toDataURL('image/png');
  document.getElementById('share-card-img').src = dataUrl;
  document.getElementById('modal-image').classList.remove('hidden');
}

function closeImageModal() {
  document.getElementById('modal-image').classList.add('hidden');
}

// 모바일(특히 아이폰·앱 내 웹뷰)은 다운로드 링크가 거의 동작하지 않으므로 공유 시트를 먼저 시도
async function downloadShareCard() {
  Sound.click();
  const canvas = document.getElementById('share-card-canvas');
  const fileName = `daily3min_${activeDateKey}.png`;
  try {
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (blob && navigator.canShare) {
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: '퍼즐 도장깨기 성적표' });
        showToast('성적표 이미지를 공유했어요! 🖼️');
        return;
      }
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return; // 사용자가 공유 시트를 닫음
  }
  const link = document.createElement('a');
  link.download = fileName;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('성적표 이미지를 저장했어요');
}

function openGame(type) {
  Sound.click();
  const g = GAME_BY_KEY[type];
  if (!g) return;
  const t = getDayData(activeDateKey);
  if (t[type] && !t.progress[type] && !g.alwaysOpen) { g.show(t[type]); return; }
  currentGameKey = type;
  liveStartKey = activeDateKey === REAL_TODAY_KEY && !practice ? activeDateKey : null; // 오늘 회차를 연 날 (자정을 넘겨 끝내도 출석 인정)
  withHelp(type, () => g.open());
}
