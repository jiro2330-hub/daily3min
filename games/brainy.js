/* =========================================================================
   퍼즐 도장깨기 — 💡 번뜩 사고력 (문제적 남자 스타일 창의 문제, 답 직접 입력)
   하루 5문제(쉬움·쉬움·보통·보통·어려움). 스타일 58가지(BR_STYLES, 20가지는 2026-12-09부터, 8가지는 2026-12-10부터, 6가지는 2026-12-16부터) 중 서로 다른 5가지를
   날마다 무작위로 골라 아무 칸에나 배치 — 같은 스타일이 같은 자리에 고정되지 않음.
   각 스타일은 칸의 난이도에 맞춰 쉬움·보통·어려움으로 만들어짐.
   생성 문제는 모두 날짜 시드로 만들고, 답이 하나뿐인지 검사한 것만 내요.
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
      ex = `차이가 ${d}, ${d + k}, ${d + 2 * k}, …처럼 ${k}씩 커져요.`;
    } else if (fam === 'mul') {
      const s = brInt(rng, 1, 4), m = brInt(rng, 2, 3), c = brPick(rng, [-1, 1, 2]);
      terms = [s]; for (let i = 0; i < 6; i++) terms.push(terms[i] * m + c);
      rule = '앞의 수에 같은 수를 곱한 뒤 조금 더하거나 빼 보세요.';
      ex = `앞의 수 × ${m} ${c > 0 ? '+ ' + c : '− ' + -c}`;
    } else if (fam === 'square') {
      const n0 = brInt(rng, 1, 3), c = brInt(rng, -1, 3);
      for (let i = 0; i < 7; i++) terms.push((n0 + i) * (n0 + i) + c);
      rule = '1, 4, 9, 16, … 같은 수와 비교해 보세요.';
      ex = `${n0}², ${n0 + 1}², ${n0 + 2}², …${c === 0 ? '처럼 제곱수가 이어져요.' : c > 0 ? `에 각각 ${c}을 더한 수예요.` : `에서 각각 ${-c}을 뺀 수예요.`}`;
    } else if (fam === 'alt') {
      const a0 = brInt(rng, 1, 9), da = brInt(rng, 2, 5), b0 = brInt(rng, 10, 30), db = -brInt(rng, 1, 3);
      for (let i = 0; i < 4; i++) { terms.push(a0 + da * i); terms.push(b0 + db * i); }
      show = 6;
      rule = '홀수 번째와 짝수 번째를 따로 보세요.';
      ex = `홀수 번째는 ${da}씩 커지고(${a0}, ${a0 + da}, …), 짝수 번째는 ${-db}씩 작아져요(${b0}, ${b0 + db}, …).`;
    } else if (fam === 'fib') {
      const x = brInt(rng, 1, 5), y = brInt(rng, 1, 6);
      terms = [x, y]; for (let i = 2; i < 8; i++) terms.push(terms[i - 1] + terms[i - 2]);
      show = 6;
      rule = '바로 앞의 두 수를 이용해 보세요.';
      ex = '앞의 두 수를 더하면 다음 수가 돼요.';
    } else {
      const s = brInt(rng, 1, 5), m = brInt(rng, 2, 3), k = brInt(rng, 1, 5);
      terms = [s]; for (let i = 0; i < 6; i++) terms.push(i % 2 === 0 ? terms[i] * m : terms[i] + k);
      show = 6;
      rule = '두 가지 계산이 번갈아 나와요.';
      ex = `× ${m}, + ${k}가 번갈아 반복돼요.`;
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
      ex: `숫자 모양 안의 닫힌 공간(구멍)을 세요. 0·6·9는 1개, 8은 2개. ${nums[5]} → ${ans}`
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
      hint: '시침도 가만히 있지 않아요. 1시간에 30도, 1분에 0.5도씩 움직여요.',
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
      prompt: '서로 다른 숫자 3개로 된 자물쇠 비밀번호를 맞혀 보세요. 각 줄은 시도한 번호와 결과예요.',
      stem: `<div class="br-lock">${clues.map(c => `<div class="br-lock-row"><span class="br-lock-code">${[...c.g].map(d => `<i>${d}</i>`).join('')}</span><span class="br-lock-tip">${brLockText(c.s, c.b)}</span></div>`).join('')}</div>`,
      hint: `"하나도 없음" 줄의 숫자부터 지우세요. 정답의 첫 숫자는 ${brNumJ(code[0], ['이에요', '예요'])}.`,
      ex: `비밀번호는 ${code}. 각 단서를 대입해 보면 모두 맞는 번호는 이것 하나뿐이에요.`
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
      prompt: '각 칸의 수는 바로 아래 두 칸의 수를 더한 값이에요. ?에 들어갈 수는?',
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
      prompt: '가로·세로·대각선 세 수의 합이 모두 같아요. ?에 들어갈 수는?',
      stem: `<div style="display:grid;grid-template-columns:repeat(3,3.4rem);gap:3px">${[...Array(9).keys()].map(cell).join('')}</div>`,
      hint: diff === 'HARD' ? '3×3 마방진에서 한 줄의 합은 가운데 수의 3배예요.' : '세 칸이 모두 보이는 줄의 합부터 구하세요.',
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
      prompt: '꼭짓점의 세 수로 가운데 수를 만드는 규칙이 같아요. ?에 들어갈 수는?',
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
      ex = `알파벳 순서로 ${k}칸씩 건너뛰어요.`;
    } else if (diff === 'MEDIUM') {
      const s = brInt(rng, 0, 4), k = brInt(rng, 1, 2);
      idx = [s]; for (let i = 1; i < 6; i++) idx.push(idx[i - 1] + k + (i - 1));
      ex = `건너뛰는 칸 수가 ${k}, ${k + 1}, ${k + 2}, …처럼 하나씩 늘어나요.`;
    } else {
      const a0 = brInt(rng, 0, 4), da = brInt(rng, 2, 3), b0 = brInt(rng, 18, 25), db = brInt(rng, 1, 3);
      for (let i = 0; i < 3; i++) { idx.push(a0 + da * i); idx.push(b0 - db * i); }
      ex = `홀수 번째는 앞으로 ${da}칸씩, 짝수 번째는 Z 쪽에서 뒤로 ${db}칸씩 가요.`;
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
      prompt: '같은 과일은 같은 자연수예요. 마지막 식의 값을 구하세요.',
      stem: `<div class="br-lines">${eqs.map(e => `<div>${e}</div>`).join('')}<div style="color:#e11d48">${ask}</div></div>`,
      hint: diff === 'EASY' ? '첫 식에서 한 과일의 값을 바로 알 수 있어요.' : '곱셈은 덧셈보다 먼저 계산해요.',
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
    text = `오늘은 ${BR_WD[w]}요일이에요. 오늘부터 ${n}일 뒤는 무슨 요일일까요?`;
    ex = `${n} = 7 × ${Math.floor(n / 7)} + ${n % 7} → ${BR_WD[w]}요일에서 ${n % 7}일 뒤 = ${BR_WD[ans]}요일`;
  } else if (diff === 'MEDIUM') {
    const ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const m1 = brInt(rng, 3, 9), d1 = brInt(rng, 1, 28), m2 = brInt(rng, m1 + 1, Math.min(12, m1 + 3)), d2 = brInt(rng, 1, 28);
    let days = ML[m1 - 1] - d1 + d2;
    for (let m = m1 + 1; m < m2; m++) days += ML[m - 1];
    ans = (w + days) % 7;
    text = `어느 해 ${m1}월 ${d1}일이 ${BR_WD[w]}요일이에요. 같은 해 ${m2}월 ${d2}일은 무슨 요일일까요?`;
    ex = `두 날짜 사이는 ${days}일 (${days % 7}일 남음) → ${BR_WD[ans]}요일`;
  } else {
    const kind = brInt(rng, 0, 2);
    if (kind === 0) { ans = w; text = `윤년이 아닌 해의 1월 1일이 ${BR_WD[w]}요일이에요. 그해 12월 31일은 무슨 요일일까요?`; ex = `1월 1일부터 12월 31일까지는 364일 뒤 = 정확히 52주 → 같은 ${BR_WD[w]}요일`; }
    else if (kind === 1) { ans = (w + 1) % 7; text = `윤년이 아닌 해의 1월 1일이 ${BR_WD[w]}요일이에요. 다음 해 1월 1일은 무슨 요일일까요?`; ex = `365일 = 52주 + 1일 → 하루 밀린 ${BR_WD[ans]}요일`; }
    else { ans = (w + 2) % 7; text = `윤년(2월 29일이 있는 해)의 1월 1일이 ${BR_WD[w]}요일이에요. 다음 해 1월 1일은 무슨 요일일까요?`; ex = `366일 = 52주 + 2일 → 이틀 밀린 ${BR_WD[ans]}요일`; }
  }
  return {
    diff, type: '요일 계산', numeric: false, answers: [`${BR_WD[ans]}요일`, BR_WD[ans]], display: `${BR_WD[ans]}요일`, inputMode: 'text', placeholder: '예: 수요일',
    prompt: '요일을 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: '7일마다 같은 요일이 돌아와요. 7로 나눈 나머지만 보면 돼요.', ex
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
      stem: `<div class="br-text">${have} 있어요. 이 동전들로 <b>${amount.toLocaleString()}원</b>을 딱 맞게 내는 방법은 모두 몇 가지일까요? (안 쓰는 동전이 있어도 됨)</div>`,
      hint: '가장 큰 동전을 몇 개 쓸지부터 정하고, 나머지를 작은 동전으로 채우는 방법을 세어 보세요.',
      ex: `큰 동전 개수별로 빠짐없이 세면 모두 ${count}가지예요.`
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
    hint: rects ? '직사각형은 세로선 2개와 가로선 2개를 고르면 하나가 생겨요.' : '1칸짜리, 2×2짜리, 3×3짜리 … 크기별로 따로 세어 보세요.',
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
      hint: '곱셈(나눗셈)이 들어가면 결과가 크게 바뀌어요. 목표 수와 비교해 곱셈이 어디에 필요한지 먼저 보세요.',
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
      prompt: '같은 규칙으로 숫자가 바뀌어요. ?에 들어갈 수는?',
      stem: `<div class="br-lines">${nums.slice(0, 3).map((n, k) => `<div>${n} → ${vals[k]}</div>`).join('')}<div>${nums[3]} → <span class="br-q">?</span></div></div>`,
      hint: '각 자리 숫자를 따로 떼어 더하거나 곱해 보세요. 뒤집어 보는 것도 방법이에요.',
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
      stem: `<div class="br-text">${n}명 중 한 명이 꽃병을 깼어요.<br>${names.map((x, k) => `<b>${x}</b>: ${said(st[k])}`).join('<br>')}<br>${brJ(rule.text, ['이에요', '예요'])}. 범인은?</div>`,
      hint: '한 명씩 범인이라고 가정하고, 그때 참말이 몇 개가 되는지 세어 보세요.',
      ex: `${brJ(names[c], '이가')} 범인일 때만 "${rule.text}" 조건이 맞아요. (${names.map((x, k) => `${x} ${truthOf(k, c) ? '참' : '거짓'}`).join(', ')})`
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
      prompt: `${n}명이 한 줄로 섰어요. 단서를 보고 앞에서 ${ask + 1}번째 사람을 쓰세요.`,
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
      text = `어떤 자연수를 ${mods.map((m, i) => `${brNumRo(m)} 나누면 ${i === mods.length - 1 ? brNumJ(rs[i], '이가') : rs[i]}`).join(', ')} 남아요. 이런 수 중 가장 작은 수는?`;
      ex = `조건을 모두 만족하는 수는 ${ans}, ${ans + lcm}, … (${lcm}마다 반복). 가장 작은 수는 ${ans}.`;
    } else {
      const lo = brInt(rng, 2, 5) * 20, hi = lo + lcm - 1;
      const hits = []; for (let x = lo; x <= hi; x++) if (ok(x)) hits.push(x);
      if (hits.length !== 1) continue;
      ans = hits[0];
      text = `사탕을 ${mods.map((m, i) => `${m}개씩 나누면 ${rs[i]}개`).join(', ')}가 남아요. 사탕은 ${lo}개 이상 ${hi}개 이하일 때, 모두 몇 개일까요?`;
      ex = `조건을 만족하는 수는 ${lcm}마다 반복되고, ${lo}~${hi} 사이에는 ${ans} 하나뿐이에요.`;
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
      prompt: '카드는 한 번씩만 쓸 수 있고, 0은 맨 앞에 올 수 없어요.',
      stem: `<div style="text-align:center"><div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px">${cards.map(c => `<span style="width:2.6rem;height:3.4rem;display:inline-flex;align-items:center;justify-content:center;border-radius:0.5rem;border:2px solid #334155;background:#fff;font-size:1.5rem;font-weight:900">${c}</span>`).join('')}</div><div class="br-text" style="text-align:center"><b>${q}</b>는?</div></div>`,
      hint: '높은 자리일수록 수의 크기에 큰 영향을 줘요. 맨 앞자리부터 정하세요.', ex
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
      text = `형과 동생의 나이를 더하면 ${o + y}살이고, 형이 동생보다 ${d}살 많아요. 동생은 몇 살일까요?`;
      ans = y; ex = `(${o + y} − ${d}) ÷ 2 = ${y}살`;
    } else if (diff === 'MEDIUM') {
      const k = brInt(rng, 2, 4), n = brInt(rng, 2, 8), cAfter = brInt(rng, 6, 16);
      const pAfter = cAfter * k, d = pAfter - cAfter, c = cAfter - n;
      if (c < 1 || d < 20 || d > 40) continue;
      text = `엄마는 딸보다 ${d}살 많아요. ${n}년 뒤에는 엄마 나이가 딸 나이의 ${k}배가 돼요. 지금 딸은 몇 살일까요?`;
      ans = c; ex = `나이 차이 ${d}는 그대로. ${n}년 뒤 딸 나이를 x라 하면 ${k}x − x = ${d} → x = ${cAfter}. 지금은 ${c}살`;
    } else {
      const me = brInt(rng, 8, 16), b = brInt(rng, 24, 35), a = brInt(rng, 22, 32);
      const mom = me + b, gm = mom + a, T = me + mom + gm;
      text = `할머니, 엄마, 나 세 사람의 나이를 더하면 ${T}살이에요. 할머니는 엄마보다 ${a}살, 엄마는 나보다 ${b}살 많아요. 나는 몇 살일까요?`;
      ans = me; ex = `엄마 = 나 + ${b}, 할머니 = 나 + ${a + b}. 3 × 나 + ${a + 2 * b} = ${T} → 나 = ${me}살`;
    }
    return {
      diff, type: '나이 계산', numeric: true, answers: [String(ans)], display: `${ans}살`,
      prompt: '나이를 구하세요.', stem: `<div class="br-text">${text}</div>`,
      hint: '두 사람의 나이 차이는 몇 년이 지나도 변하지 않아요.', ex
    };
  }
  return null;
}

/* =========================================================================
   추가 스타일 12가지 (2026-12-09부터 출제)
========================================================================= */
const brTimeAnswers = (h24, m) => {
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12, mm = String(m).padStart(2, '0');
  const ampm = h24 < 12 ? '오전' : '오후';
  return [`${ampm}${h12}시${m ? m + '분' : ''}`, `${ampm}${h12}:${mm}`, `${h24}:${mm}`, `${h24}시${m ? m + '분' : ''}`, `${String(h24).padStart(2, '0')}:${mm}`];
};
const brTimeText = (h24, m) => `${h24 < 12 ? '오전' : '오후'} ${h24 % 12 === 0 ? 12 : h24 % 12}시${m ? ` ${m}분` : ''}`;

