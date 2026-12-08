/* =========================================================================
   데일리 챌린지 — 💡 번뜩 사고력 (문제적 남자 스타일 창의 문제, 답 직접 입력)
   하루 5문제(쉬움·쉬움·보통·보통·어려움). 스타일 25가지(BR_STYLES) 중 서로 다른 5가지를
   날마다 무작위로 골라 아무 칸에나 배치 — 같은 스타일이 같은 자리에 고정되지 않음.
   각 스타일은 칸의 난이도에 맞춰 쉬움·보통·어려움으로 만들어짐.
   생성 문제는 모두 날짜 시드로 만들고, 답이 하나뿐인지 검사한 것만 냅니다.
========================================================================= */

const BRAINY_BANK = window.D3_BRAINY || [];
const BR_MAX_TRIES = 3;
const brInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const brPick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const brBig = s => `<div class="br-big">${s}</div>`;
// 받침에 맞는 조사: brJ('지민', '은는') → '지민은', brJ('유나', '이가') → '유나가'
const brHasBatchim = w => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const brJ = (w, pair) => w + (brHasBatchim(w) ? pair[0] : pair[1]);
// 숫자 뒤 조사 (끝자리 읽는 소리 기준): 0영 1일 3삼 6육 7칠 8팔은 받침 있음, 로/으로는 ㄹ받침(1·7·8)이면 '로'
const brNumJ = (n, pair) => String(n) + ('013678'.includes(String(n).slice(-1)) ? pair[0] : pair[1]);
const brNumRo = n => String(n) + ('036'.includes(String(n).slice(-1)) ? '으로' : '로');

/* ---------- 1. 수열 ---------- */
function brSeqQuestion(rng, diff) {
  const easy = diff === 'EASY';
  for (let t = 0; t < 200; t++) {
    const fam = easy ? brPick(rng, ['diff', 'mul', 'square']) : brPick(rng, ['alt', 'fib', 'ops']);
    let terms = [], show = 5, rule = '', ex = '';
    if (fam === 'diff') {
      const s = brInt(rng, 1, 9), d = brInt(rng, 1, 4), k = brInt(rng, 1, 3);
      terms = [s]; for (let i = 0; i < 6; i++) terms.push(terms[i] + d + k * i);
      rule = '이웃한 수의 차이가 일정하게 커져요.';
      ex = `차이가 ${d}, ${d + k}, ${d + 2 * k}, …처럼 ${k}씩 커집니다.`;
    } else if (fam === 'mul') {
      const s = brInt(rng, 1, 4), m = brInt(rng, 2, 3), c = brPick(rng, [-1, 1, 2]);
      terms = [s]; for (let i = 0; i < 6; i++) terms.push(terms[i] * m + c);
      rule = '앞의 수에 같은 수를 곱한 뒤 조금 더하거나 빼 보세요.';
      ex = `앞의 수 × ${m} ${c > 0 ? '+ ' + c : '− ' + -c}`;
    } else if (fam === 'square') {
      const n0 = brInt(rng, 1, 3), c = brInt(rng, -1, 3);
      for (let i = 0; i < 7; i++) terms.push((n0 + i) * (n0 + i) + c);
      rule = '1, 4, 9, 16, … 같은 수와 비교해 보세요.';
      ex = `${n0}², ${n0 + 1}², ${n0 + 2}², …${c === 0 ? '처럼 제곱수가 이어집니다.' : c > 0 ? `에 각각 ${c}을 더한 수입니다.` : `에서 각각 ${-c}을 뺀 수입니다.`}`;
    } else if (fam === 'alt') {
      const a0 = brInt(rng, 1, 9), da = brInt(rng, 2, 5), b0 = brInt(rng, 10, 30), db = -brInt(rng, 1, 3);
      for (let i = 0; i < 4; i++) { terms.push(a0 + da * i); terms.push(b0 + db * i); }
      show = 6;
      rule = '홀수 번째와 짝수 번째를 따로 보세요.';
      ex = `홀수 번째는 ${da}씩 커지고(${a0}, ${a0 + da}, …), 짝수 번째는 ${-db}씩 작아집니다(${b0}, ${b0 + db}, …).`;
    } else if (fam === 'fib') {
      const x = brInt(rng, 1, 5), y = brInt(rng, 1, 6);
      terms = [x, y]; for (let i = 2; i < 8; i++) terms.push(terms[i - 1] + terms[i - 2]);
      show = 6;
      rule = '바로 앞의 두 수를 이용해 보세요.';
      ex = '앞의 두 수를 더하면 다음 수가 됩니다.';
    } else {
      const s = brInt(rng, 1, 5), m = brInt(rng, 2, 3), k = brInt(rng, 1, 5);
      terms = [s]; for (let i = 0; i < 6; i++) terms.push(i % 2 === 0 ? terms[i] * m : terms[i] + k);
      show = 6;
      rule = '두 가지 계산이 번갈아 나와요.';
      ex = `× ${m}, + ${k}가 번갈아 반복됩니다.`;
    }
    const shown = terms.slice(0, show), ans = terms[show];
    if (ans > 999 || ans < 0 || shown.some(v => v < 0) || new Set(shown).size < show - 1) continue;
    return {
      diff, type: '수열', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '규칙을 찾아 ?에 들어갈 수를 쓰세요.',
      stem: brBig(`${shown.join(', ')}, <span class="br-q">?</span>`),
      hint: rule, ex: `${ex} → 정답 ${ans}`
    };
  }
  return null;
}

/* ---------- 2. 기호 연산 (규칙이 하나로 정해지는지 검사) ---------- */
const BR_OPS = [
  ['a × b + a', (a, b) => a * b + a], ['a × b + b', (a, b) => a * b + b], ['a × b + a + b', (a, b) => a * b + a + b],
  ['a × a + b', (a, b) => a * a + b], ['a + b × b', (a, b) => a + b * b], ['(a + b) × a', (a, b) => (a + b) * a],
  ['(a + b) × b', (a, b) => (a + b) * b], ['a × a + b × b', (a, b) => a * a + b * b], ['a × a − b', (a, b) => a * a - b],
  ['(a + b) × (a − b)', (a, b) => (a + b) * (a - b)], ['a × b − a − b', (a, b) => a * b - a - b], ['(a + b) × 2', (a, b) => (a + b) * 2],
  ['a × b × 2', (a, b) => a * b * 2], ['a × b − 1', (a, b) => a * b - 1], ['(a − b) × (a − b)', (a, b) => (a - b) * (a - b)],
  ['a × 3 + b', (a, b) => a * 3 + b], ['a + b × 3', (a, b) => a + b * 3], ['a × b + 1', (a, b) => a * b + 1]
];
// 두 계산 결과를 이어 붙이는 규칙 (보통 난이도)
const BR_OPS_JOIN = [
  ['a × b 뒤에 a + b를 붙임', (a, b) => Number(`${a * b}${a + b}`)],
  ['a + b 뒤에 a × b를 붙임', (a, b) => Number(`${a + b}${a * b}`)],
  ['a − b 뒤에 a + b를 붙임', (a, b) => (a > b ? Number(`${a - b}${a + b}`) : NaN)],
  ['a × b 뒤에 a − b를 붙임', (a, b) => (a > b ? Number(`${a * b}${a - b}`) : NaN)]
];
function brOpQuestion(rng, diff, join = false) {
  const fams = join ? BR_OPS_JOIN : BR_OPS;
  const all = BR_OPS.concat(BR_OPS_JOIN);
  const sym = brPick(rng, ['★', '◆', '♣', '▲', '●']);
  for (let t = 0; t < 300; t++) {
    const [name, f] = brPick(rng, join || diff === 'EASY' ? fams : fams.slice(0));
    const pairs = [];
    while (pairs.length < 4) {
      const a = brInt(rng, 2, 9), b = brInt(rng, 1, a);
      if (!pairs.some(p => p[0] === a && p[1] === b)) pairs.push([a, b]);
    }
    const ex3 = pairs.slice(0, 3), q = pairs[3];
    const vals = pairs.map(([a, b]) => f(a, b));
    if (vals.some(v => !Number.isFinite(v) || v < 0 || v > 9999)) continue;
    // 보기 3개를 모두 만족하는 다른 규칙이 다른 답을 내면 버림
    const ans = vals[3];
    const rival = all.some(([n2, g]) => n2 !== name && ex3.every(([a, b], k) => g(a, b) === vals[k]) && g(q[0], q[1]) !== ans);
    if (rival) continue;
    const lines = ex3.map(([a, b], k) => `${a} ${sym} ${b} = ${vals[k]}`).concat(`${q[0]} ${sym} ${q[1]} = <span class="br-q">?</span>`);
    return {
      diff, type: join ? '이어 붙이기 연산' : '기호 연산', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: `${sym}에 숨은 규칙을 찾아 ?에 들어갈 수를 쓰세요.`,
      stem: `<div class="br-lines">${lines.map(l => `<div>${l}</div>`).join('')}</div>`,
      hint: join ? '결과를 두 부분으로 나눠 보세요. 앞부분과 뒷부분이 각각 다른 계산이에요.' : '두 수를 곱한 값과 결과를 비교해 보세요.',
      ex: `a ${sym} b = ${name}. ${q[0]} ${sym} ${q[1]} = ${ans}`
    };
  }
  return null;
}

/* ---------- 3. 구멍 세기 ---------- */
const BR_HOLES = { 0: 1, 6: 1, 8: 2, 9: 1 };
function brHolesQuestion(rng, diff) {
  const digits = [0, 1, 2, 3, 5, 6, 7, 8, 9]; // 4는 쓰는 사람에 따라 닫히기도 해서 뺌
  const holes = n => [...n].reduce((s, d) => s + (BR_HOLES[d] || 0), 0);
  for (let t = 0; t < 300; t++) {
    const nums = [];
    while (nums.length < 6) {
      let s = String(brPick(rng, digits.slice(1)));
      for (let k = 0; k < (diff === 'HARD' ? 4 : 3); k++) s += brPick(rng, digits);
      if (!nums.includes(s)) nums.push(s);
    }
    const ex5 = nums.slice(0, 5);
    if (!ex5.some(n => n.includes('8')) || !ex5.some(n => holes(n) === 0) || !ex5.some(n => /[069]/.test(n))) continue;
    const ans = holes(nums[5]);
    if (ans < 2) continue;
    return {
      diff, type: '숫자 암호', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '규칙을 찾아 ?에 들어갈 수를 쓰세요.',
      stem: `<div class="br-lines">${ex5.map(n => `<div>${n} = ${holes(n)}</div>`).join('')}<div>${nums[5]} = <span class="br-q">?</span></div></div>`,
      hint: '계산하지 말고 숫자의 "모양"을 보세요.',
      ex: `숫자 모양 안의 닫힌 공간(구멍)을 셉니다. 0·6·9는 1개, 8은 2개. ${nums[5]} → ${ans}`
    };
  }
  return null;
}

