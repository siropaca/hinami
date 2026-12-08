// a with the put-away actions moved to the paper's top right (the maker's direction, 2026-12-08):
// a 「…」 menu when the card has two (あとで and 好みに入れない), a 「×」 when it has only 閉じる.
// No row under the paper.
Sketch.add({
  key: 'menu',
  group: 'pick',
  letter: 'b',
  name: '片付ける言葉を、紙の右上にまとめる (2 つなら「…」、1 つなら ×)',
  lens: '作り手の指示で a から作った',
  extraCards: ['feelingLong', 'yearlyLong'],
  idea:
    '紙は a と同じく、押して開くか、その場で答えるかの 1 つの役だけにします。片付ける操作は紙の下に出さず、どのカードも紙の右上の同じ所に置きます。片付け方が 2 つあるカード (好みの1問、毎年の楽しみ) は「…」のメニューにし、上に「いまは片付ける」(あとで答える / 今日は閉じる)、線で区切って下に 2 つ目 (好みに入れない / もう出さない) を置きます。「閉じる」しかないカードは、メニューにせず × を置きます。紙の下の行がなくなり、カードは紙 1 枚になります。',
  points: [
    '右上: どのカードも、柱の右の同じ所に、片付ける操作を 1 つ置く。片付け方が 2 つなら「…」、1 つなら ×。どちらも墨の薄い色で、ふだんから同じ薄い下地 (直径 28pt の正円。楕円は潰れて崩れたように見えるため) を敷き、片付ける所だと見えるようにする。× (9pt 角) と点 3 つ (幅 15pt) は、見た目の重さをそろえる。押せる所は 44pt。押せる所は、紙 (開く)、好みの印 (答える)、右上の 1 つの 3 つだけ',
    'メニュー: 上に いまは片付ける (好みの1問は「あとで答える」、毎年の楽しみは「今日は閉じる」)、線で区切って下に 好みに入れない / もう出さない と、何が起きるかの 1 行 (「この品には答えず、好みのタブにも入れません。設定から戻せます。」「この品は、毎年の楽しみに出しません。」。「合わなかった」と読み違えないため)。操作の数は a と同じで、品の「…」(直す、この品を消すなど) と同じシートにはしない',
    'メニューの形: アプリのほかの「…」(アルバム) と同じ、ガラスのメニュー。いちばん上に品の名前を小さく出す (メニューが問いの文を覆うため。iOS のメニューの題)。メニューの外を押すと、閉じるだけで、下の紙やボタンは動かない (iOS のメニューと同じ)',
    '紙を押す所とぶつけない: 右上の「…」と × は紙の角の 44pt を押す所にし、そこを押しても紙は縮まず、開かない。本番では、その周り 8pt も紙を押す所から外し、少しずれて押しても紙が開かないようにする',
    '× にする理由: アプリでは、閉じるは右上の × にそろえている (シートと全画面の画面)。1 つしかない操作をメニューに入れると、2 回押さないと閉じられないため',
    '押したあと: あとで答える / 閉じるは、紙がすぐ畳まれ、次のカードがあれば同じ所に上がる。上がってきたカードの右上は 0.5 秒遅れて出し、その間は押せない (続けて押した指で、次のカードまで閉じないため。a の片付ける行と同じ考え)。好みに入れない / もう出さないは、確かめずにすぐ 1 行の「…好みに入れません。 取り消す」に替わり、次に日々を開くまで残す (a と同じ)',
    '片付けなくてもよい: 好みの1問は、答えずに下へスクロールしてもかまわない。はじめての問いにだけ「答えなくても大丈夫です。右上の「…」から、あとにできます。」と添える (片付け方が見えないと、早く消したい人が「ふつう」を押して済ませ、好みが乱れるため)。片付けるのが 2 回押す操作になる分、放っておいても困らない作りにする (放っておいた問いがいつ下がるかは、レビューで出た「日が替われば下げる」の考えと合わせて決める)',
    '読み上げ: 右上は本文のあとに読む。「…」は「その他の操作」と読み、ヒントで中身 (あとで答える、好みに入れない) を添える。× は「お知らせを閉じる」のように何を閉じるかまで読む。紙のカスタムアクション (ローターで選ぶ操作) にも「あとで答える」「好みに入れない」を並べる。片付けたら、読み上げを次の要素へ移し、畳んだあとの 1 行を読む',
    '品の名前が長いとき: 畳んだあとの 1 行は、名前を省かずに折り返す。「取り消す」は右に 1 行のまま残し、言葉の高さの真ん中にそろえる (押せる所は 44pt)。メニューの上の品の名前も、省かずに折り返す',
    '文字を大きくしたとき: 柱の右に「…」と × の分をあけ、見出しは折り返す。メニューの添え書きも折り返す。畳んだあとの 1 行で「取り消す」の横に言葉が 4 字も入らなくなったら、「取り消す」を言葉の下の右に移す',
    '採るときに直す決まり: direction.md のカードの操作の決まりに「日々のいちばん上のカードの片付ける操作は、紙の右上に置く。2 つなら「…」、1 つなら ×」と書く',
  ],
  refs: [
    'YouTube のホーム (押せる動画のカードの「⋮」に「興味なし」)',
    'Instagram のフィード (投稿の右上の「…」に「興味なし」)',
    'Apple News (記事のカードの「…」に「この種類の記事を減らす」)',
    'iOS のメニューの区切りと添え書き (UIMenu の displayInline と subtitle)',
  ],
  verdict:
    'レビュー: デザイナー 1 人に 2 回見てもらい、2 回とも「直せば使える」。「閉じる」だけのカードを × にするのは、レビューでも同じ結論だった (1 つの操作をメニューに入れると、いちばん多い操作が 2 回押しになり、中に閉じるがあるとも思いにくい)。「…」と × は形がはっきり違い、日々に出るカードは 1 枚なので、混ざって見えることはまずないとされた。直した所は、言葉 (「好みの材料」は食材と読めるので言い換え、「もう出さない」の主語を品にそろえ、メニューの上に品の名前)、右上に薄い下地を敷いて × と点の重さをそろえる、上がってきたカードの右上を 0.5 秒遅れて出す、右上を押しても紙が縮まない、読み上げ (2 本指の Z をやめ、ローターの操作に並べる)、はじめての問いに「答えなくても大丈夫です」と添える、の 6 つ。残る心配は、放っておいた問いがいつ下がるかがまだ決まっていないこと。',
  css: `
    .k-menu .mn-paper { position: relative; background: var(--surface); border-radius: 6px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .k-menu .mn-paper.opens { cursor: pointer; transition: transform .12s; }
    .k-menu .mn-paper.opens:active:not(:has(.mn-more:active)) { transform: scale(.99); }
    .k-menu .mn-head { font-size: 12px; line-height: 18px; color: var(--sub); padding-right: 36px; }
    .k-menu .mn-more { position: absolute; top: 3px; right: 2px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; background: none; border: 0; color: var(--sub); cursor: pointer; border-radius: 22px; }
    .k-menu .mn-more span { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pill); transition: background .15s; }
    .k-menu .mn-more svg { width: 20px; height: 20px; }
    .k-menu .mn-x svg { width: 18px; height: 18px; }
    .k-menu .mn-x svg * { stroke-width: 2; }
    .k-menu .mn-more { animation: mn-late .2s .5s both; }
    @keyframes mn-late { from { opacity: 0; pointer-events: none } to { opacity: 1; pointer-events: auto } }
    .k-menu .mn-more:active span, .k-menu .mn-more.on span { background: var(--rule); color: var(--ink); }
    .k-menu .mn-row { display: flex; gap: 12px; align-items: center; }
    .k-menu .mn-lead { width: 60px; flex: none; display: flex; justify-content: center; }
    .k-menu .mn-lead img { width: 60px; height: 60px; }
    .k-menu .mn-lead .minialbum img { width: 30px; height: 30px; }
    .k-menu .mn-words { flex: 1; min-width: 0; }
    .k-menu .mn-title { font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
    .k-menu .mn-note { font-size: 13px; line-height: 21px; color: var(--sub); }
    .k-menu .mn-fwd { width: 14px; height: 14px; color: var(--sub); flex: none; }
    .k-menu .stamps { margin-top: 2px; }
    .k-menu .fst { min-height: 44px; }
    .k-menu .mn-scrim { position: absolute; inset: 0; z-index: 45; }
    .k-menu .mn-menu { position: absolute; z-index: 46; width: max-content; min-width: 200px; max-width: 330px; border-radius: 22px; padding: 6px 0; transform-origin: top right; animation: mn-pop .18s ease-out both; }
    .k-menu .mn-item { display: block; width: 100%; text-align: left; background: none; border: 0; padding: 11px 20px; min-height: 44px; cursor: pointer; color: var(--ink); font-family: -apple-system, "Hiragino Sans", sans-serif; }
    .k-menu .mn-item b { display: block; font-weight: 400; font-size: 16px; line-height: 22px; }
    .k-menu .mn-item small { display: block; margin-top: 2px; font-size: 12.5px; line-height: 18px; color: var(--sub); }
    .k-menu .mn-item:active { background: var(--pill); }
    .k-menu .mn-mt { padding: 6px 20px 2px; font-size: 12.5px; line-height: 18px; color: var(--sub); }
    .k-menu .mn-sep { height: 1px; margin: 6px 20px; background: var(--sub); opacity: .28; }
    @keyframes mn-pop { from { opacity: 0; transform: scale(.85) } to { opacity: 1; transform: scale(1) } }
  `,
  render(card, api) {
    const opens = card.type !== 'feeling' && Boolean(card.opens)
    const paper = api.el(`<div class="mn-paper${opens ? ' opens' : ''}">
      <div class="mn-head">${card.head}</div>
      <div class="mn-row">${api.lead(card) ? '<div class="mn-lead"></div>' : ''}
        <div class="mn-words"><div class="mn-title">${card.title}</div>${card.note || card.aside ? `<div class="mn-note">${card.note ?? card.aside}${card.aside ? '答えなくても大丈夫です。右上の「…」から、あとにできます。' : ''}</div>` : ''}</div>
        ${opens ? `<span class="mn-fwd">${api.icons.forward}</span>` : ''}</div></div>`)
    const lead = api.lead(card)
    if (lead) paper.querySelector('.mn-lead').append(lead)
    if (card.answers) paper.append(api.stamps())
    if (opens) paper.addEventListener('click', () => api.open())
    if (!card.never) {
      // Only いまは片付ける: the 「×」 itself, at the place of the 「…」
      const said = { best: 'ランキングの知らせを閉じる', achievements: 'しるしの知らせを閉じる', hint: 'ヒントを閉じる' }
      const x = api.el(`<button type="button" class="mn-more mn-x" aria-label="${card.dismiss.a11y ?? said[card.type] ?? card.dismiss.label}"><span>${api.icons.close}</span></button>`)
      x.addEventListener('click', (e) => {
        e.stopPropagation()
        api.close()
      })
      paper.append(x)
      return paper
    }
    const more = api.el(`<button type="button" class="mn-more" aria-label="その他の操作" aria-haspopup="menu"><span>${api.icons.more}</span></button>`)
    more.addEventListener('click', (e) => {
      e.stopPropagation()
      openMenu(false)
    })
    paper.append(more)
    // ?open: draw the menu open (screenshots)
    if (new URLSearchParams(location.search).has('open')) setTimeout(() => openMenu(true), 600)
    return paper

    /**
     * Opens the 「…」 menu under the button, right-aligned with the paper, over a scrim that only
     * closes it: いまは片付ける first, then (when the card has one) the second action with a line
     * on what it does.
     * @param {boolean} [still] - Without the pop-in (headless screenshots freeze animations).
     */
    function openMenu(still) {
      const ph = api.phone
      const pr = ph.getBoundingClientRect()
      const br = more.getBoundingClientRect()
      const paperRect = paper.getBoundingClientRect()
      const scrim = api.el('<div class="mn-scrim"></div>')
      const now = { feeling: 'あとで答える', yearly: '今日は閉じる' }[card.type] ?? '閉じる'
      const subOf = {
        feeling: 'この品には答えず、好みのタブにも入れません。<br>設定から戻せます。',
        yearly: 'この品は、毎年の楽しみに出しません。',
      }
      const menu = api.el(`<div class="mn-menu glass" role="menu" aria-label="${card.name}">
        <div class="mn-mt">${card.name}</div>
        <button type="button" class="mn-item" role="menuitem" data-k="now"><b>${now}</b></button>
        ${card.never ? `<div class="mn-sep" role="separator"></div><button type="button" class="mn-item" role="menuitem" data-k="never"><b>${card.never.label}</b><small>${subOf[card.type]}</small></button>` : ''}
      </div>`)
      if (still === true) menu.style.animation = 'none'
      menu.style.top = `${br.bottom - pr.top + 4}px`
      menu.style.right = `${pr.right - paperRect.right}px`
      const close = () => {
        scrim.remove()
        menu.remove()
        more.classList.remove('on')
      }
      scrim.addEventListener('click', close)
      for (const item of menu.querySelectorAll('.mn-item')) {
        item.addEventListener('click', () => {
          close()
          if (item.dataset.k === 'never') api.never()
          else if (card.type === 'feeling') api.later()
          else api.close()
        })
      }
      more.classList.add('on')
      ph.append(scrim, menu)
    }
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
