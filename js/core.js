/* 퍼즐 도장깨기 — 기본: 날짜·저장·시드·출제표
   (index.html에서 나눈 파일: core → hub → classic → init 순서로 읽음) */
/* =========================================================================
   1. PROCEDURAL WEB AUDIO API SOUND ENGINE & HAPTICS
========================================================================= */
const Sound = {
  ctx: null,
  enabled: true,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  },
  vibrate(pattern) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  },
  tone(freq, duration, type = 'sine', vol = 0.08, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },
  click() {
    this.tone(520, 0.05, 'triangle', 0.05);
  },
  hint() {
    this.tone(660, 0.12, 'sine', 0.07, 0);
    this.tone(880, 0.18, 'sine', 0.07, 0.09);
    this.vibrate(15);
  },
  correct() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.16, 'triangle', 0.08, i * 0.07);
    });
    this.vibrate([20, 30, 20]);
  },
  wrong() {
    this.tone(180, 0.18, 'sawtooth', 0.07, 0);
    this.tone(140, 0.22, 'sawtooth', 0.06, 0.08);
    this.vibrate([40, 25, 40]);
  },
  tick() {
    this.tone(900, 0.03, 'sine', 0.025);
  },
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.08, 0.16, 0.24, 0.36, 0.46];
    notes.forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.09, delays[i]));
    this.vibrate([30, 40, 30, 40, 80]);
  }
};

/* =========================================================================
   2. CONFETTI PARTICLE ENGINE
========================================================================= */
// 난이도 표시는 한국어로
const DIFF_LABEL = { EASY: '쉬움', MEDIUM: '보통', NORMAL: '보통', HARD: '어려움', EXPERT: '최상' };
function diffLabel(d) { return DIFF_LABEL[String(d || '').toUpperCase()] || d || ''; }
const Confetti = {
  particles: [],
  running: false,
  fire(count = 70) {
    if (!window.D3_CONFETTI) return; // 토스 UX 가이드: 파티클 효과를 쓰지 않음 (예전 효과는 D3_CONFETTI로만 켬)
    const canvas = document.getElementById('confetti-canvas');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 160,
        y: canvas.height * 0.35,
        vx: (Math.random() - 0.5) * 12,
        vy: Math.random() * -11 - 3,
        size: Math.random() * 7 + 4,
        color: colors[i % colors.length],
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 12,
        alpha: 1
      });
    }
    if (!this.running) {
      this.running = true;
      this.loop();
    }
  },
  loop() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.rot += p.vrot;
      p.alpha -= 0.011;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    });
    this.particles = this.particles.filter(p => p.alpha > 0 && p.y < canvas.height + 20);
    if (this.particles.length > 0) {
      requestAnimationFrame(() => this.loop());
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.running = false;
    }
  }
};

/* =========================================================================
   3. DATE SEEDING, PERSISTENCE & ACHIEVEMENTS
========================================================================= */
const STORAGE_KEY = 'daily_3min_challenge_v2_prod';
// 광고·결제 스위치. 토스 광고·인앱결제 SDK를 붙이기 전까지는 둘 다 꺼 둠.
//  - 광고가 꺼져 있으면: 힌트는 그냥 보기, 지난 7일 회차는 모두 무료, 광고 재도전·이어 풀기는 숨김
//  - 결제가 꺼져 있으면: 아카이브 패스 안내를 모두 숨김
// (토스 빌드에서 window.D3_MONEY = { ads: true, pass: true } 로 켬)
const MONEY = Object.assign({ ads: false, pass: false }, window.D3_MONEY || {});
// 진짜 SDK 연결(훅)이 없으면 켜지지 않음 — 가짜 광고·가짜 결제가 다시 나올 수 없게
if (typeof window.D3_SHOW_REWARDED_AD !== 'function') MONEY.ads = false;
if (typeof window.D3_BUY_PASS !== 'function') MONEY.pass = false;
// 공유 링크: 토스 빌드에서는 토스 공유 링크(getTossShareLink)로 바꿈
// 토스 빌드(window.D3_TOSS)에서 공유 링크가 없으면 외부 주소(github.io)를 절대 내보내지 않음 — 앱인토스 외부 링크 금지
const GAME_URL = window.D3_SHARE_URL || (window.D3_TOSS ? '' : 'https://jiro2330-hub.github.io/daily3min/');
const SHARE_TAIL = GAME_URL ? `\n👉 ${GAME_URL}` : '';
const BASE_DATE = new Date(2026, 11, 4); // #001 기준일 (2026-12-04, 공개일)
// ⚠️ 출제 순서를 결정하는 값입니다. 출시 후에는 절대 바꾸지 마세요 (바꾸면 모든 회차의 문제가 바뀝니다).
const SEED_SALT = 'd3m-2026';
const GAME_KEYS = ['brainy', 'sudoku', 'pattern', 'number', 'quiz', 'rotate', 'fold', 'cube', 'blocks', 'mirror', 'view', 'pieces', 'rotate3d'];

