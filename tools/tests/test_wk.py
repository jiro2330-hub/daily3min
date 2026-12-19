import asyncio, json
from playwright.async_api import async_playwright
import os as _os, pathlib as _pl
_ROOT = _pl.Path(__file__).resolve().parents[2]
_SHOTS = _ROOT / 'tools' / 'tests' / '_shots'
_SHOTS.mkdir(exist_ok=True)
_CHROME = _os.environ.get('D3_CHROME') or None  # 비우면 playwright 기본 크로미움
res=[]
def check(n,c,d=''): res.append((n,bool(c),d))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        page = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(_ROOT.joinpath('index.html').as_uri()); await page.wait_for_timeout(900)
        E=page.evaluate
        await E("appState.seenHelp = Object.fromEntries(GAME_KEYS.map(k => [k, true])); rankStore().nickname = '주말러'")
        check('평일엔 주말 카드 없음', await E("todayKey = () => '2026-12-09'; REAL_TODAY_KEY = '2026-12-09'; activeDateKey = REAL_TODAY_KEY; renderHub(); document.getElementById('hub-weekend').classList.contains('hidden')"))
        check('weekendKey 토·일 → 토요일', await E("[weekendKey('2026-12-12'), weekendKey('2026-12-13'), weekendKey('2026-12-14'), lastWeekendKey('2026-12-16')].join()") == '2026-12-12,2026-12-12,,2026-12-12')
        await E("todayKey = () => '2026-12-12'; REAL_TODAY_KEY = '2026-12-12'; activeDateKey = REAL_TODAY_KEY; renderHub()")
        check('토요일 허브에 주말 카드', '주말 공간 마스터' in await E("document.getElementById('hub-weekend').innerText"))
        await page.screenshot(path=str(_SHOTS / f'shot_wk_hub.png'))
        satQ = await E("(() => { const t0 = performance.now(); const q = spGenerate('weekend', getActiveMeta()); return [q.length, q.map(x => x.diff).join(), Math.round(performance.now()-t0), q.map(x=>x.stem.replace(/spc\d+/g,'').length).join()]; })()")
        sunQ = await E("(() => { REAL_TODAY_KEY = '2026-12-13'; activeDateKey = REAL_TODAY_KEY; const q = spGenerate('weekend', getActiveMeta()); REAL_TODAY_KEY = '2026-12-12'; activeDateKey = REAL_TODAY_KEY; return q.map(x=>x.stem.replace(/spc\d+/g,'').length).join(); })()")
        check('8문제·모두 EXPERT·토일 같은 문제', satQ[0] == 8 and set(satQ[1].split(',')) == {'EXPERT'} and satQ[3] == sunQ, satQ[:3])
        await E("startWeekend()")
        await page.wait_for_timeout(500)
        await page.screenshot(path=str(_SHOTS / f'shot_wk_play.png'))
        for i in range(8):
            await E("selectMcChoice(mcState.questions[mcState.step].answerIndex)"); await page.wait_for_timeout(800)
        await page.wait_for_timeout(1500)
        st = await E("({w: appState.weekend && appState.weekend['2026-12-12'] && appState.weekend['2026-12-12'].score, rk: appState.rank.mine['2026-12-12'] && appState.rank.mine['2026-12-12'].weekend, badge: appState.badges.includes('weekend_master'), t: document.getElementById('res-rank').textContent, day: appState.days['2026-12-12'] && appState.days['2026-12-12'].weekend})")
        check('8/8 → 주말 기록·랭킹·배지, 일일 13종 기록과 분리', st['w'] == 8 and st['rk'] and st['badge'] and '내 기록이 저장됐어요' in st['t'] and not st['day'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_wk_result.png'))
        await E("document.getElementById('modal-result').classList.add('hidden'); goHub(); startWeekend()")
        check('다시 누르면 다시 보기(재도전 불가)', await E("mcState.review === true && mcState.questions.length === 8"))
        await E("goHub(); openRanking('weekend')")
        st = await E("({me: Boolean(document.querySelector('#rank-list .from-indigo-500')), chip: document.getElementById('rank-games').innerText.includes('주말')})")
        check('랭킹 창 주말 탭', st['me'] and st['chip'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_wk_rank.png'))
        await E("closeRanking()")
        await E("startPracticeWeekend()")
        check('주말 연습 시작(8문제)', await E("mcState.questions.length === 8 && Boolean(practice)"))
        check('오류 없음', not errs, errs)
        await b.close()
    for n,ok,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  -> {d}'))
asyncio.run(main())