/* ---------- 25. 시간 계산 ---------- */
function brTimeCalcQuestion(rng, diff) {
  const start = brInt(rng, 0, 23) * 60 + brPick(rng, [0, 10, 15, 20, 30, 40, 45, 50]);
  let add, text, ex;
  if (diff === 'EASY') { add = brInt(rng, 2, 9) * 60 + brPick(rng, [15, 30, 45]); }
  else if (diff === 'MEDIUM') { add = brInt(rng, 10, 20) * 60 + brPick(rng, [5, 25, 35, 55]); }
  else { add = brInt(rng, 25, 50) * 60 + brInt(rng, 1, 59); }
  const end = (start + add) % 1440, sh = Math.floor(start / 60), sm = start % 60, eh = Math.floor(end / 60), em = end % 60;
  const ah = Math.floor(add / 60), am = add % 60;
  text = `지금은 ${brJ(brTimeText(sh, sm), ['이에요', '예요'])}. ${ah}시간 ${am}분 뒤는 몇 시 몇 분일까요?`;
  ex = `${brTimeText(sh, sm)} + ${ah}시간 ${am}분 → ${brTimeText(eh, em)}${add >= 1440 ? ' (하루가 지남)' : ''}`;
  return {
    diff, type: '시간 계산', numeric: false, answers: brTimeAnswers(eh, em), display: brTimeText(eh, em), inputMode: 'text', placeholder: '예: 오후 3시 20분',
    prompt: '오전·오후를 붙여 쓰세요. (24시 표기 15:20도 됨)', stem: `<div class="br-text">${text}</div>`,
    hint: '분끼리 먼저 더해서 60분이 넘으면 1시간으로 올리고, 시간이 12시·24시를 넘는지 확인하세요.', ex
  };
}

/* ---------- 26. 거울 시계 ---------- */
function brMirrorClockQuestion(rng, diff) {
  const h = brInt(rng, 1, 11), m = diff === 'EASY' ? brPick(rng, [0, 30]) : diff === 'MEDIUM' ? brInt(rng, 1, 11) * 5 : brInt(rng, 1, 59);
  let total = (12 * 60 - (h * 60 + m)) % 720;
  if (total === 0) total = 720;
  const rh = Math.floor(total / 60) || 12, rm = total % 60;
  const svg = brClockSvg(h, m).replace('<svg ', '<svg style="transform:scaleX(-1)" ');
  const ans = [`${rh}시${rm ? rm + '분' : ''}`, `${rh}:${String(rm).padStart(2, '0')}`, `${rh + 12}:${String(rm).padStart(2, '0')}`];
  return {
    diff, type: '거울 시계', numeric: false, answers: ans, display: `${rh}시${rm ? ` ${rm}분` : ''}`, inputMode: 'text', placeholder: '예: 4시 20분',
    prompt: '숫자가 없는 벽시계를 거울로 본 모습이에요. 실제 시각은 몇 시 몇 분일까요?', stem: svg,
    hint: '거울에 비친 시각과 실제 시각을 더하면 항상 12시가 돼요.',
    ex: `거울 속 바늘은 ${h}시${m ? ` ${m}분` : ''}을 가리켜요. 12시 − ${h}시${m ? ` ${m}분` : ''} = ${rh}시${rm ? ` ${rm}분` : ''}`
  };
}

/* ---------- 27. 만남 문제 (속력) ---------- */
function brMeetQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    const a = brInt(rng, 2, 9) * 10, b = brInt(rng, 2, 9) * 10;
    let text, ans, ex;
    if (diff === 'EASY') {
      const tm = brInt(rng, 2, 6), D = (a + b) * tm;
      text = `${D}m 떨어진 두 사람이 마주 보고 동시에 걷기 시작해요. 한 사람은 1분에 ${a}m, 다른 사람은 1분에 ${b}m를 걸어요. 몇 분 뒤에 만날까요?`;
      ans = tm; ex = `1분에 ${a} + ${b} = ${a + b}m씩 가까워짐 → ${D} ÷ ${a + b} = ${tm}분`;
    } else if (diff === 'MEDIUM') {
      if (a === b) continue;
      const fast = Math.max(a, b), slow = Math.min(a, b), head = brInt(rng, 2, 6) * (fast - slow);
      text = `동생이 1분에 ${slow}m로 먼저 출발해 ${head}m 앞서 있을 때, 형이 같은 길을 1분에 ${fast}m로 따라가기 시작해요. 형은 몇 분 뒤에 동생을 따라잡을까요?`;
      ans = head / (fast - slow); ex = `1분에 ${fast} − ${slow} = ${fast - slow}m씩 좁혀짐 → ${head} ÷ ${fast - slow} = ${ans}분`;
    } else {
      const L = brInt(rng, 6, 20) * 50, v = brInt(rng, 10, 25), tt = brInt(rng, 20, 60), T = v * tt - L;
      if (T < 100) continue;
      text = `길이 ${L}m인 기차가 초속 ${v}m로 달려 터널을 완전히 빠져나오는 데(기차 앞이 들어갈 때부터 꼬리가 나올 때까지) ${tt}초가 걸렸어요. 터널의 길이는 몇 m일까요?`;
      ans = T; ex = `달린 거리 = ${v} × ${tt} = ${v * tt}m = 터널 + 기차 길이 → 터널 = ${v * tt} − ${L} = ${T}m`;
    }
    return {
      diff, type: '속력 계산', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: '거리 = 빠르기 × 시간을 이용해 보세요.', stem: `<div class="br-text">${text}</div>`,
      hint: '마주 볼 때는 두 빠르기를 더하고, 따라갈 때는 빼요. 기차는 자기 길이만큼 더 달려야 다 빠져나와요.', ex
    };
  }
  return null;
}

/* ---------- 28. 로마 숫자 ---------- */
function brToRoman(n) {
  const T = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, r] of T) while (n >= v) { s += r; n -= v; }
  return s;
}
function brRomanQuestion(rng, diff) {
  const n = diff === 'EASY' ? brInt(rng, 12, 39) : diff === 'MEDIUM' ? brInt(rng, 40, 399) : brInt(rng, 400, 2999);
  if (diff === 'HARD' && rng() < 0.5) {
    const a = brInt(rng, 40, 999), b = brInt(rng, 40, 999);
    return {
      diff, type: '로마 숫자', numeric: true, answers: [String(a + b)], display: String(a + b),
      prompt: '로마 숫자 두 개를 더한 값을 아라비아 숫자로 쓰세요.',
      stem: `<div class="br-text" style="text-align:center">I=1, V=5, X=10, L=50, C=100, D=500, M=1000<br>(작은 수가 큰 수 앞에 오면 뺌: IV=4, XC=90)</div>${brBig(`${brToRoman(a)} + ${brToRoman(b)} = <span class="br-q">?</span>`)}`,
      hint: '큰 자리부터 끊어 읽으세요. 예: CDXLIV = CD(400) + XL(40) + IV(4)',
      ex: `${brToRoman(a)} = ${a}, ${brToRoman(b)} = ${b} → ${a + b}`
    };
  }
  return {
    diff, type: '로마 숫자', numeric: true, answers: [String(n)], display: String(n),
    prompt: '로마 숫자를 아라비아 숫자로 쓰세요.',
    stem: `<div class="br-text" style="text-align:center">I=1, V=5, X=10, L=50, C=100, D=500, M=1000<br>(작은 수가 큰 수 앞에 오면 뺌: IV=4, XC=90)</div>${brBig(`${brToRoman(n)} = <span class="br-q">?</span>`)}`,
    hint: '왼쪽부터 읽되, 바로 오른쪽에 더 큰 글자가 오면 그 작은 글자는 빼세요.',
    ex: `${brToRoman(n)} = ${n}`
  };
}

