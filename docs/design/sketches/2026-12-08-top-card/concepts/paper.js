// Two concepts seen as page layout (editorial eye). Throwaway sketch, not the app's code.
// paper-1: the sheet does one thing; its label sits in the head margin and the put-away words in the foot margin.
// paper-2: the put-away words are set vertically in the fore-edge margin, beside the sheet.
;(() => {
  /**
   * Escapes text for an attribute value.
   * @param {string} s - Text.
   * @returns {string} Escaped text.
   */
  function attr(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  }

  /**
   * Whether the whole sheet opens something (every card but the question and the hint).
   * @param {object} card - Card data.
   * @returns {boolean} True when the sheet is one button.
   */
  function sheetOpens(card) {
    return card.type !== 'feeling' && !!card.opens
  }

  /**
   * The put-away that comes back (あとで for the question, 閉じる for the rest).
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   * @returns {Function} The action.
   */
  function softAction(card, api) {
    return card.type === 'feeling' ? () => api.later() : () => api.close()
  }

  /**
   * Builds the sheet: lead, words, arrow when it opens, and the four stamps for the question.
   * @param {object} card - Card data.
   * @param {object} api - Sketch api.
   * @param {{ head: boolean }} opts - Whether the small label sits inside the sheet.
   * @returns {HTMLElement} The sheet.
   */
  function sheet(card, api, opts) {
    const opens = sheetOpens(card)
    const note = card.note ?? card.aside
    const label = `${card.head}。${card.title}${note ? `。${note}` : ''}`
    const lead = api.lead(card)
    const n = api.el(`<div class="card sheet${opens ? ' opens' : ''}"${opens ? ` role="button" tabindex="0" aria-label="${attr(label)}" aria-description="${attr(card.opens)}を開きます"` : ''}>
      ${opts.head ? `<div class="head">${card.head}</div>` : ''}
      <div class="rowx">${lead ? '<div class="lead"></div>' : ''}<div class="words"><div class="title">${card.title}</div>${note ? `<div class="note">${note}</div>` : ''}</div>${opens ? `<span class="fwd">${api.icons.forward}</span>` : ''}</div>
    </div>`)
    if (lead) n.querySelector('.lead').append(lead)
    if (card.answers) n.append(api.stamps())
    if (opens) {
      n.addEventListener('click', () => {
        if (n.dataset.dragged) return
        api.open()
      })
    }
    return n
  }

  // ---------------------------------------------------------------- paper-1
  Sketch.add({
    key: 'paper-1',
    name: '欄外の脚',
    lens: '紙と編集の目',
    idea: '本のページで柱やノンブルが版面の外の余白に置かれるように、カードの見出しを紙の上の余白 (天) に、片付ける言葉を紙の下の余白 (地) に出し、カードの紙は「開く」か「答える」の 1 つだけを受け持ちます。片付ける言葉はどのカードも同じ地の行に置き、右の端に「いまは片付ける」(あとで、閉じる)、左の端に「もう出さない類」(好みに入れない、もう出さない) を組みます。',
    points: [
      '紙 (面の色の四角) = 1 つの操作だけ。開くカードは紙のどこを押しても開き、少し沈む。右に矢印。好みの1問とヒントは紙を押しても何も起きず、矢印もない。紙の中に片付ける言葉を置かないので、押す所がぶつからない',
      '天 (紙の上の余白): 店と日、「HINAMI からのお知らせ」のような小さな見出しだけ。押せない',
      '地 (紙の下の余白): 高さ 44pt の 1 行。右の端に あとで / 閉じる (金)、左の端に 好みに入れない / もう出さない (薄墨)。閉じるだけのカードは右の端だけ。7 種類とも同じ所。行の下に細い罫を引き、上下を同じだけ空けて、いちばん上の欄を日々から分ける',
      '好みの1問: 4 つの印は紙の中、片付ける言葉は紙の外。枠のある明朝の印と、枠のない角ゴの言葉で、面も書体も分かれ、5 つ目の好みに見えない。「あとで」と「合わなかった」の間は紙の余白 16pt と地の行の上半分で離れる',
      '好みに入れない / もう出さない: 押すとすぐ欄ごと畳み、地の行だけを残す (「特製醤油らーめんは、好みに入れません。」と 取り消す)。斜線などの途中の演出はない',
      'あとで / 閉じる: 欄ごと畳む。好みを付けた: 印が反転してから畳む',
      '読み上げ: 天の見出しを欄の名前にし、紙 (題と説明、「〇〇を開きます」) → 4 つの好み → 片付ける言葉の順に読む。片付ける言葉は「あとで答える」「この品は、好みに入れない」のように何が起きるかで読む。紙のボタンの中にボタンを入れない',
    ],
    refs: [
      'W3C JLREQ (日本語組版処理の要件) 2.6 柱とノンブル: 柱とノンブルは基本版面の端から一定の距離を取って、版面の外に置く',
      'Material Design 1 のカード: 主な操作はカードそのもの。補う操作はカードの下に、2 つまで、どのカードでも同じ位置に',
      'Deque axe の nested-interactive: 押せるものの中に押せるものを入れると、読み上げで名前が出ず、空のフォーカスになる',
      'Readwise の振り返り: 各ハイライトに「Keep」(残して、また振り返りに出る) と「Discard」(もう出さない) を並べて置く',
      'NN/g「Dangerous UX」(結果の違う操作は距離で離す、前回の調査より)',
    ],
    css: `
      .k-paper-1 .pp { position: relative; }
      .k-paper-1 .pp .title, .k-paper-1 .pp .note { line-break: strict; text-wrap-style: pretty; }
      .k-paper-1 .pp .ten { font-size: 12px; line-height: 18px; color: var(--sub); padding: 0 0 6px 2px; }
      .k-paper-1 .pp .sheet .rowx { margin-top: 0; }
      .k-paper-1 .pp .sheet.opens { cursor: pointer; transition: transform .18s ease-out, filter .18s; }
      .k-paper-1 .pp .sheet.opens:active { transform: scale(.985); filter: brightness(.97); }
      .k-paper-1 .pp .chi { display: flex; justify-content: space-between; align-items: center; height: 44px; margin: 0 -14px; position: relative; }
      .k-paper-1 .pp .chi::after { content: ""; position: absolute; left: 14px; right: 14px; bottom: -8px; border-bottom: .5px solid var(--rule); }
      .k-paper-1 .pp .chi button { font: inherit; font-size: 13px; line-height: 18px; height: 44px; padding: 0 14px; background: none; border: 0; cursor: pointer; }
      .k-paper-1 .pp .chi .soft { color: var(--gold); margin-left: auto; }
      .k-paper-1 .pp .chi .strong { color: var(--sub); }
      .k-paper-1 .pp .chi button:active { opacity: .5; }
      .k-paper-1 .pp-receipt { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 44px;
        border-bottom: .5px solid var(--rule); font-size: 13px; line-height: 19px; color: var(--sub); padding: 0 2px; }
      .k-paper-1 .pp-receipt button { font: inherit; font-size: 13px; color: var(--gold); background: none; border: 0; cursor: pointer; height: 44px; padding: 0 12px; margin-right: -12px; flex: none; }
    `,
    render(card, api) {
      const n = api.el(`<section class="pp" aria-label="${attr(card.head)}">
        <div class="ten" aria-hidden="true">${card.head}</div>
        <div class="chi">
          ${card.never ? `<button type="button" class="strong" aria-label="${attr(card.never.long)}">${card.never.label}</button>` : ''}
          <button type="button" class="soft" aria-label="${attr(card.dismiss.a11y ?? card.dismiss.label)}">${card.dismiss.label}</button>
        </div>
      </section>`)
      n.querySelector('.chi').before(sheet(card, api, { head: false }))
      n.querySelector('.soft').addEventListener('click', softAction(card, api))
      n.querySelector('.strong')?.addEventListener('click', () => api.never())
      return n
    },
    after(kind, card, api) {
      if (kind !== 'never') return undefined
      const r = api.el(`<div class="pp-receipt" role="status"><span>${card.never.receipt}</span><button type="button">取り消す</button></div>`)
      r.querySelector('button').addEventListener('click', api.redraw)
      api.replace(r)
      return true
    },
  })

  // ---------------------------------------------------------------- paper-2
  Sketch.add({
    key: 'paper-2',
    name: '小口の柱',
    lens: '紙と編集の目',
    idea: '縦組みの本が柱をページの外側の余白 (小口) に縦に組むように、カードの紙の右の余白に、片付ける言葉を縦に組みます。上に「もう出さない類」、下に「いまは片付ける」を置き、言葉の向きが横長の 4 つの好みと直交するので 5 つ目の好みに見えず、紙は全体を押して開け、左へめくっても片付きます。',
    points: [
      '紙 = 開く (または答える)。小口の欄は紙の外にあり、紙のどこを押しても開く。好みの1問とヒントは紙を押しても何も起きない',
      '小口の欄 (紙の右、ページの右の余白に張り出す幅 44pt、紙と同じ高さ): 下の端に あとで / 閉じる (金)、上の端に 好みに入れない / もう出さない (薄墨)。2 つの間は短い罫で分ける。閉じるだけのカードは下の端だけ。7 種類とも同じ所。押せる範囲は幅 44pt × 高さ 44pt 以上。欄の分だけ紙は 24pt 狭くなる',
      '下の端を「いまは片付ける」にしたのは、4 つの印の行の隣で押し間違えても、また聞かれるだけで済むため。「好みに入れない」は印の行からいちばん遠い右上に置く',
      '近道: 紙を左へめくる (払う) と、いまは片付ける。本のページを小口からめくる身ぶりと同じ。言葉は消さず、近道にとどめる',
      '好みに入れない / もう出さない: 押すとすぐ畳み、1 行の取り消しだけを残す。あとで / 閉じる / めくる: 畳む。好みを付けた: 印が反転してから畳む',
      '読み上げ: 紙 (見出し、題、説明、「〇〇を開きます」) → 4 つの好み → 小口の言葉 (「あとで答える」「この品は、好みに入れない」) の順。縦組みは見た目だけで、読み上げは変わらない',
    ],
    refs: [
      'W3C JLREQ 2.6.1: 小口に縦に組む柱は、基本版面から行間ほど離して置く',
      'Material Design 1 のカード: カードごとのスワイプは 1 つの操作だけにし、カードの集まりで同じにそろえる',
      'NN/g「Contextual Swipe」: スワイプは見つけにくいので、消す・外す操作の近道に限る (前回の調査より)',
      'Hoober「How Do Users Really Hold Mobile Devices?」(UXmatters): 片手持ちは 49%、そのうち右の親指が 67%。ただし角や端より画面の中ほどがよく押される',
    ],
    css: `
      .k-paper-2 .ko .title, .k-paper-2 .ko .note { line-break: strict; text-wrap-style: pretty; }
      .k-paper-2 .ko { display: grid; grid-template-columns: minmax(0, 1fr) 44px; margin-right: -20px; touch-action: pan-y; }
      .k-paper-2 .ko .sheet { padding: 16px 12px; display: flex; flex-direction: column; }
      .k-paper-2 .ko .sheet .head { padding-right: 0; }
      .k-paper-2 .ko .sheet .rowx { gap: 10px; flex: 1; }
      .k-paper-2 .ko .sheet .stamps { margin-top: auto; padding-top: 14px; }
      .k-paper-2 .ko .sheet .stamps .fst { padding: 10px 9px; }
      .k-paper-2 .ko .sheet.opens { cursor: pointer; }
      .k-paper-2 .ko .sheet.opens:active { filter: brightness(.97); }
      .k-paper-2 .ko .sheet.drag { transition: none; }
      .k-paper-2 .ko .sheet.back { transition: transform .22s ease-out, opacity .22s; }
      .k-paper-2 .ko .sheet.away { transition: transform .26s ease-in, opacity .26s; transform: translateX(-110%) !important; opacity: 0; }
      .k-paper-2 .koguchi { display: flex; flex-direction: column; align-items: center; }
      .k-paper-2 .koguchi button { writing-mode: vertical-rl; font: inherit; font-size: 13px; line-height: 1; letter-spacing: .06em;
        width: 44px; min-height: 44px; padding: 8px 0; background: none; border: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; }
      .k-paper-2 .koguchi .strong { color: var(--sub); padding-top: 14px; }
      .k-paper-2 .koguchi .gap { flex: 1; min-height: 16px; display: flex; align-items: center; justify-content: center; }
      .k-paper-2 .koguchi .gap::before { content: ""; width: 10px; border-top: .5px solid var(--rule); }
      .k-paper-2 .koguchi .gap:first-child::before { display: none; }
      .k-paper-2 .koguchi .soft { color: var(--gold); padding-bottom: 14px; }
      .k-paper-2 .koguchi button:active { opacity: .5; }
    `,
    render(card, api) {
      const soft = softAction(card, api)
      const n = api.el(`<div class="ko${card.never ? ' two' : ''}">
        <div class="koguchi">
          ${card.never ? `<button type="button" class="strong" aria-label="${attr(card.never.long)}">${card.never.label}</button>` : ''}
          <span class="gap" aria-hidden="true"></span>
          <button type="button" class="soft" aria-label="${attr(card.dismiss.a11y ?? card.dismiss.label)}">${card.dismiss.label}</button>
        </div>
      </div>`)
      const s = sheet(card, api, { head: true })
      n.prepend(s)
      n.querySelector('.soft').addEventListener('click', soft)
      n.querySelector('.strong')?.addEventListener('click', () => api.never())

      // Turn the sheet to the left (from the fore-edge) to put it away for now. A shortcut only.
      let x0 = null
      let dx = 0
      s.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.fst')) return
        s.setPointerCapture?.(e.pointerId)
        x0 = e.clientX
        dx = 0
        delete s.dataset.dragged
      })
      s.addEventListener('pointermove', (e) => {
        if (x0 === null) return
        dx = Math.min(0, e.clientX - x0)
        if (dx < -8) {
          s.dataset.dragged = '1'
          s.classList.add('drag')
          s.style.transform = `translateX(${dx}px)`
          s.style.opacity = String(1 + dx / 400)
        }
      })
      const end = () => {
        if (x0 === null) return
        x0 = null
        s.classList.remove('drag')
        if (dx < -90) {
          s.classList.add('away')
          setTimeout(soft, 240)
        } else {
          s.classList.add('back')
          s.style.transform = ''
          s.style.opacity = ''
          setTimeout(() => s.classList.remove('back'), 240)
        }
        setTimeout(() => delete s.dataset.dragged, 0)
      }
      s.addEventListener('pointerup', end)
      s.addEventListener('pointerleave', end)
      s.addEventListener('pointercancel', end)
      return n
    },
  })
})()
