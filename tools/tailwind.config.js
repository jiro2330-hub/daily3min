// Tailwind CSS 빌드 설정 — index.html의 클래스를 읽어 app.css를 만듭니다.
// 빌드 (저장소 폴더에서): npx tailwindcss@3 -c tools/tailwind.config.js -i tools/tailwind.css -o app.css --minify
module.exports = {
  content: { relative: true, files: ['../index.html', '../games/*.js', '../js/*.js'] },
  darkMode: 'class',
  // 터치 화면에서는 hover: 효과를 쓰지 않음 — 보기를 누른 뒤 다음 문제의 같은 자리 보기에 테두리가 남던 문제
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Pretendard', 'Noto Sans KR', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
      }
    }
  }
};
