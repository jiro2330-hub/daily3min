import asyncio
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
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        page = await ctx.new_page(); errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(_ROOT.joinpath('index.html').as_uri()); await page.wait_for_timeout(900)
        E=page.evaluate
        await E("appState.days['2026-12-01'] = { progress: {}, quiz: { won: true, score: 5, total: 5, timeSec: 30 } }; appState.xp = 777; rankStore().nickname = '백업왕'; saveState()")
        code = await E("'D3B1:' + b64e(JSON.stringify(appState))")
        await E("openSettings(); copyBackup()")
        await page.screenshot(path=str(_SHOTS / f'shot_settings2.png'))
        # 새 기기
        ctx2 = await b.new_context(viewport={'width': 390, 'height': 844}); p2 = await ctx2.new_page(); errs2=[]; p2.on('pageerror', lambda e: errs2.append(str(e)))
        await p2.goto(_ROOT.joinpath('index.html').as_uri()); await p2.wait_for_timeout(900)
        E2=p2.evaluate
        await E2("openSettings(); toggleRestore()")
        await p2.fill('#restore-input', 'garbage'); await E2("restoreBackup()")
        check('잘못된 코드는 거부', await E2("appState.xp !== 777"))
        await p2.fill('#restore-input', code); await E2("restoreBackup()")
        check('첫 번째 누름은 확인 요청', '한 번 더' in await E2("document.getElementById('restore-btn').textContent") and await E2("appState.xp !== 777"))
        await E2("restoreBackup()")
        st = await E2("({xp: appState.xp, nick: appState.rank.nickname, q: Boolean(appState.days['2026-12-01'].quiz), lv: document.getElementById('hub-level').textContent})")
        check('복원: 경험치·닉네임·기록', st['xp'] == 777 and st['nick'] == '백업왕' and st['q'] and 'Lv.' in st['lv'], st)
        await p2.reload(); await p2.wait_for_timeout(800)
        check('새로고침 후에도 유지', await E2("appState.xp") == 777)
        check('오류 없음', not errs and not errs2, errs + errs2)
        await b.close()
    for n,ok,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  -> {d}'))
asyncio.run(main())