/* ---------- 4. 시계 각도 ---------- */
function brClockSvg(h, m) {
  const hand = (deg, len, w, col) => {
    const r = (deg - 90) * Math.PI / 180;
    return `<line x1="60" y1="60" x2="${60 + len * Math.cos(r)}" y2="${60 + len * Math.sin(r)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  const ticks = [...Array(12).keys()].map(i => {
    const r = (i * 30 - 90) * Math.PI / 180;
    return `<line x1="${60 + 46 * Math.cos(r)}" y1="${60 + 46 * Math.sin(r)}" x2="${60 + 52 * Math.cos(r)}" y2="${60 + 52 * Math.sin(r)}" stroke="#334155" stroke-width="${i % 3 ? 2 : 3.5}"/>`;
  }).join('');
  return `<svg viewBox="0 0 120 120" width="130" height="130"><circle cx="60" cy="60" r="56" fill="#fff" stroke="#334155" stroke-width="3"/>${ticks}${hand(h % 12 * 30 + m * 0.5, 30, 5, '#0f172a')}${hand(m * 6, 44, 3, '#2563eb')}<circle cx="60" cy="60" r="3.5" fill="#0f172a"/></svg>`;
}
function brClockQuestion(rng, diff) {
  for (let t = 0; t < 100; t++) {
    const h = brInt(rng, 1, 11), m = diff === 'EASY' ? brInt(rng, 1, 5) * 10 : diff === 'MEDIUM' ? brInt(rng, 1, 11) * 5 : brInt(rng, 1, 59);
    let a = Math.abs(h * 30 - m * 5.5) % 360;
    if (a > 180) a = 360 - a;
    if (a < 15) continue;
    return {
      diff, type: '시계', numeric: true, answers: [String(a)], display: `${a}도`,
      prompt: `${h}시 ${m}분일 때, 시침과 분침이 이루는 작은 쪽 각도는 몇 도일까요?`,
      stem: brClockSvg(h, m),
      hint: '시침도 가만히 있지 않아요. 1시간에 30도, 1분에 0.5도씩 움직입니다.',
      ex: `분침은 12시에서 ${m * 6}도, 시침은 ${h}시에서 ${m}분만큼 더 가서 ${h * 30 + m * 0.5}도. 차이 → ${a}도`
    };
  }
  return null;
}

/* ---------- 5. 성냥개비 (1개 옮기기, 답이 하나인 것만) ---------- */
// 칸 순서 a(위) b(오른쪽 위) c(오른쪽 아래) d(아래) e(왼쪽 아래) f(왼쪽 위) g(가운데)
const MS_DIGIT = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
const MS_OF = Object.fromEntries(MS_DIGIT.map((m, d) => [m, d]));
function msBuild(a, plus, b, c) {
  return [{ t: 'd', m: MS_DIGIT[a] }, { t: 'o', m: plus ? 3 : 1 }, { t: 'd', m: MS_DIGIT[b] }, { t: 'e', m: 0 },
    ...[...String(c)].map(ch => ({ t: 'd', m: MS_DIGIT[Number(ch)] }))];
}
function msParse(gl) {
  const ds = [];
  let op = null;
  for (const g of gl) {
    if (g.t === 'd') { if (!(g.m in MS_OF)) return null; ds.push(MS_OF[g.m]); }
    else if (g.t === 'o') { op = g.m === 3 ? '+' : g.m === 1 ? '-' : null; if (!op) return null; }
  }
  const cDigits = ds.slice(2);
  if (cDigits.length > 1 && cDigits[0] === 0) return null;
  const a = ds[0], b = ds[1], c = Number(cDigits.join(''));
  return { a, op, b, c, str: `${a}${op}${b}=${cDigits.join('')}`, ok: (op === '+' ? a + b : a - b) === c };
}
function msMoves(gl) {
  const out = [];
  const nbits = g => (g.t === 'd' ? 7 : g.t === 'o' ? 2 : 0);
  gl.forEach((g, i) => {
    for (let p = 0; p < nbits(g); p++) {
      if (!(g.m & (1 << p))) continue;
      gl.forEach((h, j) => {
        for (let q = 0; q < nbits(h); q++) {
          if (i === j && p === q) continue;
          const nm = gl.map(x => x.m);
          nm[i] &= ~(1 << p);
          if (nm[j] & (1 << q)) continue;
          nm[j] |= 1 << q;
          out.push({ gl: gl.map((x, k) => ({ t: x.t, m: nm[k] })), from: i, to: j });
        }
      });
    }
  });
  return out;
}
function msSvg(gl) {
  const S = { 0: [8, 4, 36, 4], 1: [40, 8, 40, 36], 2: [40, 42, 40, 70], 3: [8, 74, 36, 74], 4: [4, 42, 4, 70], 5: [4, 8, 4, 36], 6: [8, 39, 36, 39] };
  const stick = ([x1, y1, x2, y2], dx) => `<line x1="${x1 + dx}" y1="${y1}" x2="${x2 + dx}" y2="${y2}" stroke="#d6a25b" stroke-width="5" stroke-linecap="round"/><circle cx="${x2 + dx}" cy="${y2}" r="3.6" fill="#dc2626"/>`;
  let x = 4, parts = '';
  for (const g of gl) {
    if (g.t === 'd') {
      for (let p = 0; p < 7; p++) if (g.m & (1 << p)) parts += stick(S[p], x);
      x += 54;
    } else if (g.t === 'o') {
      if (g.m & 1) parts += stick([6, 39, 30, 39], x);
      if (g.m & 2) parts += stick([18, 27, 18, 51], x);
      x += 40;
    } else {
      parts += stick([6, 32, 30, 32], x) + stick([6, 47, 30, 47], x);
      x += 40;
    }
  }
  return `<svg viewBox="0 0 ${x} 80" width="100%" style="max-width:${Math.min(330, x * 1.15)}px">${parts}</svg>`;
}
function brMatchQuestion(rng, diff) {
  for (let t = 0; t < 400; t++) {
    const plus = rng() < 0.55;
    let a = brInt(rng, 0, 9), b = brInt(rng, 0, 9);
    if (!plus && b > a) [a, b] = [b, a];
    const E = msBuild(a, plus, b, plus ? a + b : a - b);
    const cands = msMoves(E).filter(mv => { const p = msParse(mv.gl); return p && !p.ok; });
    if (!cands.length) continue;
    const P = brPick(rng, cands).gl;
    const fixes = msMoves(P).map(mv => ({ mv, p: msParse(mv.gl) })).filter(x => x.p && x.p.ok);
    const sols = new Set(fixes.map(x => x.p.str));
    if (sols.size !== 1) continue;
    const pStr = msParse(P).str, ans = [...sols][0], fix = fixes[0].mv;
    const glyphName = i => (P[i].t === 'o' ? `"${msParse(P).op}" 기호` : `숫자 ${MS_OF[P[i].m]}`);
    return {
      diff, type: '성냥개비', numeric: false, answers: [ans], display: ans.replace(/([+\-=])/g, ' $1 '),
      prompt: '성냥개비 1개만 옮겨서 올바른 식을 만드세요. 완성된 식을 입력하세요. (예: 5+3=8)',
      stem: msSvg(P), placeholder: '예: 5+3=8', inputMode: 'text',
      hint: fix.from === fix.to ? `${glyphName(fix.from)} 안에서 성냥개비 하나만 자리를 옮기면 돼요.` : `${glyphName(fix.from)}에서 성냥개비 하나를 빼세요.`,
      ex: `${pStr.replace(/([+\-=])/g, ' $1 ')} → ${ans.replace(/([+\-=])/g, ' $1 ')}`
    };
  }
  return null;
}

/* ---------- 6. 자물쇠 추리 (숫자야구형 단서, 답이 하나뿐일 때까지) ---------- */
function brLockFeedback(code, g) {
  let s = 0, b = 0;
  for (let i = 0; i < 3; i++) { if (g[i] === code[i]) s++; else if (code.includes(g[i])) b++; }
  return [s, b];
}
function brLockText(s, b) {
  if (s + b === 0) return '맞는 숫자가 하나도 없음';
  if (b === 0) return `${s}개 맞고, 자리도 맞음`;
  if (s === 0) return `${b}개 맞지만, 자리가 틀림`;
  return `${s + b}개 맞음 (${s}개는 자리도 맞고, ${b}개는 자리가 틀림)`;
}
function brLockQuestion(rng, diff) {
  const all = [];
  for (let x = 0; x < 1000; x++) { const s = String(x).padStart(3, '0'); if (new Set(s).size === 3) all.push(s); }
  for (let t = 0; t < 200; t++) {
    const code = brPick(rng, all);
    let cands = all.slice();
    const clues = [];
    for (let k = 0; k < 40 && cands.length > 1 && clues.length < 6; k++) {
      const g = brPick(rng, all);
      if (g === code || clues.some(c => c.g === g)) continue;
      const [s, b] = brLockFeedback(code, g);
      if (s === 3) continue;
      const next = cands.filter(c => { const [s2, b2] = brLockFeedback(c, g); return s2 === s && b2 === b; });
      if (next.length === cands.length) continue;
      cands = next;
      clues.push({ g, s, b });
    }
    if (cands.length !== 1 || clues.length < 4) continue;
    return {
      diff, type: '자물쇠 추리', numeric: false, answers: [code], display: code, inputMode: 'numeric', placeholder: '세 자리 숫자',
      prompt: '서로 다른 숫자 3개로 된 자물쇠 비밀번호를 맞혀 보세요. 각 줄은 시도한 번호와 결과입니다.',
      stem: `<div class="br-lock">${clues.map(c => `<div class="br-lock-row"><span class="br-lock-code">${[...c.g].map(d => `<i>${d}</i>`).join('')}</span><span class="br-lock-tip">${brLockText(c.s, c.b)}</span></div>`).join('')}</div>`,
      hint: `"하나도 없음" 줄의 숫자부터 지우세요. 정답의 첫 숫자는 ${code[0]}입니다.`,
      ex: `비밀번호는 ${code}. 각 단서를 대입해 보면 모두 맞는 번호는 이것 하나뿐입니다.`
    };
  }
  return null;
}

/* ---------- 8. 성냥개비 빼기·더하기 ---------- */
function brMatch2Question(rng, diff) {
  const nb = g => (g.t === 'd' ? 7 : g.t === 'o' ? 2 : 0);
  const variants = (gl, add) => {
    const out = [];
    gl.forEach((g, i) => {
      for (let p = 0; p < nb(g); p++) {
        const has = g.m & (1 << p);
        if (add ? has : !has) continue;
        out.push({ gl: gl.map((x, k) => ({ t: x.t, m: k === i ? x.m ^ (1 << p) : x.m })), at: i });
      }
    });
    return out;
  };
  for (let t = 0; t < 400; t++) {
    const plus = rng() < 0.55;
    let a = brInt(rng, 0, 9), b = brInt(rng, 0, 9);
    if (!plus && b > a) [a, b] = [b, a];
    const E = msBuild(a, plus, b, plus ? a + b : a - b);
    const removeMode = rng() < 0.5; // true: 문제에서 1개를 빼야 함 (= E에 1개를 더해 문제를 만듦)
    const cands = variants(E, removeMode).filter(v => { const p = msParse(v.gl); return p && !p.ok; });
    if (!cands.length) continue;
    const P = brPick(rng, cands);
    const sols = variants(P.gl, !removeMode).map(v => msParse(v.gl)).filter(p => p && p.ok);
    const set = new Set(sols.map(p => p.str));
    if (set.size !== 1) continue;
    const ans = [...set][0], pStr = msParse(P.gl).str;
    const name = P.gl[P.at].t === 'o' ? '연산 기호' : `숫자 ${MS_OF[P.gl[P.at].m]}`;
    return {
      diff, type: '성냥개비 빼기·더하기', numeric: false, answers: [ans], display: ans.replace(/([+\-=])/g, ' $1 '),
      prompt: `성냥개비 1개를 ${removeMode ? '빼서' : '더해서'} 올바른 식을 만드세요. 완성된 식을 입력하세요. (예: 5+3=8)`,
      stem: msSvg(P.gl), placeholder: '예: 5+3=8', inputMode: 'text',
      hint: `${name}을(를) 바꿔 보세요.`,
      ex: `${pStr.replace(/([+\-=])/g, ' $1 ')} → ${ans.replace(/([+\-=])/g, ' $1 ')} (성냥개비 1개를 ${removeMode ? '뺌' : '더함'})`
    };
  }
  return null;
}

/* ---------- 9. 숫자 피라미드 ---------- */
function brPyramidQuestion(rng, diff) {
  const n = diff === 'EASY' ? 3 : 4;
  for (let t = 0; t < 300; t++) {
    const rows = [Array.from({ length: n }, () => brInt(rng, 1, diff === 'HARD' ? 12 : 9))];
    for (let r = 1; r < n; r++) rows.push(rows[r - 1].slice(1).map((v, i) => rows[r - 1][i] + v));
    const cells = [];
    rows.forEach((row, r) => row.forEach((v, i) => cells.push([r, i])));
    const shown = new Set(seededShuffle(cells, rng).slice(0, n).map(c => c.join(',')));
    // 아래 두 칸 + 위 칸 중 둘을 알면 나머지를 앎 → 끝까지 풀리는지 확인
    const known = new Set(shown);
    let changed = true;
    while (changed) {
      changed = false;
      for (let r = 1; r < n; r++) for (let i = 0; i < n - r; i++) {
        const tri = [`${r},${i}`, `${r - 1},${i}`, `${r - 1},${i + 1}`];
        const k = tri.filter(x => known.has(x)).length;
        if (k === 2) { tri.forEach(x => known.add(x)); changed = true; }
      }
    }
    if (known.size !== cells.length) continue;
    const hidden = cells.filter(c => !shown.has(c.join(',')));
    let target = diff === 'EASY' ? hidden.find(c => c[0] === n - 1) : diff === 'HARD' ? hidden.find(c => c[0] === 0) : brPick(rng, hidden);
    if (!target) continue;
    const ans = rows[target[0]][target[1]];
    const box = (v, q) => `<span style="display:inline-flex;align-items:center;justify-content:center;width:3rem;height:2.4rem;margin:2px;border-radius:0.5rem;border:2px solid #334155;background:${q ? '#fee2e2' : v === null ? '#fff' : '#e0e7ff'};font-weight:900;font-size:1.125rem;color:${q ? '#e11d48' : '#0f172a'}">${q ? '?' : v === null ? '' : v}</span>`;
    const html = rows.slice().reverse().map((row, rr) => {
      const r = n - 1 - rr;
      return `<div style="text-align:center">${row.map((v, i) => box(shown.has(`${r},${i}`) ? v : null, r === target[0] && i === target[1])).join('')}</div>`;
    }).join('');
    return {
      diff, type: '숫자 피라미드', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '각 칸의 수는 바로 아래 두 칸의 수를 더한 값입니다. ?에 들어갈 수는?',
      stem: `<div>${html}</div>`,
      hint: '두 칸을 알면 나머지 한 칸을 알 수 있는 세 칸 묶음(위 1칸 + 아래 2칸)부터 찾아 채우세요.',
      ex: `빈칸을 차례로 채우면 아래부터 ${rows.map(r => r.join(' ')).join(' / ')} → ? = ${ans}`
    };
  }
  return null;
}

/* ---------- 10. 마방진 ---------- */
function brMagicQuestion(rng, diff) {
  const base = [2, 7, 6, 9, 5, 1, 4, 3, 8];
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const hideN = diff === 'EASY' ? 3 : diff === 'MEDIUM' ? 5 : 6;
  for (let t = 0; t < 400; t++) {
    let g = base.slice();
    const rot = a => [a[6], a[3], a[0], a[7], a[4], a[1], a[8], a[5], a[2]];
    for (let k = brInt(rng, 0, 3); k > 0; k--) g = rot(g);
    if (rng() < 0.5) g = [g[2], g[1], g[0], g[5], g[4], g[3], g[8], g[7], g[6]];
    const mul = diff === 'EASY' ? 1 : brInt(rng, 1, 3), add = brInt(rng, 0, diff === 'EASY' ? 5 : 12);
    g = g.map(v => v * mul + add);
    const hidden = new Set(seededShuffle([...Array(9).keys()], rng).slice(0, hideN));
    const val = g.map((v, i) => (hidden.has(i) ? null : v));
    let S = null;
    for (let it = 0; it < 20; it++) {
      if (S === null) {
        const full = LINES.find(l => l.every(i => val[i] !== null));
        if (full) S = full.reduce((a, i) => a + val[i], 0);
        else if (val[4] !== null) S = val[4] * 3;
      }
      if (S === null) break;
      for (const l of LINES) {
        const miss = l.filter(i => val[i] === null);
        if (miss.length === 1) val[miss[0]] = S - l.reduce((a, i) => a + (val[i] || 0), 0);
      }
    }
    if (val.some(v => v === null)) continue;
    const q = brPick(rng, [...hidden]);
    const cell = i => `<span style="display:flex;align-items:center;justify-content:center;height:3rem;border:2px solid #334155;background:${i === q ? '#fee2e2' : hidden.has(i) ? '#fff' : '#e0e7ff'};font-weight:900;font-size:1.25rem;color:${i === q ? '#e11d48' : '#0f172a'}">${i === q ? '?' : hidden.has(i) ? '' : g[i]}</span>`;
    return {
      diff, type: '마방진', numeric: true, answers: [String(g[q])], display: String(g[q]),
      prompt: '가로·세로·대각선 세 수의 합이 모두 같습니다. ?에 들어갈 수는?',
      stem: `<div style="display:grid;grid-template-columns:repeat(3,3.4rem);gap:3px">${[...Array(9).keys()].map(cell).join('')}</div>`,
      hint: diff === 'HARD' ? '3×3 마방진에서 한 줄의 합은 가운데 수의 3배입니다.' : '세 칸이 모두 보이는 줄의 합부터 구하세요.',
      ex: `한 줄의 합은 ${g[0] + g[1] + g[2]}. 빈칸을 차례로 채우면 ? = ${g[q]}`
    };
  }
  return null;
}

/* ---------- 11. 삼각형 규칙 ---------- */
const BR_TRI = [
  ['위 + 왼쪽 + 오른쪽', (a, b, c) => a + b + c, 0], ['왼쪽 + 오른쪽 − 위', (a, b, c) => b + c - a, 0], ['위 × 왼쪽 + 오른쪽', (a, b, c) => a * b + c, 0],
  ['위 × 왼쪽 − 오른쪽', (a, b, c) => a * b - c, 1], ['(왼쪽 + 오른쪽) × 위', (a, b, c) => (b + c) * a, 1], ['왼쪽 × 오른쪽 − 위', (a, b, c) => b * c - a, 1],
  ['왼쪽 × 오른쪽 + 위', (a, b, c) => b * c + a, 1], ['(위 + 왼쪽) × 오른쪽', (a, b, c) => (a + b) * c, 1], ['위 × 왼쪽 × 오른쪽', (a, b, c) => a * b * c, 2],
  ['(왼쪽 − 오른쪽) × 위', (a, b, c) => (b - c) * a, 2], ['위 × 위 + 왼쪽 + 오른쪽', (a, b, c) => a * a + b + c, 2], ['(위 + 왼쪽 + 오른쪽) × 2', (a, b, c) => (a + b + c) * 2, 2]
];
function brTriSvg(tris) {
  const one = ([a, b, c, v], k) => {
    const ox = (k % 2) * 172, oy = Math.floor(k / 2) * 128;
    return `<g transform="translate(${ox},${oy})"><polygon points="70,10 128,108 12,108" fill="#fff" stroke="#334155" stroke-width="2.5"/>
      <text x="70" y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#0f172a">${a}</text>
      <text x="4" y="118" text-anchor="middle" font-size="17" font-weight="800" fill="#0f172a">${b}</text>
      <text x="136" y="118" text-anchor="middle" font-size="17" font-weight="800" fill="#0f172a">${c}</text>
      <text x="70" y="86" text-anchor="middle" font-size="22" font-weight="900" fill="${v === '?' ? '#e11d48' : '#2563eb'}">${v}</text></g>`;
  };
  return `<svg viewBox="-14 -18 330 274" width="100%" style="max-width:310px">${tris.map(one).join('')}</svg>`;
}
function brTriQuestion(rng, diff) {
  const lv = diff === 'EASY' ? 0 : diff === 'MEDIUM' ? 1 : 2;
  const fams = BR_TRI.filter(f => f[2] === lv);
  for (let t = 0; t < 300; t++) {
    const [name, f] = brPick(rng, fams);
    const sets = Array.from({ length: 4 }, () => [brInt(rng, 1, 9), brInt(rng, 1, 9), brInt(rng, 1, 9)]);
    const vals = sets.map(([a, b, c]) => f(a, b, c));
    if (vals.some(v => v < 0 || v > 999) || new Set(sets.map(x => x.join())).size < 4) continue;
    const rival = BR_TRI.some(([n2, g]) => n2 !== name && sets.slice(0, 3).every(([a, b, c], k) => g(a, b, c) === vals[k]) && g(...sets[3]) !== vals[3]);
    if (rival) continue;
    return {
      diff, type: '삼각형 규칙', numeric: true, answers: [String(vals[3])], display: String(vals[3]),
      prompt: '꼭짓점의 세 수로 가운데 수를 만드는 규칙이 같습니다. ?에 들어갈 수는?',
      stem: brTriSvg(sets.map((x, k) => [...x, k === 3 ? '?' : vals[k]])),
      hint: lv === 0 ? '세 수를 더하거나 빼 보세요.' : '두 꼭짓점을 곱한 값과 가운데 수를 비교해 보세요.',
      ex: `가운데 = ${name}. ${sets[3].join(', ')} → ${vals[3]}`
    };
  }
  return null;
}

/* ---------- 12. 알파벳 수열 ---------- */
function brAlphaQuestion(rng, diff) {
  const L = i => String.fromCharCode(65 + i);
  for (let t = 0; t < 200; t++) {
    let idx = [], ex = '';
    if (diff === 'EASY') {
      const s = brInt(rng, 0, 6), k = brInt(rng, 2, 4);
      for (let i = 0; i < 6; i++) idx.push(s + k * i);
      ex = `알파벳 순서로 ${k}칸씩 건너뜁니다.`;
    } else if (diff === 'MEDIUM') {
      const s = brInt(rng, 0, 4), k = brInt(rng, 1, 2);
      idx = [s]; for (let i = 1; i < 6; i++) idx.push(idx[i - 1] + k + (i - 1));
      ex = `건너뛰는 칸 수가 ${k}, ${k + 1}, ${k + 2}, …처럼 하나씩 늘어납니다.`;
    } else {
      const a0 = brInt(rng, 0, 4), da = brInt(rng, 2, 3), b0 = brInt(rng, 18, 25), db = brInt(rng, 1, 3);
      for (let i = 0; i < 3; i++) { idx.push(a0 + da * i); idx.push(b0 - db * i); }
      ex = `홀수 번째는 앞으로 ${da}칸씩, 짝수 번째는 Z 쪽에서 뒤로 ${db}칸씩 갑니다.`;
    }
    if (idx.some(i => i < 0 || i > 25)) continue;
    const shown = idx.slice(0, 5).map(L), ans = L(idx[5]);
    return {
      diff, type: '알파벳 수열', numeric: false, answers: [ans], display: ans, inputMode: 'text', placeholder: '알파벳 한 글자',
      prompt: '규칙을 찾아 ?에 들어갈 알파벳을 쓰세요.',
      stem: brBig(`${shown.join(', ')}, <span class="br-q">?</span>`),
      hint: '알파벳을 숫자로 바꿔 보세요. (A=1, B=2, C=3 …)',
      ex: `${ex} → ${ans}`
    };
  }
  return null;
}

/* ---------- 13. 기호 방정식 (과일 계산) ---------- */
function brSymEqQuestion(rng, diff) {
  const fr = seededShuffle(['🍎', '🍌', '🍇', '🍓', '🍊', '🥝', '🍒', '🍑'], rng).slice(0, 3);
  for (let t = 0; t < 200; t++) {
    const x = brInt(rng, 2, 9), y = brInt(rng, 1, 9), z = brInt(rng, 1, 9);
    if (x === y || y === z || x === z) continue;
    const [A, B, C] = fr;
    let eqs, ask, ans, ex;
    if (diff === 'EASY') {
      eqs = [`${A} + ${A} + ${A} = ${3 * x}`, `${A} + ${B} + ${B} = ${x + 2 * y}`];
      ask = `${A} + ${B} = ?`; ans = x + y; ex = `${A} = ${x}, ${B} = ${y} → ${ans}`;
    } else if (diff === 'MEDIUM') {
      eqs = [`${A} + ${A} = ${2 * x}`, `${A} + ${B} + ${B} = ${x + 2 * y}`, `${B} + ${C} + ${C} = ${y + 2 * z}`];
      ask = `${A} + ${B} × ${C} = ?`; ans = x + y * z; ex = `${A} = ${x}, ${B} = ${y}, ${C} = ${z}. 곱셈 먼저! ${x} + ${y}×${z} = ${ans}`;
    } else {
      eqs = [`${A} × ${A} = ${x * x}`, `${A} × ${B} − ${B} = ${x * y - y}`, `${B} × ${C} + ${A} = ${y * z + x}`];
      ask = `${C} + ${A} × ${B} − ${C} = ?`; ans = x * y; ex = `${A} = ${x}, ${B} = ${y}, ${C} = ${z}. ${C}끼리 지워지고 ${x}×${y} = ${ans}`;
    }
    return {
      diff, type: '과일 계산', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '같은 과일은 같은 자연수입니다. 마지막 식의 값을 구하세요.',
      stem: `<div class="br-lines">${eqs.map(e => `<div>${e}</div>`).join('')}<div style="color:#e11d48">${ask}</div></div>`,
      hint: diff === 'EASY' ? '첫 식에서 한 과일의 값을 바로 알 수 있어요.' : '곱셈은 덧셈보다 먼저 계산합니다.',
      ex
    };
  }
  return null;
}

/* ---------- 14. 요일 계산 ---------- */
const BR_WD = ['일', '월', '화', '수', '목', '금', '토'];
function brWeekdayQuestion(rng, diff) {
  const w = brInt(rng, 0, 6);
  let text, ans, ex;
  if (diff === 'EASY') {
    const n = brInt(rng, 15, 100);
    ans = (w + n) % 7;
    text = `오늘은 ${BR_WD[w]}요일입니다. 오늘부터 ${n}일 뒤는 무슨 요일일까요?`;
    ex = `${n} = 7 × ${Math.floor(n / 7)} + ${n % 7} → ${BR_WD[w]}요일에서 ${n % 7}일 뒤 = ${BR_WD[ans]}요일`;
  } else if (diff === 'MEDIUM') {
    const ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const m1 = brInt(rng, 3, 9), d1 = brInt(rng, 1, 28), m2 = brInt(rng, m1 + 1, Math.min(12, m1 + 3)), d2 = brInt(rng, 1, 28);
    let days = ML[m1 - 1] - d1 + d2;
    for (let m = m1 + 1; m < m2; m++) days += ML[m - 1];
    ans = (w + days) % 7;
    text = `어느 해 ${m1}월 ${d1}일이 ${BR_WD[w]}요일입니다. 같은 해 ${m2}월 ${d2}일은 무슨 요일일까요?`;
    ex = `두 날짜 사이는 ${days}일 (${days % 7}일 남음) → ${BR_WD[ans]}요일`;
  } else {
    const kind = brInt(rng, 0, 2);
    if (kind === 0) { ans = w; text = `윤년이 아닌 해의 1월 1일이 ${BR_WD[w]}요일입니다. 그해 12월 31일은 무슨 요일일까요?`; ex = `1월 1일부터 12월 31일까지는 364일 뒤 = 정확히 52주 → 같은 ${BR_WD[w]}요일`; }
    else if (kind === 1) { ans = (w + 1) % 7; text = `윤년이 아닌 해의 1월 1일이 ${BR_WD[w]}요일입니다. 다음 해 1월 1일은 무슨 요일일까요?`; ex = `365일 = 52주 + 1일 → 하루 밀린 ${BR_WD[ans]}요일`; }
    else { ans = (w + 2) % 7; text = `윤년(2월 29일이 있는 해)의 1월 1일이 ${BR_WD[w]}요일입니다. 다음 해 1월 1일은 무슨 요일일까요?`; ex = `366일 = 52주 + 2일 → 이틀 밀린 ${BR_WD[ans]}요일`; }
  }
  return {
    diff, type: '요일 계산', numeric: false, answers: [`${BR_WD[ans]}요일`, BR_WD[ans]], display: `${BR_WD[ans]}요일`, inputMode: 'text', placeholder: '예: 수요일',
    prompt: '요일을 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: '7일마다 같은 요일이 돌아옵니다. 7로 나눈 나머지만 보면 돼요.', ex
  };
}

/* ---------- 15. 동전 경우의 수 ---------- */
function brCoinsQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    let coins, amount, limits = null;
    if (diff === 'EASY') { coins = [100, 50]; amount = brInt(rng, 3, 7) * 100; }
    else if (diff === 'MEDIUM') { coins = [100, 50, 10]; amount = brInt(rng, 15, 25) * 10; }
    else { coins = [500, 100, 50]; amount = brInt(rng, 8, 16) * 100; limits = [brInt(rng, 1, 2), brInt(rng, 3, 6), brInt(rng, 4, 8)]; }
    let count = 0;
    const go = (i, left) => {
      if (i === coins.length - 1) { if (left % coins[i] === 0 && (!limits || left / coins[i] <= limits[i])) count++; return; }
      for (let k = 0; k * coins[i] <= left && (!limits || k <= limits[i]); k++) go(i + 1, left - k * coins[i]);
    };
    go(0, amount);
    if (count < 3 || count > 40) continue;
    const have = limits ? coins.map((c, i) => `${c}원짜리 ${limits[i]}개`).join(', ') : coins.map(c => `${c}원짜리`).join(', ') + ' 동전이 충분히';
    return {
      diff, type: '동전 경우의 수', numeric: true, answers: [String(count)], display: `${count}가지`,
      prompt: '돈을 내는 방법은 모두 몇 가지일까요?',
      stem: `<div class="br-text">${have} 있습니다. 이 동전들로 <b>${amount.toLocaleString()}원</b>을 딱 맞게 내는 방법은 모두 몇 가지일까요? (안 쓰는 동전이 있어도 됨)</div>`,
      hint: '가장 큰 동전을 몇 개 쓸지부터 정하고, 나머지를 작은 동전으로 채우는 방법을 세어 보세요.',
      ex: `큰 동전 개수별로 빠짐없이 세면 모두 ${count}가지입니다.`
    };
  }
  return null;
}

/* ---------- 16. 도형 개수 ---------- */
function brGridCountQuestion(rng, diff) {
  let m, n, rects = false;
  if (diff === 'EASY') { m = n = brInt(rng, 3, 4); }
  else if (diff === 'MEDIUM') { m = brInt(rng, 2, 3); n = m + brInt(rng, 1, 2); }
  else { rects = true; m = brInt(rng, 2, 3); n = brInt(rng, 3, 4); }
  let ans = 0;
  if (rects) ans = (m * (m + 1) / 2) * (n * (n + 1) / 2);
  else for (let k = 1; k <= Math.min(m, n); k++) ans += (m - k + 1) * (n - k + 1);
  const c = 34, lines = [];
  for (let i = 0; i <= n; i++) lines.push(`<line x1="${4 + i * c}" y1="4" x2="${4 + i * c}" y2="${4 + m * c}" stroke="#334155" stroke-width="2.5"/>`);
  for (let j = 0; j <= m; j++) lines.push(`<line x1="4" y1="${4 + j * c}" x2="${4 + n * c}" y2="${4 + j * c}" stroke="#334155" stroke-width="2.5"/>`);
  return {
    diff, type: '도형 개수', numeric: true, answers: [String(ans)], display: `${ans}개`,
    prompt: rects ? '이 그림에서 찾을 수 있는 크고 작은 직사각형(정사각형 포함)은 모두 몇 개일까요?' : '이 그림에서 찾을 수 있는 크고 작은 정사각형은 모두 몇 개일까요?',
    stem: `<svg viewBox="0 0 ${n * c + 8} ${m * c + 8}" width="${n * c + 8}" height="${m * c + 8}">${lines.join('')}</svg>`,
    hint: rects ? '직사각형은 세로선 2개와 가로선 2개를 고르면 하나가 생깁니다.' : '1칸짜리, 2×2짜리, 3×3짜리 … 크기별로 따로 세어 보세요.',
    ex: rects ? `세로선 ${n + 1}개 중 2개 × 가로선 ${m + 1}개 중 2개 = ${n * (n + 1) / 2} × ${m * (m + 1) / 2} = ${ans}개`
      : `크기별로 세면 ${[...Array(Math.min(m, n)).keys()].map(k => (m - k) * (n - k)).join(' + ')} = ${ans}개`
  };
}

/* ---------- 17. 연산 기호 넣기 ---------- */
function brEval(nums, ops) {
  // × ÷ 먼저
  const vs = [nums[0]], os = [];
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i], v = nums[i + 1];
    if (o === '×') vs[vs.length - 1] *= v;
    else if (o === '÷') { if (v === 0 || vs[vs.length - 1] % v) return NaN; vs[vs.length - 1] /= v; }
    else { os.push(o); vs.push(v); }
  }
  return os.reduce((acc, o, i) => (o === '+' ? acc + vs[i + 1] : acc - vs[i + 1]), vs[0]);
}
function brOpsFillQuestion(rng, diff) {
  const cnt = diff === 'EASY' ? 3 : 4, OPS = diff === 'HARD' ? ['+', '-', '×', '÷'] : ['+', '-', '×'];
  const combos = [[]];
  for (let i = 0; i < cnt - 1; i++) { const next = []; combos.forEach(c => OPS.forEach(o => next.push(c.concat(o)))); combos.splice(0, combos.length, ...next); }
  for (let t = 0; t < 300; t++) {
    const nums = Array.from({ length: cnt }, () => brInt(rng, 1, 9));
    const ops = brPick(rng, combos);
    const R = brEval(nums, ops);
    if (!Number.isInteger(R) || R < 0) continue;
    if (diff !== 'EASY' && !ops.some(o => o === '×' || o === '÷')) continue;
    const hits = combos.filter(c => brEval(nums, c) === R);
    if (hits.length !== 1) continue;
    const show = o => (o === '-' ? '−' : o);
    return {
      diff, type: '연산 기호 넣기', numeric: false, answers: [ops.join('')], display: ops.map(show).join(' '),
      canon: v => v.replace(/[*x]/g, '×').replace(/[\/:]/g, '÷'), inputMode: 'text', placeholder: diff === 'HARD' ? '예: +×÷ (×는 x, ÷는 / 도 됨)' : '예: +× (×는 x로 써도 됨)',
      prompt: `□에 ${OPS.map(show).join(' ')} 중 하나씩 넣어 식을 완성하세요. 넣은 기호를 왼쪽부터 차례대로 쓰세요. (곱셈·나눗셈 먼저)`,
      stem: brBig(`${nums.map((v, i) => (i ? `<span class="br-q">□</span> ${v}` : v)).join(' ')} = ${R}`),
      hint: '곱셈(나눗셈)이 들어가면 결과가 크게 바뀝니다. 목표 수와 비교해 곱셈이 어디에 필요한지 먼저 보세요.',
      ex: `${nums.map((v, i) => (i ? `${show(ops[i - 1])} ${v}` : v)).join(' ')} = ${R}`
    };
  }
  return null;
}

/* ---------- 18. 숫자 변환 규칙 ---------- */
const brDigits = n => [...String(n)].map(Number);
const BR_DIGIT_RULES = [
  ['각 자리 숫자의 합', n => brDigits(n).reduce((a, b) => a + b, 0), 0],
  ['각 자리 숫자의 곱', n => brDigits(n).reduce((a, b) => a * b, 1), 0],
  ['숫자를 거꾸로 쓴 수', n => Number([...String(n)].reverse().join('')), 0],
  ['각 자리 숫자를 제곱해서 더한 값', n => brDigits(n).reduce((a, b) => a + b * b, 0), 1],
  ['원래 수 + 거꾸로 쓴 수', n => n + Number([...String(n)].reverse().join('')), 1],
  ['원래 수와 거꾸로 쓴 수의 차이', n => Math.abs(n - Number([...String(n)].reverse().join(''))), 1],
  ['첫 자리 × 마지막 자리', n => brDigits(n)[0] * brDigits(n).slice(-1)[0], 1],
  ['자리 숫자의 곱 + 자리 숫자의 합', n => brDigits(n).reduce((a, b) => a * b, 1) + brDigits(n).reduce((a, b) => a + b, 0), 2],
  ['자리 숫자의 합 × 자리 수', n => brDigits(n).reduce((a, b) => a + b, 0) * String(n).length, 2],
  ['가장 큰 자리 숫자 − 가장 작은 자리 숫자', n => Math.max(...brDigits(n)) - Math.min(...brDigits(n)), 2]
];
function brDigitRuleQuestion(rng, diff) {
  const lv = diff === 'EASY' ? 0 : diff === 'MEDIUM' ? 1 : 2;
  const fams = BR_DIGIT_RULES.filter(r => r[2] === lv);
  const len = diff === 'HARD' ? 3 : 2;
  for (let t = 0; t < 300; t++) {
    const [name, f] = brPick(rng, fams);
    const nums = [];
    while (nums.length < 4) {
      let v = '';
      for (let k = 0; k < len; k++) v += brInt(rng, 1, 9);
      if (!nums.includes(Number(v))) nums.push(Number(v));
    }
    const vals = nums.map(f);
    const rival = BR_DIGIT_RULES.some(([n2, g]) => n2 !== name && nums.slice(0, 3).every((n, k) => g(n) === vals[k]) && g(nums[3]) !== vals[3]);
    if (rival) continue;
    return {
      diff, type: '숫자 변환', numeric: true, answers: [String(vals[3])], display: String(vals[3]),
      prompt: '같은 규칙으로 숫자가 바뀝니다. ?에 들어갈 수는?',
      stem: `<div class="br-lines">${nums.slice(0, 3).map((n, k) => `<div>${n} → ${vals[k]}</div>`).join('')}<div>${nums[3]} → <span class="br-q">?</span></div></div>`,
      hint: '각 자리 숫자를 따로 떼어 더하거나 곱해 보세요. 뒤집어 보는 것도 방법입니다.',
      ex: `규칙: ${name}. ${nums[3]} → ${vals[3]}`
    };
  }
  return null;
}

/* ---------- 19. 범인 찾기 (참말·거짓말) ---------- */
const BR_NAMES = ['지민', '서준', '하은', '도윤', '유나', '시우', '민서', '준호', '예린', '태오'];
function brLiarQuestion(rng, diff) {
  const n = diff === 'HARD' ? 4 : 3;
  for (let t = 0; t < 500; t++) {
    const names = seededShuffle(BR_NAMES, rng).slice(0, n);
    const st = names.map((me, i) => {
      const kinds = diff === 'HARD' && i === n - 1 ? ['accuse', 'deny', 'self', 'meta'] : ['accuse', 'deny', 'self'];
      const kind = brPick(rng, kinds);
      const other = brPick(rng, names.map((x, k) => k).filter(k => k !== i));
      return { kind, who: kind === 'self' ? i : other };
    });
    const truthOf = (k, culprit) => {
      const s = st[k];
      if (s.kind === 'accuse') return culprit === s.who;
      if (s.kind === 'deny' || s.kind === 'self') return culprit !== s.who;
      return !truthOf(s.who, culprit);
    };
    const rule = diff === 'EASY' ? { k: n - 1, text: '거짓말을 한 사람은 단 한 명' } : diff === 'MEDIUM' ? { k: 1, text: '참말을 한 사람은 단 한 명' } : brPick(rng, [{ k: 1, text: '참말을 한 사람은 단 한 명' }, { k: 2, text: '참말을 한 사람은 딱 두 명' }]);
    const fits = names.map((x, c) => c).filter(c => st.filter((_, k) => truthOf(k, c)).length === rule.k);
    if (fits.length !== 1) continue;
    const said = s => (s.kind === 'accuse' ? `"${brJ(names[s.who], '이가')} 범인이야."` : s.kind === 'deny' ? `"${brJ(names[s.who], '은는')} 범인이 아니야."` : s.kind === 'self' ? '"나는 범인이 아니야."' : `"${brJ(names[s.who], '은는')} 거짓말을 하고 있어."`);
    const c = fits[0];
    return {
      diff, type: '범인 찾기', numeric: false, answers: [names[c], names[c] + '이', names[c] + '가'], display: names[c], inputMode: 'text', placeholder: '이름',
      prompt: '범인의 이름을 쓰세요.',
      stem: `<div class="br-text">${n}명 중 한 명이 꽃병을 깼습니다.<br>${names.map((x, k) => `<b>${x}</b>: ${said(st[k])}`).join('<br>')}<br>${rule.text}입니다. 범인은?</div>`,
      hint: '한 명씩 범인이라고 가정하고, 그때 참말이 몇 개가 되는지 세어 보세요.',
      ex: `${brJ(names[c], '이가')} 범인일 때만 "${rule.text}" 조건이 맞습니다. (${names.map((x, k) => `${x} ${truthOf(k, c) ? '참' : '거짓'}`).join(', ')})`
    };
  }
  return null;
}

/* ---------- 20. 줄서기 추리 ---------- */
function brOrderQuestion(rng, diff) {
  const n = diff === 'EASY' ? 4 : 5;
  const perms = [];
  const gen = (arr, rest) => { if (!rest.length) { perms.push(arr); return; } rest.forEach((x, i) => gen(arr.concat(x), rest.filter((_, k) => k !== i))); };
  gen([], [...Array(n).keys()]);
  for (let t = 0; t < 300; t++) {
    const names = seededShuffle(BR_NAMES, rng).slice(0, n);
    const target = brPick(rng, perms);
    const pos = p => { const o = []; p.forEach((x, i) => { o[x] = i; }); return o; };
    const tp = pos(target);
    const kinds = diff === 'EASY' ? ['before', 'next', 'notEnd', 'at', 'gap'] : ['before', 'next', 'notEnd', 'gap', 'notFirst'];
    let cands = perms.slice();
    const clues = [];
    for (let k = 0; k < 60 && cands.length > 1; k++) {
      const kind = brPick(rng, kinds);
      let a = brInt(rng, 0, n - 1), b = brInt(rng, 0, n - 1);
      if (b === a) continue;
      let test, text;
      if (kind === 'before') { if (tp[a] > tp[b]) { const tmp = a; a = b; b = tmp; } const A = a, B = b; test = p => pos(p)[A] < pos(p)[B]; text = `${brJ(names[A], '은는')} ${names[B]}보다 앞에 있다.`; }
      else if (kind === 'next') { if (tp[b] !== tp[a] + 1) continue; test = p => pos(p)[b] === pos(p)[a] + 1; text = `${names[a]} 바로 뒤에 ${brJ(names[b], '이가')} 있다.`; }
      else if (kind === 'notEnd') { if (tp[a] === 0 || tp[a] === n - 1) continue; test = p => pos(p)[a] !== 0 && pos(p)[a] !== n - 1; text = `${brJ(names[a], '은는')} 맨 앞도 맨 뒤도 아니다.`; }
      else if (kind === 'notFirst') { if (tp[a] === 0) continue; test = p => pos(p)[a] !== 0; text = `${brJ(names[a], '은는')} 맨 앞이 아니다.`; }
      else if (kind === 'at') { test = p => pos(p)[a] === tp[a]; text = `${brJ(names[a], '은는')} 앞에서 ${tp[a] + 1}번째에 있다.`; }
      else { if (Math.abs(tp[a] - tp[b]) !== 2) continue; test = p => Math.abs(pos(p)[a] - pos(p)[b]) === 2; text = `${brJ(names[a], '과와')} ${names[b]} 사이에는 딱 한 명이 있다.`; }
      if (!test(target)) continue;
      const next = cands.filter(test);
      if (next.length === cands.length) continue;
      cands = next; clues.push(text);
    }
    if (cands.length !== 1 || clues.length > (diff === 'EASY' ? 4 : 6) || clues.length < 3) continue;
    const ask = brInt(rng, 0, n - 1), who = names[target[ask]];
    return {
      diff, type: '줄서기 추리', numeric: false, answers: [who, who + '이', who + '가'], display: who, inputMode: 'text', placeholder: '이름',
      prompt: `${n}명이 한 줄로 섰습니다. 단서를 보고 앞에서 ${ask + 1}번째 사람을 쓰세요.`,
      stem: `<div class="br-text">${clues.map(c => `· ${c}`).join('<br>')}</div>`,
      hint: '"바로 뒤"나 "사이에 한 명"처럼 붙어 다니는 사람들을 한 덩어리로 놓고 시작하세요.',
      ex: `줄 순서: ${target.map(i => names[i]).join(' → ')}. 앞에서 ${ask + 1}번째는 ${who}.`
    };
  }
  return null;
}

/* ---------- 21. 나머지 수수께끼 ---------- */
function brRemainderQuestion(rng, diff) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  for (let t = 0; t < 300; t++) {
    const k = diff === 'EASY' ? 2 : 3;
    const mods = seededShuffle([3, 4, 5, 6, 7, 8, 9], rng).slice(0, k).sort((a, b) => a - b);
    const lcm = mods.reduce((a, b) => (a * b) / gcd(a, b), 1);
    if (lcm > 400) continue;
    const N = brInt(rng, Math.max(...mods) + 1, lcm + Math.max(...mods));
    const rs = mods.map(m => N % m);
    if (rs.some(r => r === 0)) continue;
    const ok = x => mods.every((m, i) => x % m === rs[i]);
    let text, ans, ex;
    if (diff !== 'HARD') {
      ans = 1; while (!ok(ans)) ans++;
      text = `어떤 자연수를 ${mods.map((m, i) => `${brNumRo(m)} 나누면 ${i === mods.length - 1 ? brNumJ(rs[i], '이가') : rs[i]}`).join(', ')} 남습니다. 이런 수 중 가장 작은 수는?`;
      ex = `조건을 모두 만족하는 수는 ${ans}, ${ans + lcm}, … (${lcm}마다 반복). 가장 작은 수는 ${ans}.`;
    } else {
      const lo = brInt(rng, 2, 5) * 20, hi = lo + lcm - 1;
      const hits = []; for (let x = lo; x <= hi; x++) if (ok(x)) hits.push(x);
      if (hits.length !== 1) continue;
      ans = hits[0];
      text = `사탕을 ${mods.map((m, i) => `${m}개씩 나누면 ${rs[i]}개`).join(', ')}가 남습니다. 사탕은 ${lo}개 이상 ${hi}개 이하일 때, 모두 몇 개일까요?`;
      ex = `조건을 만족하는 수는 ${lcm}마다 반복되고, ${lo}~${hi} 사이에는 ${ans} 하나뿐입니다.`;
    }
    return {
      diff, type: '나머지 수수께끼', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '조건에 맞는 수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
      hint: `가장 큰 수(${Math.max(...mods)})로 나눈 나머지 조건에 맞는 수부터 차례로 확인해 보세요.`, ex
    };
  }
  return null;
}

/* ---------- 22. 빈칸 셈 (복면산) ---------- */
function brCryptQuestion(rng, diff) {
  for (let t = 0; t < 400; t++) {
    let a, b, c, op;
    if (diff === 'EASY') { a = brInt(rng, 12, 89); b = brInt(rng, 12, 89); c = a + b; op = '+'; }
    else if (diff === 'MEDIUM') { a = brInt(rng, 120, 899); b = brInt(rng, 120, 899); c = a + b; op = '+'; }
    else if (rng() < 0.5) { a = brInt(rng, 300, 989); b = brInt(rng, 102, a - 100); c = a - b; op = '−'; }
    else { a = brInt(rng, 12, 98); b = brInt(rng, 3, 9); c = a * b; op = '×'; }
    const rows = [String(a), String(b), String(c)];
    const pos = [];
    rows.forEach((r, ri) => [...r].forEach((ch, ci) => pos.push([ri, ci])));
    const hideN = diff === 'EASY' ? 2 : 3;
    const hide = seededShuffle(pos, rng).slice(0, hideN).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    if (new Set(hide.map(h => h[0])).size < 2) continue; // 적어도 두 줄에 걸쳐 숨김
    // 모든 숫자 조합을 넣어 보고 답이 하나인지 확인
    let sols = 0, sol = null;
    const tryAll = (k, cur) => {
      if (sols > 1) return;
      if (k === hide.length) {
        const vals = rows.map((r, ri) => Number([...r].map((ch, ci) => { const h = hide.findIndex(x => x[0] === ri && x[1] === ci); return h >= 0 ? cur[h] : ch; }).join('')));
        const lead = hide.some((h, i) => h[1] === 0 && cur[i] === 0);
        if (lead) return;
        const okv = op === '+' ? vals[0] + vals[1] === vals[2] : op === '−' ? vals[0] - vals[1] === vals[2] : vals[0] * vals[1] === vals[2];
        if (okv) { sols++; sol = cur.join(''); }
        return;
      }
      for (let d = 0; d <= 9; d++) tryAll(k + 1, cur.concat(d));
    };
    tryAll(0, []);
    if (sols !== 1) continue;
    const width = Math.max(...rows.map(r => r.length)) + 1;
    const line = (r, ri, sign) => `<div style="display:flex;justify-content:flex-end;gap:4px">${sign ? `<span style="width:1.6rem;text-align:center">${sign}</span>` : ''}${[...r].map((ch, ci) => { const h = hide.findIndex(x => x[0] === ri && x[1] === ci); return `<span style="width:1.6rem;height:2rem;display:inline-flex;align-items:center;justify-content:center;${h >= 0 ? 'border:2px solid #e11d48;border-radius:0.35rem;color:#e11d48' : ''}">${h >= 0 ? '' : ch}</span>`; }).join('')}</div>`;
    const html = `<div style="font-size:1.375rem;font-weight:900;font-variant-numeric:tabular-nums;min-width:${width * 1.9}rem">${line(rows[0], 0)}${line(rows[1], 1, op)}<div style="border-top:3px solid #334155;margin:4px 0"></div>${line(rows[2], 2)}</div>`;
    return {
      diff, type: '빈칸 셈', numeric: false, answers: [sol], display: sol, inputMode: 'numeric', placeholder: `숫자 ${hideN}개 이어서`,
      prompt: `빨간 칸에 들어갈 숫자 ${hideN}개를 위에서부터, 왼쪽부터 차례대로 이어 쓰세요. (예: ${'372'.slice(0, hideN)})`,
      stem: html,
      hint: '일의 자리부터 계산하고, 받아올림(받아내림)을 잊지 마세요.',
      ex: `${a} ${op} ${b} = ${c} → 빈칸은 차례대로 ${sol.split('').join(', ')}`
    };
  }
  return null;
}

/* ---------- 23. 숫자 카드 ---------- */
function brCardsQuestion(rng, diff) {
  for (let t = 0; t < 300; t++) {
    const cards = seededShuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 4);
    if (!cards.includes(0) && rng() < 0.6) continue; // 0이 들어가면 더 헷갈림
    const make = len => {
      const out = [];
      const go = (cur, rest) => { if (cur.length === len) { if (cur[0] !== 0) out.push(Number(cur.join(''))); return; } rest.forEach((x, i) => go(cur.concat(x), rest.filter((_, k) => k !== i))); };
      go([], cards);
      return out.sort((x, y) => y - x);
    };
    let q, ans, ex;
    if (diff === 'EASY') {
      const three = make(3);
      if (rng() < 0.5) { ans = three[0]; q = '만들 수 있는 가장 큰 세 자리 수'; } else { ans = three[three.length - 1]; q = '만들 수 있는 가장 작은 세 자리 수'; }
      ex = `${q}는 ${ans}`;
    } else if (diff === 'MEDIUM') {
      const four = make(4), even = rng() < 0.5;
      const list = four.filter(x => (x % 2 === 0) === even);
      if (!list.length) continue;
      ans = list[list.length - 1];
      q = `만들 수 있는 가장 작은 네 자리 ${even ? '짝수' : '홀수'}`;
      ex = `끝자리에 ${even ? '짝수' : '홀수'} 카드를 두고, 나머지로 가장 작은 수를 만들면 ${ans}`;
    } else {
      const three = make(3);
      if (rng() < 0.5) {
        const k = brInt(rng, 3, 5);
        ans = three[k - 1]; q = `만들 수 있는 세 자리 수 중 ${k}번째로 큰 수`;
        ex = `큰 수부터: ${three.slice(0, k).join(', ')} → ${k}번째는 ${ans}`;
      } else {
        const target = brInt(rng, 3, 7) * 100 + 50;
        const dist = three.map(x => Math.abs(x - target)), best = Math.min(...dist);
        if (dist.filter(d => d === best).length !== 1) continue;
        ans = three[dist.indexOf(best)]; q = `만들 수 있는 세 자리 수 중 ${target}에 가장 가까운 수`;
        ex = `${target} 바로 위·아래 후보를 비교하면 ${ans} (차이 ${best})`;
      }
    }
    return {
      diff, type: '숫자 카드', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '카드는 한 번씩만 쓸 수 있고, 0은 맨 앞에 올 수 없습니다.',
      stem: `<div style="text-align:center"><div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px">${cards.map(c => `<span style="width:2.6rem;height:3.4rem;display:inline-flex;align-items:center;justify-content:center;border-radius:0.5rem;border:2px solid #334155;background:#fff;font-size:1.5rem;font-weight:900">${c}</span>`).join('')}</div><div class="br-text" style="text-align:center"><b>${q}</b>는?</div></div>`,
      hint: '높은 자리일수록 수의 크기에 큰 영향을 줍니다. 맨 앞자리부터 정하세요.', ex
    };
  }
  return null;
}

