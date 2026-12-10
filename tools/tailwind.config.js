// Tailwind CSS 빌드 설정 — index.html의 클래스를 읽어 app.css를 만듭니다.
// 빌드 (저장소 폴더에서): npx tailwindcss@3 -c tools/tailwind.config.js -i tools/tailwind.css -o app.css --minify
module.exports = {
  content: { relative: true, files: ['../index.html', '../games/*.js', '../js/*.js'] },
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Pretendard', 'Noto Sans KR', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
      }
    }
  }
};
