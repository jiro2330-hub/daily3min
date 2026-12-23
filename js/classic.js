/* 퍼즐 도장깨기 — 도형 추리(1판)·숫자조합
   (index.html에서 나눈 파일: core → hub → classic → init 순서로 읽음) */
/* =========================================================================
   GAME: 3x3 도형·패턴 추리 (Deterministic Seeded SVG Matrix)
========================================================================= */
function svgArrow(deg, color) {
  return `<svg viewBox="0 0 64 64" class="w-11 h-11"><g transform="rotate(${deg} 32 32)"><path d="M32 10 L50 30 H38 V54 H26 V30 H14 Z" fill="${color}"/></g></svg>`;
}

function svgDots(count, color, shape = 'circle') {
  const pos = { 1: [[32, 32]], 2: [[20, 32], [44, 32]], 3: [[15, 32], [32, 32], [49, 32]] }[count];
  const items = pos.map(([cx, cy]) =>
    shape === 'circle'
      ? `<circle cx="${cx}" cy="${cy}" r="7.5" fill="${color}"/>`
      : `<rect x="${cx - 7}" y="${cy - 7}" width="14" height="14" rx="3" fill="${color}"/>`
  ).join('');
  return `<svg viewBox="0 0 64 64" class="w-12 h-12">${items}</svg>`;
}

function svgComposite(shape, style, deg, color) {
  const fill = style === 'solid' ? color : 'none';
  let el = '';
  if (shape === 'circle') el = `<circle cx="32" cy="32" r="17" fill="${fill}" stroke="${color}" stroke-width="4.5"/>`;
  else if (shape === 'square') el = `<rect x="16" y="16" width="32" height="32" rx="4" fill="${fill}" stroke="${color}" stroke-width="4.5"/>`;
  else el = `<polygon points="32,12 52,48 12,48" fill="${fill}" stroke="${color}" stroke-width="4.5" stroke-linejoin="round"/>`;
  const dot = style === 'dot' ? `<circle cx="32" cy="33" r="5" fill="${color}"/>` : '';
  return `<svg viewBox="0 0 64 64" class="w-11 h-11"><g transform="rotate(${deg} 32 32)">${el}${dot}</g></svg>`;
}

// 보기 순서를 섞고 정답 위치를 기록 (정답 칸이 매일 같은 자리에 있지 않도록)
function shuffleChoices(items, rng) {
  const s = seededShuffle(items, rng);
  return { choices: s.map(x => x.svg), answerIndex: s.findIndex(x => x.correct) };
}
function rotName(step) {
  const s = ((step % 360) + 360) % 360;
  return s === 90 ? '시계 방향으로 90°' : s === 270 ? '반시계 방향으로 90°' : '180°';
}

