import asyncio, json, sys
from playwright.async_api import async_playwright
import os as _os, pathlib as _pl
_ROOT = _pl.Path(__file__).resolve().parents[2]
_SHOTS = _ROOT / 'tools' / 'tests' / '_shots'
_SHOTS.mkdir(exist_ok=True)
_CHROME = _os.environ.get('D3_CHROME') or None  # 비우면 playwright 기본 크로미움
VPS = [(375, 667), (390, 750), (390, 844), (430, 932)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        out = {}
        for (w, h) in VPS:
            page = await (await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)).new_page()
            await page.goto(_ROOT.joinpath('index.html').as_uri()); await page.wait_for_timeout(800)
            E = page.evaluate
            await E("appState.seenHelp = Object.fromEntries(GAME_KEYS.concat(['maze','memory','nonogram','weekend']).map(k => [k, true]))")
            res = {}
            async def meas(name, setup, sid):
                await E(setup); await page.wait_for_timeout(350)
                r = await E(f"(() => {{ const el = document.getElementById('{sid}'); const docOver = document.documentElement.scrollHeight - innerHeight; return [el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth, docOver]; }})()")
                res[name] = r
            await meas('pattern4', "goHub(); startPractice('pattern')", 'screen-pattern')
            await meas('pattern8', "patternState.step = 2; renderPatternUI()", 'screen-pattern')
            await meas('quiz2', "goHub(); startPractice('quiz')", 'screen-quiz')
            await meas('quiz4', "quizState.idx = 4; renderQuizUI()", 'screen-quiz')
            await meas('number', "goHub(); (()=>{ for (let i=0;i<20;i++){ startPractice('number'); if (numberState.puzzle.nums.length===5) break; goHub(); } })()", 'screen-number')
            await meas('sudoku', "goHub(); startPractice('sudoku')", 'screen-sudoku')
            await meas('sudokuVar', "switchSudokuLevel('var')", 'screen-sudoku')
            # 변형판 3종(킬러·대각선·짝수)을 각각 확인
            for vk in ['killer', 'diag', 'even']:
                await meas(f'sudoku_{vk}', f"(()=>{{ for (let i=0;i<40;i++){{ goHub(); startPractice('sudoku'); if (sudokuVariantFor(getActiveMeta().seedKey)==='{vk}') break; }} switchSudokuLevel('var'); }})()", 'screen-sudoku')
            await meas('brainy', "goHub(); startPractice('brainy')", 'screen-brainy')
            # 가장 긴 사고력 지문
            for t in ['rotate','fold','cube','blocks','view','mirror','pieces','rotate3d']:
                for step in range(5):
                    await meas(f'{t}{step}', f"goHub(); startPractice('{t}'); mcState.step = {step}; renderMcUI()", 'screen-mc')
            await meas('weekend', "goHub(); startPracticeWeekend()", 'screen-mc')
            for k in ['s','m','l']:
                await meas(f'nono_{k}', f"goHub(); startPracticeNono(); switchNonoSize('{k}')", 'screen-nono')
                await meas(f'maze_{k}', f"goHub(); startPracticeMaze(); switchMazeSize('{k}')", 'screen-maze')
            await meas('mem', "goHub(); startPracticeMemory(); memState.round = 11; startMemRound()", 'screen-mem')
            # 오늘의 끝 창(내용이 가장 많은 상태)
            await E("goHub()")
            await meas('dayend', "(()=>{ if (typeof openDayEndPreview==='function') openDayEndPreview(); })()", 'modal-dayend')
            await E("(()=>{ const m=document.getElementById('modal-dayend'); if (m) m.classList.add('hidden'); })()")
            out[f'{w}x{h}'] = {k: v for k, v in res.items() if v[0] > 0 or v[1] > 0 or v[2] > 0}
            await page.close()
        print(json.dumps(out, ensure_ascii=False, separators=(",",":")))
        await b.close()
asyncio.run(main())
