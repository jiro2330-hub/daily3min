#!/usr/bin/env node
/**
 * 콘텐츠 동기화 — 바른말 톡톡(맞춤법)·말뿌리(헷갈리는 말) → data/quiz_bank.js
 *
 * 사용법 (저장소 폴더에서):  node tools/sync_content.js [--since YYYY-MM-DD] [--dry-run]
 *   --dry-run  파일을 바꾸지 않고 추가·갱신될 개수만 보여 줌
 *   --since  새로 들어오는 문제의 공개일 (기본값: 내일)
 *
 * 규칙
 *  - quiz_bank.js는 '추가만' 합니다. 기존 문제의 순서는 바뀌지 않고, 원본에서 사라진 문제도 남겨 둡니다.
 *    → 이미 지난 회차의 문제가 바뀌지 않습니다.
 *  - 원본에서 내용을 고친 문제(같은 키)는 내용만 갱신합니다 (오탈자 수정 반영).
 *  - 톡톡: 보기 2개짜리만 사용. 키 = 문제 id.
 *  - 말뿌리: 맞춤법(톡톡과 겹침)을 뺀 뜻·문해력·쓰임·표기 분류의 보기 2개 퀴즈. 키 = 항목 id + 문장.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.resolve(__dirname, '..');
const GAMES = path.resolve(REPO, '..', '..', '..'); // …\게임만들기
const SRC_TT = path.join(GAMES, '★ 한글 맞춤법 톡톡', 'barunmal-toktok', 'questions.js');
const SRC_VOC = path.join(GAMES, '★ 한국어 어원', 'confuse.js');
const BANK = path.join(REPO, 'data', 'quiz_bank.js');

function tomorrow() {
  const d = new Date(); d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const argi = process.argv.indexOf('--since');
const SINCE = argi > 0 ? process.argv[argi + 1] : tomorrow();
if (!/^\d{4}-\d{2}-\d{2}$/.test(SINCE)) throw new Error('--since 형식: YYYY-MM-DD');
const DRY = process.argv.includes('--dry-run');
const write = (file, text) => { if (!DRY) fs.writeFileSync(file, text, 'utf8'); };

function loadGlobal(file, expr, stub = false) {
  const ctx = { window: {}, console };
  if (stub) {
    // 원본 파일 뒤쪽의 화면용 코드가 DOM을 찾아도 멈추지 않도록 빈 객체를 넣어 둠
    const noop = new Proxy(function () {}, { get: () => noop, apply: () => noop, construct: () => noop });
    Object.assign(ctx, { document: noop, localStorage: noop, navigator: noop, location: noop });
  }
  vm.createContext(ctx);
  try { vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file }); }
  catch (e) { if (!stub) throw e; }
  return vm.runInContext(expr, ctx);
}

const BADGE = { '사자성어': '사자성어', '외래어': '외래어', '높임말': '말하기 예절', '띄어쓰기': '띄어쓰기' };
function convertTT(q) {
  if (q.options.length !== 2 || !q.options.includes(q.answer) || q.text.split('{}').length !== 2) return null;
  return {
    key: q.id,
    point: q.point,
    cat: BADGE[q.tag] || (q.cat === 'spacing' ? '띄어쓰기' : '맞춤법'),
    q: `빈칸에 알맞은 말은?\n"${q.text.replace('{}', '(   )')}"`,
    opts: q.options.slice(),
    ans: q.options.indexOf(q.answer),
    exp: q.rule
  };
}
// 출제하지 않는 항목 — kkeopjil(껍질/껍데기): '조개껍질·조개껍데기'가 모두 표준어라 정답이 둘이 될 수 있음 (톡톡에서도 보류)
const EXCLUDE_VOC = new Set(['kkeopjil']);
function convertVOC(entry) {
  if (!['뜻', '문해력', '쓰임', '표기'].includes(entry.cat) || EXCLUDE_VOC.has(entry.id)) return [];
  return (entry.quiz || []).filter(z => z[1].length === 2).map(([s, opts, a]) => ({
    key: `${entry.id}|${s}`,
    point: entry.id,
    cat: entry.cat === '문해력' ? '문해력' : '어휘',
    q: s.includes('( )') ? `빈칸에 알맞은 말은?\n"${s.split('( )').join('(   )')}"` : s,
    opts: opts.slice(),
    ans: a,
    exp: entry.key
  }));
}

const src = {
  tt: loadGlobal(SRC_TT, 'window.QUESTIONS').map(convertTT).filter(Boolean),
  voc: loadGlobal(SRC_VOC, 'CONFUSE', true).flatMap(convertVOC)
};
const bank = fs.existsSync(BANK) ? loadGlobal(BANK, 'window.D3_QUIZ_BANK') : { tt: [], voc: [] };

const report = {};
for (const pool of ['tt', 'voc']) {
  const byKey = new Map(src[pool].map(x => [x.key, x]));
  const seen = new Set();
  let updated = 0, missing = 0, added = 0;
  bank[pool] = bank[pool].map(old => {
    seen.add(old.key);
    const cur = byKey.get(old.key);
    if (!cur) { missing++; return old; }
    const next = { ...cur, since: old.since };
    if (JSON.stringify(next) !== JSON.stringify(old)) updated++;
    return next;
  });
  for (const x of src[pool]) {
    if (seen.has(x.key)) continue;
    bank[pool].push({ ...x, since: SINCE });
    added++;
  }
  report[pool] = { total: bank[pool].length, added, updated, missingInSource: missing };
}

const lines = pool => bank[pool].map(x => '    ' + JSON.stringify(x)).join(',\n');
write(BANK, `// 자동 생성 파일 — 직접 고치지 말고 원본(바른말 톡톡 questions.js / 말뿌리 confuse.js)을 고친 뒤 tools/sync_content.js 를 실행하세요.
// 추가만 하는 문제은행: 순서를 바꾸거나 지우면 지난 회차 문제가 바뀝니다.
// 출처: 맞춤법 — 바른말 톡톡(직접 작성) / 어휘·문해력 — 말뿌리(국립국어원 표준국어대사전·우리말샘을 참고해 작성)
window.D3_QUIZ_BANK = {
  tt: [
${lines('tt')}
  ],
  voc: [
${lines('voc')}
  ]
};
`);
console.log(JSON.stringify({ since: SINCE, dryRun: DRY, ...report }, null, 2));
