// Two concepts through the eyes of a game / habit-app interaction designer ("play and hand").
// play-1: the paper only reads and opens; every put-away action sits outside it, and a flick mirrors the first one.
// play-2: the card is placed in the thumb zone, on a glass tray just above the strip; pushing it down puts it away.
// Throwaway sketch, not the app's code.
;(() => {
  // Headless shots (shoot.sh) freeze web animations on their first frame, so the sketch leaves them out there.
  const HEADLESS = /HeadlessChrome/.test(navigator.userAgent)
  const NEVER_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M6.6 17.4 17.4 6.6"/></svg>'

  /**
   * Whether pressing the card opens something (the feeling question and the hint open nothing).
   * @param {object} card - Card data.
   * @returns {boolean} True when the card opens a page.
   */
  function opensOf(card) {
    return card.type !== 'feeling' && !!card.opens
  }

  /**
   * The card's lead and words, with a forward arrow when it opens.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   * @param {boolean} arrow - Show the forward arrow.
   * @returns {HTMLElement} The row.
   */
  function words(card, api, arrow) {
    const l = api.lead(card)
    const note = card.note ?? card.aside
    const n = api.el(
      `<div class="rowx">${l ? '<div class="lead"></div>' : ''}<div class="words"><div class="title">${card.title}</div>${note ? `<div class="note">${note}</div>` : ''}</div>${arrow ? `<span class="fwd">${api.icons.forward}</span>` : ''}</div>`,
    )
    if (l) n.querySelector('.lead').append(l)
    return n
  }

  /**
   * Puts the card away for now: あとで for the feeling question, 閉じる for the rest.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   */
  function notNow(card, api) {
    if (card.type === 'feeling') api.later()
    else api.close()
  }

  /**
   * The put-away buttons, in the same order on every card: "for now" first, "for good" second.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   * @param {string} cls - Class of the row.
   * @returns {{ row: HTMLElement, soft: HTMLButtonElement }} The row and its first button.
   */
  function putAway(card, api, cls) {
    const row = api.el(
      `<div class="${cls}" role="group" aria-label="片付ける"></div>`,
    )
    const icon = card.type === 'feeling' ? api.icons.clock : api.icons.close
    const soft = api.el(
      `<button type="button" class="soft" aria-label="${card.dismiss.a11y ?? card.dismiss.label}">${icon}<span>${card.dismiss.label}</span></button>`,
    )
    soft.addEventListener('click', (e) => {
      e.stopPropagation()
      notNow(card, api)
    })
    row.append(soft)
    if (card.never) {
      const hard = api.el(
        `<button type="button" class="hard" aria-label="${card.never.long}">${NEVER_ICON}<span>${card.never.label}</span></button>`,
      )
      hard.addEventListener('click', (e) => {
        e.stopPropagation()
        api.never()
      })
      row.append(api.el('<i class="sep" aria-hidden="true"></i>'), hard)
    }
    return { row, soft }
  }

  /**
   * The short word shown after a card is put away for now.
   * @param {string} kind - 'later' or 'closed'.
   * @param {object} card - Card data.
   * @returns {string} The word.
   */
  function putAwayWord(kind, card) {
    if (kind === 'later') return 'あとで、また聞きます'
    return card.type === 'yearly' ? '今日は閉じました' : '閉じました'
  }

  /**
   * Lets a drag on `target` move along one axis and fire `onDone` past a threshold.
   * Buttons inside the target keep their own taps; a drag never turns into a tap.
   * @param {HTMLElement} target - What the finger drags.
   * @param {object} o - Options.
   * @param {'x' | 'y'} o.axis - The axis that counts.
   * @param {number} o.sign - -1 for left (x) or 1 for down (y).
   * @param {number} o.threshold - Distance in px that puts the card away.
   * @param {(d: number) => void} o.move - Draw the card at distance d (signed).
   * @param {(armed: boolean) => void} o.arm - Light the mirrored button.
   * @param {() => void} o.release - Spring back.
   * @param {() => void} o.done - Put the card away.
   */
  function drag(target, o) {
    let start = null
    let lock = null
    let d = 0
    let moved = false
    target.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return
      start = { x: e.clientX, y: e.clientY }
      lock = null
      d = 0
      moved = false
    })
    target.addEventListener('pointermove', (e) => {
      if (!start) return
      const mx = e.clientX - start.x
      const my = e.clientY - start.y
      if (!lock && Math.hypot(mx, my) > 6) {
        lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'
        if (lock === o.axis) target.setPointerCapture(e.pointerId)
      }
      if (lock !== o.axis) return
      moved = true
      const raw = o.axis === 'x' ? mx : my
      // Full travel toward the put-away side, heavy resistance the other way.
      d = raw * o.sign > 0 ? raw : raw * 0.15
      o.move(d)
      o.arm(d * o.sign > o.threshold)
    })
    const end = () => {
      if (!start) return
      start = null
      if (moved && d * o.sign > o.threshold) o.done()
      else if (moved) o.release()
    }
    target.addEventListener('pointerup', end)
    target.addEventListener('pointercancel', end)
    target.addEventListener(
      'click',
      (e) => {
        if (!moved) return
        moved = false
        e.stopImmediatePropagation()
      },
      true,
    )
  }

  // ---------------------------------------------------------------------------
  // play-1: put-away outside the paper, and a flick that mirrors it
  // ---------------------------------------------------------------------------

  const TH1 = 84

  Sketch.add({
    key: 'play-1',
    name: '片付けは紙の外、払っても片付く',
    lens: '遊びと手の目',
    idea: 'カードの紙は「読む・開く」だけのものにし、片付ける操作はどのカードも紙の外、すぐ下の 1 列に出します。Tinder の ✕ が左にあり左へ払うのと同じ向きで、紙を左へ払うと列の左端 (あとで / 閉じる) を押したのと同じになり、身ぶりは見えるボタンの近道にとどめます。',
    points: [
      '紙: 開くカードは、紙全体が 1 つのボタン (押すと少し沈み、右に ›)。紙の中で押せるのは好みの1問の 4 つの印だけ。好みの1問とはじめにの紙は、押しても何も起きない',
      '外の列: 紙のすぐ下、紙面の地の上に、左から「いまは片付ける」(◷ あとで / × 閉じる)、「もう出さない」類 (⊘ 好みに入れない / ⊘ もう出さない) の順で置く。7 種類とも同じ位置・同じ順で、1 つしかないカードは左端だけ。押せる範囲は 44pt',
      '払う: 紙を左へ払うと、列の左端が墨で満ちて「離すとこれになる」と見せ、離すと紙が左へ抜けて畳まれる。払えるのは「いまは」だけ。「もう出さない」類はボタンだけにし、手が滑っても起きない',
      '見える手がかり: 初めて出たとき (今の案: はじめの 3 回まで)、紙が一度だけ左へ少し動き、列の左端が薄く満ちて戻る。言葉の説明は足さない',
      '押したあと: 好みを付けた → 印が押されてから畳む / あとで・閉じる → 畳んで上に「あとで、また聞きます」 / 好みに入れない・もう出さない → 押した瞬間に 1 行に畳み、取り消すを残す',
      '5 つ目の好みに見えない: 印は紙の中・明朝・二重の枠。片付けは紙の外・記号つきの OS の書体・枠なしで、紙の縁をまたいで離れている',
      '読み上げ: 紙 (開くカードは「毎年の楽しみ。去年の秋も…。ボタン」、ヒントで行き先を読む) → 4 つの印 → 「あとで答える」「この品は、好みに入れない」。払う身ぶりは、紙のカスタムアクションと 2 本指の Z (エスケープ) で「いまは片付ける」にする',
    ],
    refs: [
      'Tinder (✕ と ♥ をカードの外の下に置き、払う向きと同じ側に並べる。左へ払うか ✕ で見送る)',
      'Hinge (見送る ✕ をいつも同じ位置に置く)',
      'Apple HIG「Gestures」(身ぶりは近道で、ほかの道を必ず残す。動かしている間に結果を見せる)',
      'Apple HIG「Materials」(ガラスは操作の層だけ、内容の層に使わない。だから外の列はガラスにせず紙面の地に置く)',
      'NN/g「Contextual Swipe」(払うのは外す操作だけに)',
    ],
    css: `
      .k-play-1 .p1 { position: relative; }
      .k-play-1 .p1-paper { touch-action: pan-y; user-select: none; -webkit-user-select: none;
        transition: transform .28s cubic-bezier(.2,.8,.2,1), opacity .22s; will-change: transform; }
      .k-play-1 .p1-paper[role=button] { cursor: pointer; }
      .k-play-1 .p1-paper.held:not(.dragging) { transform: scale(.985); }
      .k-play-1 .p1-paper.dragging { transition: none; }
      .k-play-1 .p1-rail { display: flex; align-items: center; margin-top: 2px; height: 44px; }
      .k-play-1 .p1-rail button { display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 12px 0 10px;
        border: 0; border-radius: 22px; background: none; font: inherit; font-size: 13px; color: var(--ink); cursor: pointer;
        transition: background .16s, color .16s; }
      .k-play-1 .p1-rail button svg { width: 18px; height: 18px; flex: none; }
      .k-play-1 .p1-rail .hard { color: var(--sub); }
      .k-play-1 .p1-rail .sep { width: 1px; height: 14px; background: var(--rule); margin: 0 2px; }
      .k-play-1 .p1-rail .soft.hint { background: var(--pill); }
      .k-play-1 .p1-rail .soft.armed { background: var(--ink); color: var(--bg); }
    `,
    render(card, api) {
      const opens = opensOf(card)
      const wrap = api.el('<div class="p1"></div>')
      const paper = api.el(
        `<div class="card p1-paper" ${opens ? `role="button" tabindex="0" aria-label="${card.head}。${card.title}"` : ''}><div class="head">${card.head}</div></div>`,
      )
      paper.append(words(card, api, opens))
      if (card.answers) paper.append(api.stamps())
      const { row, soft } = putAway(card, api, 'p1-rail')
      wrap.append(paper, row)

      drag(paper, {
        axis: 'x',
        sign: -1,
        threshold: TH1,
        move(d) {
          paper.classList.add('dragging')
          paper.style.transform = `translateX(${d}px) rotate(${d / 180}deg)`
        },
        arm(on) {
          soft.classList.toggle('armed', on)
        },
        release() {
          paper.classList.remove('dragging')
          paper.style.transform = ''
          soft.classList.remove('armed')
        },
        done() {
          paper.classList.remove('dragging')
          paper.style.transform = 'translateX(-440px) rotate(-3deg)'
          paper.style.opacity = '0'
          setTimeout(() => notNow(card, api), 200)
        },
      })
      paper.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('button')) paper.classList.add('held')
      })
      for (const t of ['pointerup', 'pointercancel', 'pointerleave'])
        paper.addEventListener(t, () => paper.classList.remove('held'))
      if (opens) paper.addEventListener('click', () => api.open())

      // The visible cue: once, the paper leans toward the put-away side and comes back.
      setTimeout(() => {
        if (
          HEADLESS ||
          !paper.isConnected ||
          paper.classList.contains('dragging')
        )
          return
        soft.classList.add('hint')
        paper.animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-22px) rotate(-.35deg)', offset: 0.42 },
            { transform: 'translateX(0)' },
          ],
          { duration: 1100, easing: 'cubic-bezier(.3,.7,.3,1)' },
        )
        setTimeout(() => soft.classList.remove('hint'), 1100)
      }, 900)
      return wrap
    },
    after(kind, card, api) {
      if (kind !== 'later' && kind !== 'closed') return undefined
      api.collapse()
      api.toast(putAwayWord(kind, card))
      return true
    },
  })

  // ---------------------------------------------------------------------------
  // play-2: the card placed in the thumb zone, on a glass tray above the strip
  // ---------------------------------------------------------------------------

  const TH2 = 56

  /**
   * Shows a short word in the strip (where saving already reports), then puts the strip back.
   * @param {HTMLElement} strip - The strip.
   * @param {string} small - The small line.
   * @param {string} html - The main line.
   */
  function flash(strip, small, html) {
    const txt = strip.querySelector('.txt')
    const keep = txt.innerHTML
    txt.innerHTML = `<small>${small}</small><b>${html}</b>`
    strip.classList.add('p2-flash')
    setTimeout(() => {
      if (!strip.isConnected) return
      txt.innerHTML = keep
      strip.classList.remove('p2-flash')
    }, 2400)
  }

  Sketch.add({
    key: 'play-2',
    name: '手元に置くカード',
    lens: '遊びと手の目',
    idea: 'カードを日々の上端 (親指からいちばん遠い所) から、いまの食事の帯のすぐ上 (親指の届く所) に移し、ガラスの台に紙を 1 枚載せて出します。台は下の端で帯にそろえるので、片付ける言葉は 7 種類とも画面の同じ高さ・同じ左端に来て指が場所を覚え、Apple Watch の通知と同じく、下へ払っても片付きます。',
    points: [
      '出す場所: 日々の上端ではなく、いまの食事の帯の上 (親指の届く高さ)。ガラスの台が操作の層、その上の紙が内容。出るときは、紙を机に置くように上からわずかに降ろす。日々の上端には何も置かない',
      '開く: 台の上の紙を押す (開くカードだけ紙に ›)。片付けるボタンは紙の外、ガラスの台にあるので、紙を押すこととぶつからない。好みの1問とはじめにの紙は押しても何も起きない',
      '片付ける: 台の下の段の左に、「いまは」(◷ あとで / × 閉じる)、続けて「もう出さない」類 (⊘ 好みに入れない / ⊘ もう出さない)。台は下の端をそろえて置くので、カードの高さが変わっても、この段はいつも画面の同じ高さ・同じ左端。押せる範囲は 44pt',
      '払う: 台の上の取っ手 (シートと同じ短い線) が手がかり。下へ払うと段の左端が墨で満ち、離すと台が帯の後ろへ沈んで「あとで」「閉じる」と同じになる。「もう出さない」類はボタンだけ',
      'スクロールしたら: 日々を下へ読み進めると、台は帯の後ろへ沈み、取っ手と 1 行目だけが帯の上にのぞく (触らなければ流れる、を残す)。上へ戻るか、のぞいた所を押すと、また出る',
      '押したあと: 好みを付けた・あとで・閉じるは、台が帯の後ろへ沈み、帯が一言知らせる (残したときの帯の知らせと同じ場所)。好みに入れない・もう出さないは、押した瞬間に台が 1 行になり、数秒だけ取り消すを残す',
      'はじめに (「下の金の丸を押すと…」) は、台のすぐ下に金の丸があるので、言葉と指す物が近い',
      '読み上げ: 台が出たときは、フォーカスを奪わずに題を知らせる (帯の決まりと同じ)。順は 紙 → 4 つの印 → 「あとで答える」「この品は、好みに入れない」。2 本指の Z (エスケープ) で「いまは片付ける」',
    ],
    refs: [
      'Apple Watch の通知 (下へ払っても、いちばん下の「Dismiss」を押しても消える。身ぶりと見えるボタンが同じ結果)',
      'Steven Hoober「How Do Users Really Hold Mobile Devices?」(UXmatters、2013。片手で持つ人が約半分、操作の多くは親指)',
      'iOS 26 の tabBarMinimizeBehavior(.onScrollDown) (下へスクロールするとタブバーが縮む。台が帯の後ろへ沈むのも同じ考え)',
      'Apple HIG「Materials」(浮かぶ操作の層はガラス。台はガラス、載せる紙は内容)',
      'Tinder / Hinge (見送るボタンを、カードの外の決まった場所に置く)',
    ],
    css: `
      .k-play-2 .p2-tray { position: absolute; left: 14px; right: 14px; bottom: 166px; z-index: 29; border-radius: 26px;
        padding: 0 6px 0; touch-action: none; user-select: none; -webkit-user-select: none;
        transition: transform .34s cubic-bezier(.2,.8,.2,1), opacity .28s; }
      .k-play-2 .p2-tray.on-short { bottom: 84px; }
      .k-play-2 .p2-tray.dragging { transition: none; }
      .k-play-2 .p2-mini { bottom: 14px; }
      .k-play-2 .p2-tray .grab { height: 16px; display: flex; align-items: center; justify-content: center; cursor: grab; }
      .k-play-2 .p2-tray .grab::before { content: ""; width: 36px; height: 5px; border-radius: 3px; background: var(--sub); opacity: .45; }
      .k-play-2 .p2-tray .slip { border-radius: 18px; padding: 12px 14px 14px; transition: transform .16s; }
      .k-play-2 .p2-tray .slip[role=button] { cursor: pointer; }
      .k-play-2 .p2-tray .slip.held { transform: scale(.985); }
      .k-play-2 .p2-tray .slip .rowx { margin-top: 8px; }
      .k-play-2 .p2-tray .slip .stamps { margin-top: 12px; }
      .k-play-2 .acts { display: flex; align-items: center; height: 48px; padding: 0 0 2px 2px; }
      .k-play-2 .acts button { display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 12px 0 10px;
        border: 0; border-radius: 22px; background: none; font: inherit; font-size: 13px; color: var(--ink); cursor: pointer;
        transition: background .16s, color .16s; }
      .k-play-2 .acts button svg { width: 18px; height: 18px; flex: none; }
      .k-play-2 .acts .hard { color: var(--sub); }
      .k-play-2 .acts .sep { width: 1px; height: 14px; background: var(--rule); margin: 0 2px; }
      .k-play-2 .acts .soft.armed { background: var(--ink); color: var(--bg); }
      .k-play-2 .p2-tray.tucked { transform: translateY(calc(100% - 52px)); }
      .k-play-2 .p2-tray.tucked .acts, .k-play-2 .p2-tray.tucked .slip > :not(.head) { opacity: 0; }
      .k-play-2 .p2-tray.tucked .slip { cursor: pointer; }
      .k-play-2 .p2-tray.sunk { transform: translateY(calc(100% + 40px)); opacity: 0; pointer-events: none; }
      .k-play-2 .p2-receipt { display: flex; align-items: center; justify-content: space-between; gap: 10px; height: 52px; padding: 0 6px 0 12px;
        font-size: 13px; color: var(--sub); }
      .k-play-2 .p2-receipt button { height: 44px; padding: 0 12px; border: 0; background: none; font: inherit; font-size: 13px; color: var(--gold); cursor: pointer; }
      .k-play-2 .strip.p2-flash .txt b { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: 14px; }
      .k-play-2 .p2-stamp { display: inline-block; position: relative; padding: 1px 6px; margin-right: 2px; font-family: "Hiragino Mincho ProN", serif;
        font-size: 12px; font-weight: 600; color: var(--bg); background: var(--ink); border-radius: 2px; }
    `,
    render() {
      return null
    },
    setup(api) {
      const { card, phone } = api
      let strip = phone.querySelector('.strip')
      const short = !strip
      if (short) {
        // Short phones leave out the bottom; draw the strip so the tray has its place.
        strip =
          api.el(`<div class="strip glass p2-mini"><span class="pics"><img alt="" src="${api.photo('coffee', 34)}"><img alt="" src="${api.photo('bread', 34)}"></span>
          <span class="txt"><small>前の食事</small><b>喫茶 ゆげ</b><i>今日 9:10</i></span><span class="cam">${api.icons.camera}</span></div>`)
        phone.append(strip)
      }
      const opens = opensOf(card)
      const tray = api.el(
        `<div class="p2-tray glass ${short ? 'on-short' : ''}" role="group" aria-label="${card.head}"><div class="grab" aria-hidden="true"></div></div>`,
      )
      const slip = api.el(
        `<div class="card slip" ${opens ? `role="button" tabindex="0" aria-label="${card.head}。${card.title}"` : ''}><div class="head">${card.head}</div></div>`,
      )
      slip.append(words(card, api, opens))
      if (card.answers) slip.append(api.stamps())
      const { row, soft } = putAway(card, api, 'acts')
      tray.append(slip, row)
      phone.append(tray)
      api.p2 = { tray, strip }

      // Placed like paper on a desk: from slightly above, settling to 1x (left out in headless shots, which freeze it).
      if (!HEADLESS) {
        tray.animate(
          [
            { transform: 'translateY(-8px) scale(1.015)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 280, easing: 'ease-out' },
        )
      }
      requestAnimationFrame(() => {
        api.body.style.paddingBottom = `${tray.offsetHeight + 240}px`
      })

      slip.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('button') && opens) slip.classList.add('held')
      })
      for (const t of ['pointerup', 'pointercancel', 'pointerleave'])
        slip.addEventListener(t, () => slip.classList.remove('held'))
      slip.addEventListener('click', () => {
        if (tray.classList.contains('tucked')) return
        if (opens) api.open()
      })

      drag(tray, {
        axis: 'y',
        sign: 1,
        threshold: TH2,
        move(d) {
          tray.classList.add('dragging')
          tray.style.transform = `translateY(${d}px)`
        },
        arm(on) {
          soft.classList.toggle('armed', on)
        },
        release() {
          tray.classList.remove('dragging')
          tray.style.transform = ''
          soft.classList.remove('armed')
        },
        done() {
          tray.classList.remove('dragging')
          tray.style.transform = ''
          notNow(card, api)
        },
      })

      // Reading on down the days tucks the tray behind the strip; back at the top, it returns.
      api.scroller.addEventListener('scroll', () => {
        if (
          tray.classList.contains('sunk') ||
          tray.classList.contains('as-receipt')
        )
          return
        tray.classList.toggle('tucked', api.scroller.scrollTop > 40)
      })
      tray.addEventListener(
        'click',
        (e) => {
          if (!tray.classList.contains('tucked')) return
          e.stopPropagation()
          tray.classList.remove('tucked')
          api.scroller.scrollTo({ top: 0, behavior: 'smooth' })
        },
        true,
      )
    },
    after(kind, card, api, label) {
      const { tray, strip } = api.p2
      if (kind === 'never') {
        // At once: the tray becomes one line in the same place, with an undo for a few seconds.
        const r = api.el(
          `<div class="p2-receipt"><span>${card.never.receipt}</span><button type="button">取り消す</button></div>`,
        )
        r.querySelector('button').addEventListener('click', api.redraw)
        tray.classList.remove('tucked')
        tray.classList.add('as-receipt')
        tray.style.transition = 'none'
        tray.replaceChildren(r)
        setTimeout(() => {
          if (!tray.isConnected) return
          tray.style.transition = ''
          tray.classList.add('sunk')
        }, 6000)
        return true
      }
      tray.classList.add('sunk')
      api.body.style.paddingBottom = ''
      setTimeout(() => tray.remove(), 400)
      const who = card.name ?? card.head
      if (kind === 'answered')
        flash(strip, who, `<span class="p2-stamp">${label}</span>を付けました`)
      else flash(strip, who, putAwayWord(kind, card))
      return true
    },
  })
})()
