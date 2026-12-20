"""퍼즐 도장깨기 전체 검사. 사용법: python tools/tests/run_all.py
필요: pip install playwright  →  python -m playwright install chromium
FAIL이 한 줄이라도 있으면 끝에 실패로 표시합니다."""
import subprocess, sys, pathlib
here = pathlib.Path(__file__).parent
total_fail = 0
for name in ['test2', 'test_rank', 'test_vs', 'test_wk', 'test_bk', 'test_nono', 'test_bonus', 'test_policy', 'test_hub', 'test_2a', 'bank_snapshot', 'episode_snapshot']:
    r = subprocess.run([sys.executable, str(here / f'{name}.py')], capture_output=True, text=True, encoding='utf-8', errors='replace')
    out = r.stdout + r.stderr
    fails = [l for l in out.splitlines() if l.startswith('FAIL') or 'Error' in l]
    bad = len(fails) + (1 if r.returncode else 0)
    total_fail += bad
    print(f"{'OK' if not bad else 'NG'}  {name}: PASS {out.count('PASS')}, FAIL {len(fails)}")
    for l in fails[:8]: print('     ', l)
print('\n한 화면 넘침 검사(fit_check) — {} 이면 넘치는 화면 없음. 값은 [세로 넘침px, 가로 넘침px, 문서 넘침px]')
r = subprocess.run([sys.executable, str(here / 'fit_check.py')], capture_output=True, text=True, encoding='utf-8', errors='replace')
last = r.stdout.strip().splitlines()[-1] if r.stdout.strip() else ''
print(last or r.stderr[-500:])
import json as _json
try:
    _fit = _json.loads(last)
    _bad = any(v for v in _fit.values()) if isinstance(_fit, dict) else True
except Exception:
    _bad = True
if _bad:
    total_fail += 1
    print('NG  fit_check: 넘치는 화면이 있음(화면마다 {} 이어야 통과)')
print('\n결과:', '모두 통과' if total_fail == 0 else f'실패 {total_fail}건')
sys.exit(1 if total_fail else 0)
