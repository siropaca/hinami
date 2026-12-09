// How the concepts are grouped on the page. The set-aside concepts are drawn only with ?all=1.
window.SKETCH_GROUPS = [
  { id: 'ref', title: 'いまのアプリ (比べるため)' },
  {
    id: 'pick',
    title: '残した案',
    note: '観点の違う 5 人が 10 案を起こし、デザイナー 3 人と好みの違う利用者役 4 人 (お酒を飲まない会社員、ワインと日本酒が好きな人、比べない子育て中の人、文字を大きくして使う 60 代) が、1 案ずつ使えるかを判断しました。誰からも「使えない」と言われなかった 4 案を、指摘を直して 3 案にしています (よく似た 2 案は 1 つに合わせました)。見送った 7 案とレビューは、ページの下の「見送った案も見る」で開けます。',
  },
]
if (new URLSearchParams(location.search).get('all') === '1') {
  window.SKETCH_GROUPS.push({
    id: 'seen',
    title: '見送った案と、元にした案 (レビューの記録)',
    note: '○ は使える (使いたい)、△ は直せば使える、× は使えない。7 人の判断の数です。',
  })
}
