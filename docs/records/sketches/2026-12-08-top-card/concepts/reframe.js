// Concepts from the designer who doubts the premise ("one card at the top of 日々, put away with a word").
// reframe-1: the waiting cards become a small bundle of album pages, and a card is put away by turning its page.
// reframe-2: the cards leave the top: the taste question goes into its meal, the notices into today's page.
;(() => {
  /** The order the cards come in (docs/ux/navigation.md「日々」). */
  const ORDER = [
    'hint',
    'feeling',
    'notice',
    'achievements',
    'best',
    'album',
    'yearly',
  ]

  /**
   * The cards waiting behind the given one, in the order they come.
   * @param {object} card - The card on top.
   * @param {number} max - How many to return at most.
   * @returns {object[]} Card data.
   */
  function behind(card, max) {
    const i = ORDER.indexOf(card.type)
    return ORDER.slice(i + 1, i + 1 + max).map((k) => ({ ...Sketch.cards[k] }))
  }

  /**
   * What VoiceOver says for "put away for now": what happens, not the short label.
   * @param {object} card - Card data.
   * @returns {string} Spoken label.
   */
  function spokenNow(card) {
    return (
      card.dismiss.a11y ??
      {
        best: 'ランキングの知らせを閉じる',
        achievements: 'しるしの知らせを閉じる',
        hint: 'ヒントを閉じる',
      }[card.type] ??
      card.dismiss.label
    )
  }

  /**
   * The quiet line shown after "put away for now".
   * @param {object} card - Card data.
   * @returns {string} Toast text.
   */
  function nowToast(card) {
    if (card.type === 'feeling') return 'あとで、また聞きます。'
    if (card.type === 'yearly') return '今日は、閉じました。'
    return '閉じました。'
  }

  /**
   * The four taste stamps (same look as base.js), with this file's own handler.
   * @param {object} card - Card data (with answers).
   * @param {object} api - Sketch api.
   * @param {(label: string) => void} onPick - Called a beat after a stamp is pressed.
   * @returns {HTMLElement} The row of stamps.
   */
  function stamps(card, api, onPick) {
    const box = api.el('<div class="stamps"></div>')
    for (const a of card.answers) {
      const b = api.el(
        `<button type="button" class="fst"><i class="fr"></i><span>${a}</span></button>`,
      )
      b.addEventListener('click', (e) => {
        e.stopPropagation()
        if (box.dataset.done) return
        box.dataset.done = '1'
        b.classList.add('on')
        setTimeout(() => onPick(a), 420)
      })
      box.append(b)
    }
    return box
  }

  /**
   * Puts the lead (photo, seal or small album) into its 60pt column, or removes the column.
   * @param {HTMLElement} node - The card.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   */
  function fillLead(node, card, api) {
    const l = api.lead(card)
    const slot = node.querySelector('.lead')
    if (l && slot) slot.append(l)
    else slot?.remove()
  }

  /**
   * Folds one element away (height to zero), then removes it.
   * @param {HTMLElement} node - What to fold.
   * @param {() => void} [then] - Called after it is gone.
   */
  function fold(node, then) {
    const h = node.offsetHeight
    node.style.maxHeight = `${h}px`
    node.style.overflow = 'hidden'
    node.style.transition =
      'max-height .3s ease, opacity .2s, margin .3s, padding .3s'
    requestAnimationFrame(() => {
      Object.assign(node.style, {
        maxHeight: '0px',
        opacity: '0',
        marginTop: '0px',
        paddingTop: '0px',
        paddingBottom: '0px',
      })
    })
    setTimeout(() => {
      node.remove()
      then?.()
    }, 320)
  }

  /**
   * The one-line receipt after "never", with 取り消す (redraws the phone).
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   * @returns {HTMLElement} The receipt.
   */
  function receipt(card, api) {
    const r = api.el(
      `<div class="receipt" role="status"><span>${card.never.receipt}</span><button type="button">取り消す</button></div>`,
    )
    r.querySelector('button').addEventListener('click', api.redraw)
    return r
  }

  // ---------------------------------------------------------------- reframe-1

  Sketch.add({
    key: 'reframe-1',
    name: 'カードを束にして、めくる',
    lens: '前提を疑う目',
    idea: '「1 枚ずつ出して、言葉で退ける」をやめ、待っているカードを日々の頭に小さな束として重ねます。「あとで」「閉じる」はアルバムと同じく右下の角をめくる (右から左へ払っても同じ) ことにし、「もう出さない」類は角のすぐ左に墨の薄い言葉で置き、開くのは › の付いた題の行だけにします。',
    points: [
      '束: 出す順 (はじめに → 好みの1問 → お知らせ → しるし → ランキング → アルバム → 毎年の楽しみ) に重ね、待っている数は数字にせず、右下に重なる紙の縁で見せる (2 枚まで。アルバムのページの縁と同じ)。最後の 1 枚は縁がなく、めくれた角から日々の紙がのぞく',
      'いまは片付ける (あとで / 閉じる): どのカードも右下の角。角の横に言葉を書く。角か言葉を押すか、紙を右から左へ払うと、紙が左へめくれて次のカードが上に来る。最後の 1 枚なら束が畳まれ、今日が上がる。アルバムの「小口の下の角で次へ」と同じ身ぶりで、新しく覚えることがない',
      'もう出さない類 (好みに入れない / もう出さない): 角のすぐ左、同じ脚の行に墨の薄い言葉。押すと紙を束から抜いてすぐ畳み、束の上に 1 行で「取り消す」を残す。払う身ぶりでは起きない',
      '開く: カード全体を押す作りをやめ、題の行 (左のもの、言葉、›) だけを押せる行にする。柱と、罫の下の脚 (46pt) は押しても開かない。好みの1問とはじめには › がなく、開かない',
      '答える: 4 つの印は紙の中、片付ける言葉は罫の下。印は押すと墨が満ち、一拍おいて紙がめくれて次へ',
      '読み上げ: 束を「1枚目、全3枚」の組として読み、題の行は「地図が新しくなりました。お知らせを開く」、脚は「あとで答える」「この品は、好みに入れない」。払う代わりに、組の操作 (読み上げのアクション) に「次のカードへ」を置く',
    ],
    refs: [
      'Apple ブック (「右の余白を押すか、右から左へ払う」で次のページへ。Apple のサポート)',
      'iOS のロック画面の通知 (重ねた表示。左へ払って「消去」)',
      'HINAMI のアルバムのめくり方 (memory.md: 小口の下の角で次へ、残りは紙の縁で見せる)',
      'Hoober「Design for Fingers, Touch, and People」(UXmatters 2017: 隅の的は中央より大きく要る。危ない操作はほかの的から離す)',
      'NN/g「Contextual Swipe」(払うのは、見えるボタンの近道にとどめる)',
    ],
    css: `
      .k-reframe-1 { --fold: color-mix(in srgb, var(--surface) 55%, #fff); --fold-lo: color-mix(in srgb, var(--surface) 92%, var(--ink)); --edge1: color-mix(in srgb, var(--surface) 94%, var(--ink)); --edge2: color-mix(in srgb, var(--surface) 88%, var(--ink)); }
      .k-reframe-1.dark { --fold: color-mix(in srgb, var(--surface) 70%, var(--ink)); --fold-lo: color-mix(in srgb, var(--surface) 88%, var(--ink)); --edge1: color-mix(in srgb, var(--surface) 90%, #000); --edge2: color-mix(in srgb, var(--surface) 80%, #000); }
      .k-reframe-1 .bundle .receipt { margin-bottom: 10px; }
      .k-reframe-1 .pile { position: relative; margin-bottom: 10px; }
      .k-reframe-1 .pile[data-waiting="0"] { margin-bottom: 0; }
      .k-reframe-1 .edge { position: absolute; inset: 0; border-radius: 6px; box-shadow: 0 0 0 .75px var(--rule); }
      .k-reframe-1 .edge.e1 { transform: translate(5px, 5px); background: var(--edge1); z-index: 1; }
      .k-reframe-1 .edge.e2 { transform: translate(10px, 10px); background: var(--edge2); z-index: 0; }
      .k-reframe-1 .pgw { position: relative; z-index: 2; transform-origin: 0% 100%; transition: transform .3s cubic-bezier(.5,0,.9,.6), opacity .3s; touch-action: pan-y; }
      .k-reframe-1 .pgw.drag { transition: none; }
      .k-reframe-1 .pgw.turning { transform: translateX(-78%) rotate(-7deg); opacity: 0; }
      .k-reframe-1 .pgw.placed { animation: r1place .25s ease-out; }
      @keyframes r1place { from { transform: scale(1.015); opacity: 0; } to { transform: none; opacity: 1; } }
      .k-reframe-1 .pg { padding-bottom: 0; clip-path: polygon(0 0, 100% 0, 100% calc(100% - 30px), calc(100% - 30px) 100%, 0 100%); user-select: none; }
      .k-reframe-1 .flap { position: absolute; right: 0; bottom: 0; width: 30px; height: 30px; cursor: pointer; border-top-left-radius: 3px;
        background: linear-gradient(to bottom right, var(--fold) 0%, var(--fold-lo) 49%, transparent 50%); filter: drop-shadow(-1px -1px 1.4px rgba(0,0,0,.16)); }
      .k-reframe-1 .rowx.link { cursor: pointer; margin-left: -8px; margin-right: -8px; padding: 0 8px; border-radius: 4px; min-height: 44px; }
      .k-reframe-1 .rowx.link:active { background: var(--pill); }
      .k-reframe-1 .foot { display: flex; justify-content: flex-end; align-items: stretch; height: 46px; margin: 14px -16px 0; padding: 0 34px 0 16px; border-top: .75px solid var(--rule); }
      .k-reframe-1 .foot button { font: inherit; font-size: 13px; background: none; border: 0; cursor: pointer; padding: 0 10px; min-width: 44px; }
      .k-reframe-1 .foot .turn { color: var(--ink); padding-right: 4px; }
      .k-reframe-1 .foot .never { color: var(--sub); margin-right: 8px; }
    `,
    render(card, api) {
      let stack = [card, ...behind(card, 2)]
      const root = api.el('<div class="bundle"><div class="pile"></div></div>')
      let pile = root.querySelector('.pile')

      /**
       * Draws the pile: paper edges for the waiting cards, then the page on top.
       * @param {boolean} placed - Lay the new top page down (it came up from under).
       */
      function draw(placed) {
        pile.replaceChildren()
        const waiting = Math.min(stack.length - 1, 2)
        pile.dataset.waiting = String(waiting)
        for (let i = waiting; i >= 1; i--)
          pile.append(api.el(`<i class="edge e${i}" aria-hidden="true"></i>`))
        const w = topPage(stack[0], stack.length)
        if (placed) w.classList.add('placed')
        pile.append(w)
      }

      /**
       * Turns the top page away to the left; the next card comes up, or the bundle folds.
       * @param {HTMLElement} w - The top page.
       * @param {string} text - The quiet line to show.
       */
      function turn(w, text) {
        if (w.dataset.gone) return
        w.dataset.gone = '1'
        w.classList.remove('drag')
        w.style.transform = ''
        w.classList.add('turning')
        setTimeout(() => {
          stack = stack.slice(1)
          api.toast(text)
          if (stack.length) draw(true)
          else api.collapse()
        }, 300)
      }

      /**
       * Pulls the top page out for good, at once, and leaves a one-line receipt above the bundle.
       * @param {object} c - The card pulled out.
       */
      function pullOut(c) {
        stack = stack.slice(1)
        root.querySelector('.receipt')?.remove()
        root.prepend(receipt(c, api))
        if (stack.length) draw(true)
        else {
          pile.remove()
          pile = api.el('<div class="pile"></div>')
        }
      }

      /**
       * One page of the bundle.
       * @param {object} c - Card data.
       * @param {number} total - How many cards are in the bundle now.
       * @returns {HTMLElement} The page (with its turned-up corner).
       */
      function topPage(c, total) {
        const opens = c.type !== 'feeling' && c.opens
        const note = c.note ?? c.aside
        const w =
          api.el(`<div class="pgw" role="group" aria-label="1枚目、全${total}枚">
          <article class="card pg">
            <div class="head">${c.head}</div>
            <div class="rowx${opens ? ' link' : ''}"${opens ? ` role="button" tabindex="0" aria-label="${c.title}。${c.opens}を開く"` : ''}>
              <div class="lead"></div>
              <div class="words"><div class="title">${c.title}</div>${note ? `<div class="note">${note}</div>` : ''}</div>
              ${opens ? `<span class="fwd">${api.icons.forward}</span>` : ''}
            </div>
            <div class="foot">
              ${c.never ? `<button type="button" class="never" aria-label="${c.never.long}">${c.never.label}</button>` : ''}
              <button type="button" class="turn" aria-label="${spokenNow(c)}">${c.dismiss.label}</button>
            </div>
          </article>
          <span class="flap" aria-hidden="true"></span>
        </div>`)
        fillLead(w, c, api)
        const pg = w.querySelector('.pg')
        if (c.answers) {
          pg.insertBefore(
            stamps(c, api, (a) => turn(w, `「${a}」を付けました`)),
            pg.querySelector('.foot'),
          )
        }
        let moved = false
        if (opens) {
          w.querySelector('.rowx').addEventListener('click', () => {
            if (moved) return
            api.toast(`→ ${c.opens}を開く`)
          })
        }
        w.querySelector('.turn').addEventListener('click', () =>
          turn(w, nowToast(c)),
        )
        w.querySelector('.flap').addEventListener('click', () =>
          turn(w, nowToast(c)),
        )
        w.querySelector('.never')?.addEventListener('click', () => pullOut(c))

        // Swipe right to left = turn the page (a shortcut for the corner, never for "never").
        let x0 = null
        let dx = 0
        pg.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button')) return
          x0 = e.clientX
          dx = 0
          moved = false
        })
        pg.addEventListener('pointermove', (e) => {
          if (x0 === null) return
          dx = Math.min(0, e.clientX - x0)
          if (dx < -6 && !moved) {
            moved = true
            w.classList.add('drag')
            try {
              pg.setPointerCapture(e.pointerId)
            } catch {
              // synthetic pointers have no capture
            }
          }
          if (moved)
            w.style.transform = `translateX(${dx}px) rotate(${dx / 50}deg)`
        })
        const end = () => {
          if (x0 === null) return
          x0 = null
          if (moved && dx < -70) turn(w, nowToast(c))
          else {
            w.classList.remove('drag')
            w.style.transform = ''
          }
          setTimeout(() => {
            moved = false
          }, 0)
        }
        pg.addEventListener('pointerup', end)
        pg.addEventListener('pointercancel', end)
        return w
      }

      draw(false)
      return root
    },
  })

  // ---------------------------------------------------------------- reframe-2

  /** Items already answered in the mock days, to show the taste marks on the photos. */
  const ANSWERED = [
    ['bread', '大好き'],
    ['yakitori', '好き'],
    ['gyoza', 'ふつう'],
  ]

  /**
   * Wraps one thumbnail so a frame or a mark can sit on it.
   * @param {HTMLImageElement} img - A thumbnail in the days list.
   * @returns {HTMLElement} The wrapper.
   */
  function wrapThumb(img) {
    if (img.parentElement.classList.contains('tw')) return img.parentElement
    const w = document.createElement('span')
    w.className = 'tw'
    img.replaceWith(w)
    w.append(img)
    return w
  }

  /**
   * Finds the thumbnail of one photo in the days list.
   * @param {object} api - Sketch api.
   * @param {string} key - Photo key.
   * @param {HTMLElement} [within] - Where to look.
   * @returns {HTMLImageElement | undefined} The thumbnail.
   */
  function thumbOf(api, key, within = api.body) {
    const src = api.photo(key, 116)
    return [...within.querySelectorAll('.thumbs img')].find(
      (i) => i.getAttribute('src') === src,
    )
  }

  /**
   * Presses a small taste mark onto a thumbnail.
   * @param {HTMLElement} tw - The thumbnail's wrapper.
   * @param {string} label - The taste.
   * @param {boolean} [press] - Show the pressing.
   */
  function markThumb(tw, label, press) {
    tw.querySelector('.mk')?.remove()
    tw.append(
      document
        .createRange()
        .createContextualFragment(
          `<i class="mk${press ? ' press' : ''}" aria-hidden="true">${label}</i>`,
        ),
    )
  }

  /**
   * Scrolls the phone so the question is in view (the mock's meal sits low on the first screen).
   * @param {object} api - Sketch api.
   * @param {HTMLElement} node - The question.
   */
  function bringIntoView(api, node) {
    setTimeout(() => {
      const ph = api.phone
      const limit =
        ph.offsetHeight < 500 ? ph.offsetHeight - 14 : ph.offsetHeight - 186
      const over =
        node.getBoundingClientRect().bottom -
        ph.getBoundingClientRect().top -
        limit
      if (over > 0) api.scroller.scrollTop = over
    }, 80)
  }

  /**
   * The taste question, hung from the item's photo inside its meal.
   * @param {object} card - Card data (type feeling).
   * @param {object} api - Sketch api.
   */
  function askInMeal(card, api) {
    const place = card.head.split(' · ')[0]
    const entry = [...api.body.querySelectorAll('.entry')].find(
      (e) => e.querySelector('.h b')?.textContent === place,
    )
    const img = entry && thumbOf(api, card.photo, entry)
    if (!img) return
    const tw = wrapThumb(img)
    tw.classList.add('asked')
    img.setAttribute('alt', `${card.name}、好みを聞いています`)
    const idx = [...entry.querySelector('.thumbs').children].indexOf(tw)
    const ask =
      api.el(`<div class="ask" style="--x:${idx * 122 + 58}px" role="group" aria-label="${card.name}の好み">
      <div class="q" role="heading" aria-level="4">${card.title}</div>${card.aside ? `<div class="aside">${card.aside}</div>` : ''}
      <div class="foot">
        <button type="button" class="now" aria-label="${spokenNow(card)}">${card.dismiss.label}</button>
        <button type="button" class="never" aria-label="${card.never.long}">${card.never.label}</button>
      </div></div>`)
    ask.insertBefore(
      stamps(card, api, (a) => {
        tw.classList.remove('asked')
        fold(ask, () => markThumb(tw, a, true))
        api.toast(`「${a}」を付けました`)
      }),
      ask.querySelector('.foot'),
    )
    ask.querySelector('.now').addEventListener('click', () => {
      tw.classList.remove('asked')
      fold(ask)
      api.toast(nowToast(card))
    })
    ask.querySelector('.never').addEventListener('click', () => {
      tw.classList.remove('asked')
      const r = receipt(card, api)
      r.classList.add('inmeal')
      ask.replaceWith(r)
    })
    entry.append(ask)
    bringIntoView(api, ask)
  }

  /**
   * A notice, laid in today's page under the day heading, before today's meals.
   * @param {object} card - Card data (any type but feeling).
   * @param {object} api - Sketch api.
   */
  function noteInToday(card, api) {
    const head = api.body.querySelector('.day .dayh')
    const opens = !!card.opens
    const note = card.note ?? card.aside
    const n = api.el(`<div class="card nt">
      <div class="head">${card.head}</div>
      <div class="rowx${opens ? ' link' : ''}"${opens ? ` role="button" tabindex="0" aria-label="${card.title}。${card.opens}を開く"` : ''}>
        <div class="lead"></div>
        <div class="words"><div class="title">${card.title}</div>${note ? `<div class="note">${note}</div>` : ''}</div>
        ${opens ? `<span class="fwd">${api.icons.forward}</span>` : ''}
      </div>
      <div class="foot">
        <button type="button" class="now" aria-label="${spokenNow(card)}">${card.dismiss.label}</button>
        ${card.never ? `<button type="button" class="never" aria-label="${card.never.long}">${card.never.label}</button>` : ''}
      </div></div>`)
    fillLead(n, card, api)
    if (opens)
      n.querySelector('.rowx').addEventListener('click', () => api.open())
    n.querySelector('.now').addEventListener('click', () => {
      fold(n)
      api.toast(nowToast(card))
    })
    n.querySelector('.never')?.addEventListener('click', () => {
      const r = receipt(card, api)
      r.classList.add('intoday')
      n.replaceWith(r)
    })
    head.after(n)
  }

  Sketch.add({
    key: 'reframe-2',
    name: '品の所で聞き、今日の頁で知らせる',
    lens: '前提を疑う目',
    idea: 'カードを日々のいちばん上から下ろし、それが属する所に置きます。好みの1問はその品の食事の行の中で写真を指して聞き (答えた好みは、日々の写真の隅に印で残ります)、知らせは今日の見出しの下に今日の 1 枚として入れ、片付ける言葉はどれも左下、開く › は右にそろえます。',
    points: [
      '好みの1問: 日々の食事の行で、その品の写真に墨の細い枠を付け、写真のすぐ下から問いを垂らす。店、時刻、同じ食事のほかの品を見ながら答えられる。食事の行を押せば、いまと同じく食事の詳細',
      '答えると問いが畳まれ、選んだ好みの印がその写真の隅に押される。答えた品は、日々でいつも小さな印が見え、日々の写真がそのまま好みを語る (見本では、パン、焼き鳥、餃子に付けた)',
      '知らせ (お知らせ、しるし、ランキング、アルバム、毎年の楽しみ、はじめに): 今日の見出しの下、今日の食事の前に 1 枚だけ。日が替わると下がる。問いと知らせは別の所に出るので、互いの順番を待たない',
      '片付ける: どのカードも、罫の下の脚の左の端に「いまは」(あとで / 閉じる)、その右に「もう出さない」類 (墨の薄い色)。HINAMI の「進む先は右、その場で広げる言葉は左」の決まりに、その場で畳む言葉も入れる。開く › (右) と片付ける (左) が反対の端に分かれる',
      '開く: 知らせは › の付いた行だけを押す。柱と脚は押しても開かない。好みに入れない / もう出さない は、押すとすぐ畳み、そこに 1 行で「取り消す」を残す',
      '読み上げ: 枠の付いた写真を「特製醤油らーめん、好みを聞いています」、問いを見出し、印 4 つ、「あとで答える」「この品は、好みに入れない」の順。答えた写真は「特製醤油らーめん、好き」と読む',
      '弱いところ: 問いは品の食事の所に出るので、新しい食事が 3 つ以上あると最初の画面の下に隠れる。見本の好みの1問は 3 つ目の食事 (はじめては 2 つ目) なので、少し下げて見せている',
    ],
    refs: [
      'Apple Watch の運動のきつさ (watchOS 11: 運動のたびに、その運動の記録に 1〜10 で付ける。Apple Newsroom 2024-06)',
      'Hoober「Design for Fingers, Touch, and People」(UXmatters 2017: 主な中身は画面の中央、危ない操作はほかの的から離す)',
      'HINAMI の決まり (direction.md: 進む先は右、その場で広げる言葉は左)',
      '前回の調査 (Untappd、Spotify: 付けないは 5 つ目の好みにしない)',
    ],
    css: `
      .k-reframe-2 .tw { position: relative; display: block; flex: none; }
      .k-reframe-2 .tw.asked img { outline: 2px solid var(--ink); outline-offset: 3px; }
      .k-reframe-2 .mk { position: absolute; left: 6px; bottom: 6px; font-style: normal; font-family: "Hiragino Mincho ProN", serif; font-size: 10.5px; line-height: 1; letter-spacing: .04em;
        padding: 4px 5px 3px; border-radius: 2px; background: var(--ink); color: var(--bg); box-shadow: inset 0 0 0 1.6px var(--ink), inset 0 0 0 2.4px var(--bg); }
      .k-reframe-2 .mk.press { animation: r2press .26s cubic-bezier(.3,0,.7,1); }
      @keyframes r2press { from { transform: scale(1.5); opacity: 0; } 70% { transform: scale(.96); opacity: 1; } to { transform: none; } }
      .k-reframe-2 .ask { position: relative; margin-top: 14px; background: var(--surface); border-radius: 6px; padding: 14px 16px 0; }
      .k-reframe-2 .ask::before { content: ""; position: absolute; top: -6px; left: calc(var(--x) - 7px); width: 14px; height: 14px; background: var(--surface); transform: rotate(45deg); border-radius: 2px; }
      .k-reframe-2 .ask .q { position: relative; font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
      .k-reframe-2 .ask .aside { font-size: 13px; line-height: 21px; color: var(--sub); }
      .k-reframe-2 .nt { margin-top: 12px; padding-bottom: 0; }
      .k-reframe-2 .rowx.link { cursor: pointer; margin-left: -8px; margin-right: -8px; padding: 0 8px; border-radius: 4px; min-height: 44px; }
      .k-reframe-2 .rowx.link:active { background: var(--pill); }
      .k-reframe-2 .foot { display: flex; justify-content: flex-start; align-items: stretch; height: 46px; margin: 14px -16px 0; padding: 0 16px 0 6px; border-top: .75px solid var(--rule); }
      .k-reframe-2 .foot button { font: inherit; font-size: 13px; background: none; border: 0; cursor: pointer; padding: 0 10px; min-width: 44px; }
      .k-reframe-2 .foot .now { color: var(--ink); }
      .k-reframe-2 .foot .never { color: var(--sub); margin-left: 8px; }
      .k-reframe-2 .receipt.inmeal { margin-top: 12px; }
      .k-reframe-2 .receipt.intoday { margin-top: 12px; }
    `,
    render() {
      return null
    },
    setup(api) {
      for (const [key, label] of ANSWERED) {
        const img = thumbOf(api, key)
        if (img) markThumb(wrapThumb(img), label, false)
      }
      if (api.card.type === 'feeling') askInMeal(api.card, api)
      else noteInToday(api.card, api)
    },
  })
})()
