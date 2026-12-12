// The recommended concept: the 4 concepts that reached the same frame (ios-1, system-2, paper-1,
// play-1), with the reviews' fixes folded in.
Sketch.add({
  key: 'pick',
  group: 'pick',
  letter: 'a',
  name: '紙は 1 つの役、片付けは紙の下の決まった行',
  lens: '4 案をまとめ、レビューで直した',
  idea:
    'カードの紙は「押して開く」か「その場で答える」の 1 つの役だけにし、片付ける言葉は紙のすぐ下の 1 行に出します。行の右端はどのカードも「いまは片付ける」(あとで / 閉じる) で、2 つ目を持つカードだけ、その左に 24pt 離して「好みに入れない」「もう出さない」を置きます。前に「強いて言えば b か e、ただカードごと押せる作りと相性が悪い」と言われた所を、ボタンを紙の外に出して解いた形です。',
  points: [
    '紙: 開くカードは紙全体を押すと開き、右に › を置く。好みの1問とはじめのヒントの紙は押しても何も起きない。紙の中で押せるのは 4 つの好みの印だけ (44pt)',
    '柱: 1 行目は左の見出しだけにする。片付ける言葉が抜けて、柱は見出しの役だけになる',
    '片付ける行: 紙のすぐ下、高さ 44pt、右寄せ。右端はいつも あとで / 閉じる、その左に 好みに入れない / もう出さない。右に寄せるのは、言葉の数が 1 つでも 2 つでも、右端がどのカードでも同じ所に来るため。2 つは同じ色と大きさ (押せる言葉の金、13pt) で、毎日押す人もいるため薄くしない。間は 24pt あけて押し間違えを防ぐ',
    '身ぶりは使わない: 好みの1問を横に払うと「合わなかった」と紛れ、縦のスクロールとも取り合うため。どの操作も見えている言葉で押す',
    '押したあと: あとで / 閉じるは紙と行がすぐ畳まれ、次のカードがあれば同じ所に上がる。片付ける行は紙より 0.5 秒遅れて出す (続けて押して次まで片付けないため。押せない間が見えるように)。好みに入れない / もう出さないは、その場で 1 行の「…好みに入れません。 取り消す」に替わり、次に日々を開くまで残す (時間で消さない)。その間、次のカードは出さない (一度に 1 枚の決まりを守る)',
    '読み上げ: 紙を 1 つの要素として「特製醤油らーめんは、いかがでしたか？ 麺屋 ひかり、昨日」と読み、印 4 つ、「この品は、好みに入れない」「あとで答える」の順。紙のカスタムアクション (ローターで選ぶ操作) にも同じ 2 つを並べる。片付けたら、読み上げを次の要素へ移し、畳んだあとの 1 行を読む',
    '文字を大きくしたとき: 4 つの印は 2 つずつ 2 段に組む。片付ける行が 1 行に入らなければ縦に積み、「いまは片付ける」をいちばん下の右に残す',
    '採るときに直す決まり: direction.md の「まとまりの下で右に寄せた言葉は、別の画面へ進む」を、「まとまりの下の右は、そのまとまりへの操作 (進む、片付ける)」に改める。言葉で区別できるので、色は分けない',
  ],
  refs: [
    'Material Design 3 の Card (押せるカードにボタンを置かない)',
    'Hinge (答えは中身の中、飛ばすはいつも同じ位置)',
    'iOS の通知とウィジェット (紙は開くだけ)',
    'NN/g「Dangerous UX」(結果の違う操作を離す)',
    'Apple HIG Accessibility (accessibilityPerformEscape)',
  ],
  verdict:
    'レビュー: 骨組みが同じ 4 案は、デザイナー 3 人がそろって「直せば採れる」とした。ios-1 は利用者役 4 人とも「使いたい」、system-2 は 3 人が「使いたい」。直した所は、言葉だけで組む (丸や枠をやめる)、右に寄せて右端をどのカードも同じにする、2 つを同じ強さにして 24pt 離す、払う身ぶりを外す、取り消しを時間で消さない、の 5 つ。まとめ直した形も、別のデザイナーに「直せば採れる」とされ、その指摘 (右に寄せる理由、取り消しが残る間の次のカード、押せない 0.5 秒の見せ方、右の言葉の決まりとの食い違い) を入れた。見た目はいまのカードに近く、変わったのは主に決まりの方だ、という指摘も受けている。',
  css: `
    .k-pick .pk-paper { background: var(--surface); border-radius: 6px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .k-pick .pk-paper.opens { cursor: pointer; transition: transform .12s; }
    .k-pick .pk-paper.opens:active { transform: scale(.99); }
    .k-pick .pk-head { font-size: 12px; line-height: 18px; color: var(--sub); }
    .k-pick .pk-row { display: flex; gap: 12px; align-items: center; }
    .k-pick .pk-lead { width: 60px; flex: none; display: flex; justify-content: center; }
    .k-pick .pk-lead img { width: 60px; height: 60px; }
    .k-pick .pk-lead .minialbum img { width: 30px; height: 30px; }
    .k-pick .pk-words { flex: 1; min-width: 0; }
    .k-pick .pk-title { font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
    .k-pick .pk-note { font-size: 13px; line-height: 21px; color: var(--sub); }
    .k-pick .pk-fwd { width: 14px; height: 14px; color: var(--sub); flex: none; }
    .k-pick .stamps { margin-top: 2px; }
    .k-pick .fst { min-height: 44px; }
    .k-pick .pk-put { animation: pk-late .2s .5s both; display: flex; justify-content: flex-end; align-items: center; gap: 24px; height: 44px; }
    .k-pick .pk-put button { font: 500 13px/1 -apple-system, "Hiragino Sans", sans-serif; color: var(--gold); background: none; border: 0; height: 44px; min-width: 44px; padding: 0 2px; cursor: pointer; }
    @keyframes pk-late { from { opacity: 0 } to { opacity: 1 } }
  `,
  render(card, api) {
    const wrap = api.el('<div class="pk"></div>')
    const opens = card.type !== 'feeling' && Boolean(card.opens)
    const paper = api.el(`<div class="pk-paper${opens ? ' opens' : ''}">
      <div class="pk-head">${card.head}</div>
      <div class="pk-row">${api.lead(card) ? '<div class="pk-lead"></div>' : ''}
        <div class="pk-words"><div class="pk-title">${card.title}</div>${card.note || card.aside ? `<div class="pk-note">${card.note ?? card.aside}</div>` : ''}</div>
        ${opens ? `<span class="pk-fwd">${api.icons.forward}</span>` : ''}</div></div>`)
    const lead = api.lead(card)
    if (lead) paper.querySelector('.pk-lead').append(lead)
    if (card.answers) paper.append(api.stamps())
    if (opens) paper.addEventListener('click', () => api.open())
    const put = api.el('<div class="pk-put"></div>')
    if (card.never) {
      const b = api.el(`<button type="button" aria-label="${card.never.long}">${card.never.label}</button>`)
      b.addEventListener('click', () => api.never())
      put.append(b)
    }
    const d = api.el(`<button type="button" aria-label="${card.dismiss.a11y ?? card.dismiss.label}">${card.dismiss.label}</button>`)
    d.addEventListener('click', () => (card.type === 'feeling' ? api.later() : api.close()))
    put.append(d)
    wrap.append(paper, put)
    return wrap
  },
  after(kind, card, api, label) {
    if (kind === 'never') return undefined
    api.collapse()
    api.toast(
      kind === 'answered'
        ? `「${label}」を付けました`
        : '片付けました (次のカードがあれば、ここに上がります)',
    )
    return null
  },
})