/* ---------- 24. 나이 계산 ---------- */
function brAgeQuestion(rng, diff) {
  for (let t = 0; t < 300; t++) {
    let text, ans, ex;
    if (diff === 'EASY') {
      const y = brInt(rng, 5, 15), d = brInt(rng, 2, 7), o = y + d;
      text = `형과 동생의 나이를 더하면 ${o + y}살이고, 형이 동생보다 ${d}살 많습니다. 동생은 몇 살일까요?`;
      ans = y; ex = `(${o + y} − ${d}) ÷ 2 = ${y}살`;
    } else if (diff === 'MEDIUM') {
      const k = brInt(rng, 2, 4), n = brInt(rng, 2, 8), cAfter = brInt(rng, 6, 16);
      const pAfter = cAfter * k, d = pAfter - cAfter, c = cAfter - n;
      if (c < 1 || d < 20 || d > 40) continue;
      text = `엄마는 딸보다 ${d}살 많습니다. ${n}년 뒤에는 엄마 나이가 딸 나이의 ${k}배가 됩니다. 지금 딸은 몇 살일까요?`;
      ans = c; ex = `나이 차이 ${d}는 그대로. ${n}년 뒤 딸 나이를 x라 하면 ${k}x − x = ${d} → x = ${cAfter}. 지금은 ${c}살`;
    } else {
      const me = brInt(rng, 8, 16), b = brInt(rng, 24, 35), a = brInt(rng, 22, 32);
      const mom = me + b, gm = mom + a, T = me + mom + gm;
      text = `할머니, 엄마, 나 세 사람의 나이를 더하면 ${T}살입니다. 할머니는 엄마보다 ${a}살, 엄마는 나보다 ${b}살 많습니다. 나는 몇 살일까요?`;
      ans = me; ex = `엄마 = 나 + ${b}, 할머니 = 나 + ${a + b}. 3 × 나 + ${a + 2 * b} = ${T} → 나 = ${me}살`;
    }
    return {
      diff, type: '나이 계산', numeric: true, answers: [String(ans)], display: `${ans}살`,
      prompt: '나이를 구하세요.', stem: `<div class="br-text">${text}</div>`,
      hint: '두 사람의 나이 차이는 몇 년이 지나도 변하지 않습니다.', ex
    };
  }
  return null;
}

