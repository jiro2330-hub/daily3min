/* 데일리 챌린지 — 시작
   (index.html에서 나눈 파일: core → hub → classic → init 순서로 읽음) */
/* =========================================================================
   INIT
========================================================================= */
window.onload = function () {
  if (!QUIZ_POOL.length || !window.D3_QUIZ_BANK || typeof SPATIAL === 'undefined' || typeof generateSudoku === 'undefined') {
    alert('게임 파일(data·games 폴더)을 찾을 수 없습니다. index.html과 data·games 폴더를 같은 위치에 두세요.');
    return;
  }
  if (new URLSearchParams(location.search).has('dev')) document.getElementById('dev-tools').classList.remove('hidden');
  refreshStreak();
  if (appState.xp == null) { backfillXp(); saveState(); }
  applyPreferences();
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
  // 브라우저가 저장 공간을 정리할 때 기록이 지워지지 않도록 요청 (지원하는 브라우저만)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkDayRollover();
  });
};
