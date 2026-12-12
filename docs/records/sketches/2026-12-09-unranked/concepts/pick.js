// pick-a: the one type every reviewer could use (seal-1, apps-1, flow-2 are its three forms), finished with what
// the reviews asked. Items with no rank are bracketed in the rank column, and the bracket says why there is no
// number: 「順不同」 (no order among them yet) or 「1品だけ」 (nothing to put it in order with).
;(() => {
  const D = (v) => ({ state: 'decided', value: v })

  /**
   * Copies a kind's tiers so one phone can change them (an answer in 比べる) without touching the others.
   * @param {object} k - Kind.
   * @returns {object[]} Tiers.
   */
  function cloneTiers(k) {
    return k.tiers.map((t) => ({ ...t, entries: t.entries.map((x) => ({ ...x, rank: { ...x.rank } })) }))
  }

  /**
   * Why an entry has no number.
   * @param {object} t - Its tier.
   * @param {object} x - Entry.
   * @returns {'' | 'open' | 'alone'} '' when it has a number; alone = the only item of its tier; open = otherwise.
   */
  function reasonOf(t, x) {
    if (t.feeling !== undefined && x.rank.state !== 'none') return ''
    return t.entries.length === 1 ? 'alone' : 'open'
  }

  /**
   * Whether 比べる can start on a tier: it has a 好み, two items or more, and one not decided.
   * @param {object} t - Tier.
   * @returns {boolean} True when it can be compared now.
   */
  function comparable(t) {
    return t.feeling !== undefined && t.entries.length >= 2 && t.entries.some((x) => x.rank.state !== 'decided')
  }

  /**
   * Orders a tier as the app does: numbered items by number (decided before tentative), then the rest newest first.
   * @param {object} t - Tier (sorted in place).
   */
  function sortTier(t) {
    const md = (s) => {
      const [m, d] = s.split('/').map(Number)
      return m * 100 + d
    }
    t.entries.sort((a, b) => {
      const an = a.rank.state === 'none' ? 1 : 0
      const bn = b.rank.state === 'none' ? 1 : 0
      if (an !== bn) return an - bn
      if (!an) return a.rank.value - b.rank.value || (a.rank.state === 'decided' ? -1 : 1)
      return md(b.date) - md(a.date)
    })
  }

  /**
   * The sketch's stand-in for one round of 比べる (the app opens the 2-choice screen): the newest item not compared
   * takes the next place, or, when nothing is numbered yet, the two newest take 1位 and 2位.
   * @param {object} t - Tier (changed in place).
   * @returns {string} What happened, for the caption.
   */
  function answerOnce(t) {
    const open = t.entries.filter((x) => x.rank.state === 'none')
    const numbered = t.entries.filter((x) => x.rank.state !== 'none')
    if (!numbered.length && open.length >= 2) {
      open[0].rank = D(1)
      open[1].rank = D(2)
      sortTier(t)
      return `「${open[0].name}」を選んだとして、2 品が括弧から出て 1位と 2位に入る`
    }
    if (open.length) {
      const next = Math.max(...numbered.map((x) => x.rank.value)) + 1
      open[0].rank = D(next)
      sortTier(t)
      return `「${open[0].name}」が括弧から出て ${next}位に入る`
    }
    const tent = t.entries.find((x) => x.rank.state === 'tentative')
    if (tent) tent.rank = D(tent.rank.value)
    return tent ? `「${tent.name}」の順位が決まり、金になる` : '比べるを開く'
  }

  /**
   * A 好み as the head of a phrase: 「好きの品」, but 「合わなかった品」.
   * @param {string} label - The 好み's word.
   * @returns {string} The items of that 好み.
   */
  function items(label) {
    return label === '合わなかった' ? '合わなかった品' : `${label}の品`
  }

  /**
   * "m/d" as read aloud.
   * @param {string} md - "m/d".
   * @returns {string} 「8月9日」.
   */
  function spokenDate(md) {
    const [m, d] = md.split('/')
    return `${m}月${d}日`
  }

  Sketch.add({
    key: 'pick-a',
    name: '順位の列で、まだの品をくくる',
    lens: 'レビューを通した型を仕上げた',
    idea:
      '順位の列はいつも取る。比べた品にはそこに順位、まだ順位のない品は細い括弧でくくり、括弧の頭に「順不同」(まだ順がない) か「1品だけ」(比べる品がない) と、番号のない訳を書く。行ごとに「比べて」とは頼まず、事実だけを言う。比べると、品が括弧から出て同じ列に順位が入り、括弧が縮む。',
    points: [
      '順位のない品の表示: 段の中の順位のない品を、順位の列の細い括弧でくくる。括弧の頭 (いちばん上の行の高さ) に、番号のない訳を横書きで書く。長い段でも、言葉は括弧の頭にあるので見失わない',
      '訳は 2 つ。「順不同」は、同じ好みの品どうしにまだ順がないこと (カクテルの 2 品、コーヒーの好き)。順位の付いた品の下に 1 品だけ残ったときも「順不同」(ラーメンの好きで 1 回比べると見られる)。「1品だけ」は、同じ好みの品がほかになく、比べる品がないこと (ラーメンのふつう、合わなかった)。名簿の「順不同」と同じく、欠けではなく、そういう並びだと言いきる',
      '好みがまだの段も、同じ括弧と同じ 2 つの言葉にする。好みがまだなことは段の見出しが言うので、括弧では繰り返さない (レビューで 6 人が繰り返しを指摘)。この段は 7 日を過ぎた品なので、好みを付けるようには促さない (compare.md の「ためると義務になる」)。付けたい人は、品の詳細から付ける',
      '比べたあと: 品が括弧から出て、同じ列に順位が入る (途中までは墨の薄い色と「途中」、決まれば金)。括弧はその分だけ縮み、段の品がみな決まれば消える。組みは変わらず、列の中身が括弧から順位に替わるだけ',
      '途中まで比べた順位は、墨の薄い数字の下に「途中」と書く。金と墨の薄い色は、暗い紙面では明るさがほとんど同じで、色だけでは見分けられないため (アクセシビリティのレビュー)',
      '比べる: 比べられる段 (好みがあり、2 品以上で、決まっていない品がある段) の見出しの右にだけ、金の「比べる」を置く。比べるのは同じ好みの品どうしなので、入口も段に付ける。比べられない段 (1品だけ、みな決まった段、好みがまだ) には出さないので、金は押せる所にしか出ない。括弧も行も、比べるの入口にしない (行を押すと品の詳細が開く。括弧の所を押しても同じ)',
      '文字を大きく: 括弧の言葉は本文と同じく大きくなる (上限なし)。順位の列は 1.2 倍まで広がり、「順不同」「1品だけ」は 1 行のまま収まる',
      '読み上げ: 1 行を 1 つにまとめ、名前を先に、状態をあとに言う。「冷やし中華、家、8月9日、順不同」「味噌らーめん、麺処 さわ、11月19日、1品だけ」「担々麺、家、11月15日、2位、途中」。どうすれば順位が付くかは、ヒントで添える (「好きの品どうしを比べると、順位が付きます。」)',
      '畳むとき (アプリでは大好きと好きの上 3 品を見せる): 括弧は見せている行の所で切れ、言葉は括弧の頭に残る',
    ],
    refs: [
      'レビューで誰からも「使えない」と言われなかった 3 案 (seal-1 順不同の縦組み、apps-1 順不同のくくり、flow-2 右の括弧) は、どれもこの型。横組みにし (縦組みは 5 人が読みにくいと指摘)、括弧は左の順位の列に置いた (右の端に金の順位を並べると、押せる言葉の場所と重なり、リンクに見えるため)',
      '刷り物の「(順不同)」(式次第、協賛の名簿。並びに意味がないことを 1 語で言いきる)',
      'Billboard のチャート (前の週に順位がない曲を「-」で済ませず、NEW と書く。billboard.com/charts)',
      'ゴルフや陸上の成績表の同率 (T3、同3位。順位の付かない者どうしを 1 つにくくる)',
    ],
    css: `
      .k-pick-a { --col: calc(56px * min(var(--t), 1.2)); }
      .k-pick-a .pa-tier + .pa-tier { margin-top: 20px; }
      .k-pick-a .pa-th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
      .k-pick-a .pa-th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-pick-a .pa-th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-pick-a .pa-th .sp { flex: 1; }
      .k-pick-a .pa-link { color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; padding: 13px 0 13px 16px; margin: -13px 0; white-space: nowrap; }
      .k-pick-a .pa-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
      .k-pick-a .pa-row > img, .k-pick-a .pa-row > .namecard { width: 54px; height: 54px; flex: none; }
      .k-pick-a .pa-slot { width: var(--col); flex: none; display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 34px; }
      .k-pick-a .pa-slot .mid { font-size: calc(11px * var(--t)); line-height: 1.2; color: var(--sub); margin-top: 1px; }
      .k-pick-a .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
      .k-pick-a .t .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.45; }
      .k-pick-a .t .x { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(12px * var(--t)); color: var(--sub); margin-left: .4em; white-space: nowrap; }
      .k-pick-a .t .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
      .k-pick-a .t .nw { white-space: nowrap; }
      /* the bracket: a thin ［ at the column's right, opening toward the photos, as tall as the rows it holds;
         its word sits at the head, level with the first photo's top half */
      .k-pick-a .pa-run { position: relative; }
      .k-pick-a .pa-br { position: absolute; left: 0; top: 10px; bottom: 10px; width: var(--col); pointer-events: none; }
      .k-pick-a .pa-br::after { content: ""; position: absolute; right: 2px; top: 0; bottom: 0; width: 6px; border: 1px solid var(--sub); border-right: 0; opacity: .8; }
      .k-pick-a .pa-br .lab { position: absolute; left: 0; right: 10px; top: calc(14px * min(var(--t), 1.2)); text-align: center; font-size: calc(12px * var(--t)); line-height: 1.3; color: var(--sub); white-space: nowrap; letter-spacing: -.02em; }
    `,
    render(k, api) {
      const tiers = cloneTiers(k)
      const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="pa"></div></section>`)
      const box = sec.querySelector('.pa')
      const label = { open: '順不同', alone: '1品だけ' }

      /**
       * The hint read after a row: how a number comes.
       * @param {object} t - Tier.
       * @param {string} why - Reason ('' when numbered).
       * @param {object} x - Entry.
       * @returns {string} Words, or ''.
       */
      function hint(t, why, x) {
        if (t.feeling === undefined) return '好みを付けると、その好みの段に入ります。'
        if (why === 'alone') return `${items(t.label)}がほかにないので、比べる品がありません。`
        if (why === 'open' || x.rank.state === 'tentative') return `${items(t.label)}どうしを比べると、順位が付きます。`
        return ''
      }

      /**
       * One item's row: rank column (a number, or empty under the bracket), photo, name and place · date.
       * @param {object} t - Tier.
       * @param {object} x - Entry.
       * @returns {HTMLElement} The row.
       */
      function row(t, x) {
        const why = reasonOf(t, x)
        const base = [x.name, x.times > 1 ? `${x.times}回` : '', x.place, spokenDate(x.date)].filter(Boolean).join('、')
        const state = why ? label[why] : x.rank.state === 'tentative' ? `${x.rank.value}位、途中` : `${x.rank.value}位`
        const h = hint(t, why, x)
        const mark = why
          ? ''
          : `${api.rank(x.rank, 32).replace('role="img"', 'aria-hidden="true"')}${x.rank.state === 'tentative' ? '<span class="mid">途中</span>' : ''}`
        return api.el(`<button type="button" class="pa-row" data-open="${x.id}" aria-label="${base}、${state}"${h ? ` aria-description="${h}"` : ''}><span class="pa-slot" aria-hidden="true">${mark}</span>${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${x.place} · <span class="nw">${x.date}</span></span></span></button>`)
      }

      /** Draws every tier: heading (and 比べる when it can start), numbered rows, then the bracketed rows. */
      function draw() {
        box.replaceChildren()
        for (const t of tiers) {
          const tier = api.el(`<div class="pa-tier"><div class="pa-th"><span role="heading" aria-level="4" aria-label="${t.label}、${t.entries.length}品"><b>${t.label}</b> <span class="c">${t.entries.length}品</span></span><span class="sp"></span></div></div>`)
          if (comparable(t)) {
            const b = api.el(`<button type="button" class="pa-link" aria-label="${items(t.label)}どうしを比べる">比べる</button>`)
            b.dataset.handled = '1'
            b.addEventListener('click', () => {
              api.toast(`比べるを開く → ${answerOnce(t)}`)
              draw()
            })
            tier.querySelector('.pa-th').append(b)
          }
          const rest = t.entries.filter((x) => reasonOf(t, x))
          for (const x of t.entries.filter((y) => !reasonOf(t, y))) tier.append(row(t, x))
          if (rest.length) {
            const run = api.el(`<div class="pa-run"><div class="pa-br" aria-hidden="true"><span class="lab">${label[reasonOf(t, rest[0])]}</span></div></div>`)
            for (const x of rest) run.append(row(t, x))
            tier.append(run)
          }
          box.append(tier)
        }
      }

      draw()
      return sec
    },
  })
})()