/* ---------- 7. 직접 쓴 문제 ---------- */
function brBankQuestion(rng, diff = 'HARD') {
  const idx = pickDaily('brainy', BRAINY_BANK, 1)[0];
  const item = BRAINY_BANK[idx];
  if (!item) return null;
  const numeric = item.a.every(x => /^-?\d+(\.\d+)?$/.test(x));
  return {
    diff, type: '사고력', numeric, answers: item.a, display: item.a[0],
    inputMode: numeric ? 'decimal' : 'text',
    prompt: '문제를 읽고 답을 입력하세요.', stem: `<div class="br-text">${item.q}</div>`,
    hint: item.hint, ex: item.ex, bankId: item.id
  };
}

/* ---------- 문제 스타일 목록: 날마다 5가지를 무작위로 골라 아무 칸에나 배치 ---------- */
const BR_STYLES = [
  { key: 'bank', w: 3, make: (rng, d) => brBankQuestion(rng, d) },
  { key: 'seq', w: 1, make: brSeqQuestion },
  { key: 'op', w: 1, make: (rng, d) => brOpQuestion(rng, d, false) },
  { key: 'join', w: 1, make: (rng, d) => brOpQuestion(rng, d, true) },
  { key: 'holes', w: 0.7, make: brHolesQuestion },
  { key: 'clock', w: 0.8, make: brClockQuestion },
  { key: 'match', w: 1.5, make: brMatchQuestion },
  { key: 'match2', w: 1.2, make: brMatch2Question },
  { key: 'lock', w: 1, make: brLockQuestion },
  { key: 'pyramid', w: 1, make: brPyramidQuestion },
  { key: 'magic', w: 1, make: brMagicQuestion },
  { key: 'tri', w: 1, make: brTriQuestion },
  { key: 'alpha', w: 0.8, make: brAlphaQuestion },
  { key: 'symeq', w: 1, make: brSymEqQuestion },
  { key: 'weekday', w: 0.8, make: brWeekdayQuestion },
  { key: 'coins', w: 0.8, make: brCoinsQuestion },
  { key: 'grid', w: 0.8, make: brGridCountQuestion },
  { key: 'opsfill', w: 1, make: brOpsFillQuestion },
  { key: 'digit', w: 1, make: brDigitRuleQuestion },
  { key: 'liar', w: 1, make: brLiarQuestion },
  { key: 'order', w: 1, make: brOrderQuestion },
  { key: 'remainder', w: 0.8, make: brRemainderQuestion },
  { key: 'crypt', w: 1, make: brCryptQuestion },
  { key: 'cards', w: 0.8, make: brCardsQuestion },
  { key: 'age', w: 0.8, make: brAgeQuestion }
];
const BR_SLOT_DIFF = ['EASY', 'EASY', 'MEDIUM', 'MEDIUM', 'HARD'];
function generateBrainy(rng) {
  // 가중치를 두고 서로 다른 스타일 5개를 뽑음 → 칸(난이도)은 뽑힌 순서대로
  const pool = BR_STYLES.filter(st => st.key !== 'bank' || BRAINY_BANK.length);
  const picked = [];
  while (picked.length < BR_SLOT_DIFF.length) {
    const left = pool.filter(st => !picked.includes(st));
    let r = rng() * left.reduce((a, st) => a + st.w, 0);
    let st = left[left.length - 1];
    for (const x of left) { r -= x.w; if (r < 0) { st = x; break; } }
    picked.push(st);
  }
  return picked.map((st, i) => {
    const diff = BR_SLOT_DIFF[i];
    const q = st.make(rng, diff) || brSeqQuestion(rng, diff);
    q.diff = diff;
    q.style = st.key;
    return q;
  });
}

