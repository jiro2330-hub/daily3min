"""1-C 검사: 오늘의 3판, 허브 개편, 오늘의 끝, 워들식 공유, 기록 탭, 연속 기록 보호권"""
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
FINISH = """(k => { const g = GAME_BY_KEY[k]; recordGameCompletion(k, k === 'number' ? {won: true, timeSec: '20.0', target: 24} : k === 'quiz' ? {won: true, score: 4, total: 5, timeSec: 31, emoji: '✅✅❌✅✅'} : {won: true, score: 4, total: 5, timeSec: 40, emoji: '🟦🟦🟦🟦🟥'}); })"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        page = await ctx.new_page()
        errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(URL); await page.wait_for_timeout(900)
        E = page.evaluate
        await E(SEEN)
        # 3판 편성: 날짜마다 정해짐, 날마다 바뀜
        st = await E("""(() => { const a = trioFor('2026-12-25'), b = trioFor('2026-12-25'); const set = new Set(); for (let i = 1; i <= 28; i++) set.add(trioFor(`2027-02-${String(i).padStart(2,'0')}`).join()); return {same: a.join() === b.join(), kinds: set.size, ok: [...set].every(x => x.startsWith('quiz,'))}; })()""")
        check('오늘의 3판: 같은 날은 같고 날마다 다양(28일 중 15가지 이상)', st['same'] and st['kinds'] >= 15 and st['ok'], st)
        # 허브
        st = await E("({trio: document.querySelectorAll('#hub-trio .tc-row').length, cta: document.getElementById('hub-next-text').textContent, share: document.getElementById('hub-share-mini').classList.contains('hidden'), space: document.querySelectorAll('#cards-space > div').length, header: [...document.querySelectorAll('.hub-head button')].filter(x => x.offsetParent).length})")
        check('허브: 3판 목록·이어서 버튼 하나·처음엔 공유 숨김·공간 4개·머리줄 버튼은 설정뿐', st['trio'] == 3 and '시작하기' in st['cta'] and st['share'] and st['space'] == 4 and st['header'] == 1, st)
        await E("toggleSpaceMore()")
        check('공간 지각 더 보기 → 8개', await E("document.querySelectorAll('#cards-space > div').length") == 8)
        trio = await E("trioFor(REAL_TODAY_KEY)")
        first_space = await E("document.querySelector('#cards-space > div').dataset.key")
        check('더 풀기 목록에서 오늘의 3판 게임이 앞에', first_space == trio[2], [first_space, trio])
        # 3판 풀기 → 오늘의 끝
        await E(FINISH + "('%s'); goHub()" % trio[0]); await page.wait_for_timeout(500)
        check('1판만 풀면 오늘의 끝 안 뜸·공유 버튼 보임', await E("document.getElementById('modal-dayend').classList.contains('hidden') && !document.getElementById('hub-share-mini').classList.contains('hidden')"))
        st = await E("document.getElementById('hub-next-text').textContent")
        check('다음 판 안내', '다음 판' in st, st)
        await E(FINISH + "('%s'); " % trio[1] + FINISH + "('%s'); goHub()" % trio[2]); await page.wait_for_timeout(900)
        st = await E("({open: !document.getElementById('modal-dayend').classList.contains('hidden'), score: document.getElementById('de-score').textContent, grid: document.getElementById('de-grid').textContent, tom: document.querySelectorAll('#de-tomorrow .de-next').length, streak: document.getElementById('de-streak').textContent})")
        de_btn = await E("[...document.querySelectorAll('#modal-dayend button')].map(x => x.textContent.trim())")
        check('오늘의 끝 버튼: 왼쪽 닫기·오른쪽 공유하기', de_btn == ['닫기', '공유하기'], de_btn)
        check('3판 끝 → 오늘의 끝(점수·칸·내일 3판·연속)', st['open'] and int(st['score']) > 0 and st['grid'].count('\n') == 2 and '🟩' in st['grid'] and st['tom'] == 3 and '일째' in st['streak'], st)
        await page.screenshot(path=str(_SHOTS / 'shot_dayend.png'))
        await page.go_back(); await page.wait_for_timeout(300)
        check('뒤로 가기 → 오늘의 끝 닫힘', await E("document.getElementById('modal-dayend').classList.contains('hidden')"))
        await E("goHub()"); await page.wait_for_timeout(500)
        check('오늘의 끝은 하루 한 번만', await E("document.getElementById('modal-dayend').classList.contains('hidden')"))
        st = await E("({msg: document.getElementById('hub-progress-msg').textContent, p: document.getElementById('hub-progress-text').textContent, rows: [...document.querySelectorAll('#hub-trio .tc-row.done')].length})")
        check('허브: 3판 완료 표시', st['p'] == '3 / 3 완료' and st['rows'] == 3 and '다 풀었어요' in st['msg'], st)
        rows = await E("[...document.querySelectorAll('#hub-trio .tc-st')].map(x => x.textContent)")
        check('3판 목록 상태: 맞춤법 ✓ 4/5 (이모지·괄호 찌꺼기 없음)', rows[0] == '✓ 4/5' and all('(' not in r and '✅' not in r for r in rows), rows)
        await E("openHubShareModal()")
        txt = await E("currentShareText")
        grid = [l for l in txt.split('\n') if '🟩' in l or '🟥' in l]
        check('공유: 맞춤법 줄도 칸(🟩🟥)으로', '✅' not in txt and '❌' not in txt and '📝 🟩🟩🟥🟩🟩' in txt, txt)
        check('공유: 워들식 3줄 + 시간·연속 + 주소', len(grid) == 3 and '⏱' in txt and '🔥' in txt and 'github.io' in txt and '오늘의 3판 3/3' in txt, txt)
        await E("document.getElementById('modal-result').classList.add('hidden')")
        check('3판 완료 = 올클리어 기록(새 사용자 기준)', await E("Boolean(getDayData(REAL_TODAY_KEY).allClearRecorded)"))
        # 기록 탭
        await E("switchHubTab('records')"); await page.wait_for_timeout(300)
        txt = await E("document.getElementById('records-box').innerText")
        check('기록 탭: 연속·최고·누적·보호권·레벨·랭킹·통계·공유·도전장', all(w in txt for w in ['연속 기록', '최고 기록', '누적 출석', '보호권', 'Lv.', '랭킹', '통계', '성적표', '도전장']), txt[:200])
        await page.screenshot(path=str(_SHOTS / 'shot_records.png'))
        # 보호권: 7일 연속 → 1장
        await E("appState.streak = 6; appState.lastPlayedDate = yesterdayKey(); appState.shields = 0; delete appState.days[REAL_TODAY_KEY]; activeDateKey = REAL_TODAY_KEY;")
        await E(FINISH + "('quiz')")
        check('7일 연속이 되면 보호권 1장', await E("appState.streak === 7 && appState.shields === 1"), await E("[appState.streak, appState.shields]"))
        # 이틀 빠짐 + 보호권 2장 → 지킴 / 보호권 1장 → 끊김
        st = await E("""(() => { const d = new Date(); d.setDate(d.getDate() - 3); appState.lastPlayedDate = formatDateKey(d); appState.streak = 9; appState.shields = 2; refreshStreak(); return {s: appState.streak, sh: appState.shields, last: appState.lastPlayedDate === yesterdayKey(), log: (appState.shieldLog || []).length}; })()""")
        check('이틀 빠짐 + 보호권 2장 → 연속 기록 유지·2장 사용', st == {'s': 9, 'sh': 0, 'last': True, 'log': 2}, st)
        st = await E("""(() => { const d = new Date(); d.setDate(d.getDate() - 3); appState.lastPlayedDate = formatDateKey(d); appState.streak = 9; appState.shields = 1; refreshStreak(); return {s: appState.streak, sh: appState.shields}; })()""")
        check('이틀 빠짐 + 보호권 1장 → 끊김(보호권은 그대로)', st == {'s': 0, 'sh': 1}, st)
        check('스크립트 오류 없음', not errs, errs[:3])
        await ctx.close()
        # 예전 사용자: 기준 그대로(13종 모두)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        await ctx.add_init_script("localStorage.setItem('daily_3min_challenge_v2_prod', JSON.stringify({streak: 3, lastPlayedDate: null, days: {'2026-12-10': {quiz: {won: true, score: 5, timeSec: 30}}}}));")
        page = await ctx.new_page(); await page.goto(URL); await page.wait_for_timeout(900)
        st = await page.evaluate("({rule: appState.clearRule, att: appState.attendDays, note: document.getElementById('hub-rule-note').textContent})")
        check('예전 사용자: 목표 두 단계로 통일·누적 출석 채움·완주 안내 한 줄', st['rule'] == 'trio' and st['att'] == 1 and '/13' in st['note'] and '완주' in st['note'], st)
        await ctx.close()
        await b.close()
    print(f'\nPASS {P} FAIL {F}')
asyncio.run(main())