function svgShapeSized(shape, scale, color) {
  let el;
  if (shape === 'circle') el = `<circle cx="32" cy="32" r="${(17 * scale).toFixed(1)}" fill="${color}"/>`;
  else if (shape === 'square') { const s = 32 * scale; el = `<rect x="${(32 - s / 2).toFixed(1)}" y="${(32 - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" rx="3" fill="${color}"/>`; }
  else { const h = 36 * scale; el = `<polygon points="32,${(32 - h / 2).toFixed(1)} ${(32 + h * 0.58).toFixed(1)},${(32 + h / 2).toFixed(1)} ${(32 - h * 0.58).toFixed(1)},${(32 + h / 2).toFixed(1)}" fill="${color}"/>`; }
  return `<svg viewBox="0 0 64 64" class="w-12 h-12">${el}</svg>`;
}
const RING = [[14, 14], [32, 14], [50, 14], [50, 32], [50, 50], [32, 50], [14, 50], [14, 32]]; // 바깥 8칸, 시계 방향
function svgRing(pos, color) {
  const dots = RING.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === pos ? 8 : 3}" fill="${i === pos ? color : '#cbd5e1'}"/>`).join('');
  return `<svg viewBox="0 0 64 64" class="w-12 h-12">${dots}</svg>`;
}
function svgBits(bits, color) { // 3×3 작은 칸 (bits: 0/1 9개)
  const cells = bits.map((b, i) => `<rect x="${8 + (i % 3) * 17}" y="${8 + Math.floor(i / 3) * 17}" width="14" height="14" rx="2.5" fill="${b ? color : 'none'}" stroke="${b ? color : '#cbd5e1'}" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 64 64" class="w-12 h-12">${cells}</svg>`;
}

/* 도형 추리 생성기 — 난이도마다 규칙 2종 중 하나를 날짜별로 고름 (총 6종)
   EASY: 회전 / 크기 변화 · MEDIUM: 개수와 색 / 점의 이동 · HARD: 라틴 방진 / 겹치기(XOR) */
function generateDailyPatterns(rng) {
  const [c1, c2, c3] = seededShuffle(['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'], rng);
  const grid = f => { const out = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(r === 2 && c === 2 ? null : f(r, c)); return out; };

  // ---------- EASY ----------
  let q1;
  if (rng() < 0.5) {
    const startDeg = Math.floor(rng() * 4) * 90;
    const hStep = rng() < 0.5 ? 90 : 270;
    const vStep = [90, 180, 270][Math.floor(rng() * 3)];
    const ang = (r, c) => (startDeg + c * hStep + r * vStep) % 360;
    const ans = ang(2, 2);
    q1 = {
      cells: grid((r, c) => svgArrow(ang(r, c), c1)),
      ...shuffleChoices([0, 90, 180, 270].map(d => ({ svg: svgArrow(d, c1), correct: d === ans })), rng),
      hint: `오른쪽으로 한 칸 갈 때마다 ${rotName(hStep)}, 아래로 한 칸 갈 때마다 ${rotName(vStep)} 회전해요.`
    };
  } else {
    const shapes3 = seededShuffle(['circle', 'square', 'triangle'], rng);
    const grow = rng() < 0.5;
    const sc = grow ? [0.55, 0.8, 1.05] : [1.05, 0.8, 0.55];
    q1 = {
      cells: grid((r, c) => svgShapeSized(shapes3[r], sc[c], c1)),
      ...shuffleChoices([
        { svg: svgShapeSized(shapes3[2], sc[2], c1), correct: true },
        { svg: svgShapeSized(shapes3[2], sc[0], c1), correct: false },
        { svg: svgShapeSized(shapes3[2], sc[1], c1), correct: false },
        { svg: svgShapeSized(shapes3[0], sc[2], c1), correct: false }
      ], rng),
      hint: `가로줄마다 같은 도형이 오른쪽으로 갈수록 ${grow ? '커져요' : '작아져요'}.`
    };
  }

  // ---------- MEDIUM ----------
  let q2;
  if (rng() < 0.5) {
    const dotShape = rng() < 0.5 ? 'circle' : 'square';
    const increasing = rng() < 0.5;
    const cnt = c => (increasing ? c + 1 : 3 - c);
    const rowColors = [c1, c2, c3];
    const ansCnt = cnt(2);
    const others = [1, 2, 3].filter(n => n !== ansCnt);
    const wrongColor = rng() < 0.5 ? c1 : c2;
    q2 = {
      cells: grid((r, c) => svgDots(cnt(c), rowColors[r], dotShape)),
      ...shuffleChoices([
        { svg: svgDots(ansCnt, c3, dotShape), correct: true },
        { svg: svgDots(ansCnt, wrongColor, dotShape), correct: false },
        { svg: svgDots(others[0], c3, dotShape), correct: false },
        { svg: svgDots(others[1], c3, dotShape), correct: false }
      ], rng),
      hint: `오른쪽으로 갈수록 개수가 ${increasing ? '1→2→3개로 늘어나고' : '3→2→1개로 줄어들고'}, 각 가로줄은 같은 색을 유지해요.`
    };
  } else {
    const k = rng() < 0.5 ? 1 : 2;
    const dir = rng() < 0.5 ? 1 : -1;
    const step = k * dir;
    const starts = [0, 1, 2].map(() => Math.floor(rng() * 8));
    const pos = (r, c) => (((starts[r] + c * step) % 8) + 8) % 8;
    const ans = pos(2, 2);
    const wrong = [pos(2, 1), (ans + 4) % 8, (((ans + step) % 8) + 8) % 8, (((ans - 2 * step) % 8) + 8) % 8, (ans + 2) % 8]
      .filter((v, i, a) => v !== ans && a.indexOf(v) === i).slice(0, 3);
    q2 = {
      cells: grid((r, c) => svgRing(pos(r, c), c2)),
      ...shuffleChoices([{ svg: svgRing(ans, c2), correct: true }, ...wrong.map(w => ({ svg: svgRing(w, c2), correct: false }))], rng),
      hint: `가로줄마다 오른쪽으로 한 칸 갈 때마다 점이 ${dir > 0 ? '시계' : '반시계'} 방향으로 ${k}칸씩 움직여요.`
    };
  }

  // ---------- HARD ----------
  let q3;
  if (rng() < 0.5) {
    const shapes = seededShuffle(['circle', 'square', 'triangle'], rng);
    const styles = seededShuffle(['solid', 'outline', 'dot'], rng);
    const s1 = Math.floor(rng() * 3);
    const s2 = Math.floor(rng() * 3);
    const shOf = (r, c) => (r + c + s1) % 3;
    const stOf = (r, c) => (2 * r + c + s2) % 3;
    const aSh = shOf(2, 2), aSt = stOf(2, 2);
    const oSh = (aSh + 1 + Math.floor(rng() * 2)) % 3;
    const oSt = (aSt + 1 + Math.floor(rng() * 2)) % 3;
    q3 = {
      cells: grid((r, c) => svgComposite(shapes[shOf(r, c)], styles[stOf(r, c)], 0, c2)),
      ...shuffleChoices([
        { svg: svgComposite(shapes[aSh], styles[aSt], 0, c2), correct: true },
        { svg: svgComposite(shapes[aSh], styles[oSt], 0, c2), correct: false },
        { svg: svgComposite(shapes[oSh], styles[aSt], 0, c2), correct: false },
        { svg: svgComposite(shapes[3 - aSh - oSh], styles[3 - aSt - oSt], 0, c2), correct: false }
      ], rng),
      hint: '각 가로줄과 세로줄에 원·네모·세모와 채우기(채움/테두리/중앙점)가 한 번씩만 나와요.'
    };
  } else {
    const randBits = () => { let b; do { b = Array.from({ length: 9 }, () => (rng() < 0.42 ? 1 : 0)); } while (b.filter(Boolean).length < 2); return b; };
    const xor = (a, b) => a.map((v, i) => v ^ b[i]);
    const rows = [];
    for (let r = 0; r < 3; r++) {
      for (let tries = 0; tries < 200; tries++) {
        const a = randBits(), b = randBits(), x = xor(a, b);
        const and = a.map((v, i) => v & b[i]);
        if (x.filter(Boolean).length < 2 || !and.some(Boolean)) continue; // 겹치는 칸이 있어야 규칙이 보임
        rows[r] = [a, b, x];
        break;
      }
    }
    const [a, b, x] = rows[2];
    const flip = x.slice(); const fi = Math.floor(rng() * 9); flip[fi] ^= 1;
    const cand = [a.map((v, i) => v | b[i]), a.map((v, i) => v & b[i]), flip, b.map((v, i) => v ^ (i % 2 ? 0 : a[i]))];
    const key = arr => arr.join('');
    const wrong = cand.filter((w, i, arr) => key(w) !== key(x) && w.some(Boolean) && arr.findIndex(z => key(z) === key(w)) === i).slice(0, 3);
    q3 = {
      cells: grid((r, c) => svgBits(rows[r][c], c3)),
      ...shuffleChoices([{ svg: svgBits(x, c3), correct: true }, ...wrong.map(w => ({ svg: svgBits(w, c3), correct: false }))], rng),
      hint: '가로줄마다 첫째·둘째 칸을 겹치면 셋째 칸이 돼요. 둘 다 칠해진 칸은 지워지고, 한쪽만 칠해진 칸만 남아요.'
    };
  }

  return [
    { diff: 'EASY', ...q1 },
    { diff: 'MEDIUM', ...q2 },
    { diff: 'HARD', ...q3 }
  ];
}

let patternState = { questions: [], step: 0, results: [], hintShown: false, startTime: 0, timerId: null, advanceTimer: null, busy: false, finished: true };

function savePatternProgress() {
  setProgress('pattern', { results: patternState.results, picks: patternState.picks, hintShown: patternState.hintShown, startTime: patternState.startTime });
}

function updatePatternTimer() {
  const sec = Math.floor((Date.now() - patternState.startTime) / 1000);
  document.getElementById('pattern-timer').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function initPatternGame() {
  const meta = getActiveMeta();
  const saved = getProgress('pattern');
  patternState = {
    questions: patternQuestionsFor(meta),
    results: saved ? saved.results.slice() : [],
    picks: saved && saved.picks ? saved.picks.slice() : [],
    hintShown: saved ? Boolean(saved.hintShown) : false,
    startTime: saved ? saved.startTime : Date.now(),
    step: 0,
    timerId: null,
    advanceTimer: null,
    busy: false,
    finished: false
  };
  patternState.step = patternState.results.length;
  document.getElementById('pattern-review-nav').classList.add('hidden');
  document.getElementById('pattern-ad-hint-btn').classList.remove('hidden');
  if (patternState.step >= 3) { finishPatternGame(); return false; }
  if (saved) showToast('이어서 풀어요');
  else savePatternProgress();

  renderPatternUI();
  clearInterval(patternState.timerId);
  updatePatternTimer();
  patternState.timerId = setInterval(updatePatternTimer, 250);
  return true;
}

function renderPatternUI() {
  const q = patternState.questions[patternState.step];
  document.getElementById('pattern-step-badge').textContent = `${patternState.step + 1}/3`;
  document.getElementById('pattern-progress').style.width = `${(patternState.results.length / 3) * 100}%`;
  document.getElementById('pattern-diff-badge').textContent = diffLabel(q.diff);

  document.getElementById('pattern-dots').innerHTML = [0, 1, 2].map(i => {
    if (i < patternState.results.length) {
      return `<span class="w-3 h-3 rounded-full ${patternState.results[i] ? 'bg-emerald-500' : 'bg-rose-400'}"></span>`;
    }
    return `<span class="w-3 h-3 rounded-full ${i === patternState.step ? 'bg-indigo-600 ring-2 ring-indigo-300' : 'bg-slate-200 dark:bg-slate-700'}"></span>`;
  }).join('');

  document.getElementById('pattern-grid').innerHTML = q.cells.map(svg => {
    if (!svg) return `<div class="pat-q">?</div>`;
    return `<div class="pat-cell">${svg}</div>`;
  }).join('');

  const rv = patternState.review, pick = rv ? patternState.picks[patternState.step] : undefined;
  document.getElementById('pattern-choices').innerHTML = q.choices.map((svg, idx) => {
    const mark = rv && idx === q.answerIndex ? 'style="border-color:#10b981"' : rv && idx === pick ? 'style="border-color:#f43f5e"' : '';
    const tag = rv && idx === q.answerIndex ? '<span class="absolute bottom-0.5 right-1 text-[0.5625rem] font-black text-emerald-600">정답</span>' : rv && idx === pick ? '<span class="absolute bottom-0.5 right-1 text-[0.5625rem] font-black text-rose-500">내 답</span>' : '';
    return `<button id="pattern-choice-${idx}" onclick="selectPatternChoice(${idx})" ${mark} class="tactile choice-card relative aspect-square flex items-center justify-center"><span class="absolute top-1 left-1.5 text-[0.625rem] font-black text-slate-400">${idx + 1}</span>${tag}${svg}</button>`;
  }).join('');

  const box = document.getElementById('pattern-hint-box');
  if (rv) {
    const mine = pick === undefined ? '' : pick === q.answerIndex ? ' · 맞혔어요 🟦' : ` · 내 답 ${pick + 1}번 🟥`;
    box.textContent = `✅ 정답 ${q.answerIndex + 1}번${mine} — ${q.hint}`;
    box.classList.remove('hidden');
  } else if (patternState.hintShown) {
    box.textContent = `💡 규칙 힌트: ${q.hint}`;
    box.classList.remove('hidden');
  } else {
    box.classList.add('hidden');
  }
  const adBtn = document.getElementById('pattern-ad-hint-btn');
  adBtn.disabled = patternState.hintShown;
  adBtn.classList.toggle('opacity-50', patternState.hintShown);
}

function applyPatternAdHint() {
  if (patternState.finished || patternState.hintShown) return;
  patternState.hintShown = true;
  savePatternProgress();
  renderPatternUI();
}

function selectPatternChoice(idx) {
  if (patternState.busy || patternState.finished || patternState.review) return;
  patternState.busy = true;
  const q = patternState.questions[patternState.step];
  const ok = idx === q.answerIndex;
  patternState.results.push(ok);
  patternState.picks.push(idx);
  patternState.hintShown = false;
  savePatternProgress();

  const chosen = document.getElementById(`pattern-choice-${idx}`);
  if (chosen) chosen.style.borderColor = ok ? '#10b981' : '#f43f5e';
  if (!ok) {
    const ansBtn = document.getElementById(`pattern-choice-${q.answerIndex}`);
    if (ansBtn) ansBtn.style.borderColor = '#10b981';
  }
  if (ok) { Sound.click(); showToast('정답이에요'); }
  else { Sound.wrong(); showToast('아쉽네요! 다음 문제로 🟥'); }

  if (patternState.results.length < 3) {
    patternState.advanceTimer = setTimeout(() => {
      patternState.step = patternState.results.length;
      patternState.busy = false;
      renderPatternUI();
    }, 600);
  } else {
    patternState.advanceTimer = setTimeout(finishPatternGame, 500);
  }
}

function finishPatternGame() {
  if (patternState.finished) return;
  patternState.finished = true;
  clearInterval(patternState.timerId);
  clearTimeout(patternState.advanceTimer);
  const results = patternState.results.slice(0, 3);
  const timeSec = Math.max(1, Math.floor((Date.now() - patternState.startTime) / 1000));
  const score = results.filter(Boolean).length;
  const emoji = results.map(r => (r ? '🟦' : '🟥')).join('');
  const grade = score === 3 ? 'S등급 두뇌' : score === 2 ? 'A등급 두뇌' : 'B등급 · 워밍업 필요';
  const res = { won: score >= 2, score, total: 3, picks: (patternState.picks || []).slice(0, 3), timeSec, ms: Date.now() - patternState.startTime, emoji, grade };
  recordGameCompletion('pattern', res);
  showPatternResultModal(res);
}

function showPatternResultModal(res) {
  const meta = getActiveMeta();
  const shareText = `🧩 퍼즐 도장깨기 도형 추리 ${meta.episodeStr}\n${res.emoji} (${res.score}/3 · ${res.timeSec}초)\n🏆 오늘의 두뇌: ${res.grade}\n\n3번 HARD 규칙 찾는데 몇 초 걸릴까? 🧠${SHARE_TAIL}`;
  openResultModal({
    icon: res.score === 3 ? '🧠' : '🧩',
    title: `${res.score} / 3 문제 정답!`,
    subtitle: `소요 시간 ${res.timeSec}초 · ${res.grade}`,
    review: () => reviewPattern(res),
    shareText
  });
}
function patternQuestionsFor(meta) {
  return (practice || meta.dateKey >= PAT2_SINCE ? generateDailyPatterns2 : generateDailyPatterns)(rngFor('pattern', meta.seedKey));
}
// 다 푼 도형 추리의 문제·정답 다시 보기
function reviewPattern(res) {
  clearInterval(patternState.timerId);
  const questions = patternQuestionsFor(getActiveMeta());
  const picks = (res && res.picks) || [];
  patternState = { questions, review: true, picks, results: (res && res.picks) ? picks.map((p, i) => p === questions[i].answerIndex) : [], step: 0, hintShown: false, finished: true, busy: false, timerId: null };
  document.getElementById('pattern-timer').textContent = res ? `${res.timeSec}초` : '';
  document.getElementById('pattern-review-nav').classList.remove('hidden');
  document.getElementById('pattern-ad-hint-btn').classList.add('hidden');
  renderPatternUI();
  switchScreen('screen-pattern');
}
function stepPatternReview(d) {
  if (!patternState.review) return;
  patternState.step = (patternState.step + d + 3) % 3;
  Sound.click();
  renderPatternUI();
}

/* =========================================================================
   GAME: 타겟 넘버 숫자조합 (날짜별 자동 생성)
========================================================================= */
/* --- 타겟 넘버 자동 생성기 ---
   날짜 시드로 숫자 4개를 뽑고, 정수만 쓰는 풀이가 존재하는 목표 숫자를 골라요.
   힌트는 실제 풀이의 첫 단계에서 자동으로 만들어지므로 '막다른 힌트'가 생기지 않아요. */
function solveIntegerTargets(nums) {
  const found = new Map(); // value -> { count, steps, expr }
  const rec = (items, steps) => {
    if (items.length === 1) {
      const v = items[0].v;
      const cur = found.get(v);
      if (cur) cur.count += 1;
      else found.set(v, { count: 1, steps, expr: items[0].e });
      return;
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue;
        const a = items[i], b = items[j];
        const rest = items.filter((_, k) => k !== i && k !== j);
        const ops = [];
        if (i < j) { ops.push(['+', a.v + b.v]); ops.push(['×', a.v * b.v]); }
        if (a.v - b.v > 0) ops.push(['−', a.v - b.v]);
        if (b.v > 1 && a.v % b.v === 0) ops.push(['÷', a.v / b.v]);
        for (const [op, v] of ops) {
          rec([...rest, { v, e: `(${a.e} ${op} ${b.e})` }], [...steps, [a.v, op, b.v, v]]);
        }
      }
    }
  };
  rec(nums.map(v => ({ v, e: String(v) })), []);
  return found;
}

// 숫자 뒤 목적격 조사 (12를, 6을, 30을 …)
function numJosa(n) {
  const last = Math.abs(n) % 10;
  if (last === 0) return '을';
  return [2, 4, 5, 9].includes(last) ? '를' : '을';
}

const NUMBER_LEVELS = [
  { key: 'easy', label: '쉬움 ★☆☆', min: 12, max: Infinity },
  { key: 'normal', label: '보통 ★★☆', min: 4, max: 11 },
  { key: 'hard', label: '어려움 ★★★', min: 1, max: 3 }
];

// 요일별 난이도: 월·화 쉬움 / 수·목·금 보통 / 토·일 어려움
const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
// 허브에 보여 줄 실제 난이도 (2판 계획 NUM2_PLAN 기준 — 예전 numberLevelFor는 1판 전용)
function numberPlanLabel(dateKey) {
  if (dateKey < NUM2_SINCE) { const l = numberLevelFor(dateKey); return `4개 숫자로 목표 만들기 · 오늘 ${l.label}`; }
  const [y, m, d] = dateKey.split('-').map(Number);
  const p = NUM2_PLAN[new Date(y, m - 1, d).getDay()];
  return `${p.cards}개 숫자로 목표 만들기 · 오늘 ${p.label}`;
}
function numberLevelFor(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  const level = wd === 1 || wd === 2 ? NUMBER_LEVELS[0] : wd === 0 || wd === 6 ? NUMBER_LEVELS[2] : NUMBER_LEVELS[1];
  return { ...level, weekday: WEEKDAY_KO[wd] };
}

/* ---------- 2판 (2026-12-10 회차부터): 카드 5장, 분수를 거쳐야 하는 문제 ---------- */
const NUM2_SINCE = '2026-12-10';
const NUM2_PLAN = { // 요일(0=일)별
  1: { cards: 4, mode: 'int', min: 3, max: 8, tmin: 12, tmax: 60, label: '보통 ★★☆' },
  2: { cards: 5, mode: 'rare', tmin: 25, tmax: 90, label: '어려움 ★★★ · 카드 5장' },
  3: { cards: 4, mode: 'frac', tmin: 10, tmax: 40, label: '어려움 ★★★ · 분수 필요' },
  4: { cards: 4, mode: 'int', min: 1, max: 2, tmin: 20, tmax: 99, label: '어려움 ★★★ · 풀이 1~2개' },
  5: { cards: 5, mode: 'rare', tmin: 40, tmax: 120, label: '어려움 ★★★ · 카드 5장' },
  6: { cards: 5, mode: 'rare', tmin: 80, tmax: 200, label: '최상 ★★★★ · 카드 5장' },
  0: { cards: 4, mode: 'frac', tmin: 15, tmax: 60, label: '최상 ★★★★ · 분수 필요' }
};
const fGcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const fMk = (n, d) => { const g = fGcd(n, d); return [n / g, d / g]; };
const fStr = ([n, d]) => (d === 1 ? String(n) : `${n}/${d}`);
// 분수까지 허용한 풀이: 정수 목표 → 첫 단계 풀이 하나
function solveRationalTargets(nums) {
  const found = new Map();
  const rec = (items, steps) => {
    if (items.length === 1) {
      const [n, d] = items[0].v;
      if (d === 1 && !found.has(n)) found.set(n, { steps, expr: items[0].e, frac: steps.some(st => st[3][1] !== 1) });
      else if (d === 1 && found.get(n) && !found.get(n).frac) { /* 정수 풀이 유지 */ }
      return;
    }
    for (let i = 0; i < items.length; i++) for (let j = 0; j < items.length; j++) {
      if (i === j) continue;
      const a = items[i], b = items[j], rest = items.filter((_, k) => k !== i && k !== j);
      const [an, ad] = a.v, [bn, bd] = b.v, ops = [];
      if (i < j) { ops.push(['+', fMk(an * bd + bn * ad, ad * bd)]); ops.push(['×', fMk(an * bn, ad * bd)]); }
      if (an * bd - bn * ad > 0) ops.push(['−', fMk(an * bd - bn * ad, ad * bd)]);
      if (bn !== 0) ops.push(['÷', fMk(an * bd, ad * bn)]);
      for (const [op, v] of ops) rec([...rest, { v, e: `(${a.e} ${op} ${b.e})` }], [...steps, [fStr(a.v), op, fStr(b.v), v]]);
    }
  };
  rec(nums.map(n => ({ v: [n, 1], e: String(n) })), []);
  return found;
}
function generateNumberPuzzle2(seedKey, dateKey) {
  const rng = rngFor('number2', seedKey);
  const [y, m, d] = dateKey.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  const plan = NUM2_PLAN[wd];
  for (let attempt = 0; attempt < 600; attempt++) {
    const nums = Array.from({ length: plan.cards }, () => 1 + Math.floor(rng() * 9)).sort((a, b) => b - a);
    if (Math.max(...nums.map(n => nums.filter(x => x === n).length)) > 2) continue;
    const sum = nums.reduce((a, b) => a + b, 0);
    const ints = solveIntegerTargets(nums);
    let target, first, expr;
    if (plan.mode === 'frac') {
      const rat = solveRationalTargets(nums);
      const cands = [...rat.entries()].filter(([v]) => v >= plan.tmin && v <= plan.tmax && !ints.has(v)).sort((a, b) => a[0] - b[0]);
      if (!cands.length) continue;
      const [v, info] = cands[Math.floor(rng() * cands.length)];
      target = v; first = info.steps[0]; expr = info.expr;
    } else {
      let cands = [...ints.entries()].filter(([v]) => v >= plan.tmin && v <= plan.tmax && v !== sum);
      if (plan.mode === 'int') cands = cands.filter(([, info]) => info.count >= plan.min && info.count <= plan.max);
      else { // 풀이 수가 적은 쪽 15%만
        const counts = cands.map(([, info]) => info.count).sort((a, b) => a - b);
        const cut = counts[Math.floor(counts.length * 0.15)];
        cands = cands.filter(([, info]) => info.count <= cut);
      }
      if (!cands.length) continue;
      cands.sort((a, b) => a[0] - b[0]);
      const [v, info] = cands[Math.floor(rng() * cands.length)];
      const [a, op, b, r] = info.steps[0];
      target = v; first = [String(a), op, String(b), [r, 1]]; expr = info.expr;
    }
    const fv = fStr(first[3]);
    return {
      target, nums, level: plan.label, weekday: WEEKDAY_KO[wd], cards: plan.cards, frac: plan.mode === 'frac',
      hint: `${first[0]} ${first[1]} ${first[2]} = ${fv}${numJosa(first[3][0])} 먼저 만들어 보세요!${plan.mode === 'frac' ? ' (분수도 카드가 돼요)' : ''}`,
      solution: expr.replace(/^\((.*)\)$/, '$1')
    };
  }
  return generateNumberPuzzle(seedKey, '2026-12-07');
}

function generateNumberPuzzle(seedKey, dateKey) {
  if (practice || dateKey >= NUM2_SINCE) { if (!generateNumberPuzzle.inner) { generateNumberPuzzle.inner = true; try { return generateNumberPuzzle2(seedKey, practice ? ['2026-12-14','2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-13'][Math.floor(rngFor('number-wd', seedKey)() * 7)] : dateKey); } finally { generateNumberPuzzle.inner = false; } } }
  const rng = rngFor('number', seedKey);
  const level = numberLevelFor(dateKey);
  for (let attempt = 0; attempt < 400; attempt++) {
    const nums = [0, 0, 0, 0].map(() => 1 + Math.floor(rng() * 9)).sort((a, b) => b - a);
    const maxSame = Math.max(...nums.map(n => nums.filter(m => m === n).length));
    if (maxSame > 2) continue;
    const found = solveIntegerTargets(nums);
    const sum = nums.reduce((a, b) => a + b, 0);
    const candidates = [...found.entries()]
      .filter(([v, info]) => v >= 10 && v <= 40 && v !== sum && info.count >= level.min && info.count <= level.max)
      .sort((a, b) => a[0] - b[0]);
    if (candidates.length === 0) continue;
    const [target, info] = candidates[Math.floor(rng() * candidates.length)];
    const [a, op, b, v] = info.steps[0];
    return {
      target,
      nums,
      level: level.label,
      weekday: level.weekday,
      hint: `${a} ${op} ${b} = ${v}${numJosa(v)} 먼저 만들어 보세요!`,
      solution: info.expr.replace(/^\((.*)\)$/, '$1')
    };
  }
  // 안전장치 (사실상 도달하지 않음)
  return { target: 24, nums: [8, 4, 2, 1], level: NUMBER_LEVELS[0].label, weekday: level.weekday, hint: '8 + 4 = 12를 먼저 만들어 보세요!', solution: '(8 + 4) × (2 × 1)' };
}


let numberState = { puzzle: null, cards: [], historyStack: [], selectedCardId: null, selectedOp: null, undos: 0, startTime: 0, timerId: null, hintShown: false, finished: true };

function saveNumberProgress() {
  setProgress('number', { startTime: numberState.startTime, undos: numberState.undos, hintShown: numberState.hintShown });
}

function updateNumberTimer() {
  const el = (Date.now() - numberState.startTime) / 1000;
  document.getElementById('number-timer').textContent = `${String(Math.floor(el / 60)).padStart(2, '0')}:${(el % 60).toFixed(1).padStart(4, '0')}`;
}

function initNumberGame() {
  const meta = getActiveMeta();
  const p = generateNumberPuzzle(meta.seedKey, meta.dateKey);
  const saved = getProgress('number');
  numberGiveUpArmed = false;
  { const gb = document.getElementById('number-giveup-btn'); if (gb) gb.textContent = '정답 보고 넘어가기'; }
  numberState = {
    puzzle: p,
    cards: p.nums.map((n, i) => ({ id: i, val: n })),
    historyStack: [],
    selectedCardId: null,
    selectedOp: null,
    undos: saved ? saved.undos : 0,
    startTime: saved ? saved.startTime : Date.now(),
    timerId: null,
    hintShown: saved ? Boolean(saved.hintShown) : false,
    finished: false
  };
  if (saved) showToast('이어서 풀어요. 기록 시간은 계속 흐르고 있어요');
  else saveNumberProgress();

  document.getElementById('number-ep-badge').textContent = meta.episodeStr;
  document.getElementById('number-target').textContent = p.target;
  document.getElementById('number-level').textContent = `${p.weekday}요일 난이도 ${p.level}`;
  document.getElementById('number-sub').textContent = `${p.nums.length}개의 카드를 모두 합쳐 목표를 만드세요${p.frac ? ' (분수 카드도 생겨요)' : ''}`;
  document.getElementById('number-cards').className = `grid ${p.nums.length > 4 ? 'grid-cols-3' : 'grid-cols-2'} gap-3`;
  const box = document.getElementById('number-hint-box');
  box.textContent = `💡 첫 단계 힌트: ${p.hint}`;
  box.classList.toggle('hidden', !numberState.hintShown);
  const adBtn = document.getElementById('number-ad-hint-btn');
  adBtn.disabled = numberState.hintShown;
  adBtn.classList.toggle('opacity-50', numberState.hintShown);
  renderNumberUI();

  clearInterval(numberState.timerId);
  updateNumberTimer();
  numberState.timerId = setInterval(updateNumberTimer, 100);
}

// 카드 값 표시: 분수는 8/3처럼
function fmtCardVal(v) {
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  for (let d = 2; d <= 500; d++) { const n = v * d; if (Math.abs(n - Math.round(n)) < 1e-7) return `<span class="text-[1.375rem]">${Math.round(n)}/${d}</span>`; }
  return String(Number(v.toFixed(2)));
}
function renderNumberUI() {
  document.getElementById('number-cards').innerHTML = numberState.cards.map(c => {
    const sel = c.id === numberState.selectedCardId;
    const valStr = fmtCardVal(c.val);
    return `
      <button onclick="selectNumberCard(${c.id})" class="tactile num-tile animate-pop ${sel ? 'on' : ''}">
        <span class="text-[2rem] font-black">${valStr}</span>
      </button>
    `;
  }).join('');

  document.querySelectorAll('.op-btn').forEach(btn => {
    const op = btn.getAttribute('data-op');
    btn.className = op === numberState.selectedOp ? 'op-btn tactile op-circle on' : 'op-btn tactile op-circle';
  });
}

function selectNumberCard(cardId) {
  if (numberState.finished) return;
  Sound.click();
  if (numberState.selectedCardId === null) { numberState.selectedCardId = cardId; renderNumberUI(); return; }
  if (numberState.selectedCardId === cardId) { numberState.selectedCardId = null; numberState.selectedOp = null; renderNumberUI(); return; }
  if (!numberState.selectedOp) { numberState.selectedCardId = cardId; renderNumberUI(); return; }

  const c1 = numberState.cards.find(c => c.id === numberState.selectedCardId);
  const c2 = numberState.cards.find(c => c.id === cardId);
  if (!c1 || !c2) return;
  if (numberState.selectedOp === '/' && Math.abs(c2.val) < 1e-9) { Sound.wrong(); showToast('0으로 나눌 수 없어요'); return; }

  let resVal = 0;
  if (numberState.selectedOp === '+') resVal = c1.val + c2.val;
  if (numberState.selectedOp === '-') resVal = c1.val - c2.val;
  if (numberState.selectedOp === '*') resVal = c1.val * c2.val;
  if (numberState.selectedOp === '/') resVal = c1.val / c2.val;

  numberState.historyStack.push(JSON.parse(JSON.stringify(numberState.cards)));
  numberState.cards = numberState.cards.filter(c => c.id !== c1.id && c.id !== c2.id);
  numberState.cards.push({ id: Date.now() + Math.random(), val: resVal });
  numberState.selectedCardId = null;
  numberState.selectedOp = null;
  renderNumberUI();

  if (numberState.cards.length === 1) {
    if (Math.abs(numberState.cards[0].val - numberState.puzzle.target) < 1e-6) {
      numberState.finished = true;
      clearInterval(numberState.timerId);
      const ms = Date.now() - numberState.startTime;
      const timeSec = (ms / 1000).toFixed(1);
      const res = { won: true, timeSec, ms, undos: numberState.undos, target: numberState.puzzle.target, solution: numberState.puzzle.solution, level: numberState.puzzle.level };
      recordGameCompletion('number', res);
      showNumberResultModal(res);
    } else {
      Sound.wrong();
      showToast('목표 숫자와 달라요. 되돌리기를 눌러 보세요');
    }
  }
}

function selectOperator(op) {
  if (numberState.finished) return;
  Sound.click();
  if (numberState.selectedCardId === null) { showToast('먼저 숫자 카드를 1개 선택해 주세요!'); return; }
  numberState.selectedOp = op;
  renderNumberUI();
}

function undoNumberStep() {
  if (numberState.finished) return;
  Sound.click();
  if (numberState.historyStack.length === 0) return;
  numberState.cards = numberState.historyStack.pop();
  numberState.selectedCardId = null;
  numberState.selectedOp = null;
  numberState.undos += 1;
  saveNumberProgress();
  renderNumberUI();
}

function resetNumberCards() {
  if (numberState.finished) return;
  Sound.click();
  if (numberState.historyStack.length === 0) return;
  numberState.cards = numberState.puzzle.nums.map((n, i) => ({ id: i, val: n }));
  numberState.historyStack = [];
  numberState.selectedCardId = null;
  numberState.selectedOp = null;
  numberState.undos += 1;
  saveNumberProgress();
  renderNumberUI();
}

// 정답 보고 넘어가기: 못 풀어도 도장은 찍히고(실패 표시·0점), 랭킹에는 오르지 않음. 두 번 눌러야 확정
let numberGiveUpArmed = false;
function giveUpNumber() {
  if (numberState.finished) return;
  const btn = document.getElementById('number-giveup-btn');
  if (!numberGiveUpArmed) {
    numberGiveUpArmed = true; Sound.click();
    if (btn) btn.textContent = '한 번 더 누르면 정답을 보여 줘요 (0점)';
    setTimeout(() => { numberGiveUpArmed = false; if (btn && !numberState.finished) btn.textContent = '정답 보고 넘어가기'; }, 4000);
    return;
  }
  numberGiveUpArmed = false;
  numberState.finished = true;
  clearInterval(numberState.timerId);
  const ms = Date.now() - numberState.startTime;
  const res = { won: false, gaveUp: true, timeSec: (ms / 1000).toFixed(1), ms, undos: numberState.undos, target: numberState.puzzle.target, solution: numberState.puzzle.solution, level: numberState.puzzle.level };
  recordGameCompletion('number', res);
  showNumberResultModal(res);
}

function applyNumberAdHint() {
  if (numberState.finished || numberState.hintShown) return;
  numberState.hintShown = true;
  saveNumberProgress();
  document.getElementById('number-hint-box').classList.remove('hidden');
  const adBtn = document.getElementById('number-ad-hint-btn');
  adBtn.disabled = true;
  adBtn.classList.add('opacity-50');
}

function showNumberResultModal(res) {
  const meta = getActiveMeta();
  if (res.won === false) {
    openResultModal({
      icon: '🔢',
      title: `목표 ${res.target} · 정답을 봤어요`,
      subtitle: `이번 판은 0점이에요${res.level ? ` · ${res.level}` : ''}. 내일 다시 도전해요`,
      trivia: res.solution ? `풀이: ${res.solution} = ${res.target}` : '',
      shareText: `🔢 퍼즐 도장깨기 타겟 넘버 ${meta.episodeStr}\n🎯 목표 [${res.target}] · 오늘은 정답을 봤어요${SHARE_TAIL}`
    });
    return;
  }
  const shareText = `🔢 퍼즐 도장깨기 타겟 넘버 ${meta.episodeStr}\n🎯 목표 [${res.target}] 달성!\n⚡ 기록: ${res.timeSec}초 (되돌리기 ${res.undos}회)${SHARE_TAIL}`;
  openResultModal({
    icon: '⚡',
    title: `목표 ${res.target} 달성!`,
    subtitle: `기록 ${res.timeSec}초 · 되돌리기 ${res.undos}회${res.level ? ` · ${res.level}` : ''}`,
    trivia: res.solution ? `풀이 예시: ${res.solution} = ${res.target}` : '',
    shareText
  });
}
