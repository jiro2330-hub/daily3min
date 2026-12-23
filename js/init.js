/* 퍼즐 도장깨기 — 시작
   (index.html에서 나눈 파일: core → hub → classic → init 순서로 읽음) */
/* =========================================================================
   INIT
========================================================================= */
window.onload = function () {
  if (!QUIZ_POOL.length || !window.D3_QUIZ_BANK || typeof SPATIAL === 'undefined' || typeof generateSudoku === 'undefined') {
    alert('게임 파일(data·games 폴더)을 찾을 수 없어요. index.html과 data·games 폴더를 같은 곳에 두세요.');
    return;
  }
  document.documentElement.classList.toggle('ads-on', Boolean(MONEY.ads));
  document.documentElement.classList.toggle('pass-on', Boolean(MONEY.pass));
  document.documentElement.classList.toggle('no-vs', !GAME_URL); // 공유 링크가 없으면(토스 빌드 준비 전) 도전장 버튼 숨김
  if (new URLSearchParams(location.search).has('dev')) document.getElementById('dev-tools').classList.remove('hidden');
  refreshStreak();
  compactOld(120); // 120일 지난 날의 끝내지 못한 진행 기록 정리 (결과는 남김)
  // 누적 출석일(예전 기록에서 한 번 채움)
  if (appState.attendDays == null) appState.attendDays = Object.values(appState.days || {}).filter(d => GAME_KEYS.some(k => d && d[k])).length;
  // 목표는 두 단계로 통일: 오늘 완료(3판) + 오늘 완주(13종). 예전 '올클리어 기준' 설정은 더 쓰지 않음
  appState.clearRule = 'trio';
  // 이달의 도장판(2-C) 이전 기록: 3판을 끝낸 날 중 앱을 연 날(visits)이거나 그날 올클리어가 기록된 날은 '그날 찍은 도장'으로 봄 (한 번만)
  if (!appState.stampMig1) {
    const vis = new Set(appState.visits || []);
    Object.entries(appState.days || {}).forEach(([dk, d]) => { if (d && !d.stampLive && trioDone(d, dk) >= 3 && (vis.has(dk) || d.allClearRecorded)) d.stampLive = true; });
    if (fullClearDays() >= 10 && !appState.badges.includes('full_10')) appState.badges.push('full_10');
    appState.stampMig1 = true;
  }
  // 오늘 이미 3판을 끝냈는데(예전 기준 사용자) 도장이 없으면 찍어 줌
  { const t = appState.days[REAL_TODAY_KEY]; if (t && trioDone(t, REAL_TODAY_KEY) >= 3 && !t.stampLive) t.stampLive = true; }
  // '13종 정복' 배지: 예전에 하루 13종을 다 푼 적이 있으면 조용히 줌
  if (!appState.badges.includes('all13') && Object.values(appState.days || {}).some(d => GAME_KEYS.every(k => d && d[k]))) appState.badges.push('all13');
  if (appState.shieldJustUsed) {
    const n = appState.shieldJustUsed; delete appState.shieldJustUsed;
    setTimeout(() => showToast(`못 푼 ${n}일은 보호권으로 메워 연속 기록을 지켰어요`), 1200);
  }
  saveState();
  // 방문한 날 기록(최근 120일) — 재방문(D1·D7·D30) 측정용, 기기 밖으로 보내지 않음
  recordVisit();
  if (appState.xp == null) { backfillXp(); saveState(); }
  applyPreferences();
  // 기기의 다크 모드 설정이 바뀌면 바로 따라감 (테마를 "기기 설정 따름"으로 둔 경우)
  try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (appState.theme === "system") applyPreferences(); }); } catch (e) {}
  const vsParam = new URLSearchParams(location.search).get('vs');
  const vsGot = vsParam ? receiveVs(vsParam) : null;
  if (vsParam) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  renderHub();
  if (vsGot) setTimeout(() => openVs(0), 300);
  // 처음 온 사람은 허브를 거치지 않고 오늘의 3판 첫 판을 바로 시작 (닫기·뒤로 가기로 허브에 돌아감)
  else if (!appState.autoStarted && !appState.lastPlayedDate && (appState.attendDays || 0) === 0 && !hasAnyPlay(appState.days[REAL_TODAY_KEY]) && !(navigator.webdriver && !window.D3_FORCE_AUTOSTART)) { // 자동 검사(webdriver)에서는 D3_FORCE_AUTOSTART일 때만
    appState.autoStarted = true; saveState();
    setTimeout(() => openGame(trioFor(REAL_TODAY_KEY)[0]), 250);
  }
  updateMidnightCountdown();
  setInterval(updateMidnightCountdown, 1000);
  // 홈 화면 설치·오프라인용 서비스 워커 (웹 서버에서 열었을 때만)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // 한 화면 안전장치: 내용이 화면보다 정말 클 때만 그 화면에 스크롤 허용
  let fitRaf = 0;
  const fitGuard = () => { fitRaf = 0;
    document.querySelectorAll('#app > [id^="screen-"]').forEach(el => {
      if (el.id === 'screen-main' || el.classList.contains('hidden')) { el.classList.remove('fit-overflow'); return; }
      const over = el.classList.contains('fit-overflow') ? el.scrollHeight > el.clientHeight + 1 : el.scrollHeight > el.clientHeight + 4;
      el.classList.toggle('fit-overflow', over);
      if (!over) el.scrollTop = 0;
    });
  };
  const queueFit = () => { if (!fitRaf) fitRaf = requestAnimationFrame(fitGuard); };
  new MutationObserver(queueFit).observe(document.getElementById('app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', queueFit);
  // 손가락 두 개로 확대·축소 막기 (iOS 사파리는 viewport 설정을 무시하므로 직접 막음)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  // 브라우저가 저장 공간을 정리할 때 기록이 지워지지 않도록 요청 (지원하는 브라우저만)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // 터치로 누른 버튼은 곧바로 포커스를 놓음 — 화면을 다시 그릴 때 같은 자리의 새 보기에 강조가 남지 않게
  document.addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.pointerType !== 'mouse') setTimeout(() => b.blur(), 0); }, true);
  // 다른 탭에서 기록이 바뀌면 다시 읽음 (나중에 저장한 탭이 먼저 끝낸 탭의 기록을 덮지 않게)
  window.addEventListener('storage', e => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try { appState = sanitizeState(JSON.parse(e.newValue)); } catch (err) { return; }
    if (isHubVisible()) renderHub();
  });
  // 잠들었다 깨어난 탭: 저장소에 더 새 기록이 있으면 그걸 읽음 (storage 이벤트를 못 받은 경우)
  const reloadIfNewer = () => {
    try {
      const st = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (st && st.savedAt && st.savedAt > (appState.savedAt || 0)) { appState = sanitizeState(st); if (isHubVisible()) renderHub(); }
    } catch (err) {}
  };
  window.addEventListener('pageshow', reloadIfNewer);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) reloadIfNewer();
    if (!document.hidden) checkDayRollover();
  });
};

