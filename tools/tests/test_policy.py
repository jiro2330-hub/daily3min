"""1-A 정책 수정 검사: 광고·결제 스위치, 뒤로 가기, 외부 도메인, 백업, 풀이 시간"""
import asyncio, json
from playwright.async_api import async_playwright
import os as _os, pathlib as _pl
_ROOT = _pl.Path(__file__).resolve().parents[2]
_SHOTS = _ROOT / 'tools' / 'tests' / '_shots'
_SHOTS.mkdir(exist_ok=True)
_CHROME = _os.environ.get('D3_CHROME') or None
URL = _ROOT.joinpath('index.html').as_uri()
P = F = 0
def check(name, ok, info=''):
    global P, F
    if ok: P += 1; print('PASS', name)
    else: F += 1; print('FAIL', name, ' ->', info)

SEEN = "appState.seenHelp = Object.fromEntries(GAME_KEYS.concat(['maze','memory','nonogram','weekend']).map(k => [k, true]));"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        # ---------- 광고·결제 꺼짐(기본) ----------
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        reqs = []
        page = await ctx.new_page()
        page.on('request', lambda r: reqs.append(r.url))
        errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(URL); await page.wait_for_timeout(1200)
        E = page.evaluate
        ext = [u for u in reqs if not u.startswith('file:') and not u.startswith('data:')]
        check('외부 도메인 요청 없음(글꼴 내장)', not ext, ext[:5])
        st = await E("({fam: getComputedStyle(document.body).fontFamily, loaded: [...document.fonts].some(f => f.family.replace(/\"/g,'') === 'Pretendard')})")
        check('Pretendard 글꼴(앱 안 파일)', 'Pretendard' in st['fam'] and st['loaded'], st)
        st = await E("({ads: MONEY.ads, pass: MONEY.pass, htmlAds: document.documentElement.classList.contains('ads-on'), pass2: appState.hasPass})")
        check('기본값: 광고·결제 꺼짐', st == {'ads': False, 'pass': False, 'htmlAds': False, 'pass2': False}, st)
        body = await E("document.body.innerText")
        bad = [w for w in ['AdMob', '(모의)', '무제한 아카이브', '지난 모든 회차', '나중에 할게요', '광고 보고 힌트'] if w in body]
        check('화면에 가짜 광고·과장 문구 없음', not bad, bad)
        await E(SEEN + "openGame('rotate')"); await page.wait_for_timeout(300)
        st = await E("({txt: document.getElementById('mc-ad-hint-btn').innerText.trim()})")
        check('힌트 버튼: 광고 표시 없이 "힌트 보기"', st['txt'] == '힌트 보기', st)
        await E("triggerAd('mc')"); await page.wait_for_timeout(200)
        check('힌트는 광고 없이 바로', await E("mcState.hintShown && document.getElementById('modal-ad').classList.contains('hidden')"))
        for i in range(5):
            await E("selectMcChoice(mcState.questions[mcState.step].answerIndex)"); await page.wait_for_timeout(2200)
        await page.wait_for_timeout(1200)
        st = await E("({mine: (appState.rank && appState.rank.mine[REAL_TODAY_KEY] || {}).rotate, used: getDayData().hintUsed, t: document.getElementById('res-rank').textContent, score: getDayData().rotate && getDayData().rotate.score})")
        check('힌트 쓰고 5/5 → 랭킹엔 안 오름·안내', st['score'] == 5 and not st['mine'] and st['used'].get('rotate') and '힌트' in st['t'], st)
        await E("document.getElementById('modal-result').classList.add('hidden')")
        # 아카이브: 지난 7일 모두 열림, 패스 배너 없음
        await E("goHub(); switchHubTab('archive')"); await page.wait_for_timeout(200)
        st = await E("({locked: document.getElementById('archive-list').innerText.includes('잠금'), banner: getComputedStyle(document.getElementById('archive-pass-banner')).display, unlocked: isArchiveUnlocked('2026-12-05')})")
        check('아카이브: 광고·결제 꺼짐이면 지난 회차 모두 무료·패스 배너 숨김', not st['locked'] and st['banner'] == 'none' and st['unlocked'], st)
        await E("openPassModal()")
        check('패스 창은 열리지 않음', await E("document.getElementById('modal-pass').classList.contains('hidden')"))
        await E("(() => { const d = new Date(); d.setDate(d.getDate() - 1); handleArchiveClick(formatDateKey(d)); })()"); await page.wait_for_timeout(200)
        check('지난 회차를 처음 열면 배지(시간 여행자 등) 획득', await E("appState.badges.includes('archive_exp')"))
        await E("activeDateKey = REAL_TODAY_KEY; renderHub()")
        check('맞춤법 광고 재도전 막힘', not await E("canReceiveReward('quiz-retry')"))
        # 예전 모의 패스 권한 무효
        await E("appState.hasPass = true; saveState()")
        await page.reload(); await page.wait_for_timeout(800)
        check('예전 모의 결제 패스는 무효 처리', await E("appState.hasPass") is False)
        # ---------- 뒤로 가기 ----------
        await E(SEEN + "goHub(); openGame('pattern')"); await page.wait_for_timeout(300)
        await page.go_back(); await page.wait_for_timeout(300)
        check('게임 화면에서 뒤로 → 허브', await E("isHubVisible()"))
        await E("openSettings()"); await page.wait_for_timeout(200)
        await page.go_back(); await page.wait_for_timeout(300)
        check('설정 창에서 뒤로 → 창만 닫힘', await E("document.getElementById('modal-settings').classList.contains('hidden') && isHubVisible()"))
        await page.go_back(); await page.wait_for_timeout(300)
        st = await E("({exit: !document.getElementById('modal-exit').classList.contains('hidden'), url: location.href.startsWith('file:')})")
        check('허브에서 뒤로 → 나가기 확인창(앱에 머묾)', st['exit'] and st['url'], st)
        await page.screenshot(path=str(_SHOTS / 'shot_exit.png'))
        txt = await E("document.getElementById('modal-exit').innerText")
        check('나가기 확인창 버튼: 닫기·나가기', '닫기' in txt and '나가기' in txt, txt)
        await page.go_back(); await page.wait_for_timeout(300)
        check('확인창에서 뒤로 → 확인창 닫힘', await E("document.getElementById('modal-exit').classList.contains('hidden')"))
        await E("window.__exited = 0; window.D3_EXIT = () => { window.__exited = 1 }; openExitConfirm(); exitApp()")
        check('나가기 → 토스 닫기 훅 호출', await E("window.__exited") == 1)
        await E("goHub(); openGame('pattern')"); await page.wait_for_timeout(300)
        await E("startTutorial('pattern')"); await page.wait_for_timeout(200)
        await page.go_back(); await page.wait_for_timeout(300)
        check('튜토리얼 중 뒤로 → 튜토리얼만 닫힘', await E("document.getElementById('tutor').classList.contains('hidden') && !document.getElementById('screen-pattern').classList.contains('hidden')"))
        # ---------- 스도쿠 잠금 ----------
        await E("goHub(); openGame('sudoku')"); await page.wait_for_timeout(300)
        st = await E("""(() => { const s = sudokuState; let k = 0;
            while (s.mistakes < 3 && k++ < 40) { const e = s.values.findIndex(x => x === 0); selectSudokuCell(e); const w = [1,2,3,4,5,6,7,8,9].find(n => n !== s.solution[e] && !sudokuDigitDone(n)); inputSudoku(w); eraseSudoku(); }
            const lock = document.getElementById('sudoku-lock'); return { locked: sudokuLocked(), txt: lock.innerText }; })()""")
        check('스도쿠 잠금: 광고 없이 "처음부터 다시 풀기" 버튼', st['locked'] and '처음부터 다시 풀기' in st['txt'] and '광고' not in st['txt'], st)
        # ---------- 랭킹: 지어낸 기록 없음 ----------
        st = await E("({n: Ranking.fetch(REAL_TODAY_KEY, 'brainy').length, demoTxt: document.getElementById('rank-demo').innerText})")
        check('랭킹: 서버 없으면 다른 사람 기록 0', st['n'] == 0 and '준비 중' in st['demoTxt'], st)
        # ---------- 백업 ----------
        await E("goHub(); openSettings(); copyBackup()"); await page.wait_for_timeout(200)
        code = await E("document.getElementById('backup-view').value")
        vis = await E("!document.getElementById('backup-view').classList.contains('hidden')")
        check('백업 코드가 화면에도 보임(복사가 막힌 곳 대비)', vis and (code.startswith('D3B2:') or code.startswith('D3B1:')), code[:20])
        await E("appState.streak = 99; appState.hasPass = true; saveState()")
        code2 = await E("'D3B1:' + b64e(JSON.stringify(appState))")
        await E("appState.streak = 0; saveState(); toggleRestore()")
        await page.fill('#restore-input', code2)
        await E("(async () => { await restoreBackup(); await restoreBackup(); })()"); await page.wait_for_timeout(200)
        st = await E("({s: appState.streak, p: appState.hasPass})")
        check('백업 복원: 기록은 이어지고 결제 권한은 옮기지 않음', st == {'s': 99, 'p': False}, st)
        # ---------- 측정 ----------
        st = await E("({v: appState.visits, f: appState.firstOpen, today: REAL_TODAY_KEY})")
        check('방문한 날 기록(중복 없이)', st['v'].count(st['today']) == 1 and st['f'], st)
        await E("appState.days[REAL_TODAY_KEY] = appState.days[REAL_TODAY_KEY] || { progress: {} }; appState.days[REAL_TODAY_KEY].quiz = { score: 5, total: 5, timeSec: 42, won: true }; saveState(); openStatsModal()")
        await page.wait_for_timeout(200)
        txt = await E("document.getElementById('stats-games').innerText")
        check('통계: 게임별 평균 풀이 시간', '평균 시간 00:42' in txt, txt[txt.find('맞춤법') - 5:txt.find('맞춤법') + 80])
        check('스크립트 오류 없음', not errs, errs[:3])
        await ctx.close()

        # ---------- 광고 켜짐(토스 빌드 가정) ----------
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        await ctx.add_init_script("window.D3_MONEY = { ads: true, pass: true }; window.D3_SHOW_REWARDED_AD = () => new Promise(r => setTimeout(() => r(window.__adOk !== false), 150)); window.D3_BUY_PASS = () => Promise.resolve(window.__buyOk === true);")
        page = await ctx.new_page()
        await page.goto(URL); await page.wait_for_timeout(1000)
        E = page.evaluate
        await E(SEEN + "openGame('rotate')"); await page.wait_for_timeout(300)
        st = await E("({txt: document.getElementById('mc-ad-hint-btn').innerText.replace(/\\s+/g, ' ').trim()})")
        check('광고 켜짐: 힌트 버튼에 광고 표시', '광고 보고 힌트 보기' in st['txt'], st)
        await E("window.__adOk = false; triggerAd('mc')"); await page.wait_for_timeout(400)
        check('광고를 끝까지 안 보면 보상 없음', not await E("mcState.hintShown"))
        await E("window.__adOk = true; triggerAd('mc'); triggerAd('mc')"); await page.wait_for_timeout(400)
        check('광고 보면 보상(연타해도 한 번)', await E("mcState.hintShown"))
        await E("goHub(); switchHubTab('archive')"); await page.wait_for_timeout(200)
        st = await E("({banner: getComputedStyle(document.getElementById('archive-pass-banner')).display, last: document.getElementById('archive-pass-banner').previousElementSibling && document.getElementById('archive-pass-banner').previousElementSibling.id})")
        check('결제 켜짐: 패스 안내는 목록 아래에', st['banner'] != 'none' and st['last'] == 'archive-list', st)
        await E("window.__buyOk = false; activateSimulatedPass()"); await page.wait_for_timeout(200)
        check('결제 실패면 패스 안 켜짐', await E("appState.hasPass") is False)
        await E("window.__buyOk = true; activateSimulatedPass()"); await page.wait_for_timeout(200)
        check('결제 SDK가 성공을 돌려줄 때만 패스 켜짐', await E("appState.hasPass") is True)
        await ctx.close()
        # 스위치를 켜도 SDK 훅이 없으면 꺼진 채로 (가짜 광고·결제 방지)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        await ctx.add_init_script("window.D3_MONEY = { ads: true, pass: true };")
        page = await ctx.new_page(); await page.goto(URL); await page.wait_for_timeout(800)
        st = await page.evaluate("({ads: MONEY.ads, pass: MONEY.pass})")
        check('SDK 훅 없으면 광고·결제 스위치는 꺼진 채', st == {'ads': False, 'pass': False}, st)
        await ctx.close()
        await b.close()
    print(f'\nPASS {P} FAIL {F}')
asyncio.run(main())
