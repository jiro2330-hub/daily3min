import asyncio, json, base64
from playwright.async_api import async_playwright
import os as _os, pathlib as _pl
_ROOT = _pl.Path(__file__).resolve().parents[2]
_SHOTS = _ROOT / 'tools' / 'tests' / '_shots'
_SHOTS.mkdir(exist_ok=True)
_CHROME = _os.environ.get('D3_CHROME') or None  # 비우면 playwright 기본 크로미움
res=[]
def check(n,c,d=''): res.append((n,bool(c),d))
URL=_ROOT.joinpath('index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        # ---- 1) 보내는 사람
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        page = await ctx.new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(URL); await page.wait_for_timeout(900)
        E=page.evaluate
        await E("appState.seenHelp = Object.fromEntries(GAME_KEYS.map(k => [k, true])); rankStore().nickname = '보내는사람'")
        await E("openGame('mirror')")
        for i in range(5):
            await E("selectMcChoice(mcState.questions[mcState.step].answerIndex)"); await page.wait_for_timeout(850)
        await page.wait_for_timeout(1500)
        check('결과창에 도전장 버튼', await E("!document.getElementById('res-vs-btn').classList.contains('hidden')"))
        await E("document.getElementById('modal-result').classList.add('hidden'); goHub()")
        stamp = await E("dailyKeysFor(REAL_TODAY_KEY).includes('mirror')")
        check('허브 도전장 버튼은 그날 도장 게임을 풀었을 때', ('도전장 보내기' in await E("document.getElementById('hub-vs').innerText")) == stamp)
        link = await E("vsLink()")
        check('도전장 링크 생성', '?vs=' in link, link[:80])
        # ---- 2) 받는 사람 (새 기기)
        ctx2 = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        p2 = await ctx2.new_page(); errs2=[]; p2.on('pageerror', lambda e: errs2.append(str(e)))
        await p2.goto(URL + '?vs=' + link.split('?vs=')[1]); await p2.wait_for_timeout(1300)
        E2=p2.evaluate
        st = await E2("({open: !document.getElementById('modal-vs').classList.contains('hidden'), txt: document.getElementById('vs-body').innerText, n: (appState.challenges||[]).length, url: location.search})")
        check('링크로 열면 대결 창·도전장 저장·주소 정리', st['open'] and '보내는사람' in st['txt'] and st['n'] == 1 and st['url'] == '', st['txt'][:120])
        await p2.screenshot(path=str(_SHOTS / f'shot_vs1.png'))
        await E2("appState.seenHelp = Object.fromEntries(GAME_KEYS.map(k => [k, true])); closeVs(); openGame('mirror')")
        for i in range(5):
            await E2("selectMcChoice(i => 0); 0") if False else None
            await E2(f"selectMcChoice({'(mcState.questions[mcState.step].answerIndex + 1) % 4' if i == 0 else 'mcState.questions[mcState.step].answerIndex'})"); await p2.wait_for_timeout(2200)
        await p2.wait_for_timeout(1500)
        await E2("document.getElementById('modal-result').classList.add('hidden'); goHub()")
        st = await E2("({hub: document.getElementById('hub-vs').innerText, t: vsTally(appState.challenges[0])})")
        check('같은 문제 풀면 승패 계산(4/5 < 5/5 → 패)', st['t']['l'] == 1 and st['t']['w'] == 0 and '0 : 1' in st['hub'], st)
        await E2("openVs(0)"); await p2.wait_for_timeout(300)
        await p2.screenshot(path=str(_SHOTS / f'shot_vs2.png'))
        bad = await E2("receiveVs('%%%')")
        check('잘못된 링크는 무시', bad is None)
        check('오류 없음(대결)', not errs and not errs2, errs + errs2)
        # ---- 3) 진짜 랭킹 서버(가짜 Supabase로 흉내)
        ctx3 = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx3.add_init_script("window.D3_RANK_SERVER = { url: 'https://test.supabase.co', key: 'anon-test' };")
        posted = []
        db = [{'nick': '서버1등', 'ms': 21000, 'device': 'other-1'}, {'nick': '서버2등', 'ms': 99000, 'device': 'other-2'}]
        async def handle(route):
            req = route.request
            if req.method == 'POST':
                body = json.loads(req.post_data); posted.append((body, req.headers.get('apikey'))); db.append({'nick': body['nick'], 'ms': body['ms'], 'device': body['device']})
                await route.fulfill(status=201, body='')
            else:
                await route.fulfill(status=200, content_type='application/json', body=json.dumps(sorted(db, key=lambda x: x['ms'])))
        await ctx3.route('https://test.supabase.co/**', handle)
        p3 = await ctx3.new_page(); errs3=[]; p3.on('pageerror', lambda e: errs3.append(str(e)))
        await p3.goto(URL); await p3.wait_for_timeout(900)
        E3=p3.evaluate
        await E3("appState.seenHelp = Object.fromEntries(GAME_KEYS.map(k => [k, true]))")
        check('서버 모드에서는 예시 경고 없음', await E3("Ranking.demo === false"))
        await E3("openGame('mirror')")
        for i in range(5):
            await E3("selectMcChoice(mcState.questions[mcState.step].answerIndex)"); await p3.wait_for_timeout(850)
        await p3.wait_for_timeout(1200)
        check('닉네임 정하기 전에는 서버로 안 보냄', len(posted) == 0, posted)
        await E3("document.getElementById('modal-result').classList.add('hidden'); openRanking('mirror')")
        await p3.fill('#nick-input', '서버테스터'); await p3.click('#modal-nick button[type=submit]')
        await p3.wait_for_timeout(1200)
        check('닉네임 정하면 기록 업로드(apikey·닉네임·ms)', len(posted) == 1 and posted[0][0]['nick'] == '서버테스터' and posted[0][0]['board'] == 'mirror' and posted[0][1] == 'anon-test', posted)
        await E3("renderRanking()"); await p3.wait_for_timeout(800)
        st = await E3("({txt: document.getElementById('rank-list').innerText, demo: document.getElementById('rank-demo').classList.contains('hidden'), me: document.querySelectorAll('#rank-list .from-indigo-500').length})")
        check('서버 순위 표시(다른 사람 + 내 기록 1줄)', '서버1등' in st['txt'] and '서버테스터' in st['txt'] and st['demo'] and st['me'] == 1, st)
        await p3.screenshot(path=str(_SHOTS / f'shot_rank_server.png'))
        check('오류 없음(서버)', not errs3, errs3)
        await b.close()
    for n,ok,d in res: print(('PASS ' if ok else 'FAIL ')+n+('' if ok else f'  -> {d}'))
asyncio.run(main())
