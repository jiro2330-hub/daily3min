/* 데일리 챌린지 — 시작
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
  if (new URLSearchParams(location.search).has('dev')) document.getElementById('dev-tools').classList.remove('hidden');
  refreshStreak();
  // 누적 출석일(예전 기록에서 한 번 채움)
  if (appState.attendDays == null) appState.attendDays = Object.values(appState.days || {}).filter(d => GAME_KEYS.some(k => d && d[k])).length;
  // 올클리어 기준: 새 사용자는 '오늘의 3판', 예전 사용자는 지금 기준(직접 고른 적 없으면 13종 모두) 그대로
  if (!appState.clearRule) appState.clearRule = appState.attendDays > 0 ? 'all' : 'trio';
  // '13종 정복' 배지: 예전에 하루 13종을 다 푼 적이 있으면 조용히 줌
  if (!appState.badges.includes('all13') && Object.values(appState.days || {}).some(d => GAME_KEYS.every(k => d && d[k]))) appState.badges.push('all13');
  if (appState.shieldJustUsed) {
    const n = appState.shieldJustUsed; delete appState.shieldJustUsed;
    setTimeout(() => showToast(`못 푼 ${n}일은 보호권으로 메워 연속 기록을 지켰어요`), 1200);
  }
  saveState();
  // 방문한 날 기록(최근 120일) — 재방문(D1·D7·D30) 측정용, 기기 밖으로 보내지 않음
  appState.visits = Array.isArray(appState.visits) ? appState.visits : [];
  if (!appState.firstOpen) appState.firstOpen = REAL_TODAY_KEY;
  if (appState.visits[appState.visits.length - 1] !== REAL_TODAY_KEY) { appState.visits.push(REAL_TODAY_KEY); appState.visits = appState.visits.slice(-120); saveState(); }
  if (appState.xp == null) { backfillXp(); saveState(); }
  applyPreferences();
  // 기기의 다크 모드 설정이 바뀌면 바로 따라감 (테마를 "기기 설정 따름"으로 둔 경우)
  try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (appState.theme === "system") applyPreferences(); }); } catch (e) {}
  const vsParam = new URLSearchParams(location.search).get('vs');
  const vsGot = vsParam ? receiveVs(vsParam) : null;
  if (vsParam) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  renderHub();
  if (vsGot) setTimeout(() => openVs(0), 300);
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
  document.addEventListener('visibilitychange', () => {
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