/* ---------- 정답 확인 ---------- */
function brNorm(s) {
  return String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/[−–—]/g, '-')
    .replace(/[.!?。]+$/, '').replace(/(입니다|이에요|예요|이다|요)$/, '');
}
function brIsCorrect(q, input) {
  let v = brNorm(input);
  if (q.canon) v = q.canon(v);
  if (!v) return false;
  if (q.numeric) {
    const m = v.match(/^(-?\d+(?:\.\d+)?)([가-힣a-z%°]*)$/);
    return Boolean(m) && q.answers.some(a => Math.abs(parseFloat(m[1]) - parseFloat(a)) < 1e-9);
  }
  return q.answers.some(a => brNorm(a) === v);
}

/* =========================================================================
   화면
========================================================================= */
let brState = { finished: true, questions: [], results: [] };

function saveBrainyProgress() {
  const s = brState;
  setProgress('brainy', { results: s.results, wrongs: s.wrongs, log: s.log, hintShown: s.hintShown, startTime: s.startTime, phase: s.phase });
}
function updateBrainyTimer() {
  const sec = Math.floor((Date.now() - brState.startTime) / 1000);
  document.getElementById('br-timer').textContent = fmtClock(sec);
}
function initBrainyGame() {
  const meta = getActiveMeta();
  const saved = getProgress('brainy');
  brState = {
    questions: generateBrainy(rngFor('brainy', meta.seedKey)),
    results: saved ? saved.results.slice() : [],
    wrongs: saved ? saved.wrongs.slice() : [],
    log: saved && saved.log ? saved.log.slice() : [],
    hintShown: saved ? Boolean(saved.hintShown) : false,
    startTime: saved ? saved.startTime : Date.now(),
    phase: saved ? saved.phase || 'answer' : 'answer',
    finished: false, timerId: null
  };
  if (brState.results.length >= brState.questions.length && brState.phase !== 'review') { finishBrainyGame(); return false; }
  if (saved) showToast('⏸️ 이어서 진행합니다'); else saveBrainyProgress();
  renderBrainy();
  setBrainyPadTool('pen');
  clearBrainyPad();
  requestAnimationFrame(() => { setupBrainyPad(); clearBrainyPad(); });
  setupBrainyCalc(); brCalc.expr = ''; brCalcRender(); toggleBrainyCalc(false);
  clearInterval(brState.timerId);
  updateBrainyTimer();
  brState.timerId = setInterval(updateBrainyTimer, 250);
  return true;
}
function brCurrentStep() {
  if (brState.reviewMode) return brState.reviewStep;
  return brState.phase === 'review' ? brState.results.length - 1 : brState.results.length;
}
function renderBrainy() {
  const s = brState, step = brCurrentStep(), q = s.questions[step];
  document.getElementById('br-step-badge').textContent = `${step + 1}/${s.questions.length}`;
  document.getElementById('br-progress').style.width = `${((s.reviewMode ? step + 1 : s.results.length) / s.questions.length) * 100}%`;
  document.getElementById('br-review-nav').classList.toggle('hidden', !s.reviewMode);
  document.getElementById('br-next-btn').classList.toggle('hidden', Boolean(s.reviewMode));
  document.getElementById('br-ad-hint-btn').classList.toggle('hidden', Boolean(s.reviewMode));
  document.getElementById('br-diff-badge').textContent = q.diff;
  document.getElementById('br-type').textContent = q.type;
  document.getElementById('br-prompt').textContent = q.prompt;
  document.getElementById('br-dots').innerHTML = s.questions.map((_, i) => {
    const r = s.results[i];
    if (r) return `<span class="w-3 h-3 rounded-full ${r === 'first' ? 'bg-blue-500' : r === 'retry' ? 'bg-amber-400' : 'bg-rose-400'}"></span>`;
    return `<span class="w-3 h-3 rounded-full ${i === step ? 'bg-indigo-600 ring-2 ring-indigo-300' : 'bg-slate-200 dark:bg-slate-700'}"></span>`;
  }).join('');
  document.getElementById('br-stem').innerHTML = q.stem;
  const hintBox = document.getElementById('br-hint-box');
  if (s.hintShown && s.phase === 'answer') { hintBox.textContent = `💡 힌트: ${q.hint}`; hintBox.classList.remove('hidden'); } else hintBox.classList.add('hidden');

  const form = document.getElementById('br-form'), review = document.getElementById('br-review');
  if (s.phase === 'answer') {
    form.classList.remove('hidden'); review.classList.add('hidden');
    const input = document.getElementById('br-input');
    input.value = '';
    input.placeholder = q.placeholder || '정답 입력';
    input.inputMode = q.inputMode || (q.numeric ? 'decimal' : 'text');
    const left = BR_MAX_TRIES - s.wrongs.length;
    document.getElementById('br-tries').innerHTML = `${'❤️'.repeat(left)}${'🤍'.repeat(BR_MAX_TRIES - left)}` +
      (s.wrongs.length ? `<span class="ml-2 text-rose-500 font-bold">오답: ${s.wrongs.map(esc).join(', ')}</span>` : '');
  } else {
    form.classList.add('hidden'); review.classList.remove('hidden');
    const r = s.results[step];
    document.getElementById('br-review-title').innerHTML = r === 'fail'
      ? `<span class="text-rose-500">😵 아쉬워요! 정답은 <b>${esc(q.display)}</b></span>`
      : `<span class="text-emerald-600 dark:text-emerald-400">🎉 정답! <b>${esc(q.display)}</b>${r === 'retry' ? ' <small class="text-amber-500">(재도전 성공)</small>' : ''}</span>`;
    const mine = s.log && s.log[step] && s.log[step].wrongs && s.log[step].wrongs.length ? `\n✍️ 내가 쓴 오답: ${s.log[step].wrongs.join(', ')}` : '';
    document.getElementById('br-review-ex').textContent = q.ex + (s.reviewMode ? mine : '');
    document.getElementById('br-next-btn').textContent = s.results.length >= s.questions.length ? '결과 보기 🏁' : '다음 문제 ▶';
  }
  const adBtn = document.getElementById('br-ad-hint-btn');
  const noAd = s.hintShown || s.phase !== 'answer';
  adBtn.disabled = noAd;
  adBtn.classList.toggle('opacity-50', noAd);
}
function submitBrainy(e) {
  if (e) e.preventDefault();
  const s = brState;
  if (s.finished || s.phase !== 'answer') return;
  const input = document.getElementById('br-input');
  const raw = input.value.trim();
  if (!raw) return;
  const q = s.questions[s.results.length];
  if (brIsCorrect(q, raw)) {
    s.results.push(s.wrongs.length === 0 ? 'first' : 'retry');
    s.log.push({ wrongs: s.wrongs.slice() });
    s.phase = 'review';
    Sound.correct();
  } else {
    if (s.wrongs.some(w => brNorm(w) === brNorm(raw))) { showToast('이미 입력한 답이에요'); input.select(); return; }
    s.wrongs.push(raw.slice(0, 20));
    Sound.wrong();
    const box = document.getElementById('br-form');
    box.classList.remove('animate-shake'); void box.offsetWidth; box.classList.add('animate-shake');
    if (s.wrongs.length >= BR_MAX_TRIES) { s.results.push('fail'); s.log.push({ wrongs: s.wrongs.slice() }); s.phase = 'review'; }
    else showToast(`땡! 기회가 ${BR_MAX_TRIES - s.wrongs.length}번 남았어요`);
  }
  saveBrainyProgress();
  renderBrainy();
  if (s.phase === 'answer') input.focus();
}
function nextBrainy() {
  const s = brState;
  if (s.finished || s.phase !== 'review') return;
  Sound.click();
  if (s.results.length >= s.questions.length) { finishBrainyGame(); return; }
  s.phase = 'answer'; s.wrongs = []; s.hintShown = false;
  saveBrainyProgress();
  renderBrainy();
  clearBrainyPad();
}
function applyBrainyHint() {
  if (brState.finished || brState.hintShown || brState.phase !== 'answer') return;
  brState.hintShown = true;
  saveBrainyProgress();
  renderBrainy();
}
function finishBrainyGame() {
  if (brState.finished) return;
  brState.finished = true;
  clearInterval(brState.timerId);
  const total = brState.questions.length, results = brState.results.slice(0, total);
  const score = results.filter(r => r !== 'fail').length;
  const res = {
    won: score >= Math.ceil(total * 0.6), score, total,
    firstTry: results.filter(r => r === 'first').length,
    timeSec: Math.max(1, Math.floor((Date.now() - brState.startTime) / 1000)),
    emoji: results.map(r => (r === 'first' ? '🟦' : r === 'retry' ? '🟨' : '🟥')).join(''),
    results, log: (brState.log || []).slice(0, total),
    grade: score === total && results.every(r => r === 'first') ? '번뜩 천재 💡' : score === total ? 'S등급' : score >= total - 1 ? 'A등급' : score >= Math.ceil(total * 0.6) ? 'B등급' : 'C등급 · 내일 다시!'
  };
  recordGameCompletion('brainy', res);
  showBrainyResultModal(res);
}
function showBrainyResultModal(res) {
  const meta = getActiveMeta();
  openResultModal({
    review: () => reviewBrainy(res),
    icon: res.score === res.total ? '💡' : '🤔',
    title: `번뜩 사고력 ${res.score} / ${res.total} 정답!`,
    subtitle: `소요 시간 ${fmtClock(res.timeSec)} · ${res.grade}`,
    shareText: `💡 데일리 챌린지 번뜩 사고력 ${meta.episodeStr}\n${res.emoji} (${res.score}/${res.total} · ${fmtClock(res.timeSec)})\n🏆 ${res.grade}\n\n마지막 문제, 너는 한 번에 풀 수 있을까? 🤔\n👉 ${GAME_URL}`
  });
}

