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
        page = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(_ROOT.joinpath('index.html').as_uri()); await page.wait_for_timeout(900)
        E=page.evaluate
        st = await E("""(() => { const o = {}; for (const k of NONO_ORDER) { let mx = 0, sum = 0, bad = 0; for (let i = 0; i < 40; i++) { const t0 = performance.now(); const P = generateNonogram('x' + i, k); const ms = performance.now() - t0; mx = Math.max(mx, ms); sum += ms;
            // 검산: 단서와 그림 일치, 줄 논리로 유일
            const rows = P.grid.map(nonoClues); if (JSON.stringify(rows) !== JSON.stringify(P.rows)) bad++;
            const g = nonoSolve(P.rows, P.cols); if (!g) bad++; }
          o[k] = { max: Math.round(mx), avg: Math.round(sum / 40), bad }; } return o; })()""")
        check('노노그램 생성(3크기×40판, 유일해·검산)', all(v['bad'] == 0 for v in st.values()) and st['l']['max'] < 1500, st)
        await E("appState.seenHelp = Object.fromEntries(GAME_KEYS.map(k => [k, true]))")
        check('허브에 보너스 노노그램 카드', '노노그램' in await E("document.getElementById('cards-bonus').textContent"))
        await E("openNonogram('s')"); await page.wait_for_timeout(400)
        check('처음엔 튜토리얼', await E("!document.getElementById('tutor').classList.contains('hidden')"))
        await E("tutorEnd()"); await page.wait_for_timeout(300)
        st = await E("({vis: !document.getElementById('screen-nono').classList.contains('hidden'), cells: document.querySelectorAll('.nono-cell').length, rc: document.querySelectorAll('.nono-rclue').length})")
        check('5×5 화면(칸 25·줄 단서 5)', st == {'vis': True, 'cells': 25, 'rc': 5}, st)
        await page.screenshot(path=str(_SHOTS / f'shot_nono_s.png'))
        # 틀린 칸 칠하기 → 실수
        wrong = await E("(() => { const g = nonoState.P.grid; for (let r=0;r<5;r++) for (let c=0;c<5;c++) if (!g[r][c]) return [r,c]; })()")
        box = await page.locator(f'.nono-cell[data-r="{wrong[0]}"][data-c="{wrong[1]}"]').bounding_box()
        await page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
        check('틀린 칸 칠하면 실수+표시', await E("nonoState.mistakes === 1 && nonoState.cells[%d][%d] === 3" % (wrong[0], wrong[1])))
        # 끌어서 첫 줄 칠하기 (정답 칸만 있는 줄을 찾아)
        row = await E("(() => { const g = nonoState.P.grid; for (let r=0;r<5;r++) { let s=-1; for (let c=0;c<5;c++) { if (g[r][c] && s<0) s=c; } let e=s; while (e+1<5 && g[r][e+1]) e++; if (s>=0 && e>s) return [r,s,e]; } return null; })()")
        if row:
            a = await page.locator(f'.nono-cell[data-r="{row[0]}"][data-c="{row[1]}"]').bounding_box(); z = await page.locator(f'.nono-cell[data-r="{row[0]}"][data-c="{row[2]}"]').bounding_box()
            await page.mouse.move(a['x']+5, a['y']+5); await page.mouse.down(); await page.mouse.move(z['x']+5, z['y']+5, steps=6); await page.mouse.up()
            check('끌어서 여러 칸 칠하기', await E("(() => { for (let c=%d;c<=%d;c++) if (nonoState.cells[%d][c] !== 1) return false; return true; })()" % (row[1], row[2], row[0])))
        await E("nonoState.P.grid.forEach((row, r) => row.forEach((v, c) => { if (v && nonoState.cells[r][c] !== 1) nonoApply(r, c, 'fill'); })); checkNonoDone()")
        await page.wait_for_timeout(1200)
        st = await E("({rec: appState.nonogram && appState.nonogram[REAL_TODAY_KEY] && appState.nonogram[REAL_TODAY_KEY].s, rank: (appState.rank && appState.rank.mine[REAL_TODAY_KEY] || {})['nono:s'], t: document.getElementById('res-rank').textContent, day: countDone(getDayData(REAL_TODAY_KEY))})")
        check('완성 → 기록(실수 있으면 랭킹 제외), 13종과 별개', st['rec'] and st['rec']['mistakes'] == 1 and not st['rank'] and '실수' in st['t'] and st['day'] == 0, st)
        await page.screenshot(path=str(_SHOTS / f'shot_nono_done.png'))
        # 10×10 실수 없이
        await E("document.getElementById('modal-result').classList.add('hidden'); switchNonoSize('l')")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(_SHOTS / f'shot_nono_l.png'))
        w = await E("document.getElementById('nono-board').getBoundingClientRect().width")
        check('10×10 판이 화면 안에', w <= 390, w)
        await E("nonoState.P.grid.forEach((row, r) => row.forEach((v, c) => { if (v) nonoApply(r, c, 'fill'); })); checkNonoDone()")
        await page.wait_for_timeout(1000)
        check('10×10 무실수 → 랭킹 등록', await E("Boolean(appState.rank.mine[REAL_TODAY_KEY]['nono:l'])"))
        await E("document.getElementById('modal-result').classList.add('hidden'); goHub(); openRanking('nono:l')")
        st = await E("({lv: document.getElementById('rank-levels').innerText, me: Boolean(document.querySelector('#rank-list .from-indigo-500'))})")
        check('랭킹 창 노노그램 크기 탭', '10×10' in st['lv'] and st['me'], st)
        await E("closeRanking(); switchHubTab('practice'); startPracticeNono()")
        await page.wait_for_timeout(300)
        check('노노그램 연습', await E("Boolean(practice) && !document.getElementById('screen-nono').classList.contains('hidden') && nonoState.n === 5"))
        await E("document.documentElement.classList.add('dark'); switchNonoSize('m')")
        await page.screenshot(path=str(_SHOTS / f'shot_nono_dark.png'))
        check('오류 없음', not errs, errs)
        await b.close()
    for n,ok,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  -> {d}'))
asyncio.run(main())