/* ---------- 29. 수 추리 (조건에 맞는 수 하나 찾기) ---------- */
function brNumberGuessQuestion(rng, diff) {
  const lo = diff === 'HARD' ? 100 : 10, hi = diff === 'HARD' ? 999 : 99;
  const ds = n => [...String(n)].map(Number);
  const conds = [
    { t: '홀수예요', f: n => n % 2 === 1 }, { t: '짝수예요', f: n => n % 2 === 0 },
    ...[3, 4, 5, 6, 7, 9].map(k => ({ t: `${k}의 배수예요`, f: n => n % k === 0 })),
    ...[3, 4, 6, 7].map(k => ({ t: `${k}의 배수가 아니에요`, f: n => n % k !== 0 })),
    ...[5, 8, 10, 12, 15, 18].map(k => ({ t: `각 자리 숫자의 합이 ${brNumJ(k, ['이에요', '예요'])}`, f: n => ds(n).reduce((a, b) => a + b, 0) === k })),
    { t: '각 자리 숫자가 모두 달라요', f: n => new Set(String(n)).size === String(n).length },
    { t: '숫자를 거꾸로 써도 같은 수예요', f: n => String(n) === [...String(n)].reverse().join('') },
    { t: '일의 자리 숫자가 십의 자리 숫자보다 커요', f: n => ds(n).slice(-1)[0] > ds(n).slice(-2)[0] },
    { t: '십의 자리 숫자가 일의 자리 숫자보다 커요', f: n => ds(n).slice(-2)[0] > ds(n).slice(-1)[0] },
    ...[30, 50, 70, 200, 500, 800].map(k => ({ t: `${k}보다 커요`, f: n => n > k })),
    ...[40, 60, 80, 300, 600].map(k => ({ t: `${k}보다 작아요`, f: n => n < k })),
    { t: '어떤 자연수를 두 번 곱한 수(제곱수)예요', f: n => Number.isInteger(Math.sqrt(n)) }
  ];
  for (let t = 0; t < 400; t++) {
    const target = brInt(rng, lo, hi);
    const ok = conds.filter(c => c.f(target));
    let cands = [];
    for (let n = lo; n <= hi; n++) cands.push(n);
    const used = [];
    for (const c of seededShuffle(ok, rng)) {
      const next = cands.filter(c.f);
      if (next.length < cands.length) { cands = next; used.push(c); }
      if (cands.length === 1) break;
    }
    const maxN = diff === 'EASY' ? 3 : diff === 'MEDIUM' ? 4 : 6;
    if (cands.length !== 1 || used.length > maxN || used.length < 3) continue;
    return {
      diff, type: '수 추리', numeric: true, answers: [String(target)], display: String(target),
      prompt: `조건을 모두 만족하는 ${lo === 10 ? '두' : '세'} 자리 수는 하나뿐이에요. 그 수는?`,
      stem: `<div class="br-text">${used.map(c => `· ${c.t}.`).join('<br>')}</div>`,
      hint: '가장 범위를 많이 줄이는 조건(합, 배수)부터 후보를 적어 보세요.',
      ex: `모든 조건을 대입하면 남는 수는 ${target} 하나예요.`
    };
  }
  return null;
}

/* ---------- 30. 달력 퍼즐 ---------- */
function brCalendarQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    let text, ans, ex;
    if (diff === 'EASY') {
      const mid = brInt(rng, 8, 24);
      text = `달력에서 <b>세로로</b> 이어진 세 날짜를 더했더니 ${brNumJ(3 * mid, ['이에요', '예요'])}. 가운데 날짜는?`;
      ans = mid; ex = `세로로 이어진 날짜는 7씩 차이 나요: (□−7) + □ + (□+7) = 3 × □ = ${3 * mid} → ${mid}일`;
    } else if (diff === 'MEDIUM') {
      const a = brInt(rng, 1, 23);
      if (a % 7 === 0) continue;
      const S = a + (a + 1) + (a + 7) + (a + 8);
      text = `달력에서 2×2 네모 칸(가로 2칸 × 세로 2칸) 안의 네 날짜를 더했더니 ${brNumJ(S, ['이에요', '예요'])}. 네모의 왼쪽 위 날짜는?`;
      ans = a; ex = `왼쪽 위를 □라 하면 □ + (□+1) + (□+7) + (□+8) = 4□ + 16 = ${S} → □ = ${a}`;
    } else {
      const a = brInt(rng, 1, 15);
      if (a % 7 > 5 || a % 7 === 0) continue;
      const S = [0, 1, 2, 7, 8, 9, 14, 15, 16].reduce((acc, d) => acc + a + d, 0);
      text = `달력에서 3×3 네모 칸 안의 아홉 날짜를 모두 더했더니 ${brNumJ(S, ['이에요', '예요'])}. 네모의 한가운데 날짜는?`;
      ans = a + 8; ex = `3×3 칸은 가운데 날짜를 중심으로 대칭이라 합 = 가운데 × 9 → ${S} ÷ 9 = ${a + 8}`;
    }
    return {
      diff, type: '달력 퍼즐', numeric: true, answers: [String(ans)], display: `${ans}일`,
      prompt: '달력은 한 주가 7일이에요.', stem: `<div class="br-text">${text}</div>`,
      hint: '세로로 한 칸 내려가면 7, 가로로 한 칸 가면 1이 커져요. 모르는 날짜를 □로 놓아 보세요.', ex
    };
  }
  return null;
}

/* ---------- 31. 최단 경로 경우의 수 ---------- */
function brPathsQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    const W = diff === 'EASY' ? brInt(rng, 2, 3) : brInt(rng, 3, 4), H = diff === 'EASY' ? 2 : brInt(rng, 2, 3);
    const block = diff === 'HARD' ? [brInt(rng, 1, W - 1), brInt(rng, 1, H - 1)] : null; // 지나갈 수 없는 점
    const ways = Array.from({ length: H + 1 }, () => new Array(W + 1).fill(0));
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      if (block && x === block[0] && y === block[1]) { ways[y][x] = 0; continue; }
      ways[y][x] = x === 0 && y === 0 ? 1 : (x ? ways[y][x - 1] : 0) + (y ? ways[y - 1][x] : 0);
    }
    const ans = ways[H][W];
    if (ans < 3) continue;
    const c = 40, P = (x, y) => [10 + x * c, 10 + (H - y) * c];
    let g = '';
    for (let x = 0; x <= W; x++) g += `<line x1="${P(x, 0)[0]}" y1="${P(x, 0)[1]}" x2="${P(x, H)[0]}" y2="${P(x, H)[1]}" stroke="#334155" stroke-width="2.5"/>`;
    for (let y = 0; y <= H; y++) g += `<line x1="${P(0, y)[0]}" y1="${P(0, y)[1]}" x2="${P(W, y)[0]}" y2="${P(W, y)[1]}" stroke="#334155" stroke-width="2.5"/>`;
    g += `<circle cx="${P(0, 0)[0]}" cy="${P(0, 0)[1]}" r="7" fill="#2563eb"/><text x="${P(0, 0)[0] - 4}" y="${P(0, 0)[1] + 22}" font-size="12" font-weight="800" fill="#2563eb">출발</text>`;
    g += `<circle cx="${P(W, H)[0]}" cy="${P(W, H)[1]}" r="7" fill="#e11d48"/><text x="${P(W, H)[0] - 14}" y="${P(W, H)[1] - 12}" font-size="12" font-weight="800" fill="#e11d48">도착</text>`;
    if (block) g += `<text x="${P(...block)[0]}" y="${P(...block)[1] + 6}" text-anchor="middle" font-size="18" font-weight="900" fill="#e11d48">✕</text>`;
    return {
      diff, type: '길 찾기', numeric: true, answers: [String(ans)], display: `${ans}가지`,
      prompt: `선을 따라 오른쪽이나 위쪽으로만 가서 출발에서 도착까지 가는 방법은 모두 몇 가지일까요?${block ? ' (✕ 점은 지나갈 수 없음)' : ''}`,
      stem: `<svg viewBox="0 0 ${W * c + 40} ${H * c + 40}" width="${W * c + 40}" height="${H * c + 40}">${g}</svg>`,
      hint: '각 교차점까지 가는 방법 수 = 왼쪽 점의 방법 수 + 아래쪽 점의 방법 수. 출발점에서부터 차례로 적어 보세요.',
      ex: `교차점마다 왼쪽과 아래쪽의 방법 수를 더해 가면 도착점은 ${ans}가지예요.`
    };
  }
  return null;
}

/* ---------- 32. 배수 세기 ---------- */
function brMultiplesQuestion(rng, diff) {
  const N = diff === 'EASY' ? brInt(rng, 3, 9) * 10 : diff === 'MEDIUM' ? brInt(rng, 10, 30) * 10 : brInt(rng, 20, 99) * 10;
  const [a, b] = brPick(rng, [[2, 3], [3, 5], [2, 5], [3, 4], [4, 6], [3, 7]]);
  const cnt = k => Math.floor(N / k);
  const gcd = (x, y) => (y ? gcd(y, x % y) : x), l = a * b / gcd(a, b);
  let text, ans, ex;
  if (diff === 'EASY') { text = `1부터 ${N}까지의 수 중 ${a}의 배수이면서 ${b}의 배수인 수는 몇 개일까요?`; ans = cnt(l); ex = `${a}와 ${b}의 공배수 = ${l}의 배수 → ${N} ÷ ${l} = ${ans}개`; }
  else if (diff === 'MEDIUM') { text = `1부터 ${N}까지의 수 중 ${a}의 배수이거나 ${b}의 배수인 수는 몇 개일까요?`; ans = cnt(a) + cnt(b) - cnt(l); ex = `${cnt(a)} + ${cnt(b)} − (둘 다인 ${l}의 배수 ${cnt(l)}개) = ${ans}개`; }
  else { text = `1부터 ${N}까지의 수 중 ${a}의 배수도 아니고 ${b}의 배수도 아닌 수는 몇 개일까요?`; ans = N - (cnt(a) + cnt(b) - cnt(l)); ex = `${N} − (${cnt(a)} + ${cnt(b)} − ${cnt(l)}) = ${ans}개`; }
  return {
    diff, type: '배수 세기', numeric: true, answers: [String(ans)], display: `${ans}개`,
    prompt: '개수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: `두 수의 배수를 각각 세고, 겹치는 수(${l}의 배수)를 한 번 빼 주세요.`, ex
  };
}

/* ---------- 33. 일의 자리 ---------- */
function brLastDigitQuestion(rng, diff) {
  const base = brPick(rng, diff === 'EASY' ? [2, 3, 7, 8] : [2, 3, 4, 7, 8, 9, 13, 17]);
  const exp = diff === 'EASY' ? brInt(rng, 6, 15) : diff === 'MEDIUM' ? brInt(rng, 20, 60) : brInt(rng, 100, 2026);
  let d = 1;
  for (let i = 0; i < exp; i++) d = (d * base) % 10;
  const cyc = []; let x = base % 10;
  do { cyc.push(x); x = (x * base) % 10; } while (x !== base % 10 && cyc.length < 5);
  return {
    diff, type: '일의 자리', numeric: true, answers: [String(d)], display: String(d),
    prompt: `${base}을(를) ${exp}번 곱한 수의 일의 자리 숫자는?`,
    stem: brBig(`${base}<sup style="font-size:0.6em">${exp}</sup> 의 일의 자리 = <span class="br-q">?</span>`),
    hint: `${base}을 계속 곱하면 일의 자리가 몇 개씩 반복되는지 처음 몇 번만 계산해 보세요.`,
    ex: `일의 자리는 ${cyc.join(' → ')} 로 ${cyc.length}개씩 반복. ${exp}를 ${cyc.length}로 나눈 나머지 ${exp % cyc.length || cyc.length}번째 → ${d}`
  };
}

/* ---------- 34. 경기 수 ---------- */
function brMatchCountQuestion(rng, diff) {
  const n = diff === 'EASY' ? brInt(rng, 5, 8) : brInt(rng, 8, 16);
  let text, ans, ex;
  if (diff === 'EASY') { text = `${n}팀이 서로 한 번씩 모두 경기를 하는 리그전을 해요. 경기는 모두 몇 번일까요?`; ans = n * (n - 1) / 2; ex = `${n} × ${n - 1} ÷ 2 = ${ans}번`; }
  else if (diff === 'MEDIUM') { text = `${n}팀이 서로 두 번씩(홈·원정) 경기를 해요. 경기는 모두 몇 번일까요?`; ans = n * (n - 1); ex = `한 번씩이면 ${n * (n - 1) / 2}번, 두 번씩이므로 ${ans}번`; }
  else { const m = brInt(rng, 20, 64); text = `${m}팀이 한 번 지면 바로 떨어지는 토너먼트를 해서 우승팀 하나를 가려요. 부전승은 경기로 치지 않을 때, 경기는 모두 몇 번일까요?`; ans = m - 1; ex = `경기 한 번마다 한 팀씩 떨어지고, 우승팀을 빼고 ${m - 1}팀이 떨어져야 하므로 ${m - 1}번`; }
  return {
    diff, type: '경기 수', numeric: true, answers: [String(ans)], display: `${ans}번`,
    prompt: '경기 수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: diff === 'HARD' ? '대진표를 그리지 말고, 경기 한 번에 몇 팀이 떨어지는지 생각해 보세요.' : '한 팀이 몇 번 경기하는지 세고, 같은 경기를 두 번 세지 않았는지 보세요.', ex
  };
}