function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function todayKey() { return formatDateKey(new Date()); }
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateKey(d);
}
function prevDayKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return formatDateKey(new Date(y, m - 1, d - 1));
}
// 출석으로 칠 날짜: 오늘 회차, 또는 자정 전에 시작해 자정 뒤에 끝낸 회차(게임 중 날짜가 바뀐 경우)
let liveStartKey = null; // 오늘 회차 게임을 연 날짜 (openGame에서 정함)
function attendKeyFor(dateKey) {
  if (dateKey === REAL_TODAY_KEY) return dateKey;
  // 어제 자정 전에 연 바로 그 게임을 자정 뒤에 끝낸 경우만 (며칠 묵힌 게임·자정 뒤에 새로 연 게임은 아님)
  if (pendingRollover && dateKey === pendingRollover && liveStartKey === dateKey && dateKey === prevDayKey(REAL_TODAY_KEY)) return dateKey;
  return null;
}
function recordVisit() {
  appState.visits = Array.isArray(appState.visits) ? appState.visits : [];
  if (!appState.firstOpen) appState.firstOpen = REAL_TODAY_KEY;
  if (appState.visits[appState.visits.length - 1] !== REAL_TODAY_KEY) { appState.visits.push(REAL_TODAY_KEY); appState.visits = appState.visits.slice(-120); saveState(); }
}
function dayIndexOf(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d) - BASE_DATE) / 86400000);
}

function getDateMeta(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dayIndex = dayIndexOf(dateKey);
  const episode = Math.max(1, dayIndex + 1);
  return {
    dateKey,
    dayIndex,
    preLaunch: dayIndex < 0,
    episode,
    episodeStr: `#${String(episode).padStart(3, '0')}`,
    displayDate: `${y}년 ${m}월 ${d}일`
  };
}

/* --- 시드 난수: 날짜별로 미리 섞어 둔 출제표(덱) 방식 ---
   문제 N개짜리 목록은 N일 동안 같은 문제가 다시 나오지 않고,
   한 바퀴를 다 돌면 새로운 순서로 다시 섞입니다. */