/* ---------- 손글씨 메모장 ----------
   부드럽게: 브라우저가 모아 둔 중간 점(getCoalescedEvents)까지 모두 쓰고, 점과 점 사이를 곡선(중점 2차 곡선)으로 이음.
   펜(애플펜슬 등)은 누르는 힘에 따라 굵기가 바뀌고, 펜으로 쓰는 동안 손바닥(터치)은 무시함. */
const brPad = { tool: 'pen', ready: false, id: null, type: null, pts: [], w: 3 };
function setupBrainyPad() {
  const cv = document.getElementById('br-pad');
  if (!cv) return;
  const fit = () => {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width === w && cv.height === h) return;
    const keep = cv.width && brPad.ready ? cv.toDataURL() : null;
    cv.width = w; cv.height = h;
    if (keep) { const img = new Image(); img.onload = () => cv.getContext('2d').drawImage(img, 0, 0, w, h); img.src = keep; }
  };
  brPad.fit = fit;
  if (brPad.ready) { fit(); return; }
  brPad.ready = true;
  const ctx = () => cv.getContext('2d', { desynchronized: true });
  const scale = () => cv.width / cv.getBoundingClientRect().width;
  const pos = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, p: e.pressure }; };
  const widthFor = pt => {
    const k = scale();
    if (brPad.tool === 'eraser') return 22 * k;
    if (brPad.type === 'pen') return (1.2 + 3.2 * Math.max(0.05, pt.p || 0.5)) * k; // 힘을 줄수록 굵게
    return 3 * k;
  };
  const style = c => {
    c.globalCompositeOperation = brPad.tool === 'eraser' ? 'destination-out' : 'source-over';
    c.strokeStyle = '#1e293b'; c.fillStyle = '#1e293b';
    c.lineCap = 'round'; c.lineJoin = 'round';
  };
  const addPoint = pt => {
    const P = brPad.pts;
    P.push(pt);
    const c = ctx();
    style(c);
    // 굵기는 조금씩만 바뀌게(떨림 방지)
    brPad.w = brPad.w * 0.6 + widthFor(pt) * 0.4;
    c.lineWidth = brPad.w;
    const n = P.length;
    if (n === 1) { c.beginPath(); c.arc(pt.x, pt.y, brPad.w / 2, 0, Math.PI * 2); c.fill(); return; }
    if (n === 2) { c.beginPath(); c.moveTo(P[0].x, P[0].y); c.lineTo((P[0].x + P[1].x) / 2, (P[0].y + P[1].y) / 2); c.stroke(); return; }
    const a = P[n - 3], b = P[n - 2], d = P[n - 1];
    c.beginPath();
    c.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
    c.quadraticCurveTo(b.x, b.y, (b.x + d.x) / 2, (b.y + d.y) / 2);
    c.stroke();
    if (n > 4) P.shift();
  };
  cv.addEventListener('pointerdown', e => {
    if (brPad.id !== null) { if (brPad.type === 'pen' && e.pointerType === 'touch') return; } // 펜으로 쓰는 중 손바닥 무시
    e.preventDefault();
    fit();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    brPad.id = e.pointerId; brPad.type = e.pointerType; brPad.pts = [];
    brPad.w = widthFor(pos(e));
    addPoint(pos(e));
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== brPad.id) return;
    e.preventDefault();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    (list.length ? list : [e]).forEach(ev => addPoint(pos(ev)));
  });
  const end = e => {
    if (e.pointerId !== brPad.id) return;
    const P = brPad.pts;
    if (P.length >= 2) { const c = ctx(); style(c); c.lineWidth = brPad.w; const a = P[P.length - 2], b = P[P.length - 1]; c.beginPath(); c.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); c.lineTo(b.x, b.y); c.stroke(); }
    brPad.id = null; brPad.pts = [];
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  // iOS 사파리에서 길게 누를 때 확대경·선택 메뉴가 뜨지 않게
  cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('resize', () => { if (!document.getElementById('screen-brainy').classList.contains('hidden')) fit(); });
  fit();
}
function setBrainyPadTool(tool) {
  brPad.tool = tool;
  const on = 'bg-slate-900 text-white dark:bg-yellow-400 dark:text-slate-900', off = 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
  [['pen', 'br-pad-pen'], ['eraser', 'br-pad-eraser']].forEach(([t, id]) => {
    const b = document.getElementById(id);
    (t === tool ? off : on).split(' ').forEach(c => b.classList.remove(c));
    (t === tool ? on : off).split(' ').forEach(c => b.classList.add(c));
  });
}
function clearBrainyPad() {
  const cv = document.getElementById('br-pad');
  if (cv && cv.width) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
}

