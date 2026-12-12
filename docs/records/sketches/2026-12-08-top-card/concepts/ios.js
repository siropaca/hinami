// Two concepts through the eyes of an iOS designer who builds Apple's own apps (iOS 26, Liquid Glass).
// ios-1: the paper holds only the content; the put-away buttons sit outside it, under its trailing edge.
// ios-2: the card leaves the top of 日々 and rides on the strip, in the glass layer near the thumb.
;(() => {
  const chevronUp =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>'

  /**
   * Whether this card opens when its content is pressed (the feeling card and the hint do not).
   * @param {object} card - Card data.
   * @returns {boolean} True when it opens.
   */
  function opensOnTap(card) {
    return card.type !== 'feeling' && Boolean(card.opens)
  }

  /**
   * Runs the soft put-away of a card: あとで for the feeling card, 閉じる for the rest.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   */
  function soft(card, api) {
    if (card.type === 'feeling') api.later()
    else api.close()
  }

  /**
   * The words of the card: title, and the note or the aside under it.
   * @param {object} card - Card data.
   * @param {string} p - Class prefix.
   * @returns {string} Markup.
   */
  function words(card, p) {
    const note = card.note ?? card.aside
    return `<div class="${p}-words"><div class="${p}-title">${card.title}</div>${note ? `<div class="${p}-note">${note}</div>` : ''}</div>`
  }

  /**
   * The put-away buttons, the permanent one first and the soft one last (trailing).
   * @param {object} card - Card data.
   * @param {string} p - Class prefix.
   * @returns {string} Markup.
   */
  function putAwayButtons(card, p) {
    const never = card.never
      ? `<button type="button" class="${p}-btn ${p}-never" aria-label="${card.never.long}">${card.never.label}</button>`
      : ''
    return `${never}<button type="button" class="${p}-btn ${p}-soft" aria-label="${card.dismiss.a11y ?? card.dismiss.label}">${card.dismiss.label}</button>`
  }

  /**
   * Makes an element draggable along one axis; past the threshold it calls onDismiss.
   * A drag that moved swallows the click that follows, so stamps and buttons are not pressed by it.
   * @param {HTMLElement} target - The element that moves.
   * @param {object} o - Options.
   * @param {'x' | 'y'} o.axis - x: drag to the left. y: drag down.
   * @param {number} o.threshold - Distance (px) that puts it away.
   * @param {(d: number) => void} [o.onMove] - Called with the distance while dragging.
   * @param {() => void} o.onDismiss - Called once it has gone.
   * @param {() => void} [o.onCancel] - Called when it springs back.
   */
  function draggable(target, o) {
    let x0 = 0
    let y0 = 0
    let d = 0
    let down = false
    let drag = false
    let moved = false
    target.addEventListener('pointerdown', (e) => {
      down = true
      drag = false
      moved = false
      d = 0
      x0 = e.clientX
      y0 = e.clientY
    })
    target.addEventListener('pointermove', (e) => {
      if (!down) return
      const mx = e.clientX - x0
      const my = e.clientY - y0
      const along = o.axis === 'x' ? -mx : my
      const across = o.axis === 'x' ? my : mx
      if (!drag) {
        if (Math.abs(along) < 8 || Math.abs(along) < Math.abs(across)) return
        drag = true
        moved = true
        target.setPointerCapture(e.pointerId)
        target.style.transition = 'none'
      }
      d = along > 0 ? along : along * 0.15
      target.style.transform = o.axis === 'x' ? `translateX(${-d}px)` : `translateY(${d}px)`
      o.onMove?.(d)
    })
    const end = () => {
      if (!down) return
      down = false
      if (!drag) return
      target.style.transition = 'transform .22s cubic-bezier(.2,.7,.3,1), opacity .22s'
      if (d > o.threshold) {
        target.style.transform = o.axis === 'x' ? 'translateX(-115%)' : 'translateY(120%)'
        target.style.opacity = '0'
        setTimeout(o.onDismiss, 200)
      } else {
        target.style.transform = ''
        o.onCancel?.()
      }
    }
    target.addEventListener('pointerup', end)
    target.addEventListener('pointercancel', end)
    target.addEventListener(
      'click',
      (e) => {
        if (!moved) return
        e.stopPropagation()
        e.preventDefault()
        moved = false
      },
      true,
    )
  }

  // ---------------------------------------------------------------------------
  // ios-1
  // ---------------------------------------------------------------------------
  Sketch.add({
    key: 'ios-1',
    name: '紙は中身だけ、片付けるボタンは紙の外の右下',
    lens: 'iOS の純正アプリの目',
    idea:
      'iOS の通知や対話型のウィジェットと同じく、紙の面は「押すと開く中身」だけにし、片付けるボタンは紙の外に出して、開くと片付けるを層で分けます。片付けるボタンは、どのカードもカードのすぐ下の右端に、選ばれやすい順に右から並べ、カードを左へ払っても片付けられます (通知センターと同じ)。',
    points: [
      '置き場: カードのすぐ下 (8pt) の右端に、右から「あとで / 閉じる」、その左に「好みに入れない / もう出さない」を置きます。7 種類どれも同じ所で、片付けるボタンは右端から動きません。柱は見出しだけにします',
      'カード全体を押す作りは残します。お知らせ、毎年の楽しみ、ランキング、アルバム、しるしは、紙の面を押すと開き (右に矢印)、押すと紙の面だけが沈みます。紙の中にボタンを置かないので、開くと片付けるがぶつかりません。好みの1問とはじめのヒントは、いまと同じく開きません',
      '印とボタンを分ける: 4 つの印は紙の上の角の枠 (明朝)、片付けるボタンは紙の外の丸 (OS の書体) です。印の下端からボタンまで 24pt あけ、ボタンどうしも 12pt あけます。押せる高さは 44pt',
      '身ぶり: カードを左へ払うと「あとで / 閉じる」になります。払える手がかりとして、はじめの数回だけ、カードが出たときに少し左へずれ、下の「あとで」を見せて戻ります。ボタンはいつも見えたままです',
      '押したあと: 好みを付けた、あとで、閉じるは、カードを畳みます。好みに入れない、もう出さないは、演出なしでその場の 1 行に替え、「取り消す」を残します',
      '読み上げ: カードを 1 つの要素として読み (「麺屋 ひかり、昨日。特製醤油らーめんは、いかがでしたか？」)、続けて印 4 つ、「好みに入れない」「あとで答える」の順に読みます。カードの要素にも同じ 2 つを操作として持たせ、上下のスワイプで選べるようにします (メールの行の、払う操作と同じ扱い)',
      'ボタンはガラスにしません。中身の層にはガラスを使わない (HIG) ため、紙の上の控えめなボタンにします。よく押す側を薄い墨の塗り、取り消しにくい側を細い罫の枠にし、大きさはそろえて形の重さで分けます',
    ],
    refs: [
      'Apple HIG「Widgets」(ボタン以外の所を押すとアプリが開く)',
      'Apple HIG「Notifications」(押すと開くので「開く」ボタンは足さない。Apple Watch の詳しい通知は、どの通知も一番下の同じ所に Dismiss を置く)',
      'iPhone ユーザガイド「通知を表示する/応答する」(押すと開く、左へ払って消去)',
      'Apple HIG「Alerts」(選ばれやすいボタンを後ろの端に)',
      'Apple HIG「Accessibility」(縁のあるボタンの周りは約 12pt あける。払って閉じるなら、ボタンも置く)',
      'Apple HIG「Materials」(中身の層にガラスを使わない)',
      'Apple ジャーナルの提案のカード (本体を押すと開き、右下のボタンは別の役)',
      '反例: Apple ヘルスケアの、全体を押せるカードの中の閉じるボタンに、キーボードで届かないという報告 (Apple Developer Forums。形の事例の調査 2026-12-08 から)',
    ],
    css: `
.k-ios-1 .i1 { margin-bottom: 2px; }
.k-ios-1 .i1-track { position: relative; border-radius: 6px; }
.k-ios-1 .i1-under { position: absolute; inset: 0; border-radius: 6px; display: flex; align-items: center; justify-content: flex-end; padding-right: 22px;
  background: color-mix(in srgb, var(--rule) 60%, transparent); color: var(--ink); font-size: 13px; opacity: 0; }
.k-ios-1 .i1-card { position: relative; z-index: 1; background: var(--surface); border-radius: 6px; padding: 16px; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.k-ios-1 .i1-card[role="button"] { cursor: pointer; }
.k-ios-1 .i1-card[role="button"]:active { filter: brightness(.97); transform: scale(.992); }
.k-ios-1 .i1-head { font-size: 12px; line-height: 18px; color: var(--sub); }
.k-ios-1 .i1-row { display: flex; gap: 12px; align-items: center; margin-top: 12px; }
.k-ios-1 .i1-lead { width: 60px; flex: none; display: flex; justify-content: center; }
.k-ios-1 .i1-lead > img { width: 60px; height: 60px; }
.k-ios-1 .i1-words { flex: 1; min-width: 0; }
.k-ios-1 .i1-title { font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
.k-ios-1 .i1-note { font-size: 13px; line-height: 21px; color: var(--sub); }
.k-ios-1 .i1-fwd { width: 14px; height: 14px; color: var(--sub); flex: none; }
.k-ios-1 .i1-acts { display: flex; justify-content: flex-end; gap: 12px; margin-top: 8px; }
.k-ios-1 .i1-btn { position: relative; font: inherit; font-size: 13px; line-height: 1; height: 36px; padding: 0 16px; border-radius: 18px; color: var(--ink); background: none; border: 0; cursor: pointer; white-space: nowrap; }
.k-ios-1 .i1-btn::before { content: ""; position: absolute; inset: -4px -2px; }
.k-ios-1 .i1-soft { background: var(--pill); }
.k-ios-1 .i1-never { box-shadow: inset 0 0 0 1px var(--rule); }
.k-ios-1 .i1-btn:active { filter: brightness(.9); }
.k-ios-1 .i1-card.nudge { animation: i1nudge 1.3s cubic-bezier(.3,.7,.3,1) .7s 1; }
.k-ios-1 .i1-under.nudge { animation: i1peek 1.3s cubic-bezier(.3,.7,.3,1) .7s 1; }
@keyframes i1nudge { 0% { transform: none; } 30%, 62% { transform: translateX(-64px); } 100% { transform: none; } }
@keyframes i1peek { 0% { opacity: 0; } 30%, 62% { opacity: 1; } 100% { opacity: 0; } }
`,
    render(card, api) {
      const opens = opensOnTap(card)
      const lead = api.lead(card)
      const n = api.el(`<div class="i1">
        <div class="i1-track">
          <div class="i1-under" aria-hidden="true">${card.dismiss.label}</div>
          <div class="i1-card" ${opens ? 'role="button" tabindex="0"' : ''}>
            <div class="i1-head">${card.head}</div>
            <div class="i1-row">${lead ? '<div class="i1-lead"></div>' : ''}${words(card, 'i1')}${opens ? `<span class="i1-fwd">${api.icons.forward}</span>` : ''}</div>
          </div>
        </div>
        <div class="i1-acts">${putAwayButtons(card, 'i1')}</div>
      </div>`)
      const face = n.querySelector('.i1-card')
      const under = n.querySelector('.i1-under')
      if (lead) n.querySelector('.i1-lead').append(lead)
      if (card.answers) face.append(api.stamps())
      if (opens) face.addEventListener('click', () => api.open())
      n.querySelector('.i1-soft').addEventListener('click', () => soft(card, api))
      n.querySelector('.i1-never')?.addEventListener('click', () => api.never())
      // The hint that it can be swiped: only for the first few times in the app.
      face.classList.add('nudge')
      under.classList.add('nudge')
      face.addEventListener('animationend', () => {
        face.classList.remove('nudge')
        under.classList.remove('nudge')
      })
      draggable(face, {
        axis: 'x',
        threshold: 110,
        onMove: (d) => {
          face.classList.remove('nudge')
          under.classList.remove('nudge')
          under.style.opacity = String(Math.min(1, Math.max(0, d / 90)))
        },
        onCancel: () => {
          under.style.opacity = '0'
        },
        onDismiss: () => soft(card, api),
      })
      return n
    },
    after(kind, card, api, label) {
      if (kind === 'never') return undefined
      api.collapse()
      if (kind === 'answered') api.toast(`「${label}」を付けました。`)
      if (kind === 'later') api.toast('あとで、また聞きます。')
      return true
    },
  })

  // ---------------------------------------------------------------------------
  // ios-2
  // ---------------------------------------------------------------------------

  /**
   * Shows a short line where the strip speaks (the strip's own notice), or a small glass line on short phones.
   * @param {object} api - Sketch api.
   * @param {object} card - Card data.
   * @param {string} text - What to say.
   */
  function stripSays(api, card, text) {
    const txt = api.phone.querySelector('.strip .txt')
    if (txt) {
      const before = txt.innerHTML
      txt.innerHTML = `<small>${card.head}</small><b class="i2-say">${text}</b>`
      setTimeout(() => {
        txt.innerHTML = before
      }, 1900)
      return
    }
    const line = api.el(`<div class="i2-line-note glass">${text}</div>`)
    api.phone.append(line)
    setTimeout(() => {
      line.style.opacity = '0'
    }, 1500)
    setTimeout(() => line.remove(), 1900)
  }

  /**
   * Sinks the docked card behind the strip (unless a drag already took it away), then removes it.
   * @param {HTMLElement} dock - The docked card.
   */
  function sink(dock) {
    if (!dock.isConnected) return
    if (dock.style.opacity !== '0') {
      dock.style.transition = 'transform .24s cubic-bezier(.4,0,.6,1), opacity .24s'
      dock.style.transform = 'translateY(70%)'
      dock.style.opacity = '0'
    }
    setTimeout(() => dock.remove(), 260)
  }

  Sketch.add({
    key: 'ios-2',
    name: '親指の届く所に出す: 帯の上の 1 枚',
    lens: 'iOS の純正アプリの目',
    idea:
      'iOS 26 が操作を画面の下に寄せたのに合わせ、カードを日々のいちばん上から、いまの食事の帯のすぐ上 (ガラスの操作の層) に移し、日々の上はいつも「今日」から始めます。片付けるのは、1 枚のいちばん下の段の 2 つのボタンか、シートと同じく下へ払うことで、日々を読み進めると、帯の上の 1 行に縮みます (Music のミニプレーヤーと同じ)。',
    points: [
      '置き場: 帯と同じ幅、同じ角の丸みのガラスの 1 枚を、帯のすぐ上に重ねます。日々の上はカードに押し下げられません。はじめのヒントの「下の金の丸」は、すぐ下の帯のカメラを指します',
      '片付けるボタンは、どのカードも 1 枚のいちばん下の段 (親指にいちばん近い所) に置きます。2 つあるときは同じ幅で、左に「好みに入れない / もう出さない」、右に「あとで / 閉じる」。1 つのときは段いっぱいの「閉じる」です。よく押す側の文字を墨、取り消しにくい側を薄い墨にし、大きさはそろえます',
      '身ぶり: 上のつまみが、下へ払えることを示します (OS のシートと同じ)。下へ払うと 1 枚は帯の後ろへ沈み、「あとで / 閉じる」と同じになります。ボタンはいつも見えたままです',
      '開く: 写真と文の段を押すと開きます (右に矢印。押すとその段だけが沈む)。印の段とボタンの段は、開く段の外に分けて置き、ぶつけません',
      '縮む: 日々を下へスクロールすると、帯の上の 1 行 (写真と題) に縮み、日々を隠しません。1 行を押すか、上まで戻ると広がります',
      '押したあと: 好みを付ける、あとで、閉じるは、1 枚が帯へ沈み、帯が「「好き」を付けました。」「あとで、また聞きます。」と知らせます (いまの帯の知らせと同じ所)。好みに入れない、もう出さないは、演出なしでその場の 1 行に替え、「取り消す」を数秒残します',
      '読み上げ: 出たときにフォーカスを奪わず、「好みの1問があります」と知らせます。読む順は日々のあと、帯の前で、題、印 4 つ、「好みに入れない」「あとで答える」。2 本指で Z を描く (取り消しの身ぶり) と「あとで / 閉じる」になります',
    ],
    refs: [
      'Apple HIG「Tab bars」(Music のミニプレーヤーのような、タブバーに付けたアクセサリーは、下へスクロールすると縮み、上まで戻すと戻る)',
      'Apple HIG「Sheets」(つまみを置く。縦に払って閉じられるようにする)',
      'Apple HIG「Materials」(ガラスは中身の上に浮く操作の層)',
      'Apple HIG「Widgets」(ボタン以外の所を押すと開く)',
      'UIKit accessibilityPerformEscape (VoiceOver の 2 本指の Z で閉じる)',
    ],
    css: `
.k-ios-2 .i2-dock { position: absolute; left: 14px; right: 14px; z-index: 29; border-radius: 28px; padding: 6px 14px 14px; color: var(--ink);
  background: color-mix(in srgb, var(--bg) 82%, transparent); touch-action: none; user-select: none; -webkit-user-select: none;
  animation: i2place .3s cubic-bezier(.2,.7,.3,1) both; }
@keyframes i2place { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: none; } }
.k-ios-2 .i2-grab { height: 14px; display: flex; justify-content: center; align-items: flex-start; padding-top: 2px; }
.k-ios-2 .i2-grab i { width: 36px; height: 5px; border-radius: 3px; background: var(--sub); opacity: .45; }
.k-ios-2 .i2-content { border-radius: 16px; padding: 2px 4px 0; margin: 0 -4px; }
.k-ios-2 .i2-content[role="button"] { cursor: pointer; }
.k-ios-2 .i2-content[role="button"]:active { background: var(--pill); }
.k-ios-2 .i2-head { font-size: 12px; line-height: 18px; color: var(--sub); }
.k-ios-2 .i2-row { display: flex; gap: 12px; align-items: center; margin-top: 8px; padding-bottom: 4px; }
.k-ios-2 .i2-lead { width: 60px; flex: none; display: flex; justify-content: center; }
.k-ios-2 .i2-lead > img { width: 60px; height: 60px; }
.k-ios-2 .i2-words { flex: 1; min-width: 0; }
.k-ios-2 .i2-title { font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
.k-ios-2 .i2-note { font-size: 13px; line-height: 21px; color: var(--sub); }
.k-ios-2 .i2-fwd { width: 14px; height: 14px; color: var(--sub); flex: none; }
.k-ios-2 .i2-dock .stamps { margin-top: 12px; }
.k-ios-2 .i2-dock .fst { --paper: var(--bg); }
.k-ios-2 .i2-acts { display: flex; gap: 10px; margin-top: 16px; }
.k-ios-2 .i2-btn { flex: 1; font: inherit; font-size: 14px; height: 44px; border-radius: 22px; border: 0; background: var(--pill); color: var(--ink); cursor: pointer; white-space: nowrap; }
.k-ios-2 .i2-never { color: var(--sub); }
.k-ios-2 .i2-btn:active { filter: brightness(.9); }
.k-ios-2 .i2-line { display: none; width: 100%; height: 44px; align-items: center; gap: 10px; padding: 0 6px 0 2px; background: none; border: 0; font: inherit; color: var(--ink); cursor: pointer; text-align: left; }
.k-ios-2 .i2-line img { width: 32px; height: 32px; flex: none; }
.k-ios-2 .i2-line .seal { width: 32px; height: 32px; font-size: 0; border-width: 1.5px; flex: none; }
.k-ios-2 .i2-line .minialbum { width: 26px; height: 32px; flex: none; }
.k-ios-2 .i2-line .minialbum img { width: 16px; height: 16px; left: 5px; top: 5px; }
.k-ios-2 .i2-line b { flex: 1; min-width: 0; font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.k-ios-2 .i2-line svg { width: 20px; height: 20px; color: var(--sub); flex: none; }
.k-ios-2 .i2-dock.mini { padding: 4px 10px; border-radius: 26px; }
.k-ios-2 .i2-dock.mini > :not(.i2-line) { display: none; }
.k-ios-2 .i2-dock.mini > .i2-line { display: flex; }
.k-ios-2 .i2-receipt { position: absolute; left: 14px; right: 14px; z-index: 29; min-height: 52px; border-radius: 26px; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 6px 8px 6px 18px; font-size: 13px; color: var(--ink); background: color-mix(in srgb, var(--bg) 82%, transparent); transition: opacity .3s; }
.k-ios-2 .i2-receipt button { font: inherit; font-size: 13px; font-weight: 600; color: var(--ink); background: var(--pill); border: 0; border-radius: 18px; height: 36px; padding: 0 14px; cursor: pointer; flex: none; }
.k-ios-2 .i2-say { font-size: 14px; }
.k-ios-2 .i2-line-note { position: absolute; left: 14px; right: 14px; bottom: 14px; z-index: 29; height: 52px; border-radius: 26px; display: flex; align-items: center; padding: 0 18px;
  font-family: "Hiragino Mincho ProN", serif; font-size: 14px; color: var(--ink); transition: opacity .3s; }
.k-ios-2 .slot { display: none; }
`,
    render() {
      return null
    },
    setup(api) {
      const { card } = api
      const hasStrip = Boolean(api.phone.querySelector('.strip'))
      const bottom = hasStrip ? 96 + 60 + 8 : 14
      const opens = opensOnTap(card)
      const lead = api.lead(card)
      const small = api.lead(card, 32)
      const dock = api.el(`<div class="i2-dock glass" role="region" aria-label="${card.head}" style="bottom:${bottom}px">
        <div class="i2-grab" aria-hidden="true"><i></i></div>
        <div class="i2-content" ${opens ? 'role="button" tabindex="0"' : ''}>
          <div class="i2-head">${card.head}</div>
          <div class="i2-row">${lead ? '<div class="i2-lead"></div>' : ''}${words(card, 'i2')}${opens ? `<span class="i2-fwd">${api.icons.forward}</span>` : ''}</div>
        </div>
        <div class="i2-acts">${putAwayButtons(card, 'i2')}</div>
        <button type="button" class="i2-line" aria-label="${card.title}を広げる"><span class="i2-small"></span><b>${card.title}</b>${chevronUp}</button>
      </div>`)
      if (lead) dock.querySelector('.i2-lead').append(lead)
      if (small) dock.querySelector('.i2-small').replaceWith(small)
      else dock.querySelector('.i2-small').remove()
      if (card.answers) dock.querySelector('.i2-content').after(api.stamps())
      if (opens) dock.querySelector('.i2-content').addEventListener('click', () => api.open())
      dock.querySelector('.i2-soft').addEventListener('click', () => soft(card, api))
      dock.querySelector('.i2-never')?.addEventListener('click', () => api.never())
      dock.querySelector('.i2-line').addEventListener('click', () => dock.classList.remove('mini'))
      api.phone.append(dock)
      api.i2dock = dock
      api.i2bottom = bottom
      // Let the days scroll clear of the dock.
      api.body.style.paddingBottom = `${bottom + 260}px`
      // Shrink to one line while reading down; grow back at the top (like the tab bar's accessory).
      api.scroller.addEventListener('scroll', () => {
        const y = api.scroller.scrollTop
        if (y > 40) dock.classList.add('mini')
        else if (y < 8) dock.classList.remove('mini')
      })
      draggable(dock, {
        axis: 'y',
        threshold: 70,
        onDismiss: () => soft(card, api),
      })
    },
    after(kind, card, api, label) {
      const dock = api.i2dock
      if (kind === 'never') {
        dock.remove()
        const r = api.el(`<div class="i2-receipt glass" role="status" style="bottom:${api.i2bottom}px"><span>${card.never.receipt}</span><button type="button">取り消す</button></div>`)
        r.querySelector('button').addEventListener('click', api.redraw)
        api.phone.append(r)
        setTimeout(() => {
          r.style.opacity = '0'
        }, 6000)
        setTimeout(() => r.remove(), 6400)
        return true
      }
      sink(dock)
      if (kind === 'answered') stripSays(api, card, `「${label}」を付けました。`)
      if (kind === 'later') stripSays(api, card, 'あとで、また聞きます。')
      return true
    },
  })
})()
