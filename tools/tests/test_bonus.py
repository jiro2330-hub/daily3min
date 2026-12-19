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
        # 번뜩 사고력 새 문제 41개
        st = await E("(() => { const items = D3_BRAINY.filter(q => q.since === '2026-12-16'); const bad = items.filter(q => !brIsCorrect({ ...q, answers: q.a, numeric: /^[0-9.]+$/.test(q.a[0]) }, q.a[0])).map(q => q.id); const ids = new Set(D3_BRAINY.map(q => q.id)); return { n: items.length, bad, uniq: ids.size === D3_BRAINY.length }; })()")
        check('번뜩 사고력 직접 쓴 문제 86개(12-16부터)', st['n'] == 86 and st['uniq'] and not st['bad'], st)
        await E("appState.seenHelp = Object.fromEntries(GAME_KEYS.concat(['maze','memory','nonogram']).map(k => [k, true]))")
        st = await E("document.getElementById('cards-bonus').textContent")
        check('보너스 퍼즐 3종 카드', '미로' in st and '기억력' in st and '노노그램' in st, st[:100])
        await page.screenshot(path=str(_SHOTS / f'shot_bonus_hub.png'), full_page=True)
        # 미로: 생성 검사
        st = await E("(() => { const o = {}; for (const k of MAZE_ORDER) { let mx = 0, minLen = 1e9; for (let i = 0; i < 30; i++) { const t0 = performance.now(); const M = generateMaze('z'+i, k); mx = Math.max(mx, performance.now()-t0); const L = mazeSolutionLength(M); minLen = Math.min(minLen, L); if (L < 0) return 'unreachable'; } o[k] = { max: Math.round(mx), minLen }; } return o; })()")
        check('미로 생성(모두 출구 도달 가능)', isinstance(st, dict), st)
        await E("openMaze('s')"); await page.wait_for_timeout(300)
        check('미로 화면', await E("!document.getElementById('screen-maze').classList.contains('hidden') && mazeState.M.n === 9"))
        # 최단 경로를 따라 방향 버튼으로 이동
        await E("""(() => { const M = mazeState.M, n = M.n, prev = {}, q = [[0,0]], seen = {'0,0':1};
          while (q.length) { const [x,y] = q.shift(); for (const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) if (mazeOpen(M,x,y,a,b) && !seen[a+','+b]) { seen[a+','+b]=1; prev[a+','+b]=[x,y]; q.push([a,b]); } }
          let cur = [n-1,n-1], path = [cur]; while (cur[0]||cur[1]) { cur = prev[cur.join()]; path.unshift(cur); }
          window.__mp = path; })()""")
        await page.screenshot(path=str(_SHOTS / f'shot_maze.png'))
        # 드래그 한 번(첫 직선 구간)
        cv = await page.locator('#maze-canvas').bounding_box()
        await E("for (let i = 1; i < __mp.length; i++) mazeMoveDir(__mp[i][0]-__mp[i-1][0], __mp[i][1]-__mp[i-1][1])")
        await page.wait_for_timeout(1000)
        st = await E("({fin: mazeState.finished, rec: appState.maze && appState.maze[REAL_TODAY_KEY] && appState.maze[REAL_TODAY_KEY].s, rank: (appState.rank && appState.rank.mine[REAL_TODAY_KEY] || {})['maze:s'], t: document.getElementById('res-rank').textContent})")
        check('미로 탈출 → 기록·랭킹', st['fin'] and st['rec'] and st['rank'] and '내 기록이 저장됐어요' in st['t'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_maze_done.png'))
        await E("document.getElementById('modal-result').classList.add('hidden'); switchMazeSize('l')")
        await page.wait_for_timeout(200)
        w = await E("document.getElementById('maze-canvas').getBoundingClientRect().width")
        check('17×17 미로가 화면 안에', w <= 390, w)
        # 손가락 끌기로 이동
        await E("goHub(); openMaze('m')"); await page.wait_for_timeout(200)
        before = await E("mazeState.path.length")
        geo = await E("(() => { const g = mazeGeom(), r = g.cv.getBoundingClientRect(); return [r.left, r.top, g.cell, g.pad]; })()")
        # 오른쪽 또는 아래로 열린 방향 찾기
        d = await E("mazeOpen(mazeState.M,0,0,1,0) ? [1,0] : [0,1]")
        x0 = geo[0]+geo[3]+geo[2]*0.5; y0 = geo[1]+geo[3]+geo[2]*0.5
        await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 + d[0]*geo[2], y0 + d[1]*geo[2], steps=4); await page.mouse.up()
        check('끌어서 이동', await E("mazeState.path.length") > before)
        await E("goHub()")
        # 기억력
        await E("openMemory()"); await page.wait_for_timeout(200)
        await E("startMemRound()"); await page.wait_for_timeout(200)
        await page.screenshot(path=str(_SHOTS / f'shot_mem_show.png'))
        await page.wait_for_timeout(2000)
        ok_rounds = 0
        for r in range(4):
            ph = await E("memState.phase")
            if ph != 'input': await page.wait_for_timeout(2500)
            await E("memState.cells.forEach(i => memTap(i))")
            await page.wait_for_timeout(900 + 2600)
        st = await E("[memState.round, memState.lives, memState.phase]")
        check('기억력 라운드 진행(4라운드 통과)', st[0] >= 4 and st[1] == 3, st)
        # 틀리기
        await page.wait_for_timeout(500)
        if await E("memState.phase") != 'input': await page.wait_for_timeout(3000)
        await E("(() => { const w = [...Array(memState.n*memState.n).keys()].find(i => !memState.cells.includes(i)); memTap(w); })()")
        await page.wait_for_timeout(200)
        await page.screenshot(path=str(_SHOTS / f'shot_mem_miss.png'))
        check('틀리면 목숨 -1', await E("memState.lives") == 2)
        await E("memState.lives = 1"); await page.wait_for_timeout(2600)
        if await E("memState.phase") != 'input': await page.wait_for_timeout(3000)
        await E("(() => { const w = [...Array(memState.n*memState.n).keys()].find(i => !memState.cells.includes(i)); memTap(w); })()")
        await page.wait_for_timeout(2500)
        st = await E("({r: appState.memory && appState.memory[REAL_TODAY_KEY], fin: memState.finished, title: document.getElementById('res-title').textContent})")
        check('목숨 다 쓰면 종료·오늘 기록', st['fin'] and st['r'] and st['r']['rounds'] >= 4 and '라운드' in st['title'], st)
        await E("document.getElementById('modal-result').classList.add('hidden'); goHub(); openMemory()")
        check('하루 한 번(다시 열면 기록만)', await E("memState.finished === true"))
        await E("goHub(); switchHubTab('practice'); startPracticeMemory()")
        check('기억력 연습 가능', await E("Boolean(practice) && memState.finished === false"))
        await E("goHub(); startPracticeMaze()")
        check('미로 연습 가능', await E("Boolean(practice) && mazeState.finished === false"))
        # 킬러 스도쿠 (연습)
        await E("goHub(); switchHubTab('today', true)")
        await E("startPractice('sudoku')")
        seed = await E("(() => { for (let i = 0; i < 80; i++) if (sudokuVariantFor('pk' + i) === 'killer') return 'pk' + i; })()")
        await E(f"(() => {{ const m = getActiveMeta; getActiveMeta = () => ({{...m(), seedKey: '{seed}'}}); initSudokuGame('var'); getActiveMeta = m; }})()")
        await page.wait_for_timeout(2600)
        st = await E("({v: sudokuState.level.variant, sums: document.querySelectorAll('.kc-sum').length, note: document.getElementById('sudoku-var-note').textContent})")
        check('킬러 스도쿠 표시(칸 묶음 합)', st['v'] == 'killer' and st['sums'] > 15 and '킬러' in st['note'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_killer.png'))
        await E("document.documentElement.classList.add('dark'); renderSudoku()")
        await page.screenshot(path=str(_SHOTS / f'shot_killer_dark.png'))
        await E("goHub(); openRanking('maze:s')")
        check('랭킹 창 미로 칩·크기 탭', '17×17' in await E("document.getElementById('rank-levels').innerText"))
        check('오류 없음', not errs, errs)
        await b.close()
    for n,ok,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  -> {d}'))
asyncio.run(main())
