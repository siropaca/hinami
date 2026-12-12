// Concepts from a design-system lens: one grammar for every card at the top of 日々 (and cards still to come).
// Four roles: open, the main answer, put away for now, never again. Each role has one place and one look.
;(() => {
  /**
   * The roles of one card, read the same way for every type.
   * @param {object} card - Card data (see base.js).
   * @returns {{now: object, never: object | null, open: string | null}} The role words.
   */
  function roles(card) {
    return {
      now: card.dismiss,
      never: card.never ?? null,
      open: card.type === 'feeling' ? null : card.opens,
    }
  }

  /**
   * What VoiceOver says for each role: what happens, not the short label.
   * @param {object} card - Card data.
   * @returns {{now: string, never: string | null, open: string | null}} Spoken labels.
   */
  function spoken(card) {
    const r = roles(card)
    const subject = { best: 'ランキングの知らせ', achievements: 'しるしの知らせ', hint: 'ヒント' }[card.type] ?? 'このカード'
    return {
      now: r.now.a11y ?? `${subject}を${r.now.label}`,
      never: r.never ? r.never.long : null,
      open: r.open ? `${r.open}を開く` : null,
    }
  }

  /**
   * The card's words (title and note), shared by both concepts.
   * @param {object} card - Card data.
   * @returns {string} Markup.
   */
  function words(card) {
    const note = card.note ?? card.aside
    return `<div class="words"><div class="title">${card.title}</div>${note ? `<div class="note">${note}</div>` : ''}</div>`
  }

  /**
   * Puts the lead (photo, seal or small album) into its 60pt column, if the card has one.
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
   * The quiet feedback after "put away for now", the same for every card.
   * @param {string} kind - What was pressed.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   * @returns {true | undefined} true when handled here.
   */
  function after(kind, card, api) {
    if (kind === 'later') {
      api.collapse()
      api.toast('あとで、またお聞きします')
      return true
    }
    if (kind === 'closed') {
      api.collapse()
      api.toast(card.type === 'yearly' ? '今日は閉じました' : '閉じました')
      return true
    }
    return undefined
  }

  /**
   * Runs the "put away for now" role of a card.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   */
  function putAway(card, api) {
    if (card.type === 'feeling') api.later()
    else api.close()
  }

  // ---------------------------------------------------------------- 1. 操作の段
  Sketch.add({
    key: 'system-1',
    name: '操作の段 (開くも言葉にする)',
    lens: '仕組みの目',
    idea:
      'どのカードも「柱 (何のカードか)・中身・操作の段」の 3 段で組み、押す言葉はすべて下の段に集めます。段の左端はいつも「いまは片付ける」、その右に「もう出さない」、右端に開く先の名前を置き、カード全体を押して開く作りはやめます。',
    points: [
      '文法: 柱は押せない見出し。中身で押せるのは 4 つの好みの印だけ。操作の段は罫の下に置き、ここだけが「押す言葉」の場所になります',
      '段の左端は、どのカードでも「いまは片付ける」(好みの1問は「あとで」、ほかは「閉じる」)。「もう出さない」(好みに入れない / もう出さない) は、持つカードだけ、その右隣に墨の薄い色で置きます',
      '段の右端は「開く」。行き先の名前と › で書きます (去年の食事 ›、お知らせ ›)。開く先のない好みの1問とはじめには、右を空けます',
      'カード全体は押せません。上の 1 枚は、中身へ進むためのカードではなく、その場で答えるか片付ける知らせなので、Banner の組みにそろえます。押せる所が印と段の言葉だけになり、カードを押す作りとボタンがぶつかりません',
      '7 種類を 4 つの家族で読みます。問い (好みの1問) = 印 + あとで + 好みに入れない、思い出 (毎年の楽しみ) = 閉じる + もう出さない + 開く、知らせ (お知らせ、ランキング、アルバム、しるし) = 閉じる + 開く、ヒント = 閉じる。新しいカードも、どの家族かを決めれば置き場が決まります',
      '5 つ目の好みと分ける: 印は中身の中で、枠と明朝。段の言葉は罫の下で、枠のない OS の文字。押せる高さは 48pt',
      '読み上げ: 柱、題、説明、4 つの印、段の左から右、の順に読みます。言葉は何が起きるかで読みます (「あとで答える」「この品は、好みに入れない」「去年の食事を開く」)',
      '押したあと: 印は墨が満ちてから畳む。あとで・閉じるは、すぐ畳んで一言。好みに入れない・もう出さないは、すぐ 1 行に畳んで「取り消す」を残します',
    ],
    refs: [
      'Material Design の Banner (一度に 1 つ、画面の上、閉じるまで残る。言葉のボタンは 2 つまでで、退く操作を左、確かめる操作を右)',
      'Apple watchOS の通知の long look (Dismiss を、ほかのボタンの下の決まった位置にいつも置く)',
      'Material Design の Card (並びのどのカードでも、操作を同じ位置に置く)',
      'Apple HIG の Notifications と Buttons (ボタンの名前は押した結果を短く言う。並べたボタンは大きさでなく見た目の強さで分ける)',
      'Instagram のおすすめの投稿 (同じ入口から「30 日止める」と「興味がない」を別の操作として選ばせる)',
      'Mobbin の UI 用語集 (カードは中身へ進むためのもので、操作を始めるものではない。Banner は閉じるか済むまで残し、重ねて出さない)',
    ],
    css: `
.k-system-1 .s1 { background: var(--surface); border-radius: 6px; padding: 16px 16px 0; }
.k-system-1 .s1 .head { font-size: 12px; line-height: 18px; color: var(--sub); }
.k-system-1 .s1 .rowx { display: flex; gap: 12px; align-items: center; margin-top: 12px; }
.k-system-1 .s1 .lead { width: 60px; flex: none; display: flex; justify-content: center; }
.k-system-1 .s1 .lead > img { width: 60px; height: 60px; }
.k-system-1 .s1 .words { flex: 1; min-width: 0; }
.k-system-1 .s1 .title { font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
.k-system-1 .s1 .note { font-size: 13px; line-height: 21px; color: var(--sub); }
.k-system-1 .s1 .stamps { margin-top: 14px; }
.k-system-1 .s1 .foot { position: relative; display: flex; align-items: center; margin: 14px -8px 0; }
.k-system-1 .s1 .foot::before { content: ""; position: absolute; top: 0; left: 8px; right: 8px; border-top: 1px solid var(--rule); }
.k-system-1 .s1 .foot button { height: 48px; padding: 0 8px; background: none; border: 0; font: inherit; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 2px; }
.k-system-1 .s1 .foot .now { color: var(--ink); }
.k-system-1 .s1 .foot .never { color: var(--sub); margin-left: 4px; }
.k-system-1 .s1 .foot .sp { flex: 1; }
.k-system-1 .s1 .foot .open { color: var(--ink); padding-right: 6px; }
.k-system-1 .s1 .foot .open svg { width: 14px; height: 14px; color: var(--sub); }
.k-system-1 .s1 .foot button:active { opacity: .5; }
`,
    render(card, api) {
      const r = roles(card)
      const say = spoken(card)
      const n = api.el(`<div class="s1" role="group" aria-label="${card.head}">
        <div class="head">${card.head}</div>
        <div class="rowx"><div class="lead"></div>${words(card)}</div>
        <div class="foot">
          <button type="button" class="now" aria-label="${say.now}">${r.now.label}</button>
          ${r.never ? `<button type="button" class="never" aria-label="${say.never}">${r.never.label}</button>` : ''}
          <span class="sp"></span>
          ${r.open ? `<button type="button" class="open" aria-label="${say.open}">${r.open}${api.icons.forward}</button>` : ''}
        </div></div>`)
      fillLead(n, card, api)
      if (card.answers) n.querySelector('.rowx').after(api.stamps())
      n.querySelector('.now').addEventListener('click', () => putAway(card, api))
      n.querySelector('.never')?.addEventListener('click', () => api.never())
      n.querySelector('.open')?.addEventListener('click', () => api.open())
      return n
    },
    after,
  })

  // ---------------------------------------------------------------- 2. 紙は開く、片付けは紙の外
  /**
   * Lets the paper be swiped left to put the card away for now (a shortcut; the words below do the same).
   * A short press without moving still opens the card.
   * @param {HTMLElement} wrap - The card's wrapper (paper, the layer under it, and the line below).
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   */
  function swipeable(wrap, card, api) {
    const paper = wrap.querySelector('.paper')
    const under = wrap.querySelector('.under')
    const limit = 96
    let x0 = null
    let dx = 0
    let moved = false
    paper.addEventListener('pointerdown', (e) => {
      moved = false
      if (e.target.closest('button')) return
      x0 = e.clientX
      dx = 0
      try {
        paper.setPointerCapture(e.pointerId)
      } catch {
        // synthetic pointers (tests) cannot be captured
      }
      paper.style.transition = 'none'
    })
    paper.addEventListener('pointermove', (e) => {
      if (x0 === null) return
      dx = Math.min(0, e.clientX - x0)
      if (Math.abs(dx) > 6) moved = true
      paper.style.transform = `translateX(${dx}px)`
      under.style.opacity = String(Math.min(1, Math.abs(dx) / limit))
      under.classList.toggle('go', Math.abs(dx) >= limit)
    })
    const end = () => {
      if (x0 === null) return
      x0 = null
      paper.style.transition = 'transform .25s ease-out'
      if (Math.abs(dx) >= limit) {
        paper.style.transform = 'translateX(-110%)'
        setTimeout(() => putAway(card, api), 200)
      } else {
        paper.style.transform = ''
        under.style.opacity = '0'
      }
    }
    paper.addEventListener('pointerup', end)
    paper.addEventListener('pointercancel', end)
    paper.addEventListener(
      'click',
      (e) => {
        if (moved) e.stopImmediatePropagation()
        moved = false
      },
      true,
    )
  }

  Sketch.add({
    key: 'system-2',
    name: '紙は開く、片付けは紙の外',
    lens: '仕組みの目',
    idea:
      'カードの紙の上には、そのカードの主だけを置きます (押すと開く、または 4 つの印で答える)。片付ける言葉は紙の外、すぐ下の右にいつも同じ並びで置き、右端は必ず「いまは片付ける」にします。紙を左へ払っても、同じく片付きます。',
    points: [
      '文法: 紙の上 = 主 (開く、または答える)。紙の外 = 片付ける。紙の上には片付ける言葉を置かないので、紙全体を押して開く作りをそのまま残せます',
      '紙の外の行は、紙のすぐ下に右へ寄せます。右端はどのカードでも「いまは片付ける」(あとで / 閉じる)。「もう出さない」(好みに入れない / もう出さない) は、持つカードだけ、その左に墨の薄い色で置きます',
      '開くカードは紙全体を押します (右に ›)。好みの1問とはじめには開く先がないので、紙は押せず、› もありません',
      '身ぶり: 紙を左へ払うと「いまは片付ける」。払うと、紙の下から同じ言葉が見えます。払うのは近道で、同じことは右端の言葉でいつでもできます',
      '7 種類とも、紙の外の行の形は同じで、変わるのは言葉と、「もう出さない」があるかどうかだけです。新しいカードも、主と片付け方を決めれば置き場が決まります',
      '5 つ目の好みと分ける: 印は紙の中で、枠と明朝。片付ける言葉は紙の外で、枠のない OS の文字。押せる高さは 44pt で、右の親指が届く側に置きます',
      '読み上げ: 紙は 1 つの要素として読み (「毎年の楽しみ。去年の秋も…」)、ダブルタップで開きます。片付けるは、紙の操作 (上下のスワイプで選ぶ) と、外の行のボタンの両方で選べます。言葉は何が起きるかで読みます (「今日は閉じる」「この楽しみは、もう出さない」)',
      '押したあと: 印は墨が満ちてから畳む。あとで・閉じる・払うは、すぐ畳んで一言。好みに入れない・もう出さないは、すぐ 1 行に畳んで「取り消す」を残します',
    ],
    refs: [
      'iOS の通知 (本体を押すと開く。左へ払うと Clear と Options が出て、止める操作は Options の先に分ける)',
      'Android の通知 (本体を押すと開き、操作のボタンは本体と分けて置く)',
      'Spotify (「隠す」と「好みの分析から外す」を別の操作にする)',
      'Apple HIG の Accessibility (払う身ぶりには、同じことのできるボタンを置く)',
      'Apple HIG の Materials (中身の層にガラスを使わない。外の行はガラスにせず、紙面の文字にした)',
      'NN/g「Contextual Swipe」(払う身ぶりは、消す・外す操作の近道に限る)',
      'Mobbin の UI 用語集の Card (カードの形は、押せるものと受け取られる。だから紙は押せる面のまま残す)',
    ],
    css: `
.k-system-2 .s2 { position: relative; }
.k-system-2 .s2 .stage { position: relative; border-radius: 6px; overflow: hidden; }
.k-system-2 .s2 .under { position: absolute; inset: 0; border-radius: 6px; background: var(--pill); display: flex; align-items: center; justify-content: flex-end; padding-right: 20px; font-size: 13px; color: var(--sub); opacity: 0; }
.k-system-2 .s2 .under.go { color: var(--ink); }
.k-system-2 .s2 .paper { position: relative; background: var(--surface); border-radius: 6px; padding: 16px; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.k-system-2 .s2 .paper.opens { cursor: pointer; }
.k-system-2 .s2 .paper.opens:active { filter: brightness(.97); }
.k-system-2 .s2 .head { font-size: 12px; line-height: 18px; color: var(--sub); }
.k-system-2 .s2 .rowx { display: flex; gap: 12px; align-items: center; margin-top: 12px; }
.k-system-2 .s2 .lead { width: 60px; flex: none; display: flex; justify-content: center; }
.k-system-2 .s2 .lead > img { width: 60px; height: 60px; }
.k-system-2 .s2 .lead img { pointer-events: none; }
.k-system-2 .s2 .words { flex: 1; min-width: 0; }
.k-system-2 .s2 .title { font-family: "Hiragino Mincho ProN", serif; font-size: 18px; line-height: 27px; }
.k-system-2 .s2 .note { font-size: 13px; line-height: 21px; color: var(--sub); }
.k-system-2 .s2 .fwd { width: 14px; height: 14px; color: var(--sub); flex: none; }
.k-system-2 .s2 .fwd svg { width: 14px; height: 14px; display: block; }
.k-system-2 .s2 .stamps { margin-top: 14px; }
.k-system-2 .s2 .aside { display: flex; justify-content: flex-end; align-items: center; margin-right: -4px; }
.k-system-2 .s2 .aside button { height: 44px; padding: 0 12px; background: none; border: 0; font: inherit; font-size: 13px; cursor: pointer; }
.k-system-2 .s2 .aside .now { color: var(--ink); }
.k-system-2 .s2 .aside .never { color: var(--sub); }
.k-system-2 .s2 .aside button:active { opacity: .5; }
`,
    render(card, api) {
      const r = roles(card)
      const say = spoken(card)
      const opens = Boolean(r.open)
      const actions = [say.now, say.never].filter(Boolean).join('、')
      const n = api.el(`<div class="s2">
        <div class="stage">
          <div class="under" aria-hidden="true">${r.now.label}</div>
          <div class="paper ${opens ? 'opens' : ''}" ${opens ? `role="button" aria-label="${card.head}。${card.title}" aria-description="操作: ${actions}"` : ''}>
            <div class="head">${card.head}</div>
            <div class="rowx"><div class="lead"></div>${words(card)}${opens ? `<span class="fwd">${api.icons.forward}</span>` : ''}</div>
          </div>
        </div>
        <div class="aside">
          ${r.never ? `<button type="button" class="never" aria-label="${say.never}">${r.never.label}</button>` : ''}
          <button type="button" class="now" aria-label="${say.now}">${r.now.label}</button>
        </div></div>`)
      fillLead(n, card, api)
      if (card.answers) n.querySelector('.rowx').after(api.stamps())
      if (opens) n.querySelector('.paper').addEventListener('click', () => api.open())
      n.querySelector('.now').addEventListener('click', () => putAway(card, api))
      n.querySelector('.never')?.addEventListener('click', () => api.never())
      swipeable(n, card, api)
      return n
    },
    after,
  })
})()