/* ---------- 35. 계단 오르기 ---------- */
function brStairsQuestion(rng, diff) {
  const n = diff === 'EASY' ? brInt(rng, 4, 6) : diff === 'MEDIUM' ? brInt(rng, 7, 10) : brInt(rng, 6, 9);
  const steps = diff === 'HARD' ? [1, 2, 3] : [1, 2];
  const w = [1];
  for (let i = 1; i <= n; i++) w[i] = steps.reduce((a, s) => a + (i - s >= 0 ? w[i - s] : 0), 0);
  return {
    diff, type: '계단 오르기', numeric: true, answers: [String(w[n])], display: `${w[n]}가지`,
    prompt: '오르는 방법의 수를 구하세요.',
    stem: `<div class="br-text">계단 ${n}칸을 한 번에 ${steps.join('칸 또는 ')}칸씩 오를 수 있어요. 맨 위까지 오르는 방법은 모두 몇 가지일까요? (순서가 다르면 다른 방법)</div>`,
    hint: `□칸까지 오르는 방법 = ${steps.map(s => `(□−${s})칸까지 오르는 방법`).join(' + ')}. 1칸, 2칸부터 차례로 적어 보세요.`,
    ex: `1칸부터 차례로: ${w.slice(1).join(', ')} → ${n}칸은 ${w[n]}가지`
  };
}

/* ---------- 36. 키 순서 (비교 추리) ---------- */
function brRankQuestion(rng, diff) {
  const n = diff === 'EASY' ? 4 : 5;
  const perms = [];
  const gen = (a, r) => { if (!r.length) { perms.push(a); return; } r.forEach((x, i) => gen(a.concat(x), r.filter((_, k) => k !== i))); };
  gen([], [...Array(n).keys()]);
  for (let t = 0; t < 300; t++) {
    const names = seededShuffle(BR_NAMES, rng).slice(0, n);
    const order = brPick(rng, perms); // 키 큰 순서
    const rk = []; order.forEach((p, i) => { rk[p] = i; });
    let cands = perms.slice();
    const clues = [];
    for (let k = 0; k < 60 && cands.length > 1; k++) {
      const a = brInt(rng, 0, n - 1), b = brInt(rng, 0, n - 1);
      if (a === b) continue;
      const kind = diff === 'HARD' ? brPick(rng, ['cmp', 'cmp', 'between']) : 'cmp';
      let test, text;
      if (kind === 'cmp') {
        const [x, y] = rk[a] < rk[b] ? [a, b] : [b, a];
        test = p => { const r = []; p.forEach((q, i) => { r[q] = i; }); return r[x] < r[y]; };
        text = `${brJ(names[x], '은는')} ${names[y]}보다 키가 크다.`;
      } else {
        const c = brInt(rng, 0, n - 1);
        if (c === a || c === b) continue;
        const between = (rk[c] - rk[a]) * (rk[c] - rk[b]) < 0;
        if (!between) continue;
        test = p => { const r = []; p.forEach((q, i) => { r[q] = i; }); return (r[c] - r[a]) * (r[c] - r[b]) < 0; };
        text = `${names[c]}의 키는 ${brJ(names[a], '과와')} ${names[b]} 사이이다.`;
      }
      if (!test(order)) continue;
      const next = cands.filter(test);
      if (next.length === cands.length) continue;
      cands = next; clues.push(text);
    }
    if (cands.length !== 1 || clues.length > n + 2) continue;
    const ask = brPick(rng, diff === 'EASY' ? [0, n - 1] : [1, 2, n - 2]);
    const who = names[order[ask]];
    const askText = ask === 0 ? '가장 키가 큰 사람' : ask === n - 1 ? '가장 키가 작은 사람' : `키가 ${ask + 1}번째로 큰 사람`;
    return {
      diff, type: '키 순서', numeric: false, answers: [who, who + '이', who + '가'], display: who, inputMode: 'text', placeholder: '이름',
      prompt: `${n}명의 키를 비교했어요. ${askText}은 누구일까요?`,
      stem: `<div class="br-text">${clues.map(c => `· ${c}`).join('<br>')}</div>`,
      hint: '"누구보다 크다"를 화살표로 이어 한 줄로 세워 보세요.',
      ex: `키 큰 순서: ${order.map(i => names[i]).join(' > ')}`
    };
  }
  return null;
}

/* =========================================================================
   추가 스타일 8가지 (2026-12-09부터 출제) — 37 → 45가지
========================================================================= */
/* ---------- 37. 가위바위보 계단 ---------- */
function brRpsQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    const n = diff === 'EASY' ? brInt(rng, 6, 10) : brInt(rng, 10, 20);
    const up = diff === 'EASY' ? 2 : brInt(rng, 2, 4), down = diff === 'HARD' ? brInt(rng, 1, 2) : 1;
    const w = brInt(rng, 1, n - 1), pos = up * w - down * (n - w);
    const start = diff === 'HARD' ? brInt(rng, 10, 20) : 0;
    if (start + pos < 0) continue;
    const text = diff === 'HARD'
      ? `계단 ${start}번째 칸에서 가위바위보를 ${n}번 했어요(비긴 것은 다시 함). 이기면 ${up}칸 올라가고 지면 ${down}칸 내려가요. 끝나고 보니 ${start + pos}번째 칸에 있었어요. 몇 번 이겼을까요?`
      : `가위바위보를 ${n}번 해서(비긴 것은 다시 함) 이기면 ${up}칸 올라가고 지면 ${down}칸 내려가요. 처음 자리보다 ${pos >= 0 ? `${pos}칸 위` : `${-pos}칸 아래`}에 있게 되었다면 몇 번 이겼을까요?`;
    return {
      diff, type: '가위바위보', numeric: true, answers: [String(w)], display: `${w}번`,
      prompt: '이긴 횟수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
      hint: `모두 졌다면 어디에 있을까요? 한 번 이길 때마다 ${up} + ${down} = ${up + down}칸씩 차이가 나요.`,
      ex: `모두 지면 −${down * n}칸. 실제 ${pos}칸이므로 (${pos} + ${down * n}) ÷ ${up + down} = ${w}번 이김`
    };
  }
  return null;
}

/* ---------- 38. 나무 심기 ---------- */
function brTreesQuestion(rng, diff) {
  const d = brPick(rng, [3, 4, 5, 6, 8, 10]), k = brInt(rng, 6, 25), L = d * k;
  const kind = diff === 'EASY' ? 'both' : diff === 'MEDIUM' ? brPick(rng, ['both2', 'none']) : brPick(rng, ['circle', 'square']);
  let text, ans, ex;
  if (kind === 'both') { text = `길이 ${L}m인 길의 한쪽에 처음부터 끝까지 ${d}m 간격으로 나무를 심어요(양 끝에도 심음). 나무는 몇 그루?`; ans = k + 1; ex = `간격 ${L} ÷ ${d} = ${k}개 → 나무는 간격보다 1그루 많은 ${k + 1}그루`; }
  else if (kind === 'both2') { text = `길이 ${L}m인 길의 양쪽에 처음부터 끝까지 ${d}m 간격으로 나무를 심어요(양 끝에도 심음). 나무는 모두 몇 그루?`; ans = 2 * (k + 1); ex = `한쪽 ${k + 1}그루 × 2 = ${ans}그루`; }
  else if (kind === 'none') { text = `길이 ${L}m인 길의 한쪽에 ${d}m 간격으로 나무를 심는데, 양 끝에는 심지 않아요. 나무는 몇 그루?`; ans = k - 1; ex = `간격 ${k}개 → 양 끝을 빼면 ${k - 1}그루`; }
  else if (kind === 'circle') { text = `둘레가 ${L}m인 둥근 호숫가에 ${d}m 간격으로 나무를 심어요. 나무는 몇 그루?`; ans = k; ex = `둥글게 이어진 길은 처음과 끝이 만나므로 간격 수 = 나무 수 = ${k}그루`; }
  else { const s = brInt(rng, 3, 8), side = s * d; text = `한 변이 ${side}m인 정사각형 땅의 둘레에 ${d}m 간격으로 말뚝을 박아요(네 꼭짓점에도 박음). 말뚝은 몇 개?`; ans = 4 * s; ex = `둘레 ${4 * side}m ÷ ${d}m = ${4 * s}개 (닫힌 둘레라 간격 수와 같음)`; }
  return {
    diff, type: '나무 심기', numeric: true, answers: [String(ans)], display: String(ans),
    prompt: '개수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: '곧은 길은 "간격 수 + 1", 둥근 길(닫힌 둘레)은 "간격 수"와 같아요.', ex
  };
}

/* ---------- 39. 평균 ---------- */
function brAverageQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    let text, ans, ex;
    if (diff === 'EASY') {
      const xs = Array.from({ length: 4 }, () => brInt(rng, 60, 100));
      const s = xs.reduce((a, b) => a + b, 0);
      if (s % 4) continue;
      text = `네 번의 시험 점수가 ${xs.join('점, ')}점이에요. 평균은 몇 점일까요?`; ans = s / 4; ex = `${s} ÷ 4 = ${ans}점`;
    } else if (diff === 'MEDIUM') {
      const n = brInt(rng, 3, 5), avg = brInt(rng, 70, 88), target = avg + brInt(rng, 2, 4);
      const need = target * (n + 1) - avg * n;
      if (need > 100) continue;
      text = `${n}번의 시험 평균이 ${avg}점이에요. 다음 시험에서 몇 점을 받아야 평균이 ${target}점이 될까요?`; ans = need; ex = `${n + 1}번 총점 ${target * (n + 1)} − 지금까지 ${avg * n} = ${need}점`;
    } else {
      const nb = brInt(rng, 10, 20), ng = brInt(rng, 10, 20), ab = brInt(rng, 60, 80), ag = brInt(rng, 60, 85);
      const tot = nb * ab + ng * ag;
      if (tot % (nb + ng)) continue;
      text = `한 반에서 남학생 ${nb}명의 평균은 ${ab}점, 여학생 ${ng}명의 평균은 ${ag}점이에요. 반 전체의 평균은 몇 점일까요?`; ans = tot / (nb + ng); ex = `총점 ${nb * ab} + ${ng * ag} = ${tot}, ÷ ${nb + ng}명 = ${ans}점`;
    }
    return {
      diff, type: '평균', numeric: true, answers: [String(ans)], display: `${ans}점`,
      prompt: '점수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
      hint: '평균 × 개수 = 총점. 총점으로 바꿔서 생각하세요.', ex
    };
  }
  return null;
}

/* ---------- 40. 비례 배분 ---------- */
function brRatioQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    let text, ans, ex;
    if (diff === 'EASY') {
      const a = brInt(rng, 1, 4), b = brInt(rng, 1, 5), u = brInt(rng, 3, 12);
      if (a === b) continue;
      text = `구슬 ${(a + b) * u}개를 형과 동생이 ${a} : ${brNumRo(b)} 나누어 가져요. 형은 몇 개를 가질까요?`; ans = a * u; ex = `${(a + b) * u} ÷ (${a} + ${b}) = ${u}, 형은 ${a} × ${u} = ${ans}개`;
    } else if (diff === 'MEDIUM') {
      const a = brInt(rng, 2, 5), b = brInt(rng, 1, 4), c = brInt(rng, 1, 3), u = brInt(rng, 2, 9);
      text = `사탕 ${(a + b + c) * u}개를 세 사람이 ${a} : ${b} : ${brNumRo(c)} 나눠요. 가장 많이 받는 사람과 가장 적게 받는 사람의 차이는 몇 개일까요?`;
      const mx = Math.max(a, b, c), mn = Math.min(a, b, c);
      if (mx === mn) continue;
      ans = (mx - mn) * u; ex = `한 몫 = ${(a + b + c) * u} ÷ ${a + b + c} = ${u}, 차이 (${mx} − ${mn}) × ${u} = ${ans}개`;
    } else {
      const a = brInt(rng, 2, 5), b = brInt(rng, 2, 5), u = brInt(rng, 3, 9), give = brInt(rng, 1, a * u - 1);
      if (a === b) continue;
      const A = a * u, B = b * u;
      text = `형과 동생의 구슬 수의 비는 ${a} : ${b}이고, 형이 동생보다 ${Math.abs(A - B)}개 ${A > B ? '많아요' : '적어요'}. 두 사람의 구슬은 모두 몇 개일까요?`;
      ans = A + B; ex = `비의 차 ${Math.abs(a - b)}칸 = ${Math.abs(A - B)}개 → 한 칸 ${u}개, 전체 ${a + b}칸 = ${ans}개`;
      void give;
    }
    return {
      diff, type: '비례 배분', numeric: true, answers: [String(ans)], display: `${ans}개`,
      prompt: '개수를 구하세요.', stem: `<div class="br-text">${text}</div>`,
      hint: '비의 수를 모두 더한 만큼 똑같이 나눈 "한 몫"부터 구하세요.', ex
    };
  }
  return null;
}

