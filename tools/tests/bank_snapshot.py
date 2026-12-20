"""문제은행 '추가만' 검사: 이미 있는 문항(번호)의 출제 내용이 바뀌거나 문항이 지워지면 실패.
지난 회차는 문제 번호로 기록되므로, 중간 삽입·정렬·삭제를 하면 지난 회차 문제가 달라짐.
해설(exp·ex)·힌트(hint) 문구는 검사하지 않음(말투 정리 허용). 새 문항을 맨 뒤에 추가한 뒤:
  python tools/tests/bank_snapshot.py --update   → 기준값 갱신"""
import json, sys, hashlib, subprocess, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SNAP = ROOT / 'tools' / 'tests' / 'bank_snapshot.json'
JS = r"""
global.window = {};
require(%s); require(%s); require(%s);
const crypto = require('crypto');
const h = o => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const out = {
  quiz: window.D3_QUIZ.map(x => h([x.cat, x.q, x.opts, x.ans, x.since || ''])),
  tt: window.D3_QUIZ_BANK.tt.map(x => h([x.key, x.point, x.q, x.opts, x.ans, x.since || ''])),
  voc: window.D3_QUIZ_BANK.voc.map(x => h([x.key, x.point, x.q, x.opts, x.ans, x.since || ''])),
  brainy: window.D3_BRAINY.map(x => h([x.id, x.q, x.a, x.since || '', x.diff || ''])),
};
process.stdout.write(JSON.stringify(out));
""" % tuple(json.dumps(str(ROOT / f)) for f in ['data/quiz.js', 'data/quiz_bank.js', 'data/brainy.js'])
cur = json.loads(subprocess.run(['node', '-e', JS], capture_output=True, text=True, check=True).stdout)
if '--update' in sys.argv or not SNAP.exists():
    if SNAP.exists():
        old = json.loads(SNAP.read_text(encoding='utf-8'))
        for k, arr in old.items():
            if cur[k][:len(arr)] != arr: print('FAIL 기준 갱신 거부: 기존 문항이 바뀜 →', k); sys.exit(1)
    SNAP.write_text(json.dumps(cur), encoding='utf-8'); print('PASS 기준값 저장', {k: len(v) for k, v in cur.items()}); sys.exit(0)
old = json.loads(SNAP.read_text(encoding='utf-8'))
bad = 0
for k, arr in old.items():
    now = cur.get(k, [])
    if len(now) < len(arr): print(f'FAIL {k}: 문항 수가 줄었음 {len(arr)} → {len(now)}'); bad += 1; continue
    diff = [i for i, (a, b) in enumerate(zip(arr, now)) if a != b]
    if diff: print(f'FAIL {k}: 기존 문항이 바뀜(번호 {diff[:10]})'); bad += 1
    else: print(f'PASS {k}: 기존 {len(arr)}문항 그대로 (+{len(now) - len(arr)} 추가)')
sys.exit(1 if bad else 0)
