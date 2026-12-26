"""2-A 안정화 검사: 자정 넘김·주말 마스터·복원 검증·백업 압축·저장 정리·토스 빌드 외부 주소·완주 표시·이름"""
import asyncio, json
from playwright.async_api import async_playwright
import os as _os, pathlib as _pl
_ROOT = _pl.Path(__file__).resolve().parents[2]
_CHROME = _os.environ.get('D3_CHROME') or None
URL = _ROOT.joinpath('index.html').as_uri()
P = F = 0
def check(name, ok, info=''):
    global P, F
    if ok: P += 1; print('PASS', name)
    else: F += 1; print('FAIL', name, ' ->', info)
SEEN = "appState.seenHelp = Object.fromEntries(GAME_KEYS.concat(['maze','memory','nonogram','weekend']).map(k => [k, true]));"

async def fresh(b, init=''):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Seoul')
    await ctx.add_init_script('window.D3_NO_DAYEND = true;' + init)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(700)
    return ctx, pg, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        # 이름
        ctx, pg, errs = await fresh(b); E = pg.evaluate
        check('앱 이름: 퍼즐 도장깨기', await pg.title() == '퍼즐 도장깨기', await pg.title())
        # 완주 줄
        txt = await E("document.getElementById('hub-rule-note').innerText")
        check('허브: 도장 n/12 · 오늘 완주 안내', '도장' in txt and ('/12' in txt or '/7' in txt) and '완주' in txt, txt)
        await E("GAME_KEYS.forEach(k => { getDayData(REAL_TODAY_KEY)[k] = {won:true,score:1,total:1,timeSec:10,ms:10000}; }); renderHub()")
        txt = await E("document.getElementById('hub-rule-note').innerText")
        check('전부 풀면 오늘 완주 표시', '오늘 완주' in txt and '모두' in txt, txt)
        check('설정에 예전 올클리어 기준 선택 없음', await E("!document.getElementById('set-rule')"))
        # 자정 넘김 출석: 5일 연속, 어제 시작한 게임을 오늘 끝냄
        st = await E("""(() => {
          const yk = yesterdayKey(), y2 = prevDayKey(yk);
          appState.days = {}; appState.streak = 5; appState.lastPlayedDate = y2; appState.shields = 0;
          REAL_TODAY_KEY = yk; activeDateKey = yk; liveStartKey = yk;
          document.getElementById('screen-main').classList.add('hidden');  // 게임 중
          REAL_TODAY_KEY = todayKey(); pendingRollover = yk;              // 자정이 지남
          recordGameCompletion('number', {won:true,timeSec:'20.0',ms:20000});
          const r = {streak: appState.streak, last: appState.lastPlayedDate, yk};
          document.getElementById('screen-main').classList.remove('hidden'); applyRollover(yk);
          r.after = appState.streak; return r; })()""")
        check('자정 전 시작·자정 후 완료 → 시작한 날 출석, 연속 유지', st['streak'] == 6 and st['last'] == st['yk'] and st['after'] == 6, st)
        # 며칠 묵힌 게임은 인정 안 함, 미래 날짜 기록은 지움
        st = await E("""(() => {
          appState.streak = 0; appState.lastPlayedDate = null; const d3 = prevDayKey(prevDayKey(prevDayKey(REAL_TODAY_KEY)));
          pendingRollover = d3; liveStartKey = d3; const ok = attendKeyFor(d3); pendingRollover = null;
          appState.lastPlayedDate = '2099-01-01'; refreshStreak(); const fut = appState.lastPlayedDate;
          activeDateKey = REAL_TODAY_KEY; recordGameCompletion('pattern', {won:true,score:3,total:3,timeSec:10,ms:10000});
          return {ok, fut, streak: appState.streak}; })()""")
        check('사흘 묵힌 게임은 출석 인정 안 함 · 미래 날짜 기록은 지우고 다시 1일부터', st['ok'] is None and st['fut'] is None and st['streak'] == 1, st)
        # 주말 마스터: 시작한 주 키로 기록·진행 저장
        st = await E("""(() => {
          appState.weekend = {}; appState.weekendProg = {};
          weekendActiveKey = '2026-12-19'; setProgress('weekend', {results:[true,true,false], picks:[0,1,2], startTime: Date.now()});
          const saved = Boolean(appState.weekendProg['2026-12-19']) && !(appState.days[REAL_TODAY_KEY] || {progress:{}}).progress.weekend;
          REAL_TODAY_KEY = '2026-12-21';   // 일요일 자정 지나 월요일
          recordWeekend({score: 8, total: 8, ms: 300000, timeSec: 300, emoji: '', picks: []});
          REAL_TODAY_KEY = todayKey();
          return {saved, rec: Boolean(appState.weekend['2026-12-19']), prog: Boolean(appState.weekendProg['2026-12-19'])}; })()""")
        check('주말 진행은 주(토요일) 키에 저장', st['saved'], st)
        check('일요일 자정을 넘겨 끝내도 주말 기록 저장', st['rec'] and not st['prog'], st)
        # 저장값 검사
        st = await E("""(() => {
          const s = sanitizeState({days: {'2026-12-20': null, 'x': {}, '2026-12-19': {progress: null, brainy: 'bad'}}, badges: null, streak: 'abc', theme: 'neon', shields: 9});
          return {days: Object.keys(s.days), prog: typeof s.days['2026-12-19'].progress, brainy: s.days['2026-12-19'].brainy, badges: Array.isArray(s.badges), streak: s.streak, theme: s.theme, shields: s.shields}; })()""")
        check('깨진 저장값 바로잡기', st == {'days': ['2026-12-19'], 'prog': 'object', 'brainy': None, 'badges': True, 'streak': 0, 'theme': 'system', 'shields': 2}, st)
        # 백업: 압축 코드 왕복
        st = await E("""(async () => {
          appState.days = {}; for (let i = 0; i < 30; i++) { const d = getDayData(formatDateKey(new Date(2026, 10, 1 + i))); GAME_KEYS.forEach(k => d[k] = {won:true,score:4,total:5,timeSec:60,ms:60000,emoji:'🟦🟦🟦🟥🟦',picks:[0,1,2,3,1]}); }
          const code = await makeBackupCode(); const back = await parseBackupCode(code);
          return {len: code.length, pre: code.slice(0, 5), days: Object.keys(back.days).length, rawLen: JSON.stringify(appState).length}; })()""")
        check('백업 코드 압축(D3B2)·복원 왕복', st['pre'] == 'D3B2:' and st['days'] == 30 and st['len'] < st['rawLen'] / 5, st)
        await E("openSettings && openSettings()")
        await E("document.getElementById('restore-input').value = 'D3B1:' + b64e(JSON.stringify({days: null}))")
        await E("restoreBackup()"); await pg.wait_for_timeout(200)
        check('days:null 백업은 거부', await E("restoreArmed") is False)
        # 저장 정리
        st = await E("""(() => { const old = formatDateKey(new Date(Date.now() - 200 * 86400000)); const d = getDayData(old); d.progress = {rotate: {results: [true]}}; compactOld(120); return Object.keys(appState.days[old].progress).length; })()""")
        check('120일 지난 진행 기록 정리', st == 0, st)
        check('콘솔 오류 없음', not errs, errs[:3])
        await ctx.close()
        # 토스 빌드: 외부 주소 노출 없음
        ctx, pg, errs = await fresh(b, 'window.D3_TOSS = true;'); E = pg.evaluate
        st = await E("""(() => { GAME_KEYS.slice(0,3).forEach(k => getDayData(REAL_TODAY_KEY)[k] = {won:true,score:1,total:1,timeSec:10,ms:10000,emoji:'🟦'}); openHubShareModal(); return {url: GAME_URL, txt: currentShareContext ? JSON.stringify(currentShareContext) : document.getElementById('res-share-preview').textContent}; })()""")
        check('토스 빌드: 공유에 github.io 없음', st['url'] == '' and 'github.io' not in st['txt'], st)
        await E("closeResultModalAndGoHub && closeResultModalAndGoHub(); switchHubTab('records')")
        vis = await E("[...document.querySelectorAll('.vs-only')].filter(e => e.offsetParent !== null).length")
        check('토스 빌드(공유 링크 없음): 도전장 버튼 숨김', vis == 0, vis)
        await ctx.close()
        # 2-C: 처음 온 사람은 첫 판 바로 시작, 두 번째 방문부터는 허브
        ctx, pg, errs = await fresh(b, 'window.D3_FORCE_AUTOSTART = true;'); E = pg.evaluate
        await pg.wait_for_timeout(600)
        st = await E("({main: document.getElementById('screen-main').classList.contains('hidden'), key: currentGameKey, first: trioFor(REAL_TODAY_KEY)[0], flag: appState.autoStarted})")
        check('첫 방문: 오늘의 3판 첫 판 바로 시작', st['main'] and st['key'] == st['first'] and st['flag'], st)
        await pg.reload(); await pg.wait_for_timeout(900)
        check('두 번째 열 때는 허브', not await E("document.getElementById('screen-main').classList.contains('hidden')"))
        # 도장판·7일 카드
        st = await E("""(() => { const ym = REAL_TODAY_KEY.slice(0, 7);
          for (let i = 1; i <= 3; i++) { const dk = `${ym}-${String(i).padStart(2,'0')}`; const d = getDayData(dk); trioFor(dk).forEach(k => d[k] = {won:true,score:5,total:5,timeSec:30,ms:30000,emoji:'🟦🟦🟦🟦🟦'}); if (i < 3) d.stampLive = true; }
          const info = stampMonthInfo(ym); appState.streak = 9; const wk = weekCardHtml();
          switchHubTab('records'); const html = document.getElementById('records-box').innerHTML;
          return {live: info.live, any: info.any, faint: (html.match(/stamp on [a-z]+ faint/g) || []).length, board: html.includes('이달의 도장판'), dots: (wk.match(/wk-dot on/g) || []).length}; })()""")
        check('이달의 도장판: 그날 찍은 도장만 개수에, 나중에 푼 날은 흐린 도장', st['live'] == 2 and st['any'] == 3 and st['faint'] == 1 and st['board'], st)
        check('7일 카드: 연속 9일 → 점 2개', st['dots'] == 2, st)
        await E("openDayEndPreview()")
        txt = await E("document.getElementById('modal-dayend').innerText")
        check('오늘의 끝: 7일 카드·이달 도장 표시', '보호권' in txt and '도장' in txt, txt[:120])
        # 하루 도장 7개 (12-26 회차부터): 맞춤법 빼고 두뇌 4 + 공간 3, 공간 묶음은 4일에 한 번씩 쉼, 3판에 맞춤법 없음
        st = await E("""(() => { const out = []; for (let i = 0; i < 8; i++) { const dk = formatDateKey(new Date(2026, 11, 26 + i)); const k = dailyKeysFor(dk); out.push({dk, k, trio: trioFor(dk)}); }
          const before = dailyKeysFor('2026-12-25').length;
          return {before, rows: out}; })()""")
        rows = st['rows']
        ok7 = all(len(r['k']) == 7 and 'quiz' not in r['k'] and len(set(r['k'])) == 7 for r in rows)
        trio_ok = all('quiz' not in r['trio'] and all(x in r['k'] for x in r['trio']) for r in rows)
        mon_num = all(('number' in r['trio']) == (r['dk'] == '2026-12-28') for r in rows)
        check('12-25까지는 12종, 12-26부터 도장 7개', st['before'] == 12 and ok7, rows[:2])
        check('3판은 그날 도장 안에서, 맞춤법 없음, 타겟 넘버는 월요일만', trio_ok and mon_num, [(r['dk'], r['trio']) for r in rows])
        st = await E("""(() => { activeDateKey = '2026-12-27'; renderHub(); const r = {brain: document.querySelectorAll('#cards-brain .tile').length, space: document.querySelectorAll('#cards-space .tile').length, note: document.getElementById('hub-rule-note').innerText, btn: document.getElementById('space-more-btn').innerText};
          toggleSpaceMore(); r.open = document.querySelectorAll('#cards-space .tile').length; toggleSpaceMore(); activeDateKey = REAL_TODAY_KEY; renderHub(); return r; })()""")
        check('허브(12-27): 두뇌 4·공간 3 카드, 도장 n/7, 도장 밖 5개 접힘', st['brain'] == 4 and st['space'] == 3 and '/7' in st['note'] and st['open'] == 8 and '5개' in st['btn'], st)
        # 타겟 넘버: 정답 보고 넘어가기(두 번 눌러야), 실패 기록·0점·랭킹 제외, 허브 표시는 실제 계획
        st = await E("""(() => { goHub(); delete getDayData(REAL_TODAY_KEY).number; delete getDayData(REAL_TODAY_KEY).progress.number; openGame('number');
          giveUpNumber(); const first = Boolean(getDayData(REAL_TODAY_KEY).number); giveUpNumber();
          const r = getDayData(REAL_TODAY_KEY).number;
          return {first, won: r && r.won, give: r && r.gaveUp, rank: rankEligible('number', r), score: scoreOf(GAME_BY_KEY.number, r), title: document.getElementById('res-title').textContent,
            label: numberPlanLabel('2026-12-27'), mon: numberPlanLabel('2026-12-28')}; })()""")
        check('타겟 넘버 정답 보고 넘어가기: 두 번 눌러야, 0점·실패·랭킹 제외', st['first'] is False and st['won'] is False and st['give'] and st['rank'] is False and st['score'] == 0 and '정답' in st['title'], st)
        check('허브 타겟 넘버 표시가 실제 난이도(일 분수·월 보통)', '분수' in st['label'] and '보통' in st['mon'] and '4개' in st['mon'], st)
        check('콘솔 오류 없음(2-C)', not errs, errs[:3])
        await ctx.close()
        await b.close()
    print(f'\nPASS {P} FAIL {F}')
asyncio.run(main())
