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


// 해설 말투를 토스 기준 해요체로 바꿈 (~습니다/~입니다 → ~어요/~이에요). 모르는 낱말은 그대로 두고 목록으로 알림.
const HY_WORD = {
  '있습니다': '있어요', '없습니다': '없어요', '않습니다': '않아요', '같습니다': '같아요', '많습니다': '많아요', '적습니다': '적어요', '작습니다': '작아요',
  '맞습니다': '맞아요', '넣습니다': '넣어요', '좋습니다': '좋아요', '낮습니다': '낮아요', '높습니다': '높아요', '짧습니다': '짧아요', '넓습니다': '넓어요',
  '옳습니다': '옳아요', '싫습니다': '싫어요', '받습니다': '받아요', '붙습니다': '붙어요', '묻습니다': '물어요', '듣습니다': '들어요', '걷습니다': '걸어요',
  '됩니다': '돼요', '합니다': '해요', '봅니다': '봐요', '줍니다': '줘요', '옵니다': '와요', '갑니다': '가요', '씁니다': '써요', '큽니다': '커요',
  '아닙니다': '아니에요', '다릅니다': '달라요', '부릅니다': '불러요', '모릅니다': '몰라요', '고릅니다': '골라요', '바릅니다': '발라요', '이릅니다': '일러요',
  '만듭니다': '만들어요', '압니다': '알아요', '삽니다': '살아요', '엽니다': '열어요', '옮깁니다': '옮겨요', '맡깁니다': '맡겨요', '숨깁니다': '숨겨요', '뒤집니다': '뒤집어요', '굶깁니다': '굶겨요', '냅니다': '내요', '납니다': '나요',
  '바뀝니다': '바뀌어요', '생깁니다': '생겨요', '보입니다': '보여요', '쓰입니다': '쓰여요', '붙입니다': '붙여요', '줄입니다': '줄여요', '띄웁니다': '띄워요',
  '나눕니다': '나눠요', '바꿉니다': '바꿔요', '배웁니다': '배워요', '세웁니다': '세워요', '채웁니다': '채워요', '지웁니다': '지워요', '가리킵니다': '가리켜요',
  '헷갈립니다': '헷갈려요', '틀립니다': '틀려요', '어울립니다': '어울려요', '들립니다': '들려요', '걸립니다': '걸려요', '버립니다': '버려요', '드립니다': '드려요',
  '집니다': '져요', '칩니다': '쳐요', '겹칩니다': '겹쳐요', '고칩니다': '고쳐요', '합칩니다': '합쳐요', '바칩니다': '바쳐요', '가르칩니다': '가르쳐요',
  '뜻합니다': '뜻해요', '말합니다': '말해요', '나타냅니다': '나타내요', '따릅니다': '따라요', '오릅니다': '올라요', '흐릅니다': '흘러요', '빠릅니다': '빨라요',
  '읽습니다': '읽어요', '높입니다': '높여요', '먹입니다': '먹여요', '줄입니다': '줄여요', '죽입니다': '죽여요', '속입니다': '속여요', '녹입니다': '녹여요', '옮깁니다': '옮겨요', '맡깁니다': '맡겨요', '숨깁니다': '숨겨요', '뒤집니다': '뒤집어요', '굶깁니다': '굶겨요', '끓습니다': '끓어요', '삼습니다': '삼아요', '쉽습니다': '쉬워요', '어렵습니다': '어려워요', '가깝습니다': '가까워요', '반갑습니다': '반가워요', '고맙습니다': '고마워요', '아름답습니다': '아름다워요', '되었습니다': '됐어요', '뵈었습니다': '뵀어요', '뵙니다': '봬요', '찾습니다': '찾아요', '잡습니다': '잡아요', '남습니다': '남아요', '닮습니다': '닮아요', '앉습니다': '앉아요', '끊습니다': '끊어요'
};
const HY_UNKNOWN = new Set();
const hasBatchim = ch => { const c = ch.charCodeAt(0); if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 !== 0; if (/[0-9]/.test(ch)) return '013678'.includes(ch); if (/[a-z]/i.test(ch)) return 'lmnr'.includes(ch.toLowerCase()); return null; };
function hyWord(w) {
  if (HY_WORD[w]) return HY_WORD[w];
  for (const k of Object.keys(HY_WORD).sort((a, b) => b.length - a.length)) if (w.endsWith(k)) return w.slice(0, -k.length) + HY_WORD[k];
  if (w.endsWith('습니다')) { const st = w.slice(0, -3), l = st.slice(-1); if (l && (l.charCodeAt(0) - 0xac00) % 28 === 20) return st + '어요'; return null; } // 했습니다·었습니다 → 했어요
  if (w.endsWith('입니다')) { const st = w.slice(0, -3); if (!st) return null; const b = hasBatchim(st.slice(-1)); return b === null ? null : st + (b ? '이에요' : '예요'); }
  return null;
}
function haeyo(s) {
  if (typeof s !== 'string') return s;
  s = s.replace(/([0-9A-Za-z])입니다/g, (m, a) => a + (hasBatchim(a) ? '이에요' : '예요'));
  // 따옴표·괄호 뒤: 괄호 묶음(예: '팸플릿(pamphlet)')은 건너뛰고 그 앞 마지막 글자로 받침을 판정
  s = s.replace(/(['"’”)\]])입니다/g, (m, a, off, str) => {
    let i = off - 1, depth = 0;
    for (; i >= 0; i--) {
      const ch = str[i];
      if (ch === ')' || ch === ']') { depth++; continue; }
      if (ch === '(' || ch === '[') { depth--; continue; }
      if (depth > 0) continue;
      if (/[가-힣0-9A-Za-z]/.test(ch)) break;
    }
    const b = i >= 0 ? hasBatchim(str[i]) : null; return b === null ? m : a + (b ? '이에요' : '예요');
  });
  return s.replace(/[가-힣]+니다/g, w => { const r = hyWord(w); if (r === null) { HY_UNKNOWN.add(w); return w; } return r; });
}

// 말뿌리 해설은 '승인은 결재, 돈은 결제.'처럼 짧은 메모 꼴 → 끝에 이에요/예요를 붙여 해요체로
const NOTE_VERB = { '맞춘다.': '맞춰요.', '썩힌다.': '썩혀요.', '달인다.': '달여요.', '두텁다.': '두터워요.' };
function noteHaeyo(s) {
  if (typeof s !== 'string') return s;
  s = s.replace('길이만 길게면', '길이만 길게 하면'); // 원본 오탈자
  if (/요[.!]?\s*$/.test(s)) return s;
  for (const [k, v] of Object.entries(NOTE_VERB)) if (s.endsWith(k)) return s.slice(0, -k.length) + v;
  if (/아니다[’']\.$/.test(s)) return s.slice(0, -1) + '라고 해요.';
  const body = s.replace(/\.\s*$/, '');
  let i = body.length - 1, depth = 0;
  for (; i >= 0; i--) {
    const ch = body[i];
    if (ch === ')') { depth++; continue; }
    if (ch === '(') { depth--; continue; }
    if (depth > 0) continue;
    if (/[가-힣0-9A-Za-z]/.test(ch)) break;
  }
  const b = i >= 0 ? hasBatchim(body[i]) : null;
  return b === null ? s : body + (b ? '이에요.' : '예요.');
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
    exp: haeyo(q.rule)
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
    exp: noteHaeyo(haeyo(entry.key))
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
  let updated = 0, missing = 0, added = 0, frozen = 0;
  bank[pool] = bank[pool].map(old => {
    seen.add(old.key);
    const cur = byKey.get(old.key);
    if (!cur) { missing++; return old; }
    // 지난 회차 불변: 문제·보기·정답·학습 포인트는 처음 넣은 그대로 두고, 해설·분류만 원본을 따름
    const next = { ...old, exp: cur.exp }; // 분류(cat)도 처음 그대로 (지난 회차 표시 불변)
    if (['q', 'opts', 'ans', 'point', 'cat'].some(f => JSON.stringify(cur[f]) !== JSON.stringify(old[f]))) frozen++;
    if (JSON.stringify(next) !== JSON.stringify(old)) updated++;
    return next;
  });
  for (const x of src[pool]) {
    if (seen.has(x.key)) continue;
    bank[pool].push({ ...x, since: SINCE });
    added++;
  }
  report[pool] = { total: bank[pool].length, added, updated, missingInSource: missing, keptOriginal: frozen };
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
console.log(JSON.stringify({ since: SINCE, dryRun: DRY, ...report, haeyoUnknown: [...HY_UNKNOWN].slice(0, 60) }, null, 2));