/* ---------- 41. 간격 계산 (종·통나무·계단) ---------- */
function brIntervalQuestion(rng, diff) {
  const kind = diff === 'EASY' ? 'log' : diff === 'MEDIUM' ? 'bell' : 'floor';
  let text, ans, ex;
  if (kind === 'log') {
    const p = brInt(rng, 3, 6), per = brInt(rng, 2, 6), q = brInt(rng, p + 2, 12);
    text = `통나무를 ${p}도막으로 자르는 데 ${(p - 1) * per}분이 걸렸어요. 같은 빠르기로 ${q}도막으로 자르려면 몇 분이 걸릴까요?`;
    ans = (q - 1) * per; ex = `${p}도막 = ${p - 1}번 자름 → 한 번에 ${per}분. ${q}도막 = ${q - 1}번 → ${ans}분`;
  } else if (kind === 'bell') {
    const a = brInt(rng, 3, 5), gap = brInt(rng, 2, 4), b = brInt(rng, a + 2, 12);
    text = `종을 ${a}번 치는 데 ${(a - 1) * gap}초가 걸려요. 같은 간격으로 ${b}번 치려면 몇 초가 걸릴까요?`;
    ans = (b - 1) * gap; ex = `${a}번 = 간격 ${a - 1}개 → 간격 하나 ${gap}초. ${b}번 = 간격 ${b - 1}개 → ${ans}초`;
  } else {
    const f1 = brInt(rng, 3, 5), per = brInt(rng, 8, 20), f2 = brInt(rng, f1 + 3, 15);
    text = `1층에서 ${f1}층까지 계단으로 올라가는 데 ${(f1 - 1) * per}초가 걸려요. 같은 빠르기로 1층에서 ${f2}층까지는 몇 초가 걸릴까요?`;
    ans = (f2 - 1) * per; ex = `1층→${f1}층은 ${f1 - 1}개 층 → 한 층에 ${per}초. 1층→${f2}층은 ${f2 - 1}개 층 → ${ans}초`;
  }
  return {
    diff, type: '간격 계산', numeric: true, answers: [String(ans)], display: `${ans}`,
    prompt: '시간을 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: '세는 것(도막·종소리·층)과 실제로 시간이 드는 것(자르기·간격·계단 한 층)의 개수가 1 차이 나요.', ex
  };
}

/* ---------- 42. 다각형 (각도·대각선) ---------- */
function brPolygonQuestion(rng, diff) {
  const names = { 3: '삼각형', 4: '사각형', 5: '오각형', 6: '육각형', 7: '칠각형', 8: '팔각형', 9: '구각형', 10: '십각형', 12: '십이각형' };
  let text, ans, ex;
  if (diff === 'EASY') {
    const a = brInt(rng, 30, 90), b = brInt(rng, 20, 150 - a);
    text = `삼각형의 두 각이 ${a}°와 ${b}°예요. 나머지 한 각은 몇 도일까요?`; ans = 180 - a - b; ex = `삼각형 세 각의 합 180° − ${a}° − ${b}° = ${ans}°`;
  } else if (diff === 'MEDIUM') {
    const n = brPick(rng, [5, 6, 8, 9, 10, 12]);
    if (rng() < 0.5) { text = `정${names[n]}의 한 내각은 몇 도일까요?`; ans = 180 * (n - 2) / n; ex = `내각의 합 180° × (${n} − 2) = ${180 * (n - 2)}°, ÷ ${n} = ${ans}°`; }
    else { text = `${names[n]}에 그을 수 있는 대각선은 모두 몇 개일까요?`; ans = n * (n - 3) / 2; ex = `한 꼭짓점에서 ${n - 3}개 × ${n}개 ÷ 2 = ${ans}개`; }
  } else {
    const n = brPick(rng, [5, 6, 8, 9, 10, 12, 15, 18, 20]);
    if (rng() < 0.5) { const ext = 360 / n; text = `한 외각이 ${ext}°인 정다각형이 있어요. 이 도형은 몇 각형일까요?`; ans = n; ex = `정다각형의 외각을 모두 더하면 360° → 360 ÷ ${ext} = ${n}각형`; }
    else { text = `내각의 합이 ${180 * (n - 2)}°인 다각형의 대각선은 모두 몇 개일까요?`; ans = n * (n - 3) / 2; ex = `${180 * (n - 2)} ÷ 180 + 2 = ${n}각형 → 대각선 ${n} × ${n - 3} ÷ 2 = ${ans}개`; }
  }
  return {
    diff, type: '다각형', numeric: true, answers: [String(ans)], display: String(ans),
    prompt: '답을 구하세요.', stem: `<div class="br-text">${text}</div>`,
    hint: 'n각형 내각의 합 = 180° × (n − 2), 외각의 합 = 360°, 대각선 = n × (n − 3) ÷ 2', ex
  };
}

/* ---------- 43. 이진수 ---------- */
function brBinaryQuestion(rng, diff) {
  if (diff === 'HARD') {
    const n = brInt(rng, 20, 120);
    return {
      diff, type: '이진수', numeric: false, answers: [n.toString(2)], display: n.toString(2), inputMode: 'numeric', placeholder: '0과 1로',
      prompt: '컴퓨터는 0과 1만 써요(이진수). 1, 10, 11, 100, 101 … 처럼 셀 때, 다음 수를 이진수로 쓰세요.',
      stem: brBig(`${n} = <span class="br-q">?</span><sub style="font-size:0.55em">(2)</sub>`),
      hint: '2로 계속 나누고 나머지를 아래에서 위로 읽어요. 또는 64, 32, 16, 8, 4, 2, 1 중 어떤 수를 더하면 되는지 찾으세요.',
      ex: `${n} = ${[64, 32, 16, 8, 4, 2, 1].filter(v => n & v).join(' + ')} → ${n.toString(2)}`
    };
  }
  const n = diff === 'EASY' ? brInt(rng, 5, 15) : brInt(rng, 16, 63);
  const b = n.toString(2);
  return {
    diff, type: '이진수', numeric: true, answers: [String(n)], display: String(n),
    prompt: '이진수(0과 1만 쓰는 수)를 우리가 쓰는 수로 바꾸세요. 오른쪽 자리부터 1, 2, 4, 8, 16, 32 … 를 나타내요.',
    stem: brBig(`${b}<sub style="font-size:0.55em">(2)</sub> = <span class="br-q">?</span>`),
    hint: '1이 있는 자리의 값만 더하세요. 예: 101 = 4 + 1 = 5',
    ex: `${[...b].map((d, i) => (d === '1' ? 2 ** (b.length - 1 - i) : 0)).filter(Boolean).join(' + ')} = ${n}`
  };
}

/* ---------- 44. 시저 암호 ---------- */
const BR_CAESAR_WORDS = ['CAT', 'DOG', 'SUN', 'MOON', 'STAR', 'BOOK', 'MILK', 'BIRD', 'FISH', 'TREE', 'APPLE', 'HAPPY', 'MUSIC', 'PIZZA', 'TIGER', 'HOUSE', 'WATER', 'SMILE', 'DREAM', 'LEMON', 'ROBOT', 'PIANO', 'SNOW', 'RAIN', 'FROG', 'KING', 'GAME', 'CAKE'];
function brCaesarQuestion(rng, diff) {
  const word = brPick(rng, BR_CAESAR_WORDS), k = diff === 'EASY' ? 1 : diff === 'MEDIUM' ? brInt(rng, 2, 4) : brInt(rng, 5, 13);
  const enc = w => [...w].map(c => String.fromCharCode((c.charCodeAt(0) - 65 + k) % 26 + 65)).join('');
  let example = brPick(rng, BR_CAESAR_WORDS.filter(w => w !== word));
  const showKey = diff !== 'HARD';
  return {
    diff, type: '시저 암호', numeric: false, answers: [word], display: word, inputMode: 'text', placeholder: '영어 단어',
    prompt: '알파벳을 정해진 칸 수만큼 뒤로 밀어 쓴 암호예요. 원래 단어를 쓰세요.',
    stem: `<div class="br-text" style="text-align:center">${showKey ? `${k}칸씩 밀어 씀 (A → ${String.fromCharCode(65 + k)}, Z → ${String.fromCharCode(64 + k)})<br>` : `예: ${example} → ${enc(example)}<br>`}<span class="br-big">${enc(word)} → <span class="br-q">?</span></span></div>`,
    hint: showKey ? `각 글자를 알파벳 순서에서 ${k}칸 앞으로 되돌리세요.` : '예시 단어의 첫 글자가 몇 칸 밀렸는지 세어 보세요.',
    ex: `${enc(word)}의 각 글자를 ${k}칸 되돌리면 ${word}`
  };
}

