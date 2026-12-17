/* =========================================================
   튜토리얼 — 게임을 처음 열면 실제 화면 위에서 하나씩 짚어 주는 안내
   - 첫 장: 게임 소개 카드
   - 다음 장부터: 화면의 해당 부분만 밝게 비추고 설명 말풍선
   - 튜토리얼을 보는 동안은 타이머가 멈춘 것으로 계산 (끝나면 그만큼 시작 시각을 뒤로 미룸)
   - 헤더의 ? 버튼으로 언제든 다시 볼 수 있음
   ========================================================= */

const TUTOR_SCREEN = { pattern: 'screen-pattern', quiz: 'screen-quiz', number: 'screen-number', sudoku: 'screen-sudoku', brainy: 'screen-brainy', nonogram: 'screen-nono', maze: 'screen-maze', memory: 'screen-mem' };
const TUTOR_STATE = {
  pattern: () => [patternState, savePatternProgress], quiz: () => [quizState, saveQuizProgress], number: () => [numberState, saveNumberProgress],
  sudoku: () => [sudokuState, saveSudokuProgress], brainy: () => [brState, saveBrainyProgress], nonogram: () => [nonoState, saveNonoProgress],
  maze: () => [mazeState, null], memory: () => [memState, null]
};

function tutorSteps(key) {
  const H = HOW[key] || [];
  const T = {
    pattern: [
      ['#pattern-grid', '3×3 표에서 ? 칸에 들어갈 모양을 찾는 게임이에요. 모양·개수·크기·색·채우기가 각각 규칙대로 바뀌어요. 가로줄을 기준으로 보세요.'],
      ['#pattern-choices', '보기에서 답을 누르세요. 1번 문제는 보기 4개, 2·3번은 보기 8개예요. 보기끼리 비교해서는 답이 안 나와요.'],
      ['#pattern-dots', '모두 3문제예요. 맞히면 초록, 틀리면 빨강으로 표시돼요.'],
      ['#pattern-ad-hint-btn', '막히면 힌트를 볼 수 있어요.'],
      ['#pattern-timer', '걸린 시간이 기록돼요. 다 맞히면 오늘의 랭킹에 올라가요.']
    ],
    quiz: [
      ['#quiz-timer-bar', '제한 시간은 75초예요. 막대가 줄어드는 동안 5문제를 풀어요.'],
      ['#quiz-question-text', '빈칸 채우기·어휘·⭕❌·상식·틀린 문장 찾기가 섞여 나와요.'],
      ['#quiz-choices', '답을 누르면 바로 정답과 해설이 보여요.'],
      ['#quiz-progress-slots', '5칸에 맞힘·틀림이 차례로 표시돼요.']
    ],
    number: [
      ['#number-target', '이 목표 숫자를 만드는 게임이에요.'],
      ['#number-cards', '숫자 카드를 모두 써야 해요. 카드 하나를 누르고…'],
      ['[onclick="selectOperator(\'+\')"]', '연산 기호를 누른 다음, 다른 카드를 누르면 두 카드가 계산된 카드 하나로 합쳐져요.', 1],
      ['[onclick="undoNumberStep()"]', '↩️ 한 단계 되돌리기, 🔄 처음부터 다시 하기예요.', 1],
      ['#number-ad-hint-btn', '막히면 힌트를 볼 수 있어요.']
    ],
    sudoku: [
      ['#sudoku-levels', '하·중·상·변형 4판 중 골라 풀어요. 한 판만 풀어도 오늘 완료예요.'],
      ['#sudoku-grid', '가로줄·세로줄·굵은 3×3 칸에 1~9가 한 번씩만 들어가요. 빈칸을 누르고…'],
      ['#sudoku-pad', '아래 숫자를 누르면 채워져요.'],
      ['#sudoku-note-btn', '✏️ 메모를 켜면 작은 후보 숫자를 적어 둘 수 있어요.'],
      ['#sudoku-mistakes', '실수는 3번까지예요.']
    ],
    brainy: [
      ['#br-stem', '번뜩이는 생각이 필요한 문제예요. 하루 5문제, 쉬움에서 어려움 순서예요.'],
      ['#br-form', '답은 직접 입력해요. 문제마다 기회는 3번(같은 오답은 안 셈)이에요.'],
      ['#br-ad-hint-btn', '막히면 힌트를 볼 수 있어요. 풀고 나면 해설이 나와요.'],
      ['#br-pad', '손가락으로 메모장에 그리면서 생각해 보세요.'],
      ['#br-calc-toggle', '계산기를 펼쳐 계산할 수도 있어요. 펼쳤을 때만 화면이 아래로 스크롤돼요.']
    ],
    nonogram: [
      ['#nono-board', '줄 옆·위 숫자는 그 줄에서 연속으로 칠할 칸 수예요. "3 1"이면 3칸 덩어리, 한 칸 이상 띄우고 1칸.'],
      ['#nono-mode-fill', '칠하기와 ✕ 표시를 바꿔 가며 써요. 끌면 여러 칸을 한 번에 칠해요.', 1],
      ['#nono-sizes', '5×5·8×8·10×10 하루 3판이에요. 틀리면 바로 알려 주고 실수로 세요.'],
      ['#nono-hint-btn', '막히면 힌트를 볼 수 있어요.']
    ],
    maze: [
      ['#maze-canvas', '왼쪽 위에서 출발해 오른쪽 아래 🏁 출구까지 가요. 길을 손가락으로 끌어도 돼요.'],
      ['#maze-joy', '조이스틱을 밀면 그 방향으로 한 칸, 계속 밀고 있으면 쭉 이동해요.'],
      ['#maze-sizes', '작은·중간·큰 미로 하루 3판이에요. 빨리 탈출하면 랭킹에 올라요.']
    ],
    memory: [
      ['#mem-board', '잠깐 켜지는 칸들의 위치를 외웠다가, 꺼지면 똑같이 누르세요. 라운드마다 판이 커져요.'],
      ['#mem-lives', '틀리면 목숨 하나를 잃고 같은 라운드를 새 무늬로 다시 해요. 목숨은 3개예요.'],
      ['#mem-start', '준비되면 시작을 누르세요.']
    ]
  };
  let steps = T[key];
  if (!steps) { // 공간지각 8종·주말 마스터 (같은 화면)
    steps = [
      ['#mc-prompt', '무엇을 찾아야 하는지 여기에 적혀 있어요.'],
      ['#mc-stem', H[0] || '문제 그림을 잘 보세요.'],
      ['#mc-choices', H[1] || '보기에서 답을 누르세요.'],
      ['#mc-dots', key === 'weekend' ? '모두 8문제예요.' : `5문제, 쉬움에서 어려움 순서예요. ${H[2] || ''}`.trim()],
      ['#mc-ad-hint-btn', '막히면 힌트를 볼 수 있어요.'],
      ['#mc-timer', '걸린 시간이 기록되고, 다 맞히면 랭킹에 올라가요.']
    ];
  }
  return steps.map(([sel, text, up]) => ({ sel, text, up: up || 0 }));
}

