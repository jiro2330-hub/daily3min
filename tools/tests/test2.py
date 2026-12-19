import asyncio, json, sys
from playwright.async_api import async_playwright
import os as _os, pathlib as _pl
_ROOT = _pl.Path(__file__).resolve().parents[2]
_SHOTS = _ROOT / 'tools' / 'tests' / '_shots'
_SHOTS.mkdir(exist_ok=True)
_CHROME = _os.environ.get('D3_CHROME') or None  # 비우면 playwright 기본 크로미움

URL = _ROOT.joinpath('index.html').as_uri()
results = []
def check(name, cond, detail=''):
    results.append((name, bool(cond), detail))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=_CHROME)
        ctx = await b.new_context(viewport={'width': 400, 'height': 860}, device_scale_factor=2)
        await ctx.add_init_script('window.D3_NO_DAYEND = true;')
        page = await ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and errors.append('CONSOLE: ' + m.text))
        page.on('dialog', lambda d: (errors.append('DIALOG: ' + d.message), asyncio.ensure_future(d.dismiss())))
        await page.goto(URL)
        await page.wait_for_timeout(1500)
        E = page.evaluate

        check('제목 변경', await page.title() == '데일리 챌린지' or '데일리 챌린지' in await page.title(), await page.title())
        st = await E("({b: document.querySelectorAll('#cards-brain > div').length, s: document.querySelectorAll('#cards-space > div').length, p: document.getElementById('hub-progress-text').textContent})")
        check('허브 카드 5+공간 4(더 보기), 오늘의 3판 0/3', st == {'b': 5, 's': 4, 'p': '0 / 3 완료'}, st)
        st = await E("({trio: trioFor(activeDateKey), rows: document.querySelectorAll('#hub-trio .tc-row').length, rule: appState.clearRule})")
        check('오늘의 3판: 맞춤법 + 두뇌 1 + 공간 1, 새 사용자 기준은 3판', st['trio'][0] == 'quiz' and st['trio'][1] in ['brainy','pattern','number'] and st['rows'] == 3 and st['rule'] == 'trio', st)
        await page.screenshot(path=str(_SHOTS / f'shot_hub_top.png'), full_page=True)

        # ---- 처음 여는 게임은 방법 안내부터 ----
        st = await E("({lv: document.getElementById('hub-level').textContent, xp: appState.xp})")
        check('허브 레벨 표시(Lv.1, XP 0)', 'Lv.1' in st['lv'] and st['xp'] == 0, st)
        await E("openGame('sudoku')")
        st = await E("({tut: !document.getElementById('tutor').classList.contains('hidden'), t: document.getElementById('tutor-title').textContent, sdk: !document.getElementById('screen-sudoku').classList.contains('hidden')})")
        check('첫 실행 시 게임 화면 위 튜토리얼', st['tut'] and '스도쿠' in st['t'] and st['sdk'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_help.png'))
        await E("tutorEnd()")
        check('튜토리얼 닫으면 바로 게임', await E("document.getElementById('tutor').classList.contains('hidden') && !document.getElementById('screen-sudoku').classList.contains('hidden')"))
        await E("goHub(); openGame('sudoku')")
        check('두 번째부터는 튜토리얼 없이 바로', await E("document.getElementById('tutor').classList.contains('hidden')"))
        await E("GAME_KEYS.forEach(k => appState.seenHelp[k] = true); goHub()")

        # ---- 스도쿠 (하·중·상) ----
        await E("openGame('sudoku')")
        st = await E("({vis: !document.getElementById('screen-sudoku').classList.contains('hidden'), cells: document.querySelectorAll('#sudoku-grid .sdk-cell').length, keys: document.querySelectorAll('#sudoku-pad > *').length, lv: sudokuState.levelKey, tabs: document.querySelectorAll('#sudoku-levels > button').length})")
        check('스도쿠 화면(81칸·숫자 9개·단계 탭 4개, 처음엔 하)', st['vis'] and st['cells'] == 81 and st['keys'] == 9 and st['tabs'] == 4 and st['lv'] == 'easy', st)
        await page.screenshot(path=str(_SHOTS / f'shot_sudoku.png'))
        clues = await E("({e: generateSudoku('x','easy').clues, n: generateSudoku('x','normal').clues, h: generateSudoku('x','hard').clues, u: sudokuCount(generateSudoku('y','hard').puzzle.slice(), 2)})")
        check('단계별 빈칸 수(하>중>상)·상도 답 1개', clues['e'] > clues['n'] > clues['h'] and clues['u'] == 1, clues)
        wrong = await E("(() => { const i = sudokuState.values.findIndex(v => v === 0); selectSudokuCell(i); const n = sudokuState.solution[i] % 9 + 1; inputSudoku(n); return {i, m: sudokuState.mistakes}; })()")
        check('스도쿠 오답 시 실수 +1', wrong['m'] == 1, wrong)
        await E("triggerAd('sudoku'); 0")
        await page.wait_for_timeout(300)
        check('스도쿠 힌트(광고 꺼짐 → 바로) 1칸', await E("sudokuState.hints") == 1 and await E("document.getElementById('modal-ad').classList.contains('hidden')"), await E("sudokuState.hints"))
        # 중 단계로 바꿨다가 돌아와도 하 진행 유지
        await E("switchSudokuLevel('normal')")
        st = await E("({lv: sudokuState.levelKey, m: sudokuState.mistakes, prog: sudokuInProgress()})")
        check('중 단계로 전환(새 판), 하는 진행 중으로 남음', st['lv'] == 'normal' and st['m'] == 0 and st['prog'] == ['easy', 'normal'], st)
        await E("goHub()")
        hub = await E("document.getElementById('cards-brain').innerText")
        check('허브에 스도쿠 진행 중', '진행 중' in hub, hub[:80])
        await E("openGame('sudoku')")
        st = await E("({lv: sudokuState.levelKey, m: sudokuState.mistakes, h: sudokuState.hints})")
        check('다시 열면 하 이어하기(실수·힌트 유지)', st == {'lv': 'easy', 'm': 1, 'h': 1}, st)
        fill = "for (let i=0;i<81;i++){ if (sudokuState.values[i] !== sudokuState.solution[i] && !sudokuState.finished){ selectSudokuCell(i); if (sudokuState.values[i]) eraseSudoku(); inputSudoku(sudokuState.solution[i]); } }"
        await E(fill)
        await page.wait_for_timeout(600)
        rec = await E("appState.days[activeDateKey].sudoku")
        check('하 완성 → 스도쿠 완료 기록', rec and rec['won'] and rec['levels']['easy']['mistakes'] == 1, rec)
        played = await E("appState.totalPlayed")
        await page.screenshot(path=str(_SHOTS / f'shot_sudoku_done.png'))
        await E("closeResultModalAndGoHub()")
        hub = await E("document.getElementById('cards-brain').innerText")
        check('허브: 완료 + 남은 판 안내', '더 도전 가능' in hub and '이어 하기' in hub, hub[:160])
        await E("openGame('sudoku')")
        check('완료 후에도 스도쿠 열림(진행 중인 중 단계)', await E("sudokuState.levelKey") == 'normal', await E("sudokuState.levelKey"))
        await E(fill); await page.wait_for_timeout(600); await E("closeResultModalAndGoHub()")
        await E("openGame('sudoku')")
        check('다음은 상 단계', await E("sudokuState.levelKey") == 'hard', await E("sudokuState.levelKey"))
        await E(fill); await page.wait_for_timeout(600)
        st = await E("({L: Object.keys(appState.days[activeDateKey].sudoku.levels), p: appState.totalPlayed})")
        check('3판 모두 기록, 플레이 수는 1번만', sorted(st['L']) == ['easy', 'hard', 'normal'] and st['p'] == played, st)
        await E("closeResultModalAndGoHub()")
        await E("openGame('sudoku'); switchSudokuLevel('easy')")
        st = await E("({f: sudokuState.finished, ok: sudokuState.values.every((v,i)=>v===sudokuState.solution[i])})")
        check('푼 판을 다시 누르면 완성 모습 보기', st['f'] and st['ok'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_sudoku_levels.png'))
        await E("goHub()")

        # ---- 번뜩 사고력 ----
        await E("openGame('brainy')")
        st = await E("({vis: !document.getElementById('screen-brainy').classList.contains('hidden'), n: brState.questions.length, types: brState.questions.map(q => q.type)})")
        check('번뜩 사고력 화면·5문제', st['vis'] and st['n'] == 5, st)
        await page.screenshot(path=str(_SHOTS / f'shot_brainy1.png'))
        # 1번: 오답 2번(같은 답 중복은 무차감) 후 정답
        await E("document.getElementById('br-input').value='99999'; submitBrainy()")
        await E("document.getElementById('br-input').value='99999'; submitBrainy()")
        await E("document.getElementById('br-input').value='88888'; submitBrainy()")
        check('오답 2개(중복 무차감)', await E("brState.wrongs.length") == 2, await E("brState.wrongs"))
        await E("goHub()"); await E("openGame('brainy')")
        check('사고력 이어하기(오답 유지)', await E("brState.wrongs.length") == 2)
        await E("triggerAd('brainy')"); await page.wait_for_timeout(300)
        hint = await E("document.getElementById('br-hint-box').textContent")
        await E("document.getElementById('br-input').value = brState.questions[0].answers[0] + ' '; submitBrainy()")
        st = await E("({r: brState.results, ph: brState.phase})")
        check('재도전 정답 → 풀이 화면', st == {'r': ['retry'], 'ph': 'review'}, st)
        await page.screenshot(path=str(_SHOTS / f'shot_brainy_review.png'))
        await E("nextBrainy()")
        await page.screenshot(path=str(_SHOTS / f'shot_brainy2.png'))
        # 2번: 3번 틀려서 실패
        await E("for (const w of ['1','2','3']) { document.getElementById('br-input').value=w+'오답'; submitBrainy(); }")
        check('3번 틀리면 실패 처리', await E("brState.results") == ['retry', 'fail'], await E("brState.results"))
        await E("nextBrainy()")
        for k in (2, 3, 4):
            await E(f"document.getElementById('br-input').value = brState.questions[{k}].answers[0]; submitBrainy()")
            if k == 2: await page.screenshot(path=str(_SHOTS / f'shot_brainy3.png'))
            await E("nextBrainy()")
        await page.wait_for_timeout(500)
        rec = await E("appState.days[activeDateKey].brainy")
        check('사고력 결과 4/5 🟨🟥🟦🟦🟦', rec and rec['score'] == 4 and rec['total'] == 5 and rec['emoji'] == '🟨🟥🟦🟦🟦', rec)
        await E("closeResultModalAndGoHub()")
        st = await E("""(() => { let bad = 0; const types = {}; for (let d = 0; d < 365; d++) { const key = formatDateKey(new Date(2026, 11, 4 + d)); activeDateKey = key;
            const qs = generateBrainy(rngFor('brainy', key)); qs.forEach(q => { if (!q || !brIsCorrect(q, q.answers[0]) || brIsCorrect(q, '0') && q.answers[0] !== '0') bad++; else types[q.type] = (types[q.type] || 0) + 1; }); }
            activeDateKey = REAL_TODAY_KEY; return {bad, types}; })()""")
        check('사고력 1년치 생성·정답 확인', st['bad'] == 0 and len(st['types']) >= 7, st)

        # ---- 공간지각 4종 ----
        for k in ['rotate', 'fold', 'cube', 'blocks', 'mirror', 'view', 'pieces', 'rotate3d']:
            await E(f"openGame('{k}')")
            st = await E("({vis: !document.getElementById('screen-mc').classList.contains('hidden'), ch: document.querySelectorAll('#mc-choices > *').length, stem: document.getElementById('mc-stem').innerHTML.length, t: document.getElementById('mc-title').textContent, n: mcState.questions.length})")
            check(f'{k} 화면(보기 4개·문제 그림·5문제)', st['vis'] and st['ch'] == 4 and st['stem'] > 100 and st['n'] == 5, st)
            await page.screenshot(path=str(_SHOTS / f'shot_{k}.png'))
            # 1번: 정답, 연타
            await E("selectMcChoice(mcState.questions[0].answerIndex); selectMcChoice(0); selectMcChoice(1)")
            check(f'{k} 연타 시 1문제만 처리', await E("mcState.results.length") == 1)
            await page.wait_for_timeout(800)
            if k == 'rotate':
                await E("goHub()"); await E("openGame('rotate')")
                check('공간지각 이어하기(2번부터)', await E("mcState.step") == 1, await E("mcState.step"))
                await E("triggerAd('mc')"); await page.wait_for_timeout(2900)
                hint = await E("document.getElementById('mc-hint-box').className.includes('hidden') ? '' : document.getElementById('mc-hint-box').textContent")
                check('공간지각 광고 힌트 표시', len(hint) > 3, hint)
                await page.screenshot(path=str(_SHOTS / f'shot_rotate_hint.png'))
            await E("selectMcChoice((mcState.questions[mcState.step].answerIndex + 1) % 4)")
            await page.wait_for_timeout(1500)
            for _ in range(3):
                await E("selectMcChoice(mcState.questions[mcState.step].answerIndex)")
                await page.wait_for_timeout(900)
            rec = await E(f"appState.days[activeDateKey].{k}")
            check(f'{k} 5문제 결과 4/5 기록', rec and rec['score'] == 4 and rec['total'] == 5 and rec['emoji'] == '🟦🟥🟦🟦🟦', rec)
            await E("closeResultModalAndGoHub()")

        # ---- 생성기 대량 검사 (브라우저 안에서) ----
        st = await E("""(() => { const bad = []; const pos = [0,0,0,0];
          for (let d = 0; d < 120; d++) { const key = formatDateKey(new Date(2026, 11, 4 + d));
            if (SPATIAL.rotate.generate(rngFor('rotate', key)).length !== 5) bad.push('n');
            for (const k of Object.keys(SPATIAL)) { const qs = SPATIAL[k].generate(rngFor(k, key));
              qs.forEach(q => { pos[q.answerIndex]++; if (q.choices.length !== 4 || new Set(q.choices).size !== 4) bad.push(key + k); }); } }
          return {bad: bad.length, pos}; })()""")
        check('공간지각 120일 보기 4개 모두 다름·정답 위치 고름', st['bad'] == 0 and min(st['pos']) > 500, st)
        st = await E("""(() => { const out = {}; for (let d = 0; d < 7; d++) { const key = formatDateKey(new Date(2026, 11, 7 + d)); const g = generateSudoku('s' + key, key); out[key] = g.level.key + ':' + g.clues + ':' + sudokuCount(g.puzzle.slice(), 2); } return out; })()""")
        check('스도쿠 요일별 난이도·해답 1개', all(v.endswith(':1') for v in st.values()), st)

        # ---- 공유·성적표·통계 ----
        await E("openHubShareModal()")
        txt = await E("currentShareText")
        lines = [l for l in txt.split('\n') if any(ch in l for ch in '🟩🟥🟨⬜')]
        check('공유 문구: 오늘의 3판 칸 3줄·시간·연속', '데일리 챌린지' in txt and '오늘의 3판' in txt and len(lines) == 3 and '⏱' in txt and '3분' not in txt, txt)
        await E("openImageShareModal()")
        await page.wait_for_timeout(600)
        src = await E("document.getElementById('share-card-img').src")
        check('성적표 이미지 생성', len(src) > 10000, len(src))
        import base64
        open(str(_SHOTS / f'shot_card.png'), 'wb').write(base64.b64decode(src.split(',')[1]))
        await E("closeImageModal(); closeResultModalAndGoHub()")
        await E("openStatsModal()")
        st = await E("({cal: document.querySelectorAll('#stats-calendar > div').length, rows: document.querySelectorAll('#stats-games > div').length})")
        check('통계(30일·게임별 13줄)', st == {'cal': 30, 'rows': 13}, st)
        await E("closeStatsModal()")
        tier = await E("document.getElementById('hub-tier-badge').textContent")
        check('등급 표시', '등급' in tier, tier)
        st = await E("document.getElementById('hub-progress-text').textContent")
        exp = await E("trioDone(getDayData(activeDateKey), activeDateKey)")
        check('진행(오늘의 3판 기준)', st == f'{exp} / 3 완료', st)

        # ---- 올클리어 ----
        await E("""['pattern','number','quiz'].forEach(k => recordGameCompletion(k, k==='number' ? {won:true,timeSec:'12.0',target:24} : {won:true, score: k==='quiz'?5:3, timeSec: 30, emoji:'🟦🟦🟦'})); renderHub();""")
        await page.wait_for_timeout(300)
        st = await E("({p: document.getElementById('hub-progress-text').textContent, all: appState.days[activeDateKey].allClearRecorded, all13: appState.badges.includes('all13')})")
        check('3판 완료·올클리어 기록·13종 정복 배지', st['p'] == '3 / 3 완료' and st['all'] and st['all13'], st)
        await E("closeResultModalAndGoHub()")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(_SHOTS / f'shot_hub_done.png'), full_page=True)

        # ---- 고도화: 다시 보기·다음 도전 ----
        await E("openGame('rotate')")
        st = await E("({vis: !document.getElementById('res-review-btn').classList.contains('hidden')})")
        check('다 푼 공간지각 결과 창에 다시 보기 버튼', st['vis'], st)
        await E("document.getElementById('res-review-btn').click()")
        await page.wait_for_timeout(200)
        st = await E("({rv: mcState.review, scr: !document.getElementById('screen-mc').classList.contains('hidden'), tag: document.getElementById('mc-choices').innerText.includes('정답'), mine: document.getElementById('mc-choices').innerText.includes('내 답') || document.getElementById('mc-hint-box').textContent.includes('맞혔어요')})")
        check('공간지각 다시 보기(정답·내 답 표시)', st['rv'] and st['scr'] and st['tag'] and st['mine'], st)
        await E("stepMcReview(1)")
        check('다시 보기 다음 문제', await E("mcState.step") == 1)
        await page.screenshot(path=str(_SHOTS / f'shot_review_mc.png'))
        await E("goHub(); openGame('brainy')")
        await E("document.getElementById('res-review-btn').click()")
        await page.wait_for_timeout(200)
        st = await E("({rv: brState.reviewMode, ex: document.getElementById('br-review-ex').textContent.length, nav: !document.getElementById('br-review-nav').classList.contains('hidden')})")
        check('사고력 다시 보기(해설·이동 버튼)', st['rv'] and st['ex'] > 5 and st['nav'], st)
        await E("stepBrainyReview(1)")
        await page.screenshot(path=str(_SHOTS / f'shot_review_br.png'))
        await E("goHub()")
        st = await E("({next: nextGameToPlay(getDayData(activeDateKey)), txt: document.getElementById('hub-next-text').textContent})")
        check('다 끝나면 다음 도전 대신 성적표 자랑', st['next'] is None and '성적표' in st['txt'], st)
        st = await E("(() => { const save = activeDateKey; activeDateKey = '2026-12-25'; const n = nextGameToPlay(getDayData('2026-12-25')); renderHub(); const txt = document.getElementById('hub-next-text').textContent; activeDateKey = save; renderHub(); return {n: n.key, txt}; })()")
        check('새 날은 오늘의 3판 첫 판(맞춤법)부터', st['n'] == 'quiz' and '시작하기' in st['txt'], st)

        # ---- 스도쿠: 메모 강조·완료 숫자 잠금·실수 3번 ----
        await E("activeDateKey = '2026-12-20'; renderHub(); openGame('sudoku')")
        st = await E("""(() => { const s = sudokuState; const given = s.puzzle.findIndex(v => v); const v = s.puzzle[given];
            const empty = s.values.findIndex(x => x === 0); selectSudokuCell(empty); toggleSudokuNotes(); inputSudoku(v); inputSudoku(v === 9 ? 1 : v + 1); toggleSudokuNotes();
            selectSudokuCell(given); return { hits: document.querySelectorAll('#sudoku-grid .sdk-note-hit').length, txt: document.querySelector('#sudoku-grid .sdk-note-hit') ? document.querySelector('#sudoku-grid .sdk-note-hit').textContent : '' , v }; })()""")
        check('숫자 칸을 누르면 같은 숫자 메모가 굵게', st['hits'] >= 1 and st['txt'] == str(st['v']), st)
        await page.screenshot(path=str(_SHOTS / f'shot_sudoku_notehit.png'))
        st = await E("""(() => { const s = sudokuState; const d = s.solution.find((x, i) => s.puzzle[i] !== x);
            s.solution.forEach((x, i) => { if (x === d && s.values[i] !== x) { selectSudokuCell(i); inputSudoku(x); } });
            const btn = document.querySelectorAll('#sudoku-pad button')[d - 1]; const before = s.mistakes;
            const e = s.values.findIndex((x, i) => x !== s.solution[i]); selectSudokuCell(e); inputSudoku(d);
            return { d, disabled: btn.disabled, same: s.values[e] === 0 || s.values[e] !== d, m: s.mistakes - before }; })()""")
        check('다 채운 숫자는 숫자판에서 눌리지 않음', st['disabled'] and st['m'] == 0, st)
        st = await E("""(() => { const s = sudokuState; let k = 0;
            while (s.mistakes < 3 && k++ < 30) { const e = s.values.findIndex((x, i) => x === 0); selectSudokuCell(e); const wrong = [1,2,3,4,5,6,7,8,9].find(n => n !== s.solution[e] && !sudokuDigitDone(n)); inputSudoku(wrong); eraseSudoku(); }
            const e = s.values.findIndex((x, i) => x !== s.solution[i] && !s.puzzle[i]); selectSudokuCell(e); const before = s.values[e]; inputSudoku(s.solution[e]);
            return { m: s.mistakes, locked: sudokuLocked(), blocked: s.values[e] === before, box: !document.getElementById('sudoku-lock').classList.contains('hidden'), hint: canReceiveReward('sudoku') }; })()""")
        check('실수 3번이면 잠금(입력·힌트 막힘, 광고 안내)', st['m'] == 3 and st['locked'] and st['blocked'] and st['box'] and not st['hint'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_sudoku_lock.png'))
        await E("goHub(); openGame('sudoku')")
        check('잠금 상태 이어하기에도 유지', await E("sudokuLocked()"))
        st = await E("({ad: canReceiveReward('sudoku-continue'), adBtn: getComputedStyle(document.querySelector('#sudoku-lock .ad-only')).display})")
        check('광고 꺼짐: 광고 이어 풀기는 안 보이고 막힘', not st['ad'] and st['adBtn'] == 'none', st)
        await E("restartSudokuBoard(); restartSudokuBoard(); 0")
        st = await E("({lim: sudokuState.mistakeLimit, locked: sudokuLocked(), m: sudokuState.mistakes, fresh: sudokuState.values.every((v, i) => v === sudokuState.puzzle[i])})")
        check('처음부터 다시: 판 초기화·실수 3번 더(누적 실수 유지, 연타해도 1번)', st == {'lim': 6, 'locked': False, 'm': 3, 'fresh': True}, st)
        await E("goHub(); activeDateKey = REAL_TODAY_KEY; renderHub();")

        # ---- 사고력 메모장 ----
        await E("activeDateKey = '2026-12-21'; renderHub(); openGame('brainy')")
        await page.wait_for_timeout(300)
        box = await page.locator('#br-pad').bounding_box()
        await page.locator('#br-pad').scroll_into_view_if_needed()
        box = await page.locator('#br-pad').bounding_box()
        await page.mouse.move(box['x'] + 30, box['y'] + 40); await page.mouse.down()
        for k in range(10): await page.mouse.move(box['x'] + 30 + k * 15, box['y'] + 40 + k * 8)
        await page.mouse.up()
        ink = await E("(() => { const c = document.getElementById('br-pad'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return {n, w: c.width}; })()")
        check('메모장에 손글씨가 그려짐', ink['n'] > 100 and ink['w'] > 100, ink)
        await page.screenshot(path=str(_SHOTS / f'shot_brainy_pad.png'))
        st = await E("({open: document.querySelector('.calc-shell').classList.contains('open'), h: document.getElementById('br-calc-body').getBoundingClientRect().height})")
        check('계산기는 처음에 접혀 있음', not st['open'] and st['h'] < 2, st)
        await page.locator('#br-calc-toggle').click()
        await page.wait_for_timeout(450)
        st = await E("({open: document.querySelector('.calc-shell').classList.contains('open'), h: document.getElementById('br-calc-body').getBoundingClientRect().height})")
        check('계산기 버튼을 누르면 펼쳐짐', st['open'] and st['h'] > 200, st)
        for k in ['1', '2', '×', '(', '3', '+', '4', ')']:
            await page.locator(f'#br-calc-keys [data-k="{k}"]').click()
        st = await E("({v: document.getElementById('br-calc-val').textContent})")
        check('계산기 미리 계산 12×(3+4)=84', st['v'] == '84', st)
        await E("calcToAnswer()")
        check('계산 결과를 답 칸에 넣기', await E("document.getElementById('br-input').value") == '84')
        st = await E("(() => { const b = document.getElementById('br-ad-hint-btn'); const r = b.getBoundingClientRect(); const t = document.getElementById('br-tries').getBoundingClientRect(); return {h: r.height, same: Math.abs((r.top + r.bottom) / 2 - (t.top + t.bottom) / 2) < 12}; })()")
        check('힌트 버튼이 하트 옆에 작게', st['h'] < 34 and st['same'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_brainy_calc.png'), full_page=True)
        await E("clearBrainyPad()")
        ink = await E("(() => { const c = document.getElementById('br-pad'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })()")
        check('메모장 전체 지우기', ink == 0, ink)
        await E("goHub(); activeDateKey = REAL_TODAY_KEY; renderHub();")

        # ---- 레벨·경험치 ----
        st = await E("({xp: appState.xp, lv: levelInfo(appState.xp), a: levelInfo(99).level, b: levelInfo(100).level, c: levelInfo(225).level})")
        check('경험치 쌓임·레벨 공식(100→+25)', st['xp'] > 100 and st['a'] == 1 and st['b'] == 2 and st['c'] == 3, st)

        # ---- 무한 연습 ----
        before = await E("JSON.stringify(appState.days)")
        st = await E("({tab: Boolean(document.getElementById('tab-practice')), nav: document.querySelectorAll('#screen-main nav button').length})")
        check('무한 연습 탭 없음(하단 탭 3개: 오늘·아카이브·기록)', st == {'tab': False, 'nav': 3}, st)
        await E("startPractice('rotate')")
        q1 = await E("JSON.stringify(mcState.questions.map(q => q.answerIndex + q.prompt))")
        for i in range(5):
            await E("selectMcChoice(mcState.questions[mcState.step].answerIndex)")
            await page.wait_for_timeout(900)
        await page.wait_for_timeout(1500)
        st = await E("({again: !document.getElementById('res-again-btn').classList.contains('hidden'), cnt: appState.practiceCount})")
        check('연습 완료 → 결과창 "또 연습" 버튼·연습 횟수 +1', st['again'] and st['cnt'] == 1, st)
        await E("practiceAgain()")
        q2 = await E("JSON.stringify(mcState.questions.map(q => q.answerIndex + q.prompt))")
        sd = await E("(() => { startPractice('sudoku'); const a = sudokuState.puzzle.join(''); startPractice('sudoku'); return a !== sudokuState.puzzle.join(''); })()")
        qz = await E("(() => { startPractice('quiz'); return quizState.questions.length; })()")
        br = await E("(() => { startPractice('brainy'); return brState.questions.length; })()")
        check('또 연습하면 새 문제(공간·스도쿠), 퀴즈·사고력도 열림', q1 != q2 and sd and qz == 5 and br == 5, (sd, qz, br))
        await E("goHub()")
        st = await E("({same: JSON.stringify(appState.days) === %s, prac: practice, tab: !document.getElementById('tab-today').classList.contains('hidden')})" % json.dumps(before))
        check('연습은 오늘 기록에 영향 없음·오늘 탭으로 복귀', st['same'] and st['prac'] is None and st['tab'], st)
        await E("switchHubTab('today', true)")

        # ---- 설정: 글자 크기·올클리어 기준 ----
        await E("openSettings()")
        await page.screenshot(path=str(_SHOTS / f'shot_settings.png'))
        await E("setFontScale('xl')")
        fs = await E("getComputedStyle(document.documentElement).fontSize")
        check('글자 크게(아주 크게=18px)', fs == '18px', fs)
        await E("setFontScale('m')")
        st = await E("(() => { const d = {}; ['brainy','sudoku','pattern','number','quiz','rotate','fold','cube','blocks'].forEach(k => d[k] = {}); appState.clearRule = 'all'; const a = clearInfo(d).ok; appState.clearRule = 'core'; const b = clearInfo(d); appState.clearRule = 'seven'; const c = clearInfo(d).ok; delete d.blocks; delete d.cube; delete d.fold; appState.clearRule='core'; const e = clearInfo(d).ok; appState.clearRule = 'all'; return {a, b: b.ok, t: b.target, c, e}; })()")
        check('올클리어 기준(13종/두뇌5+공간4/아무 7종)', st == {'a': False, 'b': True, 't': 9, 'c': True, 'e': False}, st)
        await E("closeSettings()")
        await E("openStatsModal()")
        st = await E("({wk: document.getElementById('stats-week').innerText, sp: document.querySelectorAll('#stats-games svg').length, bt: document.getElementById('badges-title').textContent})")
        check('통계: 주간 리포트·실력 그래프·배지 개수', '주간 리포트' in st['wk'] and 'Lv.' in st['wk'] and st['sp'] >= 0 and '/' in st['bt'], st)
        await page.screenshot(path=str(_SHOTS / f'shot_stats.png'), full_page=True)
        await E("closeStatsModal()")
        for k in ['pattern', 'quiz', 'number']:
            await E(f"goHub(); openGame('{k}')")
            await page.wait_for_timeout(300)
            await page.screenshot(path=str(_SHOTS / f'shot_{k}.png'))
        await E("goHub()")

        # ---- 다크 모드 ----
        await E("document.documentElement.classList.add('dark')")
        await E("openGame('cube')")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(_SHOTS / f'shot_cube_dark.png'))
        await E("goHub(); activeDateKey = formatDateKey(new Date(2026,11,5)); renderHub(); openGame('brainy')")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(_SHOTS / f'shot_brainy_dark.png'))
        await E("goHub(); openGame('sudoku')")
        await page.wait_for_timeout(300)
        await page.screenshot(path=str(_SHOTS / f'shot_sudoku_dark.png'))
        for k in ['pattern', 'quiz', 'number']:
            await E(f"goHub(); openGame('{k}')")
            await page.wait_for_timeout(300)
            await page.screenshot(path=str(_SHOTS / f'shot_{k}_dark.png'))
        await E("goHub(); openStatsModal()")
        await page.screenshot(path=str(_SHOTS / f'shot_stats_dark.png'), full_page=True)
        await E("closeStatsModal()")

        check('런타임 오류 없음', not errors, errors)
        await b.close()

    for name, ok, detail in results:
        print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {detail}'))

asyncio.run(main())
