// Two concepts by a designer who brings play into HINAMI's own album world (prints, paper edges, turning a corner).
// play-1: only ordered items are lines; the rest wait as a loose bundle of prints at the end of each tier.
// play-2: the ranking moves up into the cover, a stack of prints in your order that you turn like an album page.
;(() => {
  /**
   * Whether a tier has something to compare with (a 好み, and two or more items in it).
   * @param {object} tier - Tier.
   * @returns {boolean} True when 比べる makes sense in this tier.
   */
  function comparable(tier) {
    return tier.feeling !== undefined && tier.entries.length >= 2
  }

  /**
   * The item's name with how many times it was recorded.
   * @param {object} x - Entry.
   * @returns {string} Name.
   */
  function nameOf(x) {
    return x.times > 1 ? `${x.name}  ×${x.times}` : x.name
  }

  /**
   * A short date ("11/21") as the screen reader should say it.
   * @param {string} d - Short date.
   * @returns {string} Spoken date.
   */
  function spokenDate(d) {
    const [m, day] = d.split('/')
    return `${m}月${day}日`
  }

  /**
   * A rank as the screen reader should say it ('' for an item not compared).
   * @param {{state: string, value?: number}} r - Rank.
   * @returns {string} Spoken rank.
   */
  function spokenRank(r) {
    if (r.state === 'decided') return `${r.value}位`
    if (r.state === 'tentative') return `${r.value}位、途中まで比べた順位`
    return ''
  }

  // ---------------------------------------------------------------------------------------------
  Sketch.add({
    key: 'play-1',
    name: 'まだ比べていない品は、束にして段の端に置く',
    lens: '遊び心 (HINAMI にしかない形)',
    idea:
      '番号の列を持たない。比べて順番が決まった品だけが好みの段にまっすぐ並び、行の右の端に「1位」が付く。まだ比べていない品は行にせず、少し傾いたプリントの束にして段の終わりに置き、束の右の「比べる」から 1 枚ずつ並べていく。何も比べていない種類は束だけになり、すべての記録と同じ行を 2 度並べない。',
    points: [
      '骨は好みの段。段の中は「並べた品の行」と「束」の 2 つだけ。比べるほど束が細り、行が増える。何も比べていなくても、比べ終えても、同じ骨組みのまま育つ',
      '行があるのは番号のある品だけなので、番号の欄が空く行がそもそもない。番号は行の右の端に足す (決まった順位は金、途中までは墨の薄い色)',
      '束は、その段のまだ比べていない品を新しい順に 3 枚まで重ね、少し傾ける。番号のある品はまっすぐ、番号のない品は傾く、の 1 つの決まりで見分ける (1 品だけの段の品も傾く)。重なりは影ではなく、紙の色の細い縁で出す。「まだ比べていない2品」と書き、その下に名前を読点でつなぐ',
      '「比べる」の入口は束の右 (束の行ごと押せる)。比べるのは同じ好みの品どうしなので、段ごとに入口があると、どの品と比べるのかが言わずに分かる。ほかに比べる品のない段 (1 品だけ) と、好みがまだの段には出さない',
      '動き: 比べ終えると、束のいちばん上のプリントが段の行に置かれ (上からわずかに降ろす)、番号が墨の薄い色から金に変わる (決めてある「順位が決まる」の動き)。スケッチでは「比べる」を押すと、試しに 1 品並ぶ',
      '大好きと好きは、並べた品を上から 3 品まで見せ、残りは右の「ほかN品を見る」。束はいつも見せる。30 品でも、段ごとに 3 行と束 1 行で収まる',
      '読み上げ: 行は「好き、1位、塩らーめん、らーめん 凪、11月21日」、束は「好き、まだ比べていない2品、ギムレット、ジントニック。比べる」',
      'すべての記録は今のまま (新しい順の行)。まだ比べていない品が 1 品ずつの行で並ぶのは、すべての記録の 1 か所だけになる',
    ],
    refs: [
      'TierMaker (まだ段に入れていない画像を、段の下の置き場に積んでおき、1 つずつ段へ動かす)',
      '切手のストックブック (決まった枠のある台紙と違い、入れた分だけ並ぶので空きが出ない。Wikipedia「Stockbook」)',
      'iOS 15 のメッセージの写真の束 (4 枚以上は重ねた束にし、めくって見る。MacRumors の iOS 15 Messages Guide)',
      'HINAMI のアルバムの「重なる紙の縁」と「置く」動き (memory.md、direction.md)',
    ],
    css: `
      .k-play-1 .tier + .tier { margin-top: 18px; }
      .k-play-1 .tl { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-play-1 .or, .k-play-1 .bd { display: flex; align-items: center; width: 100%; padding: 8px 0; min-height: 72px; }
      .k-play-1 .or { gap: 14px; }
      .k-play-1 .or > img, .k-play-1 .or > .namecard { width: 56px !important; height: 56px !important; flex: none; }
      .k-play-1 .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-play-1 .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-play-1 .s { font-size: calc(12px * var(--t)); color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-play-1 .rc { flex: none; min-width: 48px; display: flex; justify-content: flex-end; }
      .k-play-1 .bd { gap: 8px; }
      .k-play-1 .fan { position: relative; width: 62px; height: 60px; flex: none; }
      .k-play-1 .fan .p { position: absolute; width: 48px; height: 48px; }
      .k-play-1 .fan .p img, .k-play-1 .fan .p .namecard { width: 48px !important; height: 48px !important; outline: 1.5px solid var(--bg); }
      .k-play-1 .fan .p0 { left: 1px; top: 8px; transform: rotate(-3deg); }
      .k-play-1 .fan .p1 { left: 8px; top: 3px; transform: rotate(5deg); }
      .k-play-1 .fan .p2 { left: 13px; top: 6px; transform: rotate(12deg); }
      .k-play-1 .bd .s { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.45; }
      .k-play-1 .go { flex: none; color: var(--gold); font-size: calc(13px * var(--t)); padding: 12px 0 12px 8px; }
      .k-play-1 .more { display: block; margin: 0 0 4px auto; padding: 6px 0; }
      .k-play-1 .or.fresh { animation: p1place .34s ease-out both; }
      .k-play-1 .or.fresh .rk { animation: p1foil .45s .3s ease-out both; }
      @keyframes p1place { from { opacity: 0; transform: translateY(-6px) scale(1.015); } }
      @keyframes p1foil { from { color: var(--sub); } }
      @media (prefers-reduced-motion: reduce) { .k-play-1 .or.fresh, .k-play-1 .or.fresh .rk { animation-duration: .2s; transform: none; } }
    `,
    render(k, api) {
      // Each phone keeps its own copy, so 比べる can place an item and 「もう一度」 starts over
      const tiers = k.tiers.map((t) => ({ ...t, entries: t.entries.map((x) => ({ ...x })) }))
      const open = new Set()
      const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="tiers"></div></section>`)
      const box = sec.querySelector('.tiers')

      /**
       * The loose bundle at the end of a tier: up to three tilted prints, the names, and 比べる at the right.
       * @param {object} t - Tier.
       * @param {object[]} loose - Items not compared yet (newest first).
       * @returns {HTMLElement} The bundle line.
       */
      const bundle = (t, loose) => {
        const can = comparable(t)
        const n = loose.length
        // One item reads like a line (name, then place and date); a bundle leads with what it is, then the names
        const head = n === 1 ? nameOf(loose[0]) : can ? `まだ比べていない${n}品` : `${n}品`
        const sub = n === 1 ? `${loose[0].place} · ${loose[0].date}` : loose.map((x) => x.name).join('、')
        const fan = loose
          .slice(0, 3)
          .map((x, i) => `<span class="p p${i}">${api.thumb(x, 48)}</span>`)
          .reverse()
          .join('')
        const said = `${t.label}、${can ? `まだ比べていない${n}品` : `${n}品`}、${loose.map((x) => x.name).join('、')}${can ? '。比べる' : ''}`
        const tag = can || n === 1 ? 'button' : 'div'
        const line = api.el(
          `<${tag} ${tag === 'button' ? 'type="button"' : ''} class="bd" aria-label="${said}"${!can && n === 1 ? ` data-open="${loose[0].id}"` : ''}><span class="fan" aria-hidden="true">${fan}</span><span class="t" aria-hidden="true"><span class="n">${head}</span><span class="s">${sub}</span></span>${can ? '<span class="go" aria-hidden="true">比べる</span>' : ''}</${tag}>`,
        )
        if (can) {
          line.dataset.handled = '1'
          line.addEventListener('click', () => {
            // Try it: answering places the top print of the bundle as the next decided place
            const x = loose[0]
            const placed = t.entries.filter((y) => y.rank.state !== 'none')
            x.rank = { state: 'decided', value: placed.length + 1 }
            t.entries = [...placed, x, ...loose.slice(1)]
            open.add(t)
            api.toast(`比べるを開く。答え終わると、束のいちばん上の「${x.name}」が段に並びます (ここでは試しに並べました)`)
            draw(x.id)
          })
        }
        return line
      }

      /**
       * Draws every tier: the ordered lines, then the bundle.
       * @param {string} [fresh] - The id of the item just placed (it is set down and its number turns gold).
       */
      const draw = (fresh) => {
        box.replaceChildren()
        for (const t of tiers) {
          const placed = t.entries.filter((x) => x.rank.state !== 'none')
          const loose = t.entries.filter((x) => x.rank.state === 'none')
          const tier = api.el(`<div class="tier" role="group" aria-label="${t.label}、${t.entries.length}品"><div class="tl" aria-hidden="true">${t.label}</div></div>`)
          const cap = (t.feeling === 'love' || t.feeling === 'like') && !open.has(t) ? 3 : Number.POSITIVE_INFINITY
          for (const x of placed.slice(0, cap)) {
            tier.append(
              api.el(
                `<button type="button" class="or${x.id === fresh ? ' fresh' : ''}" data-open="${x.id}" aria-label="${t.label}、${spokenRank(x.rank)}、${x.name}、${x.place}、${spokenDate(x.date)}">${api.thumb(x, 56)}<span class="t" aria-hidden="true"><span class="n">${nameOf(x)}</span><span class="s">${x.place} · ${x.date}</span></span><span class="rc" aria-hidden="true">${api.rank(x.rank, 32)}</span></button>`,
              ),
            )
          }
          if (placed.length > cap) {
            const more = api.el(`<button type="button" class="link more">ほか${placed.length - cap}品を見る</button>`)
            more.dataset.handled = '1'
            more.addEventListener('click', () => {
              open.add(t)
              draw()
            })
            tier.append(more)
          }
          if (loose.length) tier.append(bundle(t, loose))
          box.append(tier)
        }
      }
      draw()
      return sec
    },
  })

  // ---------------------------------------------------------------------------------------------
  Sketch.add({
    key: 'play-2',
    name: '表紙をめくると、自分の順位が続く',
    lens: '遊び心 (HINAMI にしかない形)',
    idea:
      '自分の順位を、ページの下の節から表紙に上げる。表紙は好きな順に重ねたプリントで、いちばん上がいまのいちばん。アルバムと同じく右下の角をめくると 2位、3位と続き、まだ比べていない品も同じ紙で続く。番号は写真の下の右の端に足されるだけなので、何も比べていなくても表紙の形は変わらない。',
    points: [
      '表紙がそのまま自分の順位になり、下の「自分の順位」の節はなくす。今は、いまのいちばんの品が表紙、順位、すべての記録の 3 か所に出ている。表紙は好きな順に 1 枚ずつ味わう所、すべての記録は新しい順に見渡す所、と役が分かれる',
      '重ねる順は 大好き → 好き → ふつう → 合わなかった → まだ。段の中は、決まった順位 → 途中まで比べた順位 → まだ比べていない品 (新しい順)',
      'めくり方はアルバムと同じ: 右下の角が少しめくれて、次の品の写真がのぞく。角かスワイプで次へ、左の余白 (左の端から 44pt) かスワイプで前へ。写真そのものを押すと品の詳細。最後の品には角を置かない。はじめて開いたときだけ、角が一度めくれて戻る',
      '残りの品は右に、めくった品は左に、重なる紙の縁で見せる (3 枚まで)。数で数えさせない',
      '写真の下は、左に「自分の順位 · 好き」、品名、店と日付。右の端に「1位」(金) か「2位」(墨の薄い色)。まだ比べていない品は、同じ所に「比べる」(その品を、同じ好みの品と比べる)。番号は骨 (好みと品名) に足されるだけ',
      'その下に好みの段の目次「大好き 1品 · 好き 5品 · …」を置き、押すとその段の頭までめくる。いまの段を金で示す。めくらなくても、この種類の好みの形が分かる',
      '読み上げ: 表紙は「自分の順位、大好き、1位、中華そば、1品目、全9品」と読み、調整の操作 (上下のスワイプ) でめくる',
      '弱いところ: 順位を一度に見渡せない。段の目次と、すべての記録の行に添えた好みで補う',
    ],
    refs: [
      'HINAMI のアルバムのめくり方 (右下の角、左の余白、重なる紙の縁、はじめの一度だけのめくれ。memory.md)',
      'Apple のブック (余白を押すか、スワイプでページを送る。めくれる動き。iPhone ユーザガイド)',
      'ポケットアルバム (1 ページに 1 枚ずつ収め、めくって見る。ELECOM DGA-001 など)',
      'iOS 15 のメッセージの写真の束 (重ねた写真を、めくって 1 枚ずつ見る)',
      'Spotify Wrapped (いちばん聴いた曲を、1 画面ずつ見せる)',
    ],
    css: `
      @property --c { syntax: '<length>'; inherits: true; initial-value: 30px; }
      .k-play-2 .p2 { margin-top: 20px; }
      .k-play-2 .stack { position: relative; height: 344px; perspective: 1400px; --c: 30px; touch-action: pan-y; user-select: none; }
      .k-play-2 .edge { position: absolute; width: 344px; border: 1px solid var(--rule); background: var(--surface); border-radius: 3px; }
      .k-play-2 .top, .k-play-2 .under { position: absolute; left: 9px; top: 0; width: 344px; height: 344px; padding: 0; overflow: hidden; border-radius: 3px; display: block; }
      .k-play-2 .top img, .k-play-2 .under img { width: 344px; height: 344px; border-radius: 0; }
      .k-play-2 .bigcard { width: 344px; height: 344px; font-size: 64px; border-radius: 3px; }
      .k-play-2 .top.curl { clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--c)), calc(100% - var(--c)) 100%, 0 100%); }
      .k-play-2 .fold { position: absolute; left: calc(353px - var(--c)); top: calc(344px - var(--c)); width: var(--c); height: var(--c); pointer-events: none;
        background: linear-gradient(135deg, var(--surface) calc(50% - .5px), var(--rule) 50%, transparent calc(50% + .5px)); }
      .k-play-2 .corner { position: absolute; right: 0; bottom: 0; width: 56px; height: 56px; }
      .k-play-2 .margin { position: absolute; left: 0; top: 0; width: 44px; height: 344px; }
      .k-play-2 .stack.hint { animation: p2hint 1.1s .8s ease-in-out both; }
      @keyframes p2hint { 0%, 100% { --c: 30px; } 45% { --c: 72px; } }
      .k-play-2 .top.turn { transition: transform .3s ease-in, opacity .3s ease-in; transform-origin: left center; transform: rotateY(-70deg) translateX(-12px); opacity: 0; }
      .k-play-2 .stack.turning .fold { opacity: 0; }
      .k-play-2 .top.enter { transform-origin: left center; animation: p2enter .3s ease-out both; }
      @keyframes p2enter { from { transform: rotateY(-70deg) translateX(-12px); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { .k-play-2 .stack.hint { animation: none; } .k-play-2 .top.turn { transform: none; } .k-play-2 .top.enter { animation-name: p2fade; } }
      @keyframes p2fade { from { opacity: 0; } }
      .k-play-2 .cp { display: flex; align-items: flex-start; gap: 12px; margin: 14px 9px 0; }
      .k-play-2 .tx { flex: 1; min-width: 0; }
      .k-play-2 .lb { font-size: calc(12px * var(--t)); font-weight: 600; color: var(--gold); letter-spacing: .04em; }
      .k-play-2 .nm { margin-top: 2px; font-family: "Hiragino Mincho ProN", serif; font-size: calc(18px * var(--t)); line-height: 1.5; }
      .k-play-2 .mt { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-play-2 .rc { flex: none; display: flex; flex-direction: column; align-items: flex-end; justify-content: center; min-height: 48px; }
      .k-play-2 .rc .act { color: var(--gold); font-size: calc(13px * var(--t)); padding: 10px 0; }
      .k-play-2 .rc .rk + .act { padding-top: 2px; }
      .k-play-2 .ix { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 18px; margin: 14px 9px 0; padding-top: 8px; border-top: 1px solid var(--rule); }
      .k-play-2 .ti { display: inline-flex; align-items: baseline; gap: 3px; padding: 8px 0; font-size: calc(13px * var(--t)); }
      .k-play-2 .ti .w { font-family: "Hiragino Mincho ProN", serif; color: var(--ink); }
      .k-play-2 .ti .c { font-size: calc(11px * var(--t)); color: var(--sub); }
      .k-play-2 .ti.on .w { color: var(--gold); text-decoration: underline 1.5px; text-underline-offset: 5px; }
    `,
    render() {
      return null
    },
    setup(k, api) {
      const items = k.tiers.flatMap((t) => t.entries.map((x) => ({ x, t })))
      const root = api.el('<div class="p2"><div class="stack"></div><div class="cp"></div><div class="ix" role="group" aria-label="好みの段"></div></div>')
      api.body.querySelector('.kp-cover').replaceWith(root)
      const stack = root.querySelector('.stack')
      let idx = 0
      let first = true
      let swiped = false
      let busy = false

      /**
       * A square print for the stack: the photo, or the kind's one character in a frame.
       * @param {object} x - Entry.
       * @returns {string} Markup.
       */
      const pic = (x) => (x.photo ? `<img alt="" src="${api.photo(x.photo, 344)}">` : `<span class="namecard bigcard">${k.char}</span>`)

      /**
       * Draws the stack, the caption and the tier index for the current item.
       * @param {string} [mode] - 'enter' when turning back (the print comes down onto the stack).
       */
      const draw = (mode) => {
        const { x, t } = items[idx]
        const next = items[idx + 1]?.x
        const before = Math.min(3, idx)
        const after = Math.min(3, items.length - 1 - idx)
        const edges = []
        for (let i = after; i >= 1; i--) edges.push(`<span class="edge" style="left:${9 + 3 * i}px;top:${2 * i}px;height:${344 - 4 * i}px"></span>`)
        for (let i = before; i >= 1; i--) edges.push(`<span class="edge" style="left:${9 - 3 * i}px;top:${2 * i}px;height:${344 - 4 * i}px"></span>`)
        const said = `自分の順位、${t.label}、${spokenRank(x.rank) ? `${spokenRank(x.rank)}、` : ''}${x.name}、${idx + 1}品目、全${items.length}品`
        stack.className = `stack${first && next ? ' hint' : ''}`
        stack.innerHTML = `${edges.join('')}${next ? `<span class="under" aria-hidden="true">${pic(next)}</span>` : ''}<button type="button" class="top${next ? ' curl' : ''}${mode === 'enter' ? ' enter' : ''}" data-handled="1" aria-label="${said}" aria-roledescription="めくれる表紙">${pic(x)}</button>${next ? '<span class="fold" aria-hidden="true"></span><button type="button" class="corner" data-handled="1" aria-label="次の品"></button>' : ''}${idx > 0 ? '<button type="button" class="margin" data-handled="1" aria-label="前の品"></button>' : ''}`
        first = false

        const cmp = x.rank.state !== 'decided' && comparable(t) ? '<button type="button" class="act" data-act="compare">比べる</button>' : ''
        root.querySelector('.cp').innerHTML = `<div class="tx" aria-hidden="true"><div class="lb">自分の順位 · ${t.label}</div><div class="nm">${nameOf(x)}</div><div class="mt">${x.place} · ${x.date}</div></div><div class="rc">${api.rank(x.rank, 36)}${cmp}</div>`

        root.querySelector('.ix').innerHTML = k.tiers
          .map((tier, i) => `<button type="button" class="ti${tier === t ? ' on' : ''}" data-handled="1" data-tier="${i}" aria-label="${tier.label}、${tier.entries.length}品${tier === t ? '、表示中' : ''}"><span class="w">${tier.label}</span><span class="c">${tier.entries.length}品</span></button>`)
          .join('')
      }

      /** Turns to the next item: the top print turns over from its left edge, the one under it stays. */
      const forward = () => {
        if (busy || idx >= items.length - 1) return
        busy = true
        stack.classList.add('turning')
        stack.querySelector('.top').classList.add('turn')
        setTimeout(() => {
          idx += 1
          draw()
          busy = false
        }, 300)
      }

      /** Turns back to the item before: it comes back down onto the stack. */
      const backward = () => {
        if (busy || idx === 0) return
        idx -= 1
        draw('enter')
      }

      root.addEventListener('click', (ev) => {
        const b = ev.target.closest('button')
        if (!b) return
        // A swipe ends with a click on whatever was under the finger; the swipe already turned the page
        if (swiped && stack.contains(b)) {
          swiped = false
          return
        }
        if (b.classList.contains('corner')) forward()
        else if (b.classList.contains('margin')) backward()
        else if (b.classList.contains('top')) api.toast(`${items[idx].x.name}の詳細を開く`)
        else if (b.dataset.tier !== undefined) {
          const t = k.tiers[Number(b.dataset.tier)]
          idx = items.findIndex((y) => y.t === t)
          draw('enter')
        }
      })
      let sx = null
      stack.addEventListener('pointerdown', (ev) => {
        sx = ev.clientX
      })
      stack.addEventListener('pointerup', (ev) => {
        if (sx === null) return
        const dx = ev.clientX - sx
        sx = null
        if (Math.abs(dx) < 36) return
        swiped = true
        if (dx < 0) forward()
        else backward()
      })
      draw()
    },
  })
})()
