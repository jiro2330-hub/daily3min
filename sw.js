// 퍼즐 도장깨기 — 서비스 워커 (홈 화면 설치·오프라인 지원)
// 같은 사이트 파일은 '네트워크 우선': 온라인이면 항상 최신 문제·코드를 받고, 오프라인이면 마지막으로 받은 것을 씀.
// 글꼴(fonts/)은 '캐시 우선' — 바뀌지 않는 파일이라 한 번 받으면 다시 받지 않음.
const CACHE = 'd3m-v41'; // 아이콘·핵심 파일이 바뀌면 숫자를 올림
const CORE = [
  './',
  'index.html',
  'app.css',
  'css/custom.css',
  'fonts/pretendard/pretendard.css',
  'js/core.js',
  'js/hub.js',
  'js/tutorial.js',
  'js/classic.js',
  'js/init.js',
  'manifest.webmanifest',
  'data/quiz.js',
  'data/quiz_bank.js',
  'games/sudoku.js',
  'games/spatial.js',
  'games/spatial2.js',
  'games/brainy.js',
  'games/pattern.js',
  'games/nonogram.js',
  'games/maze.js',
  'games/memory.js',
  'data/brainy.js',
  'icons/icon-192.png',
  'icons/icon-180.png'
];

self.addEventListener('install', event => {
  // cache:'reload' — 브라우저 HTTP 캐시(GitHub Pages max-age=600)를 거치지 않고 새 파일을 받음
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin && url.pathname.includes('/fonts/')) {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  if (url.origin === self.location.origin) {
    event.respondWith(
      // HTTP 캐시를 거치지 않음(옛 JS가 새 캐시에 섞이는 것 방지). 주소의 ?vs= 등은 캐시 키에서 뺌.
      fetch(new Request(req, { cache: 'no-cache' }))
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined))
        )
    );
  }
});