function hashStr(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rngFor(...parts) { return mulberry32(hashStr([SEED_SALT, ...parts].join('|'))); }
function seededShuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const deckCache = {};
function deckItem(name, size, slot) {
  const cycle = Math.floor(slot / size);
  const pos = ((slot % size) + size) % size;
  const key = `${name}|${size}|${cycle}`;
  if (!deckCache[key]) deckCache[key] = buildDeck(name, size, cycle);
  return deckCache[key][pos];
}
// 바퀴가 바뀌는 경계에서도 최근 문제가 바로 다시 나오지 않도록,
// 직전 바퀴 후반부에 나온 문제는 이번 바퀴 후반부로 보냄 → 같은 문제 재등장 간격 최소 N/2일
function buildDeck(name, size, cycle) {
  const rng = rngFor('deck', name, size, cycle);
  const shuffled = seededShuffle([...Array(size).keys()], rng);
  if (cycle <= 0 || size < 4) return shuffled;
  const prevKey = `${name}|${size}|${cycle - 1}`;
  if (!deckCache[prevKey]) deckCache[prevKey] = buildDeck(name, size, cycle - 1);
  const half = Math.floor(size / 2);
  const recent = new Set(deckCache[prevKey].slice(size - half));
  return shuffled.filter(i => !recent.has(i)).concat(shuffled.filter(i => recent.has(i)));
}
// 현재 회차에서 count개의 문제 번호를 뽑습니다 (exclude에 있는 번호는 제외).
// 문제에 since(공개일, 'YYYY-MM-DD')가 있으면 그날부터 출제 대상에 들어갑니다.
// → 출시 후 문제를 추가해도 지난 회차(아카이브)의 문제는 바뀌지 않습니다.
function pickDaily(name, pool, count = 1, exclude = [], opts = {}) {
  const meta = getActiveMeta();
  const eligible = [];
  let epochKey = '';
  pool.forEach((item, i) => {
    if (!item.since || item.since <= meta.dateKey) {
      eligible.push(i);
      if (item.since && item.since > epochKey) epochKey = item.since;
    }
  });
  const size = eligible.length;
  if (size === 0) return [];
  const epochStart = epochKey ? dayIndexOf(epochKey) : 0;
  const deckName = `${name}@${epochKey || 'base'}`;
  const ex = new Set(exclude);
  const usedKeys = new Set(opts.excludeKeys || []); // keyFn: 같은 값(학습 포인트 등)은 하루에 한 번만
  const out = [];
  // keyFn으로 건너뛸 수 있을 때는 하루 몫의 칸을 2배로 잡아 다음 날 칸을 침범하지 않게 함
  const stride = opts.keyFn ? count * 2 : count;
  let slot = (meta.slotIndex - epochStart) * stride;
  // 무한 연습: 덱 순서 대신 연습 번호로 섞은 순서에서 뽑음 (기록용 덱과 무관)
  const order = practice ? seededShuffle([...Array(size).keys()], rngFor('practice', name, practice.seed)) : null;
  if (practice) slot = 0;
  // newFirst: 새 묶음이 열린 뒤 첫 바퀴는 새로 들어온 문제부터 (예전 문제가 바로 다시 나오는 것 방지)
  let nfDeck = null;
  if (opts.newFirst && epochKey && !practice) {
    const k = `nf|${deckName}|${size}`;
    if (!deckCache[k]) {
      const nw = [], old = [];
      eligible.forEach((pi, pos) => (pool[pi].since === epochKey ? nw : old).push(pos));
      const rng = rngFor('deck-nf', deckName, size);
      deckCache[k] = seededShuffle(nw, rng).concat(seededShuffle(old, rng));
    }
    nfDeck = deckCache[k];
  }
  const limit = slot + stride + size * 2;
  while (out.length < count && slot < limit) {
    const i = eligible[order ? order[slot % size] : nfDeck && slot >= 0 && slot < size ? nfDeck[slot] : deckItem(deckName, size, slot)];
    const k = opts.keyFn ? opts.keyFn(pool[i]) : null;
    if (!out.includes(i) && !ex.has(i) && !(k !== null && usedKeys.has(k))) {
      out.push(i);
      if (k !== null) usedKeys.add(k);
    }
    slot++;
  }
  return out;
}

const SHIELD_MAX = 2; // 연속 기록 보호권 최대 장수
function defaultState() {
  return {
    streak: 0,
    bestStreak: 0,
    lastPlayedDate: null,
    totalCleared: 0,
    totalPlayed: 0,
    allClearCount: 0,
    unlockedArchives: [],
    hasPass: false,
    sound: true,
    theme: 'system', // 'system'(기기 설정 따름) | 'light' | 'dark'
    seedOffset: 0,
    badges: [],
    days: {}
  };
}

// 저장값 모양 검사: 깨진 값(null·문자열·배열 등)은 기본값으로 바로잡아 앱이 멈추지 않게 함 (불러오기·백업 복원 공통)
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function sanitizeState(data) {
  const st = defaultState();
  if (!isObj(data)) return st;
  Object.assign(st, data);
  ['streak', 'bestStreak', 'totalCleared', 'totalPlayed', 'allClearCount', 'seedOffset'].forEach(k => {
    const n = Number(st[k]); st[k] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  });
  ['attendDays', 'xp', 'shields', 'practiceCount'].forEach(k => {
    if (st[k] == null) return; const n = Number(st[k]); st[k] = Number.isFinite(n) && n >= 0 ? n : 0;
  });
  if (st.shields > SHIELD_MAX) st.shields = SHIELD_MAX;
  ['badges', 'unlockedArchives', 'visits', 'shieldLog'].forEach(k => {
    if (st[k] == null) return; st[k] = Array.isArray(st[k]) ? st[k].filter(x => typeof x === 'string') : [];
  });
  if (!Array.isArray(st.badges)) st.badges = [];
  if (!Array.isArray(st.unlockedArchives)) st.unlockedArchives = [];
  ['weekend', 'weekendProg', 'rank', 'maze', 'nonogram', 'memory', 'dayEndShown', 'stamps'].forEach(k => {
    if (st[k] != null && !isObj(st[k])) delete st[k];
  });
  if (st.rank && !isObj(st.rank.mine)) st.rank.mine = {};
  if (!(typeof st.lastPlayedDate === 'string' && DATE_RE.test(st.lastPlayedDate)) || st.lastPlayedDate > todayKey()) st.lastPlayedDate = null; // 미래 날짜(시계 오류)는 지움
  if (st.challenges != null && !Array.isArray(st.challenges)) delete st.challenges;
  if (st.seenHelp != null && !isObj(st.seenHelp)) delete st.seenHelp;
  if (!['system', 'light', 'dark'].includes(st.theme)) st.theme = 'system';
  const days = isObj(st.days) ? st.days : {};
  st.days = {};
  Object.entries(days).forEach(([dk, d]) => {
    if (!DATE_RE.test(dk) || !isObj(d)) return;
    if (!isObj(d.progress)) d.progress = {};
    Object.keys(d.progress).forEach(g => { if (!isObj(d.progress[g])) delete d.progress[g]; });
    GAME_KEYS.forEach(g => { if (d[g] != null && !isObj(d[g])) delete d[g]; });
    if (d.hintUsed != null && !isObj(d.hintUsed)) delete d.hintUsed;
    st.days[dk] = d;
  });
  return st;
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch (e) {}
  return defaultState();
}
// 오래된 날짜 정리: 끝내지 못한 진행 기록 등 다시 쓰지 않는 것만 지움 (결과·점수는 남김)
// deep=true(저장 공간 부족)면 지난 풀이의 '내가 고른 답' 같은 세부 기록도 지움
function compactOld(keepDays, deep) {
  const cut = formatDateKey(new Date(Date.now() - keepDays * 86400000));
  let changed = false;
  Object.entries(appState.days || {}).forEach(([dk, d]) => {
    if (dk >= cut) return;
    if (d.progress && Object.keys(d.progress).length) { d.progress = {}; changed = true; }
    if (deep) GAME_KEYS.forEach(g => { const r = d[g]; if (r) ['picks', 'log', 'refs', 'results'].forEach(f => { if (r[f] !== undefined) { delete r[f]; changed = true; } }); });
  });
  if (appState.dayEndShown) Object.keys(appState.dayEndShown).forEach(k => { if (k < cut) { delete appState.dayEndShown[k]; changed = true; } });
  if (appState.weekendProg) Object.keys(appState.weekendProg).forEach(k => { if (k < cut) { delete appState.weekendProg[k]; changed = true; } });
  return changed;
}

let appState = loadState();
// 예전 '모의 결제'로 켜진 패스는 진짜 결제가 아니므로 무효 (진짜 결제는 인앱결제 SDK로 확인)
if (appState.hasPass && !MONEY.pass) { appState.hasPass = false; saveState(); }
let REAL_TODAY_KEY = todayKey();
let activeDateKey = REAL_TODAY_KEY;
let pendingUnlockDateKey = null;
let pendingRollover = null; // 게임 중 자정이 지나면 허브로 돌아올 때 적용
let currentShareContext = null; // { mode: 'hub' | 'single', ... }

let saveFailNoticed = false;
function saveState() {
  appState.savedAt = Date.now(); // 다른 탭·잠들었던 탭이 더 새 기록을 덮지 않게 비교용
  const write = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  try { write(); return true; } catch (e) {}
  // 저장 공간이 가득 찼으면 오래된 세부 기록을 줄이고 다시 저장
  try { compactOld(30, true); write(); return true; } catch (e) {}
  if (!saveFailNoticed && typeof showToast === 'function') {
    saveFailNoticed = true;
    showToast('저장 공간이 부족해 기록을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요');
  }
  return false;
}

let practice = null; // { key, seed, box } — 무한 연습 중일 때만
function getActiveMeta() {
  const meta = getDateMeta(activeDateKey);
  if (practice) return { ...meta, slotIndex: 500000 + practice.seed, seedKey: `practice#${practice.seed}` };
  const offset = activeDateKey === REAL_TODAY_KEY ? (appState.seedOffset || 0) : 0;
  return {
    ...meta,
    slotIndex: meta.dayIndex + offset * 1000,
    seedKey: offset ? `${activeDateKey}#${offset}` : activeDateKey
  };
}

function getDayData(dateKey = activeDateKey) {
  if (practice && dateKey === activeDateKey) return practice.box;
  if (!appState.days[dateKey]) {
    appState.days[dateKey] = { allClearRecorded: false, progress: {} };
  }
  if (!appState.days[dateKey].progress) appState.days[dateKey].progress = {};
  return appState.days[dateKey];
}
/* ---------- 하루 도장 7개 (2026-12-26 회차부터) ----------
   번뜩 사고력·도형 추리·타겟 넘버·스도쿠 + 공간 지각 3개. 공간 지각 8종은 비슷한 것끼리 4묶음으로 나눠
   날마다 한 묶음이 쉬고, 묶음 안에서는 날마다 번갈아 나옴. 맞춤법·상식과 나머지 공간 지각은 '더 풀기'(도장 밖).
   그 전 회차는 13종 그대로 (문제는 바꾸지 않고, 어떤 게임이 도장인지만 정함) */
const DAILY7_SINCE = '2026-12-26';
const DAILY7_BRAIN = ['brainy', 'pattern', 'number', 'sudoku'];
const SPACE_GROUPS = [['rotate', 'rotate3d'], ['fold', 'mirror'], ['blocks', 'view'], ['cube', 'pieces']];
const dailyKeyCache = {};
function isDaily7(dateKey) { return Boolean(dateKey) && dateKey >= DAILY7_SINCE; }
function dailySpaceFor(dateKey) {
  const i = Math.max(0, dayIndexOf(dateKey) - dayIndexOf(DAILY7_SINCE));
  const rest = i % 4, turn = Math.floor(i / 4);
  return SPACE_GROUPS.filter((g, gi) => gi !== rest).map(g => g[turn % g.length]);
}
function dailyKeysFor(dateKey = activeDateKey) {
  if (!isDaily7(dateKey)) return GAME_KEYS;
  if (!dailyKeyCache[dateKey]) dailyKeyCache[dateKey] = DAILY7_BRAIN.concat(dailySpaceFor(dateKey));
  return dailyKeyCache[dateKey];
}
// 그날 도장(완주 대상) 중 푼 개수. 도장 밖(더 풀기)은 세지 않음
function countDone(dayData, dateKey = activeDateKey) {
  return dayData ? dailyKeysFor(dateKey).filter(k => Boolean(dayData[k])).length : 0;
}
function playedCount(dayData) { return dayData ? GAME_KEYS.filter(k => Boolean(dayData[k])).length : 0; }
function hasAnyPlay(dayData) {
  return Boolean(dayData) && (playedCount(dayData) > 0 || Object.keys(dayData.progress || {}).length > 0);
}

/* --- 진행 중 상태(이어하기) 저장: 나갔다 들어와도 처음부터 다시 풀 수 없음 --- */
// 주말 마스터는 토·일이 같은 문제라 날짜가 아니라 '그 주 토요일' 키 아래에 따로 저장
let weekendActiveKey = null; // startWeekend에서 정함 — 일요일 자정을 넘겨 끝내도 같은 주로 기록
function weekendStore() {
  appState.weekendProg = appState.weekendProg && typeof appState.weekendProg === 'object' ? appState.weekendProg : {};
  return appState.weekendProg;
}
function getProgress(game) {
  if (game === 'weekend' && !practice) return (weekendActiveKey && weekendStore()[weekendActiveKey]) || null;
  return getDayData().progress[game] || null;
}
function setProgress(game, data) {
  if (game === 'weekend' && !practice) { if (weekendActiveKey) weekendStore()[weekendActiveKey] = data; saveState(); return; }
  getDayData().progress[game] = data; saveState();
}
function clearProgress(game) {
  if (game === 'weekend' && !practice) { if (weekendActiveKey) delete weekendStore()[weekendActiveKey]; return; }
  delete getDayData().progress[game];
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// 마지막 플레이가 어제·오늘이 아니면 연속 출석을 0으로 되돌림.
// 단, 연속 기록 보호권(7일 연속마다 1장, 최대 2장)이 빠진 날 수만큼 있으면 자동으로 써서 기록을 지킴
function daysBetween(a, b) { // 날짜 키 a → b 사이 일 수
  const p = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}
function refreshStreak() {
  if (appState.lastPlayedDate && appState.lastPlayedDate > REAL_TODAY_KEY) { appState.lastPlayedDate = null; appState.streak = 0; saveState(); } // 시계가 틀렸던 기록
  if (appState.lastPlayedDate && appState.lastPlayedDate !== REAL_TODAY_KEY && appState.lastPlayedDate !== yesterdayKey()) {
    const missed = daysBetween(appState.lastPlayedDate, REAL_TODAY_KEY) - 1; // 어제까지 빠진 날 수
    const shields = appState.shields || 0;
    if (appState.streak > 0 && missed >= 1 && missed <= shields) {
      appState.shields = shields - missed;
      appState.shieldLog = (appState.shieldLog || []).concat([...Array(missed).keys()].map(i => {
        const [y, m, d] = appState.lastPlayedDate.split('-').map(Number); return formatDateKey(new Date(y, m - 1, d + 1 + i));
      })).slice(-30);
      appState.lastPlayedDate = yesterdayKey(); // 빠진 날은 보호권으로 메움 (연속 일수는 늘지 않음)
      appState.shieldJustUsed = missed;
      saveState();
      return;
    }
    if (appState.streak !== 0) {
      appState.streak = 0;
      saveState();
    }
  }
}

const BADGE_DEFS = [
  { id: 'maze_all', icon: '🌀', name: '미로 탐험가', desc: '하루에 미로 3판 모두 탈출' },
  { id: 'memory_master', icon: '🧠', name: '사진 기억력', desc: '기억력 매트릭스 12라운드 완주' },
  { id: 'nono_all', icon: '🖼️', name: '그림 완성가', desc: '하루에 노노그램 3판 모두 완성' },
  { id: 'weekend_master', icon: '🏅', name: '주말 마스터', desc: '주말 공간 마스터 8문제 모두 정답' },
  { id: 'first_step', icon: '👣', name: '첫 발걸음', desc: '첫 퍼즐 1개 클리어' },
  { id: 'all_clear', icon: '🏆', name: '오늘 완료', desc: '오늘의 3판을 모두 풀기' },
  { id: 'all13', icon: '👑', name: '첫 완주', desc: '하루 도장을 모두 깨기' },
  { id: 'no_hint', icon: '🧠', name: '노힌트 천재', desc: '힌트 없이 스도쿠 완성' },
  { id: 'speedrunner', icon: '⚡', name: '스피드러너', desc: '숫자조합 15초 이내 클리어' },
  { id: 'streak_3', icon: '🔥', name: '3일 연속 출석', desc: '3일 연속 챌린지 참여' },
  { id: 'archive_exp', icon: '🕰️', name: '아카이브 탐험가', desc: '지난 회차를 한 번 이상 열기' },
  { id: 'streak_7', icon: '📅', name: '일주일 개근', desc: '7일 연속 챌린지 참여' },
  { id: 'streak_30', icon: '🗓️', name: '한 달 개근', desc: '30일 연속 챌린지 참여' },
  { id: 'level_5', icon: '⭐', name: '레벨 5 달성', desc: '경험치를 모아 Lv.5' },
  { id: 'level_10', icon: '🌟', name: '레벨 10 달성', desc: '경험치를 모아 Lv.10' },
  { id: 'brainy_perfect', icon: '💡', name: '번뜩 천재', desc: '번뜩 사고력 5문제 모두 한 번에 정답' },
  { id: 'sudoku_hard', icon: '👑', name: '스도쿠 상급자', desc: '스도쿠 상(어려움) 완성' },
  { id: 'space_all', icon: '📐', name: '공간 지각 마스터', desc: '하루에 공간 지각 8종 모두 완료' },
  // 오래 하는 사람을 위한 목표
  { id: 'stamp_month', icon: '🗓️', name: '이달의 도장판', desc: '한 달에 오늘의 3판 도장 22개 모으기' },
  { id: 'attend_30', icon: '🌱', name: '출석 30일', desc: '누적 30일 출석' },
  { id: 'attend_100', icon: '🌳', name: '출석 100일', desc: '누적 100일 출석' },
  { id: 'full_10', icon: '🏅', name: '완주 10번', desc: '하루 도장을 모두 깬 날 10번' },
  { id: 'streak_100', icon: '💯', name: '백일 개근', desc: '100일 연속 참여' }
];

function unlockBadge(id) {
  if (!appState.badges.includes(id)) {
    appState.badges.push(id);
    const def = BADGE_DEFS.find(b => b.id === id);
    if (def) showToast(`🏅 업적 달성: ${def.name}!`);
  }
}

// 결과 기록. 이미 기록된 게임은 overwrite 옵션(퀴즈 재도전)이 없으면 다시 기록하지 않음.
function recordGameCompletion(gameKey, resultObj, opts = {}) {
  if (practice) {
    // 연습: 기록·연속 출석·올클리어에 넣지 않음
    if (practice.box[gameKey]) return false;
    practice.box[gameKey] = resultObj;
    practice.box.progress[gameKey] = null;
    appState.practiceCount = (appState.practiceCount || 0) + 1;
    addXp(5);
    if (resultObj.won !== false) { Sound.correct(); Confetti.fire(40); }
    saveState();
    return true;
  }
  const dayData = getDayData(activeDateKey);
  const prev = dayData[gameKey];
  if (prev && !opts.overwrite) return false;

  dayData[gameKey] = resultObj;
  clearProgress(gameKey);
  if (gameKey === 'sudoku') Object.entries(resultObj.levels || {}).forEach(([k, lv]) => submitRank(`sudoku:${k}`, lv));
  else submitRank(gameKey, resultObj);
  const won = resultObj.won !== false;
  const prevWon = Boolean(prev) && prev.won !== false;

  if (!prev) {
    appState.totalPlayed = (appState.totalPlayed || 0) + 1;
    const attendKey = attendKeyFor(activeDateKey);
    if (attendKey && appState.lastPlayedDate !== attendKey && !(appState.lastPlayedDate && appState.lastPlayedDate > attendKey)) {
      appState.streak = appState.lastPlayedDate === prevDayKey(attendKey) ? appState.streak + 1 : 1;
      appState.bestStreak = Math.max(appState.bestStreak || 0, appState.streak);
      appState.lastPlayedDate = attendKey;
      appState.attendDays = (appState.attendDays || 0) + 1;
      if (appState.streak % 7 === 0 && (appState.shields || 0) < SHIELD_MAX) {
        appState.shields = (appState.shields || 0) + 1;
        appState.shieldGotOn = attendKey;
        setTimeout(() => showToast(`${appState.streak}일 연속! 연속 기록 보호권을 1장 받았어요`), 1800);
      }
      if (appState.streak >= 3) unlockBadge('streak_3');
      if (appState.streak >= 7) unlockBadge('streak_7');
      if (appState.streak >= 30) unlockBadge('streak_30');
      if (appState.streak >= 100) unlockBadge('streak_100');
      if (appState.attendDays >= 30) unlockBadge('attend_30');
      if (appState.attendDays >= 100) unlockBadge('attend_100');
    }
  }
  if (won && !prevWon) {
    appState.totalCleared += 1;
    unlockBadge('first_step');
  }

  if (gameKey === 'sudoku' && resultObj.won && !resultObj.usedAd) {
    unlockBadge('no_hint');
  }
  if (gameKey === 'number' && resultObj.won && parseFloat(resultObj.timeSec) <= 15) {
    unlockBadge('speedrunner');
  }
  if (gameKey === 'brainy' && resultObj.total && resultObj.firstTry === resultObj.total) unlockBadge('brainy_perfect');
  if (gameKey === 'sudoku' && resultObj.levels && resultObj.levels.hard) unlockBadge('sudoku_hard');
  if (GAMES.filter(g => g.group === 'space').every(g => dayData[g.key])) unlockBadge('space_all');
  if (dailyKeysFor(activeDateKey).every(k => dayData[k])) {
    unlockBadge('all13');
    if (!dayData.fullClearShown && attendKeyFor(activeDateKey)) { // 오늘 완주 순간 (하루 한 번)
      dayData.fullClearShown = true;
      if (fullClearDays() >= 10) unlockBadge('full_10');
      setTimeout(() => showToast(`🏅 오늘 완주! 도장 ${dailyKeysFor(activeDateKey).length}개를 모두 깼어요`), 900);
    }
  }
  if (!prev) addXp(gameXp(gameKey, resultObj));

  if (clearInfo(dayData).ok && !dayData.allClearRecorded && attendKeyFor(activeDateKey)) { // 올클리어 집계는 그날 당일만(자정을 넘겨 끝낸 경우 포함)
    dayData.allClearRecorded = true;
    dayData.stampLive = true; // 그날 직접 찍은 도장 (아카이브로 나중에 푼 날은 흐린 도장 — 이달의 도장판 완성에 넣지 않음)
    appState.allClearCount = (appState.allClearCount || 0) + 1;
    unlockBadge('all_clear');
    if (typeof stampMonthInfo === 'function' && stampMonthInfo(activeDateKey.slice(0, 7)).live >= STAMP_GOAL) unlockBadge('stamp_month');
    Sound.fanfare();
    Confetti.fire(110);
  } else if (won) {
    Sound.correct();
    Confetti.fire(55);
  }

  saveState();
  renderHub();
  return true;
}
