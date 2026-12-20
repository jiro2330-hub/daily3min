"""지난 회차 불변 검사: 기준 기간(첫 회차 ~ SNAP_END) 모든 날짜의 문제를 만들어 지문 해시를 비교.
생성기·출제 규칙·문제은행을 고친 뒤 하나라도 달라지면 실패. (기준값 만들기: --update — 고치기 전에만!)"""
import asyncio, json, sys, pathlib, os
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
SNAP = ROOT / 'tools' / 'tests' / 'episode_snapshot.json'
SNAP_END = '2026-12-23'
CH = os.environ.get('D3_CHROME') or None
JS = r"""(end) => {
  const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };
  const J = o => JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : v);
  const out = {};
  for (let i = 0; ; i++) {
    const dk = formatDateKey(new Date(2026, 11, 4 + i)); if (dk > end) break;
    activeDateKey = dk; const meta = getActiveMeta(); const r = {};
    r.trio = trioFor(dk).join(',');
    r.sudoku = h(J(SDK_ORDER.map(l => generateSudoku(meta.seedKey, l).puzzle)));
    r.pattern = h(J(patternQuestionsFor(meta)));
    r.brainy = h(J(generateBrainy(rngFor('brainy', meta.seedKey))));
    r.quiz = J(pickQuizSet(false)); r.quizRetry = J(pickQuizSet(true, pickQuizSet(false)));
    r.number = h(J(generateNumberPuzzle(meta.seedKey, dk)));
    ['rotate', 'fold', 'cube', 'blocks', 'mirror', 'view', 'pieces', 'rotate3d'].forEach(t => r[t] = h(J(spGenerate(t, meta))));
    if (weekendKey(dk)) r.weekend = h(J(spGenerate('weekend', meta)));
    ['s', 'm', 'l'].forEach(z => { r['nono_' + z] = h(J(generateNonogram(meta.seedKey, z))); r['maze_' + z] = h(J(generateMaze(meta.seedKey, z))); });
    out[dk] = r;
  }
  activeDateKey = REAL_TODAY_KEY;
  return out;
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH)
        pg = await (await b.new_context(timezone_id='Asia/Seoul')).new_page()
        await pg.goto(ROOT.joinpath('index.html').as_uri()); await pg.wait_for_timeout(600)
        cur = await pg.evaluate(JS, SNAP_END)
        await b.close()
    if '--update' in sys.argv:
        SNAP.write_text(json.dumps(cur, ensure_ascii=False), encoding='utf-8'); print('PASS 기준값 저장', len(cur), '일'); return 0
    old = json.loads(SNAP.read_text(encoding='utf-8')); bad = 0
    for dk, r in old.items():
        d = [k for k in r if cur.get(dk, {}).get(k) != r[k]]
        if d: bad += 1; print(f'FAIL {dk} 바뀐 게임: {d}')
    if not bad: print(f'PASS 지난 회차 {len(old)}일 문제 그대로')
    return 1 if bad else 0
sys.exit(asyncio.run(main()))