/* ---------- 다 푼 문제 다시 보기 ---------- */
function reviewBrainy(res) {
  const meta = getActiveMeta();
  clearInterval(brState.timerId);
  const questions = generateBrainy(rngFor('brainy', meta.seedKey));
  const fromEmoji = [...(res.emoji || '')].filter(ch => ch.trim()).map(ch => (ch === '🟦' ? 'first' : ch === '🟨' ? 'retry' : 'fail'));
  brState = {
    questions, results: res.results || fromEmoji, log: res.log || [], wrongs: [], hintShown: false,
    phase: 'review', reviewMode: true, reviewStep: 0, finished: true, timerId: null, startTime: Date.now()
  };
  document.getElementById('br-timer').textContent = fmtClock(res.timeSec || 0);
  renderBrainy();
  switchScreen('screen-brainy');
  requestAnimationFrame(() => { setupBrainyPad(); clearBrainyPad(); });
  setupBrainyCalc(); brCalc.expr = ''; brCalcRender(); toggleBrainyCalc(false);
}
function stepBrainyReview(d) {
  if (!brState.reviewMode) return;
  const n = brState.questions.length;
  brState.reviewStep = (brState.reviewStep + d + n) % n;
  Sound.click();
  renderBrainy();
}

/* ---------- 간단 계산기 (eval 없이 직접 계산) ---------- */
const brCalc = { expr: '' };
const BR_CALC_KEYS = [['C', 'fn'], ['(', 'fn'], [')', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['0'], ['.'], ['⌫'], ['=', 'eq']];
function brCalcEval(src) {
  const t = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  let i = 0;
  const peek = () => t[i], eat = c => (t[i] === c ? (i++, true) : false);
  const num = () => { const m = t.slice(i).match(/^\d+(\.\d*)?|^\.\d+/); if (!m) throw new Error('num'); i += m[0].length; return parseFloat(m[0]); };
  const factor = () => {
    if (eat('-')) return -factor();
    if (eat('+')) return factor();
    if (eat('(')) { const v = expr(); eat(')'); return v; }
    return num();
  };
  const term = () => { let v = factor(); for (;;) { if (eat('*')) v *= factor(); else if (eat('/')) { const d = factor(); if (d === 0) throw new Error('div0'); v /= d; } else return v; } };
  const expr = () => { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } };
  const v = expr();
  if (i < t.length) throw new Error('trail');
  return Math.round(v * 1e10) / 1e10;
}
function brCalcRender() {
  document.getElementById('br-calc-expr').textContent = brCalc.expr;
  let shown = brCalc.expr || '0';
  if (brCalc.expr) { try { shown = String(brCalcEval(brCalc.expr)); } catch (e) { shown = brCalc.expr; } }
  document.getElementById('br-calc-val').textContent = shown;
  document.getElementById('br-calc-peek').textContent = brCalc.expr ? `= ${shown}` : '';
}
function toggleBrainyCalc(force) {
  const shell = document.querySelector('.calc-shell');
  const open = typeof force === 'boolean' ? force : !shell.classList.contains('open');
  shell.classList.toggle('open', open);
  document.getElementById('br-calc-toggle').setAttribute('aria-expanded', String(open));
  if (typeof force !== 'boolean') Sound.click();
  if (open) setTimeout(() => shell.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 120);
}
function brCalcPress(k) {
  Sound.click();
  if (k === 'C') brCalc.expr = '';
  else if (k === '⌫') brCalc.expr = brCalc.expr.slice(0, -1);
  else if (k === '=') {
    try { brCalc.expr = String(brCalcEval(brCalc.expr)); } catch (e) { showToast('식을 다시 확인해 주세요'); }
  } else if (brCalc.expr.length < 40) brCalc.expr += k;
  brCalcRender();
}
function setupBrainyCalc() {
  const box = document.getElementById('br-calc-keys');
  if (!box || box.childElementCount) return;
  box.innerHTML = BR_CALC_KEYS.map(([k, cls]) => `<button type="button" class="tactile calc-key ${cls || ''}" data-k="${k}">${k}</button>`).join('');
  box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) brCalcPress(b.dataset.k); });
  brCalcRender();
}
function calcToAnswer() {
  if (brState.finished || brState.phase !== 'answer') { showToast('답을 입력할 때만 넣을 수 있어요'); return; }
  let v;
  try { v = brCalc.expr ? String(brCalcEval(brCalc.expr)) : ''; } catch (e) { showToast('식을 다시 확인해 주세요'); return; }
  if (!v) return;
  document.getElementById('br-input').value = v;
  showToast(`답 칸에 ${v}을(를) 넣었어요. 확인을 누르세요`);
  document.getElementById('br-input').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