/* ---------- 7. 직접 쓴 문제 ---------- */
// 2026-12-24 회차부터: 직접 쓴 문제는 '그 스타일이 실제로 뽑힌 날'에만 다음 문제로 넘어감
// (예전에는 안 뽑힌 날에도 출제표가 넘어가 절반쯤은 한 번도 나오지 않았음). 그 전 회차는 예전 방식 그대로.
const BR_BANK_V4 = '2026-12-24';
const brBankDayCache = {};
function brBankPickedOn(dateKey) { // 그날 번뜩 사고력에 '직접 쓴 문제' 스타일이 뽑혔는지
  if (!(dateKey in brBankDayCache)) {
    const save = activeDateKey; activeDateKey = dateKey;
    try { brBankDayCache[dateKey] = brainyStylePicks(rngFor('brainy', dateKey), dateKey).some(st => st.key === 'bank'); }
    finally { activeDateKey = save; }
  }
  return brBankDayCache[dateKey];
}
function brBankIndexV4(meta) {
  const eligible = [];
  let epochKey = '';
  BRAINY_BANK.forEach((it, i) => { if (!it.since || it.since <= meta.dateKey) { eligible.push(i); if (it.since && it.since > epochKey) epochKey = it.since; } });
  if (!eligible.length) return null;
  const from = epochKey > BR_BANK_V4 ? epochKey : BR_BANK_V4;
  let slot = 0;
  for (let d = from; d < meta.dateKey; d = formatDateKey(new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)) + 1))) if (brBankPickedOn(d)) slot++;
  const off = meta.slotIndex - meta.dayIndex; // 오늘 다시 뽑기(seedOffset)를 쓴 경우 다른 문제
  return eligible[deckItem(`brainy4@${from}`, eligible.length, slot + off)];
}
function brBankQuestion(rng, diff = 'HARD') {
  const meta = getActiveMeta();
  const idx = (!practice && meta.dateKey >= BR_BANK_V4) ? brBankIndexV4(meta) : pickDaily('brainy', BRAINY_BANK, 1)[0];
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

/* =========================================================================
   2026-12-10부터 추가된 스타일 8가지
========================================================================= */
const brNumQ = (diff, type, ans, prompt, text, hint, ex) => ({
  diff, type, numeric: true, answers: [String(ans)], display: String(ans),
  prompt, stem: `<div class="br-text">${text}</div>`, hint, ex
});
/* 물통 계량: 두 물통으로 정확히 c L — 최소 몇 번 (BFS로 계산) */
function brWaterSteps(A, B, c) {
  const key = (a, b) => a * 100 + b, seen = new Map([[key(0, 0), 0]]), q = [[0, 0]];
  while (q.length) {
    const [a, b] = q.shift(), d = seen.get(key(a, b));
    if (a === c || b === c) return d;
    const t1 = Math.min(a, B - b), t2 = Math.min(b, A - a);
    for (const [x, y] of [[A, b], [a, B], [0, b], [a, 0], [a - t1, b + t1], [a + t2, b - t2]]) {
      if (!seen.has(key(x, y))) { seen.set(key(x, y), d + 1); q.push([x, y]); }
    }
  }
  return -1;
}
function brWaterQuestion(rng, diff) {
  for (let t = 0; t < 300; t++) {
    const A = brInt(rng, 3, 13), B = brInt(rng, 3, 13);
    if (A <= B) continue;
    const c = brInt(rng, 1, A - 1);
    if (c === B) continue;
    const n = brWaterSteps(A, B, c);
    const want = diff === 'EASY' ? [2, 4] : diff === 'MEDIUM' ? [5, 6] : [7, 12];
    if (n < want[0] || n > want[1]) continue;
    return brNumQ(diff, '물통 계량', n, '최소 몇 번 만에 할 수 있는지 구하세요.',
      `${A}L 물통과 ${B}L 물통이 있어요(눈금 없음). 물은 마음껏 쓸 수 있고, 한 번에 할 수 있는 일은 <b>물통 하나를 가득 채우기 / 비우기 / 한 물통에서 다른 물통으로 붓기</b>예요. 어느 한 물통에 정확히 <b>${c}L</b>를 담으려면 최소 몇 번?`,
      `큰 물통을 채워 작은 물통으로 옮기는 방법과, 작은 물통을 채워 큰 물통으로 옮기는 방법 두 가지를 모두 세어 보세요.`,
      `가장 짧은 방법은 ${n}번이에요 (두 방향을 모두 따져 보면 더 짧은 쪽).`);
  }
  return null;
}
/* 숫자 세기: 1부터 N까지 쓸 때 숫자 d는 몇 번 */
function brDigitCountQuestion(rng, diff) {
  const N = diff === 'EASY' ? brPick(rng, [30, 40, 50, 60]) : diff === 'MEDIUM' ? brPick(rng, [100, 120, 150, 199]) : brPick(rng, [300, 365, 500, 999]);
  const d = brInt(rng, 1, 9);
  let cnt = 0;
  for (let i = 1; i <= N; i++) cnt += String(i).split('').filter(ch => ch === String(d)).length;
  return brNumQ(diff, '숫자 세기', cnt, '몇 번인지 구하세요.',
    `1부터 ${N}까지의 수를 모두 쓸 때, 숫자 <b>${d}</b>${[1, 3, 6, 7, 8].includes(d) ? '은' : '는'} 모두 몇 번 쓰일까요? (예: ${d}${d}에는 두 번)`,
    '일의 자리, 십의 자리, 백의 자리에 나오는 횟수를 따로 세어 더하세요.',
    `자리마다 나누어 세면 모두 ${cnt}번`);
}
/* 쪽수 숫자: 책 쪽수를 매기는 데 쓴 숫자 개수 ↔ 쪽수 */
function brPagesQuestion(rng, diff) {
  const digitsFor = n => { let s = 0; for (let i = 1; i <= n; i++) s += String(i).length; return s; };
  if (diff === 'EASY') {
    const n = brInt(rng, 20, 99), ans = digitsFor(n);
    return brNumQ(diff, '쪽수 숫자', ans, '숫자 개수를 구하세요.', `1쪽부터 ${n}쪽까지 쪽 번호를 찍었어요. 찍은 숫자(글자)는 모두 몇 개?`, '1~9쪽은 한 자리, 10쪽부터는 두 자리예요.', `9 + 2×${n - 9} = ${ans}개`);
  }
  const n = diff === 'MEDIUM' ? brInt(rng, 100, 250) : brInt(rng, 251, 999), D = digitsFor(n);
  return brNumQ(diff, '쪽수 숫자', n, '쪽수를 구하세요.', `책의 쪽 번호를 1쪽부터 차례로 찍었더니 숫자(글자)가 모두 <b>${D}개</b> 쓰였어요. 이 책은 몇 쪽까지 있을까요?`, '1~9쪽 9개, 10~99쪽 180개를 먼저 빼고 남은 숫자를 3으로 나누세요.', `${D} − 9 − 180 = ${D - 189} → ${D - 189} ÷ 3 = ${n - 99}쪽 → 99 + ${n - 99} = ${n}쪽`);
}
/* 정육면체 색칠: n×n×n을 겉면 칠하고 잘랐을 때 k면이 칠해진 조각 수 */
function brPaintCubeQuestion(rng, diff) {
  const n = diff === 'EASY' ? brPick(rng, [3, 4]) : diff === 'MEDIUM' ? brPick(rng, [4, 5]) : brPick(rng, [5, 6, 7]);
  const k = diff === 'EASY' ? brPick(rng, [3, 0]) : brPick(rng, [0, 1, 2]);
  const ans = k === 3 ? 8 : k === 2 ? 12 * (n - 2) : k === 1 ? 6 * (n - 2) ** 2 : (n - 2) ** 3;
  const kText = k === 0 ? '한 면도 칠해지지 않은' : `정확히 ${k}면만 칠해진`;
  return brNumQ(diff, '정육면체 색칠', ans, '개수를 구하세요.',
    `가로·세로·높이가 ${n}개씩인 쌓기나무 정육면체(작은 정육면체 ${n ** 3}개)의 겉면을 모두 빨갛게 칠한 뒤 하나씩 떼어 냈어요. <b>${kText}</b> 작은 정육면체는 몇 개?`,
    '3면 = 꼭짓점 8개, 2면 = 모서리 12개의 가운데, 1면 = 면 6개의 가운데, 0면 = 속 부분이에요.',
    k === 3 ? '꼭짓점 8개' : k === 2 ? `모서리 12개 × (${n}−2) = ${ans}개` : k === 1 ? `면 6개 × (${n}−2)² = ${ans}개` : `속 (${n}−2)³ = ${ans}개`);
}
/* 저울로 가짜 동전 찾기: 최소 몇 번 */
function brWeighQuestion(rng, diff) {
  const n = diff === 'EASY' ? brPick(rng, [3, 8, 9]) : diff === 'MEDIUM' ? brPick(rng, [10, 20, 27, 26]) : brPick(rng, [28, 50, 81, 100, 243]);
  let k = 0, c = 1; while (c < n) { c *= 3; k++; }
  return brNumQ(diff, '저울 추리', k, '최소 몇 번인지 구하세요.',
    `겉모습이 똑같은 동전 ${n}개 중 1개만 가짜이고, 가짜는 진짜보다 <b>조금 가벼워요</b>. 양팔 저울로 가짜를 <b>반드시</b> 찾으려면 최소 몇 번 달아야 할까요?`,
    '한 번 달면 "왼쪽이 가벼움 / 오른쪽이 가벼움 / 같음" 세 가지로 갈려요. 그래서 세 묶음으로 나누는 게 좋아요.',
    `한 번에 후보를 3분의 1로 줄일 수 있으므로 3^${k} = ${3 ** k} ≥ ${n} 인 가장 작은 ${k}번`);
}
/* 비둘기집: 눈 감고 꺼내서 반드시 ~ 하려면 최소 몇 개 */
function brPigeonQuestion(rng, diff) {
  const cols = ['빨간', '파란', '노란', '초록', '검은', '흰'];
  if (diff === 'EASY') {
    const k = brInt(rng, 2, 5), names = cols.slice(0, k);
    return brNumQ(diff, '비둘기집 원리', k + 1, '최소 개수를 구하세요.', `서랍에 ${names.join('·')} 양말이 아주 많이 섞여 있어요. 불을 끄고 꺼낼 때, <b>같은 색 양말 2짝</b>을 반드시 얻으려면 최소 몇 짝을 꺼내야 할까요?`, '가장 운이 나쁜 경우를 생각하세요. 색마다 한 짝씩 다 나온 다음이 문제예요.', `${k}가지 색이 한 짝씩 나와도 ${k}짝, 다음 한 짝은 반드시 겹침 → ${k + 1}짝`);
  }
  if (diff === 'MEDIUM') {
    const k = brInt(rng, 3, 5), m = brInt(rng, 3, 5), ans = k * (m - 1) + 1;
    return brNumQ(diff, '비둘기집 원리', ans, '최소 개수를 구하세요.', `주머니에 ${cols.slice(0, k).join('·')} 구슬이 색마다 20개씩 들어 있어요. 보지 않고 꺼낼 때, <b>같은 색 구슬 ${m}개</b>를 반드시 얻으려면 최소 몇 개를 꺼내야 할까요?`, `색마다 ${m - 1}개씩 나오는 가장 운 나쁜 경우를 생각하세요.`, `${k}색 × ${m - 1}개 = ${k * (m - 1)}개까지는 실패할 수 있고, 하나 더 → ${ans}개`);
  }
  let a, b, c, m;
  do { a = brInt(rng, 5, 12); b = brInt(rng, 3, 9); c = brInt(rng, 2, 6); m = brInt(rng, 3, 6); } while (c >= m || Math.max(a, b) < m);
  const ans = Math.min(a, m - 1) + Math.min(b, m - 1) + Math.min(c, m - 1) + 1;
  return brNumQ(diff, '비둘기집 원리', ans, '최소 개수를 구하세요.', `상자에 빨간 공 ${a}개, 파란 공 ${b}개, 노란 공 ${c}개가 있어요. 보지 않고 꺼낼 때, <b>같은 색 공 ${m}개</b>를 반드시 얻으려면 최소 몇 개를 꺼내야 할까요?`, `색마다 ${m - 1}개까지 나오는 경우를 세되, ${m - 1}개보다 적게 들어 있는 색은 전부 나온다고 보세요.`, `빨강 ${Math.min(a, m - 1)} + 파랑 ${Math.min(b, m - 1)} + 노랑 ${Math.min(c, m - 1)} = ${ans - 1}개까지는 실패 가능 → ${ans}개`);
}
/* 달팽이 우물 */
function brSnailQuestion(rng, diff) {
  for (let t = 0; t < 100; t++) {
    const up = brInt(rng, 3, 9), down = brInt(rng, 1, up - 1), h = diff === 'EASY' ? brInt(rng, 8, 20) : diff === 'MEDIUM' ? brInt(rng, 20, 45) : brInt(rng, 45, 100);
    if (h <= up) continue;
    const days = Math.ceil((h - up) / (up - down)) + 1;
    if (diff === 'HARD' && (h - up) % (up - down) === 0) continue; // 나누어떨어지지 않는 경우만
    return brNumQ(diff, '달팽이 우물', days, '며칠째인지 구하세요.', `깊이 ${h}m인 우물 바닥에서 달팽이가 낮에는 ${up}m 올라가고 밤에는 ${down}m 미끄러져요. 우물 밖으로 나오는 것은 며칠째 낮일까요?`, '마지막 날은 낮에 올라가자마자 나오므로 미끄러지지 않아요. 그 전까지만 하루에 (올라감 − 미끄러짐)씩 계산하세요.', `마지막 날 ${up}m를 빼면 ${h - up}m를 하루 ${up - down}m씩 → ${days - 1}일 걸려 도착 → ${days}일째 낮에 탈출`);
  }
  return null;
}
/* 대칭수(회문): 다음 대칭수까지 몇 km */
function brPalinQuestion(rng, diff) {
  const isPal = n => { const s = String(n); return s === [...s].reverse().join(''); };
  for (let t = 0; t < 200; t++) {
    const L = diff === 'EASY' ? 3 : diff === 'MEDIUM' ? 4 : 5;
    const half = [brInt(rng, 1, 9), ...Array.from({ length: Math.ceil(L / 2) - 1 }, () => (diff === 'HARD' && rng() < 0.6 ? 9 : brInt(rng, 0, 9)))];
    const start = Number(half.join('') + half.slice(0, Math.floor(L / 2)).reverse().join(''));
    if (!isPal(start)) continue;
    let n = start + 1; while (!isPal(n)) n++;
    const gap = n - start;
    if (diff === 'HARD' && gap < 100) continue;
    return brNumQ(diff, '대칭수', gap, '몇 km인지 구하세요.', `자동차 주행 거리계가 <b>${start.toLocaleString()}km</b>로, 앞에서 읽어도 뒤에서 읽어도 같은 수(대칭수)예요. 다음에 다시 대칭수가 되려면 최소 몇 km를 더 달려야 할까요?`, '가운데 자리를 하나 올려 보세요. 가운데가 9면 받아올림이 생겨요.', `다음 대칭수는 ${n.toLocaleString()} → ${n.toLocaleString()} − ${start.toLocaleString()} = ${gap}km`);
  }
  return null;
}

/* =========================================================================
   2026-12-16부터 추가된 스타일 5가지
========================================================================= */
/* 거꾸로 계산: 어떤 수에 ×a, +b, ÷c … 한 결과로 처음 수 찾기 */
function brReverseQuestion(rng, diff) {
  for (let t = 0; t < 200; t++) {
    const x = brInt(rng, 2, diff === 'HARD' ? 40 : 20), n = diff === 'EASY' ? 2 : diff === 'MEDIUM' ? 3 : 4;
    const steps = [];
    let v = x, guard = 0;
    while (steps.length < n && guard++ < 50) {
      const op = brPick(rng, ['+', '−', '×', '÷']);
      if (op === '+') { const k = brInt(rng, 2, 15); v += k; steps.push([k, op]); }
      else if (op === '−') { if (v < 4) continue; const k = brInt(rng, 2, Math.min(15, v - 1)); v -= k; steps.push([k, op]); }
      else if (op === '×') { const k = brInt(rng, 2, diff === 'HARD' ? 5 : 4); v *= k; steps.push([k, op]); }
      else { const ds = [2, 3, 4, 5, 6].filter(k => v % k === 0 && v / k > 1); if (!ds.length) continue; const k = brPick(rng, ds); v /= k; steps.push([k, op]); }
    }
    if (steps.length < n || v > 999 || new Set(steps.map(s => s[1])).size < 2) continue;
    const mid = ([k, op]) => (op === '÷' ? `${brNumRo(k)} 나누고` : `${brNumJ(k, '을를')} ${op === '+' ? '더하고' : op === '−' ? '빼고' : '곱하고'}`);
    const last = ([k, op]) => (op === '÷' ? `${brNumRo(k)} 나누었더니` : `${brNumJ(k, '을를')} ${op === '+' ? '더했더니' : op === '−' ? '뺐더니' : '곱했더니'}`);
    const text = steps.slice(0, -1).map(mid).concat(last(steps[steps.length - 1])).join(', ');
    const back = steps.slice().reverse().map(([k, op]) => `${op === '+' ? '−' : op === '−' ? '+' : op === '×' ? '÷' : '×'} ${k}`).join(' → ');
    return brNumQ(diff, '거꾸로 계산', x, '처음 수를 구하세요.', `어떤 수에 ${text} <b>${brNumJ(v, '이가')}</b> 됐어요. 어떤 수는?`,
      '마지막 결과에서 거꾸로, 반대 계산을 차례로 해 보세요.', `${v}에서 거꾸로 ${back} = ${x}`);
  }
  return null;
}
/* 다리 수: 두 종류 동물(또는 탈것)의 수와 다리(바퀴) 수로 하나 구하기 */
function brLegsQuestion(rng, diff) {
  const kinds = [['닭', 2, '오리', 2], ['닭', 2, '돼지', 4], ['오리', 2, '강아지', 4], ['자전거', 2, '세발자전거', 3], ['세발자전거', 3, '자동차', 4], ['거미', 8, '개미', 6], ['문어', 8, '오징어', 10]];
  for (let t = 0; t < 200; t++) {
    const [a, la, b, lb] = brPick(rng, diff === 'EASY' ? kinds.slice(1, 3) : diff === 'MEDIUM' ? kinds.slice(1, 5) : kinds.slice(3));
    if (la === lb) continue;
    const na = brInt(rng, 2, diff === 'HARD' ? 25 : 12), nb = brInt(rng, 2, diff === 'HARD' ? 25 : 12);
    const unit = a.includes('자전거') || a.includes('자동차') ? '바퀴' : '다리';
    const cnt = a.includes('자전거') || a.includes('자동차') ? '대' : '마리';
    const ask = rng() < 0.5;
    return brNumQ(diff, `${unit} 세기`, ask ? nb : na, '개수를 구하세요.',
      `${a}(${unit} ${la}개)${brJ(a, '과와').slice(a.length)} ${b}(${unit} ${lb}개)${brJ(b, '이가').slice(b.length)} 모두 <b>${na + nb}${cnt}</b>, ${unit}는 모두 <b>${na * la + nb * lb}개</b>예요. ${ask ? b : a}${brJ(ask ? b : a, '은는').slice((ask ? b : a).length)} 몇 ${cnt}?`,
      `모두 ${a}${brHasBatchim(a) ? '이라고' : '라고'} 생각하고, 모자라거나 남는 ${unit} 수를 보세요.`,
      `모두 ${a}${brHasBatchim(a) ? '이면' : '면'} ${unit} ${(na + nb) * la}개 → 차이 ${Math.abs(na * la + nb * lb - (na + nb) * la)}개 ÷ ${Math.abs(lb - la)} = ${b} ${nb}${cnt}, ${a} ${na}${cnt}`);
  }
  return null;
}
/* 일의 양: 따로 하면 a일·b일(·c일) → 같이 하면 며칠 */
function brWorkQuestion(rng, diff) {
  const pairs = diff === 'EASY' ? [[3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [6, 3]]
    : diff === 'MEDIUM' ? [[10, 15], [12, 6], [20, 30], [6, 12, 12], [12, 24, 8], [15, 10, 30]]
    : [[10, 15, 30], [12, 18, 36], [20, 30, 60], [24, 12, 8], [30, 20, 60], [18, 9, 6]];
  const ns = brPick(rng, pairs), names = ['지우', '현우', '서아'].slice(0, ns.length);
  const sum = ns.reduce((acc, n) => acc + 1 / n, 0), ans = Math.round(1 / sum * 1000) / 1000;
  if (Math.abs(1 / sum - Math.round(1 / sum)) > 1e-9) return null;
  return brNumQ(diff, '일의 양', Math.round(1 / sum), '며칠인지 구하세요.',
    `어떤 일을 혼자 하면 ${names.map((nm, i) => `${nm}는 ${ns[i]}일`).join(', ')}이 걸려요. ${names.length === 2 ? '둘이' : '셋이'} 함께 하면 며칠 걸릴까요?`,
    '하루에 전체 일의 몇 분의 1씩 하는지 더해 보세요.',
    `하루에 ${ns.map(n => `1/${n}`).join(' + ')} = 1/${Math.round(1 / sum)} → ${Math.round(1 / sum)}일`);
}
/* 왕복 평균 속력 (단순 평균이 함정) */
function brAvgSpeedQuestion(rng, diff) {
  const opts = diff === 'EASY' ? [[30, 60], [20, 30], [40, 60]] : diff === 'MEDIUM' ? [[60, 40], [30, 70], [12, 6], [15, 10]] : [[60, 90], [30, 45], [20, 80], [35, 140]];
  const [v1, v2] = brPick(rng, opts), avg = 2 * v1 * v2 / (v1 + v2);
  if (!Number.isInteger(avg)) return null;
  return brNumQ(diff, '평균 속력', avg, '속력을 구하세요.',
    `같은 길을 갈 때는 시속 ${v1}km, 올 때는 시속 ${v2}km로 왔어요. 왕복 전체의 평균 속력은 시속 몇 km?`,
    `(${v1} + ${v2}) ÷ 2가 아니에요! 거리를 쉬운 수로 정해 걸린 시간을 구해 보세요.`,
    `거리를 ${v1 * v2 / brGcd(v1, v2)}km라 하면 갈 때 ${v2 / brGcd(v1, v2)}시간, 올 때 ${v1 / brGcd(v1, v2)}시간 → ${2 * v1 * v2 / brGcd(v1, v2)}km ÷ ${(v1 + v2) / brGcd(v1, v2)}시간 = ${avg}`);
}
const brGcd = (a, b) => (b ? brGcd(b, a % b) : a);
/* 며칠 뒤 날짜 */
function brDateAddQuestion(rng, diff) {
  let y = 2027, m, d, add, dt;
  for (let t = 0; t < 100; t++) {
    add = diff === 'EASY' ? brInt(rng, 10, 40) : diff === 'MEDIUM' ? brInt(rng, 41, 100) : brInt(rng, 101, 300);
    m = brInt(rng, 1, diff === 'HARD' ? 3 : 12); d = brInt(rng, 1, 28);
    dt = new Date(y, m - 1, d + add);
    if (dt.getFullYear() === y) break;
  }
  if (dt.getFullYear() !== y) return null;
  const M = dt.getMonth() + 1, D = dt.getDate();
  return {
    diff, type: '날짜 계산', numeric: false, answers: [`${M}월${D}일`, `${M}/${D}`, `${M}.${D}`], display: `${M}월 ${D}일`, inputMode: 'text',
    prompt: '날짜를 구하세요. (예: 3월 5일)',
    stem: `<div class="br-text">2027년 <b>${m}월 ${d}일</b>부터 <b>${add}일 뒤</b>는 몇 월 며칠일까요? (2027년 2월은 28일까지)</div>`,
    hint: '달마다 날 수(31·30·28일)를 하나씩 빼 나가 보세요.',
    ex: `${m}월 ${d}일 + ${add}일 = ${M}월 ${D}일`
  };
}

/* ---------- 수열 2판 (2026-12-16부터): 규칙 20가지, 빈칸이 가운데에 오는 문제도 ---------- */
const BR_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71];
const brDigitSum = n => String(n).split('').reduce((a, c) => a + Number(c), 0);
const BR_SEQ2 = {
  // 쉬움
  down: rng => { const s = brInt(rng, 60, 120), d = brInt(rng, 3, 9); return { t: [...Array(7).keys()].map(i => s - d * i), rule: '이웃한 수의 차이를 보세요.', ex: `${d}씩 작아져요.` }; },
  geo: rng => { const s = brInt(rng, 1, 5), m = brPick(rng, [2, 3]); return { t: [...Array(7).keys()].map(i => s * m ** i), rule: '앞의 수와 비교해 몇 배인지 보세요.', ex: `앞의 수 × ${m}` }; },
  inc: rng => { const s = brInt(rng, 1, 20), d0 = brInt(rng, 1, 3); const t = [s]; for (let i = 0; i < 6; i++) t.push(t[i] + d0 + i); return { t, rule: '이웃한 수의 차이가 1씩 커져요.', ex: `차이 ${d0}, ${d0 + 1}, ${d0 + 2}, …` }; },
  repeat: rng => { const a = seededShuffle([...Array(9).keys()].map(x => x + 1), rng).slice(0, brPick(rng, [3, 4])); return { t: [...Array(9).keys()].map(i => a[i % a.length]), show: 8, rule: '같은 묶음이 되풀이돼요.', ex: `${a.join(', ')}가 되풀이돼요.` }; },
  // 보통
  cube: rng => { const n0 = brInt(rng, 1, 2), c = brPick(rng, [0, 1, -1, 2]); return { t: [...Array(6).keys()].map(i => (n0 + i) ** 3 + c), show: 5, rule: '1, 8, 27, 64, … (같은 수를 세 번 곱한 수)와 비교해 보세요.', ex: `${n0}³, ${n0 + 1}³, … ${c ? (c > 0 ? `에 ${brNumJ(c, '을를')} 더한 수` : `에서 ${brNumJ(-c, '을를')} 뺀 수`) : ''}` }; },
  addsub: rng => { const s = brInt(rng, 5, 20), a = brInt(rng, 4, 9), b = brInt(rng, 1, a - 1); const t = [s]; for (let i = 0; i < 7; i++) t.push(i % 2 ? t[i] - b : t[i] + a); return { t, show: 7, rule: '더하기와 빼기가 번갈아 나와요.', ex: `(+${a}, −${b}) 순서로 번갈아 반복돼요.` }; },
  mulinc: rng => { const s = brInt(rng, 1, 3); const t = [s]; for (let i = 0; i < 5; i++) t.push(t[i] * (i + 2)); return { t, show: 5, rule: '앞의 수에 곱하는 수가 하나씩 커져요.', ex: '× 2, × 3, × 4, × 5 …' }; },
  dbl: rng => { const s = brInt(rng, 1, 15), d = brPick(rng, [1, 2]); const t = [s]; for (let i = 0; i < 6; i++) t.push(t[i] + d * 2 ** i); return { t, rule: '이웃한 수의 차이를 적어 보세요. 차이에도 규칙이 있어요.', ex: `차이가 ${d}, ${2 * d}, ${4 * d}, …처럼 2배씩` }; },
  prime: rng => { const c = brPick(rng, [0, 1, -1, 3, 10]), k = brInt(rng, 0, 2); return { t: BR_PRIMES.slice(k, k + 7).map(p => p + c), rule: '2, 3, 5, 7, 11, … (1과 자기 자신으로만 나누어지는 수)와 비교해 보세요.', ex: c ? `소수에 ${c > 0 ? brNumJ(c, '을를') + ' 더한' : brNumJ(-c, '을를') + ' 뺀'} 수` : '소수가 차례로 나와요.' }; },
  digsum: rng => { const s = brInt(rng, 1, 30); const t = [s]; for (let i = 0; i < 6; i++) t.push(t[i] + brDigitSum(t[i])); return { t, rule: '앞의 수의 각 자리 숫자를 더해 보세요.', ex: '앞의 수 + (앞의 수의 각 자리 숫자의 합)' }; },
  pronic: rng => { const n0 = brInt(rng, 1, 3), c = brPick(rng, [0, 1, 2]); return { t: [...Array(7).keys()].map(i => (n0 + i) * (n0 + i + 1) + c), rule: '1×2, 2×3, 3×4, … 와 비교해 보세요.', ex: `n × (n + 1)${c ? ` + ${c}` : ''}` }; },
  // 어려움
  trib: rng => { const t = [brInt(rng, 0, 2), brInt(rng, 1, 3), brInt(rng, 1, 4)]; for (let i = 3; i < 9; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3]); return { t, show: 7, rule: '앞의 수 몇 개를 더해 보세요.', ex: '바로 앞의 세 수를 더하면 다음 수' }; },
  inter: rng => { const a = brInt(rng, 1, 3), m = brPick(rng, [2, 3]), b = brInt(rng, 20, 40), d = brInt(rng, 2, 5); const t = []; for (let i = 0; i < 5; i++) { t.push(a * m ** i); t.push(b - d * i); } return { t, show: 7, rule: '홀수 번째와 짝수 번째가 서로 다른 규칙이에요.', ex: `홀수 번째는 × ${m}, 짝수 번째는 − ${d}` }; },
  fibdiff: rng => { const s = brInt(rng, 1, 10); const d = [1, 1]; for (let i = 2; i < 8; i++) d.push(d[i - 1] + d[i - 2]); const t = [s]; for (let i = 0; i < 7; i++) t.push(t[i] + d[i]); return { t, show: 7, rule: '이웃한 수의 차이를 적어 보세요.', ex: '차이가 1, 1, 2, 3, 5, 8, … (앞의 두 차이를 더함)' }; },
  primediff: rng => { const s = brInt(rng, 1, 10); const t = [s]; for (let i = 0; i < 7; i++) t.push(t[i] + BR_PRIMES[i]); return { t, show: 7, rule: '이웃한 수의 차이를 적어 보세요.', ex: '차이가 2, 3, 5, 7, 11, … (소수)' }; },
  pow2n: rng => { const c = brPick(rng, [1, 2, 3]); return { t: [...Array(8).keys()].map(i => 2 ** (i + 1) - c * (i + 1)), show: 6, rule: '2, 4, 8, 16, … 과 비교해 보세요.', ex: `2ⁿ − ${c}n` }; },
  divinc: rng => { const k = brPick(rng, [1, 2, 3]); const t = [k * 720]; for (let i = 0; i < 5; i++) t.push(t[i] / (i + 2)); return t.every(Number.isInteger) ? { t, show: 5, rule: '앞의 수를 몇으로 나누었는지 보세요.', ex: '÷ 2, ÷ 3, ÷ 4, ÷ 5, …' } : null; },
  prod2: rng => { const t = [brInt(rng, 1, 2), brPick(rng, [2, 3])]; for (let i = 2; i < 6; i++) t.push(t[i - 1] * t[i - 2]); return { t, show: 5, rule: '바로 앞의 두 수로 다음 수를 만들어요. 더하기가 아니에요.', ex: '앞의 두 수를 곱하면 다음 수' }; },
  sqdiff: rng => { const s = brInt(rng, 1, 5); const t = [s]; for (let i = 0; i < 6; i++) t.push(t[i] + (i + 1) ** 2); return { t, rule: '이웃한 수의 차이를 적어 보세요.', ex: '차이가 1, 4, 9, 16, … (제곱수)' }; },
  mulpm: rng => { const s = brInt(rng, 1, 4), m = brPick(rng, [2, 3]), c = brPick(rng, [1, 2, -1]); const t = [s]; for (let i = 0; i < 6; i++) t.push(t[i] * m + c * (i % 2 ? -1 : 1)); return { t, show: 6, rule: '앞의 수에 같은 수를 곱한 뒤, 더하기와 빼기를 번갈아 해요.', ex: `× ${m} 한 뒤 ${brNumJ(Math.abs(c), '을를')} 더하기·빼기 번갈아` }; }
};
const BR_SEQ2_FAM = {
  EASY: ['down', 'geo', 'inc', 'repeat', 'cube', 'addsub'],
  MEDIUM: ['cube', 'addsub', 'mulinc', 'dbl', 'prime', 'digsum', 'pronic', 'sqdiff'],
  HARD: ['trib', 'inter', 'fibdiff', 'primediff', 'pow2n', 'divinc', 'prod2', 'mulpm', 'digsum']
};
function brSeq2Question(rng, diff) {
  for (let t = 0; t < 200; t++) {
    const fam = brPick(rng, BR_SEQ2_FAM[diff] || BR_SEQ2_FAM.MEDIUM), R = BR_SEQ2[fam](rng);
    if (!R) continue;
    const show = R.show || 6, terms = R.t.slice(0, show + 1);
    if (terms.length < show + 1 || terms.some(v => !Number.isInteger(v) || v < 0 || v > 9999)) continue;
    // 보통·어려움은 30% 정도 가운데 빈칸
    const mid = diff !== 'EASY' && fam !== 'repeat' && rng() < 0.3;
    const qi = mid ? brInt(rng, 2, show - 2) : show;
    const shown = mid ? terms.slice(0, show) : terms.slice(0, show);
    const ans = terms[qi];
    const cells = shown.map((v, i) => (i === qi ? '<span class="br-q">?</span>' : v));
    if (!mid) cells.push('<span class="br-q">?</span>');
    if (new Set(shown).size < Math.min(shown.length, fam === 'repeat' ? 3 : shown.length - 1)) continue;
    return {
      diff, type: '수열', numeric: true, answers: [String(ans)], display: String(ans),
      prompt: mid ? '규칙을 찾아 가운데 ?에 들어갈 수를 쓰세요.' : '규칙을 찾아 ?에 들어갈 수를 쓰세요.',
      stem: brBig(cells.join(', ')), hint: R.rule, ex: `${R.ex} → 정답 ${ans}`, seqFam: fam
    };
  }
  return null;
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
  { key: 'age', w: 0.8, make: brAgeQuestion },
  // 2026-12-09부터 나오는 스타일 (이전 날짜의 문제는 그대로 유지)
  { key: 'time', w: 0.8, make: brTimeCalcQuestion, since: '2026-12-09' },
  { key: 'mclock', w: 0.8, make: brMirrorClockQuestion, since: '2026-12-09' },
  { key: 'meet', w: 0.9, make: brMeetQuestion, since: '2026-12-09' },
  { key: 'roman', w: 0.7, make: brRomanQuestion, since: '2026-12-09' },
  { key: 'guess', w: 1, make: brNumberGuessQuestion, since: '2026-12-09' },
  { key: 'calendar', w: 0.9, make: brCalendarQuestion, since: '2026-12-09' },
  { key: 'paths', w: 1, make: brPathsQuestion, since: '2026-12-09' },
  { key: 'multiples', w: 0.8, make: brMultiplesQuestion, since: '2026-12-09' },
  { key: 'lastdigit', w: 0.9, make: brLastDigitQuestion, since: '2026-12-09' },
  { key: 'games', w: 0.7, make: brMatchCountQuestion, since: '2026-12-09' },
  { key: 'stairs', w: 0.8, make: brStairsQuestion, since: '2026-12-09' },
  { key: 'rank', w: 1, make: brRankQuestion, since: '2026-12-09' },
  { key: 'rps', w: 0.9, make: brRpsQuestion, since: '2026-12-09' },
  { key: 'trees', w: 0.8, make: brTreesQuestion, since: '2026-12-09' },
  { key: 'average', w: 0.7, make: brAverageQuestion, since: '2026-12-09' },
  { key: 'ratio', w: 0.8, make: brRatioQuestion, since: '2026-12-09' },
  { key: 'interval', w: 0.8, make: brIntervalQuestion, since: '2026-12-09' },
  { key: 'polygon', w: 0.8, make: brPolygonQuestion, since: '2026-12-09' },
  { key: 'binary', w: 0.8, make: brBinaryQuestion, since: '2026-12-09' },
  { key: 'caesar', w: 0.9, make: brCaesarQuestion, since: '2026-12-09' },
  { key: 'water', w: 0.8, make: brWaterQuestion, since: '2026-12-10' },
  { key: 'digitcount', w: 0.8, make: brDigitCountQuestion, since: '2026-12-10' },
  { key: 'pages', w: 0.8, make: brPagesQuestion, since: '2026-12-10' },
  { key: 'paint', w: 0.9, make: brPaintCubeQuestion, since: '2026-12-10' },
  { key: 'weigh', w: 0.6, make: brWeighQuestion, since: '2026-12-10' },
  { key: 'pigeon', w: 0.9, make: brPigeonQuestion, since: '2026-12-10' },
  { key: 'snail', w: 0.8, make: brSnailQuestion, since: '2026-12-10' },
  { key: 'palin', w: 0.8, make: brPalinQuestion, since: '2026-12-10' },
  { key: 'reverse', w: 0.9, make: brReverseQuestion, since: '2026-12-16' },
  { key: 'legs', w: 0.8, make: brLegsQuestion, since: '2026-12-16' },
  { key: 'work', w: 0.7, make: brWorkQuestion, since: '2026-12-16' },
  { key: 'avgspeed', w: 0.6, make: brAvgSpeedQuestion, since: '2026-12-16' },
  { key: 'dateadd', w: 0.7, make: brDateAddQuestion, since: '2026-12-16' },
  { key: 'seq2', w: 1.4, make: brSeq2Question, since: '2026-12-16' }
];
const BR_SLOT_DIFF = ['EASY', 'EASY', 'MEDIUM', 'MEDIUM', 'HARD'];
// 가중치를 두고 서로 다른 스타일 5개를 뽑음 → 칸(난이도)은 뽑힌 순서대로 (난수를 쓰는 순서를 바꾸면 지난 회차가 바뀜)
// 2026-12-24부터: 답의 가짓수가 적어 같은 문제가 자주 되풀이되던 스타일은 덜 나오게 (실측: 1년에 같은 문제 14.5%)
const BR_W4_FROM = '2026-12-24';
const BR_W4 = { paths: 0.35, grid: 0.35, stairs: 0.35, avgspeed: 0.3, weigh: 0.3, paint: 0.4, pigeon: 0.4 };
function brainyStylePicks(rng, today) {
  const pool = BR_STYLES.filter(st => (st.key !== 'bank' || BRAINY_BANK.length) && (!st.since || st.since <= today));
  const wOf = st => (today >= BR_W4_FROM && BR_W4[st.key] != null ? BR_W4[st.key] : st.w);
  const picked = [];
  while (picked.length < BR_SLOT_DIFF.length) {
    const left = pool.filter(st => !picked.includes(st));
    let r = rng() * left.reduce((a, st) => a + wOf(st), 0);
    let st = left[left.length - 1];
    for (const x of left) { r -= wOf(x); if (r < 0) { st = x; break; } }
    picked.push(st);
  }
  return picked;
}
function generateBrainy(rng) {
  const picked = brainyStylePicks(rng, getActiveMeta().dateKey);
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
  if (saved) showToast('이어서 풀어요'); else saveBrainyProgress();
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
  document.getElementById('br-diff-badge').textContent = diffLabel(q.diff);
  document.getElementById('br-type').textContent = q.type;
  document.getElementById('br-prompt').textContent = q.prompt;
  document.getElementById('br-dots').innerHTML = s.questions.map((_, i) => {
    const r = s.results[i];
    if (r) return `<span class="w-3 h-3 rounded-full ${r === 'first' ? 'bg-emerald-500' : r === 'retry' ? 'bg-amber-400' : 'bg-rose-400'}"></span>`;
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
    ms: Date.now() - brState.startTime,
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
    shareText: `💡 퍼즐 도장깨기 번뜩 사고력 ${meta.episodeStr}\n${res.emoji} (${res.score}/${res.total} · ${fmtClock(res.timeSec)})\n🏆 ${res.grade}\n\n마지막 문제, 너는 한 번에 풀 수 있을까? 🤔${SHARE_TAIL}`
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
    if (keep) { const img = new Image(); img.onload = () => cv.getContext('2d').drawImage(img, 0, 0); img.src = keep; }
  };
  brPad.fit = fit;
  if (brPad.ready) { fit(); return; }
  brPad.ready = true;
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(cv);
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
  // 계산기를 펼치면 메모장 높이는 그대로 두고 화면만 스크롤되게
  const cv = document.getElementById('br-pad'), scr = document.getElementById('screen-brainy');
  if (open) { cv.style.height = `${cv.getBoundingClientRect().height}px`; scr.classList.add('calc-open'); }
  else { cv.style.height = ''; scr.classList.remove('calc-open'); scr.scrollTop = 0; }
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