let tutor = null;

function tutorTarget(st) {
  let el = document.querySelector(st.sel);
  for (let i = 0; el && i < st.up; i++) el = el.parentElement;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) return null;
  return r;
}

function startTutorial(key) {
  const g = GAME_BY_KEY[key] || EXTRA_GAMES[key];
  const scr = document.getElementById(TUTOR_SCREEN[key] || 'screen-mc');
  if (!g || !scr || scr.classList.contains('hidden')) return false;
  const steps = tutorSteps(key);
  tutor = { key, steps, i: -1, t0: Date.now() };
  document.getElementById('tutor-icon').textContent = g.icon;
  document.getElementById('tutor').classList.remove('hidden');
  tutorShow();
  return true;
}

function tutorShow() {
  const t = tutor, box = document.getElementById('tutor'), hole = document.getElementById('tutor-hole'), tip = document.getElementById('tutor-tip');
  const g = GAME_BY_KEY[t.key] || EXTRA_GAMES[t.key];
  let r = null;
  // 화면에 안 보이는 단계는 건너뜀
  while (t.i >= 0 && t.i < t.steps.length && !(r = tutorTarget(t.steps[t.i]))) t.i++;
  if (t.i >= t.steps.length) { tutorEnd(); return; }
  const last = t.i >= t.steps.length - 1;
  const total = t.steps.length + 1, n = Math.min(t.i, t.steps.length - 1) + 2;
  document.getElementById('tutor-count').textContent = `${n} / ${total}`;
  document.getElementById('tutor-next').textContent = last ? '시작하기 ▶' : '다음 ▶';
  document.getElementById('tutor-skip').classList.toggle('invisible', last);
  if (t.i < 0) {
    // 첫 장: 소개 카드
    box.classList.add('intro');
    hole.style.cssText = `left:50%;top:50%;width:0;height:0;`;
    document.getElementById('tutor-title').textContent = `${g.name} — 튜토리얼`;
    document.getElementById('tutor-text').textContent = `${(HOW[t.key] || [])[0] || ''} 화면을 하나씩 짚어 드릴게요. 보는 동안 시간은 멈춰 있어요.`.trim();
    tip.style.cssText = '';
    return;
  }
  box.classList.remove('intro');
  const P = 6;
  hole.style.cssText = `left:${r.left - P}px;top:${r.top - P}px;width:${r.width + P * 2}px;height:${r.height + P * 2}px;`;
  document.getElementById('tutor-title').textContent = '';
  document.getElementById('tutor-text').textContent = t.steps[t.i].text;
  // 말풍선: 비춘 곳이 위쪽이면 아래에, 아래쪽이면 위에
  const below = r.top + r.height / 2 < innerHeight / 2;
  const tipH = tip.offsetHeight || 150;
  let top = below ? r.bottom + P + 12 : r.top - P - 12 - tipH;
  top = Math.max(12, Math.min(innerHeight - tipH - 12, top));
  tip.style.cssText = `top:${top}px;`;
}

function tutorNext() {
  if (!tutor) return;
  Sound.click();
  tutor.i++;
  if (tutor.i >= tutor.steps.length) { tutorEnd(); return; }
  tutorShow();
}

function tutorEnd() {
  if (!tutor) return;
  const { key, t0 } = tutor;
  tutor = null;
  document.getElementById('tutor').classList.add('hidden');
  // 튜토리얼을 본 시간만큼 기록 시간에서 빼 줌
  const delta = Date.now() - t0;
  const get = TUTOR_STATE[key] || (() => [mcState, saveMcProgress]);
  try {
    const [st, save] = get();
    if (st && !st.finished && st.startTime) { st.startTime += delta; if (save) save(); }
  } catch (e) {}
}

window.addEventListener('resize', () => { if (tutor) tutorShow(); });