/* =========================================================================
   뒤로 가기 (안드로이드 뒤로 버튼·브라우저 뒤로·토스 뒤로 가기)
   - 위에 떠 있는 것부터 닫음: 튜토리얼 → 창(모달) → 게임 화면(허브로) → 허브에서는 나가기 확인
   - 방문 기록에 '가드' 한 칸을 늘 깔아 두고, 뒤로 가기가 오면 다시 깔아서 앱을 떠나지 않게 함
   - 나가기: 토스 빌드에서는 window.D3_EXIT(토스 SDK 닫기)를 부름
========================================================================= */
const BACK_CLOSERS = {
  'modal-exit': () => closeExitConfirm(),
  'modal-dayend': () => closeDayEnd(),
  'modal-ad': () => {},                       // 광고 중에는 뒤로 가기로 닫지 않음
  'modal-result': () => closeResultModalAndGoHub(),
  'modal-image': () => closeImageModal(),
  'modal-settings': () => closeSettings(),
  'modal-rank': () => closeRanking(),
  'modal-nick': () => document.getElementById('modal-nick').classList.add('hidden'),
  'modal-qreview': () => document.getElementById('modal-qreview').classList.add('hidden'),
  'modal-vs': () => closeVs(),
  'modal-help': () => closeHelp(),
  'modal-stats': () => closeStatsModal(),
  'modal-archive-unlock': () => closeArchiveUnlockModal(),
  'modal-pass': () => closePassModal()
};
let backLeaving = false;
function pushBackGuard() { try { history.pushState({ d3: 1 }, ''); } catch (e) {} }
function openExitConfirm() { document.getElementById('modal-exit').classList.remove('hidden'); }
function closeExitConfirm() { document.getElementById('modal-exit').classList.add('hidden'); }
function exitApp() {
  closeExitConfirm();
  if (typeof window.D3_EXIT === 'function') { window.D3_EXIT(); return; }
  backLeaving = true;
  history.go(-2); // 가드 앞의 페이지로
  // 앞 페이지가 없으면(홈 화면 앱·새 탭) 이동이 일어나지 않음 → 가드를 다시 살림
  setTimeout(() => { if (backLeaving) { backLeaving = false; pushBackGuard(); showToast('여기서는 앱을 직접 닫아 주세요'); } }, 600);
}
function handleBack() {
  if (typeof tutor !== 'undefined' && tutor) { tutorEnd(); return; }
  // 가장 위(z가 큰) 창부터 닫음
  const open = Object.keys(BACK_CLOSERS)
    .map(id => document.getElementById(id))
    .filter(el => el && !el.classList.contains('hidden'))
    .sort((a, b) => (parseInt(getComputedStyle(b).zIndex, 10) || 0) - (parseInt(getComputedStyle(a).zIndex, 10) || 0));
  if (open.length) { BACK_CLOSERS[open[0].id](); return; }
  if (!isHubVisible()) { goHub(); return; }
  openExitConfirm();
}
window.addEventListener('load', () => {
  pushBackGuard();
  window.addEventListener('popstate', () => {
    if (backLeaving) return;
    pushBackGuard();
    handleBack();
  });
});
