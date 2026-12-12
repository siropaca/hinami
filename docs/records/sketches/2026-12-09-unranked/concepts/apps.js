// apps-1 / apps-2: how consumer apps show "not rated / not ranked / not collected yet", brought to 自分の順位.
// Types looked at: an empty control that asks (Goodreads' empty stars), a shadow of what is missing (Pokédex,
// locked awards), nothing at all (Letterboxd, Untappd), a word that states the fact (Billboard NEW, a golf
// leaderboard's tee time, ties), and a coarse tier that is a rank by itself (tier lists, Beli's first 3 choices).
// apps-1 takes the word-and-tie type; apps-2 takes the coarse-tier type and rethinks what a rank is.
;(() => {
  const D = (v) => ({ state: 'decided', value: v })
  const FEELINGS = [['love', '大好き'], ['like', '好き'], ['ok', 'ふつう'], ['bad', '合わなかった']]

  /**
   * Copies a kind's tiers so one phone can change them (an answer in 比べる, a 好み given) without touching the others.
   * @param {object} k - Kind.
   * @returns {object[]} Tiers.
   */
  function cloneTiers(k) {
    return k.tiers.map((t) => ({ ...t, entries: t.entries.map((x) => ({ ...x, rank: { ...x.rank } })) }))
  }

  /**
   * Why an entry has no rank.
   * @param {object} t - Its tier.
   * @param {object} x - Entry.
   * @returns {'' | 'open' | 'alone' | 'yet'} '' when it has a rank; open = not compared with items of the same 好み;
   *   alone = no other item has this 好み; yet = no 好み.
   */
  function reasonOf(t, x) {
    if (t.feeling === undefined) return 'yet'
    if (x.rank.state !== 'none') return ''
    if (t.entries.length === 1) return 'alone'
    return 'open'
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
   * The sketch's stand-in for one answer in 比べる (the app opens the 2-choice screen): the newest item not compared
   * takes the next place, or, when nothing is numbered yet, the two newest take 1位 and 2位.
   * @param {object} t - Tier (changed in place).
   * @returns {string} What was answered, for the caption.
   */
  function answerOnce(t) {
    const open = t.entries.filter((x) => x.rank.state === 'none')
    const numbered = t.entries.filter((x) => x.rank.state !== 'none')
    if (!numbered.length && open.length >= 2) {
      open[0].rank = D(1)
      open[1].rank = D(2)
      sortTier(t)
      return `「${open[0].name}」と「${open[1].name}」で「${open[0].name}」を選んだとして、並びを替えた`
    }
    if (open.length) {
      const next = Math.max(...numbered.map((x) => x.rank.value)) + 1
      open[0].rank = D(next)
      sortTier(t)
      return `「${open[0].name}」を${phrase(t.label).items}と比べ終えたとして、${next}位に入れた`
    }
    const tent = t.entries.find((x) => x.rank.state === 'tentative')
    if (tent) tent.rank = D(tent.rank.value)
    return tent ? `「${tent.name}」の順位が決まったとして、金にした` : '比べるを開く'
  }

  /**
   * Moves an item without a 好み into the tier of the 好み given (as an item not compared yet).
   * @param {object[]} tiers - Tiers (changed in place).
   * @param {string} id - Entry id.
   * @param {string} feeling - love / like / ok / bad.
   * @returns {object} The tier it went into.
   */
  function give(tiers, id, feeling) {
    const yet = tiers.find((t) => t.feeling === undefined)
    const x = yet.entries.find((y) => y.id === id)
    yet.entries = yet.entries.filter((y) => y !== x)
    let t = tiers.find((y) => y.feeling === feeling)
    if (!t) {
      t = { feeling, label: FEELINGS.find((f) => f[0] === feeling)[1], entries: [] }
      const at = FEELINGS.findIndex((f) => f[0] === feeling)
      const before = tiers.findIndex((y) => y.feeling === undefined || FEELINGS.findIndex((f) => f[0] === y.feeling) > at)
      tiers.splice(before < 0 ? tiers.length : before, 0, t)
    }
    t.entries.push({ ...x, rank: { state: 'none' } })
    sortTier(t)
    if (!yet.entries.length) tiers.splice(tiers.indexOf(yet), 1)
    return t
  }

  /**
   * The four 好み stamps, spread over the row's width (as on 日々's question), for an item without a 好み.
   * @param {object} x - Entry.
   * @param {(feeling: string) => void} onPick - Called with the 好み pressed.
   * @param {(html: string) => HTMLElement} el - api.el.
   * @returns {HTMLElement} The row of stamps.
   */
  function stamps(x, onPick, el) {
    const row = el(`<div class="ap-stamps" role="group" aria-label="${x.name}の好み"></div>`)
    for (const [f, label] of FEELINGS) {
      const b = el(`<button type="button" class="ap-stamp">${label}</button>`)
      b.dataset.handled = '1'
      b.addEventListener('click', () => onPick(f))
      row.append(b)
    }
    return row
  }

  /**
   * A 好み as the head of a phrase: 「好きの品」「好きの中」「好きの1位」, but 「合わなかった品」「合わなかった品の中」.
   * @param {string} label - The 好み's word.
   * @returns {{items: string, of: string}} items = the items of that 好み; of = what comes before 「の中」「の1位」.
   */
  function phrase(label) {
    return label === '合わなかった' ? { items: '合わなかった品', of: '合わなかった品' } : { items: `${label}の品`, of: label }
  }

  /**
   * What a screen reader says for a numbered item's rank.
   * @param {{state: string, value?: number}} r - Rank.
   * @returns {string} Words.
   */
  function rankWords(r) {
    return r.state === 'tentative' ? `${r.value}位、途中まで比べた` : `${r.value}位`
  }

  /**
   * Name (with ×times) and place · date, as both concepts set them.
   * @param {object} x - Entry.
   * @returns {string} Markup.
   */
  function textHtml(x) {
    return `<span class="t" aria-hidden="true"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${x.place} · <span class="nw">${x.date}</span></span></span>`
  }

  /**
   * The start of a row's spoken words: name, times, place, date.
   * @param {object} x - Entry.
   * @returns {string} Words.
   */
  function said(x) {
    return [x.name, x.times > 1 ? `${x.times}回` : '', x.place, x.date].filter(Boolean).join('、')
  }

  // Shared by both concepts (each concept's own CSS is under its .k-<key>)
  const sharedCss = (k) => `
    .k-${k} .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .k-${k} .t .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.45; }
    .k-${k} .t .x { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(12px * var(--t)); color: var(--sub); margin-left: .4em; white-space: nowrap; }
    .k-${k} .t .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
    .k-${k} .t .nw { white-space: nowrap; }
    .k-${k} .ap-stamps { display: flex; gap: 6px; padding: 2px 0 12px; }
    .k-${k} .ap-stamp { flex: 1 1 auto; text-align: center; font-family: "Hiragino Mincho ProN", serif; font-weight: 600; font-size: calc(13px * var(--t)); line-height: 1.3;
      padding: 9px 6px; min-height: 44px; border: 2px solid var(--ink); border-radius: 2px; box-shadow: inset 0 0 0 2px var(--bg), inset 0 0 0 3px var(--ink); white-space: nowrap; }
    .k-${k} .ap-stamp:active { background: var(--ink); color: var(--bg); box-shadow: inset 0 0 0 2px var(--ink), inset 0 0 0 3px var(--bg); }
  `

  // ---------------------------------------------------------------------------------------------------------------
  // apps-1: the leaderboard type. Items with no order between them are bracketed in the rank column and the bracket
  // says, in one word, why there is no number. Nothing on a row asks to be done.
  Sketch.add({
    key: 'apps-1',
    name: '順不同のくくり',
    lens: '世の中のアプリの「まだ」',
    idea:
      'まだ比べていない品どうしを、順位の欄で括弧にくくり、「順不同」と添える。番号がないのは欠けではなく、その品たちの間に順がまだないだけだと、成績表の同率や刷り物の「(順不同)」の作法で言いきる。事実を言うだけで、行ごとに「比べて」とは頼まない。',
    points: [
      '世の中の型を 5 つに分けて見た。空の星で「評価して」と頼む型 (Goodreads) は、比べない人には行ごとの宿題になる。図鑑の影や灰色の実績 (Pokémon GO、Apple のアワード) は、集めきる前提で欠けを見せ、失敗の一覧に見える。何も出さない型 (Letterboxd、Untappd) は、作り手の問いに答えない。残るのは、事実をことばで言う型 (Billboard の NEW、ゴルフの成績表) と、粗い段をそのまま順位とする型 (TierMaker、Beli の最初の 3 択)。この案は前者を取る (後者は apps-2)',
      '同じ好みの品とまだ比べていない: 順位の欄に括弧「［」を引いて、その品たちをくくり、「順不同」と添える。番号の欄は空かず、どの行にも括弧の線が通る。番号の付いた品の下に 1 品だけ残ったときも、同じ括弧にする (その品の並びに意味がない、という事実は同じ)',
      '同じ好みの品がほかにない: 同じ括弧に「ひとつだけ」と添える。比べる相手がいないことだけを言い、比べるの言葉は出さない。同じ好みの品が増えると「順不同」に替わる',
      '好みがまだ: 同じ括弧に「好みがまだ」と添える。段の見出しの右に金の「好みを付ける」。押すと、その品の下に 4 つの好みの印が出る (括弧はそこで切れる)。押した好みの段の「順不同」の括弧に入る (その好みの品がほかになければ「ひとつだけ」)',
      '比べる: 比べられる段 (好みがあり、2 品以上で、決まっていない品がある段) の見出しの右に、金の「比べる」を置く。行には頼む言葉を置かない。押すと比べるが開く (このスケッチでは、1 問答えたとして並びを替える)',
      '比べたあと: 品が括弧から出て、番号の欄に順位が入る (途中までは墨の薄い色、決まれば金)。括弧はその分だけ縮み、段の品がみな決まれば消える。組みは変わらず、欄の中身が括弧から番号に替わるだけ',
      '文字を大きく: 欄の幅を 1.2 倍まで広げ、括弧の言葉は 2 行まで (順不同は 1 行)。括弧はくくった行の高さに合わせて伸びる',
      '読み上げ: 括弧は読まず、行ごとに言う。「冷やし中華、家、8/9。好きの中では、順不同です。比べると、順位が付きます。」「味噌らーめん、麺処 さわ、11/19。ふつうの品は、これだけです。」「ラーメン、中華 宝来、11/20。好みがまだです。好みを付けると、順位に入ります。」',
    ],
    refs: [
      'Billboard のチャート (前の週に順位がない曲は、欄を「-」で済ませず、NEW や RE-ENTRY と書く。billboard.com/charts)',
      'ESPN のゴルフの成績表 (まだ回り始めていない選手には、順位の代わりにスタート時刻を出す。espn.com/golf/leaderboard)',
      'ゴルフや陸上の成績の同率 (T3、同3位。順位の付かない者どうしを 1 つにくくる)',
      '刷り物の「(順不同)」(式次第、協賛の名簿。並びに意味がないことを 1 語で言いきる)',
      '採らなかった型: Goodreads (未評価の本に空の星と Rate this book)、Pokémon GO の図鑑 (まだの番号をシルエットで出す。niantic.helpshift.com)、Apple のアクティビティのアワード (未獲得を灰色の輪郭で出す。Macworld)',
      '点付けの疲れ: Bustle (2026-10-14。Beli や Letterboxd の点付けに疲れた、という声)',
    ],
    css: `
      ${sharedCss('apps-1')}
      .k-apps-1 { --col: calc(56px * min(var(--t), 1.2)); }
      .k-apps-1 .a1-tier + .a1-tier { margin-top: 20px; }
      .k-apps-1 .a1-th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
      .k-apps-1 .a1-th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-apps-1 .a1-th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-apps-1 .a1-th .sp { flex: 1; }
      .k-apps-1 .a1-link { color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; padding: 13px 0 13px 16px; margin: -13px 0; white-space: nowrap; }
      .k-apps-1 .a1-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
      .k-apps-1 .a1-row > img, .k-apps-1 .a1-row > .namecard { width: 54px; height: 54px; flex: none; }
      .k-apps-1 .a1-slot { width: var(--col); flex: none; display: flex; justify-content: center; align-items: center; min-height: 34px; }
      /* the bracket: a thin ［ at the column's right, opening toward the photos, as tall as the rows it holds */
      .k-apps-1 .a1-run { position: relative; }
      .k-apps-1 .a1-br { position: absolute; left: 0; top: 8px; bottom: 8px; width: var(--col); display: flex; align-items: center; justify-content: center; padding-right: 12px; pointer-events: none; }
      .k-apps-1 .a1-br::after { content: ""; position: absolute; right: 3px; top: 0; bottom: 0; width: 6px; border: 1px solid var(--sub); border-right: 0; opacity: .75; }
      .k-apps-1 .a1-br .lab { font-family: "Hiragino Mincho ProN", serif; font-size: calc(12px * var(--t)); line-height: 1.4; color: var(--sub); text-align: center; white-space: nowrap; }
      .k-apps-1 .ap-stamps { padding-left: calc(var(--col) + 12px); }
      .k-apps-1.big .ap-stamps { padding-left: 0; }
    `,
    render(k, api) {
      const tiers = cloneTiers(k)
      const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="a1"></div></section>`)
      const box = sec.querySelector('.a1')
      let giving = null

      const label = { open: '順不同', alone: 'ひとつ<br>だけ', yet: '好みが<br>まだ' }

      /**
       * What a screen reader says after the item's own words, by reason.
       * @param {object} t - Tier.
       * @param {string} why - Reason.
       * @returns {string} Words.
       */
      function reasonWords(t, why) {
        if (why === 'open') return `${phrase(t.label).of}の中では、順不同です。比べると、順位が付きます。`
        if (why === 'alone') return `${phrase(t.label).items}は、これだけです。`
        return '好みがまだです。好みを付けると、順位に入ります。'
      }

      /**
       * One item's row: rank column (a number, or empty under the bracket), photo, name and place · date.
       * @param {object} t - Tier.
       * @param {object} x - Entry.
       * @returns {HTMLElement} The row.
       */
      function row(t, x) {
        const why = reasonOf(t, x)
        const words = why ? `${said(x)}。${reasonWords(t, why)}` : `${rankWords(x.rank)}、${said(x)}`
        const mark = why ? '' : api.rank(x.rank, 32).replace('role="img"', 'aria-hidden="true"')
        return api.el(`<button type="button" class="a1-row" data-open="${x.id}" aria-label="${words}"><span class="a1-slot" aria-hidden="true">${mark}</span>${api.thumb(x, 54)}${textHtml(x)}</button>`)
      }

      /** Draws every tier: heading (and its gold word), numbered rows, then the bracketed rows. */
      function draw() {
        box.replaceChildren()
        for (const t of tiers) {
          const tier = api.el(`<div class="a1-tier"><div class="a1-th"><span role="heading" aria-level="4" aria-label="${t.label}、${t.entries.length}品"><b>${t.label}</b> <span class="c">${t.entries.length}品</span></span><span class="sp"></span></div></div>`)
          const th = tier.querySelector('.a1-th')
          if (t.feeling === undefined) {
            const b = api.el(`<button type="button" class="a1-link">好みを付ける</button>`)
            b.dataset.handled = '1'
            b.addEventListener('click', () => {
              giving = giving ? null : t.entries[0].id
              api.toast(giving ? `「${t.entries[0].name}」の下に、好みの印を出す` : '好みの印を閉じる')
              draw()
            })
            th.append(b)
          } else if (comparable(t)) {
            const b = api.el(`<button type="button" class="a1-link" aria-label="${phrase(t.label).items}どうしを比べる">比べる</button>`)
            b.dataset.handled = '1'
            b.addEventListener('click', () => {
              api.toast(`比べるを開く → ${answerOnce(t)}`)
              draw()
            })
            th.append(b)
          }
          const numbered = t.entries.filter((x) => !reasonOf(t, x))
          const rest = t.entries.filter((x) => reasonOf(t, x))
          for (const x of numbered) tier.append(row(t, x))
          // The bracketed rows; the 好み stamps open under one row, outside the bracket (it is cut there and goes on below)
          const newRun = () => api.el(`<div class="a1-run"><div class="a1-br" aria-hidden="true"><span class="lab">${label[reasonOf(t, rest[0])]}</span></div></div>`)
          let run = rest.length ? newRun() : null
          for (const x of rest) {
            run.append(row(t, x))
            if (giving !== x.id) continue
            tier.append(run)
            tier.append(stamps(x, (f) => {
              const to = give(tiers, x.id, f)
              giving = tiers.find((y) => y.feeling === undefined)?.entries[0]?.id ?? null
              api.toast(`「${x.name}」を${to.label}に入れた (${to.entries.length > 1 ? '順不同の括弧に入る' : 'ひとつだけ'})`)
              draw()
            }, api.el))
            run = newRun()
          }
          if (run?.querySelector('.a1-row')) tier.append(run)
          box.append(tier)
        }
      }

      draw()
      return sec
    },
  })

  // ---------------------------------------------------------------------------------------------------------------
  // apps-2: the tier-list type, and a rethink of what a rank is. The 好み is the coarsest rank; comparing makes it
  // finer by adding a number. Every item with a 好み always has its rank, so no row lacks anything.
  Sketch.add({
    key: 'apps-2',
    name: '好みが、いちばん粗い順位',
    lens: '世の中のアプリの「まだ」 (順位とは何かから)',
    idea:
      '順位を「好みの段の中の番号」ではなく「どれくらい好きか」と考え直す。比べていない品の順位は「好き」で、比べると「2位 好き」と細かくなるだけなので、好みのある品はどれもいつも順位を持ち、欠けた行がなくなる。tier list や Beli の最初の 3 択と同じく、段に入れた時点でもう順位になっている。',
    points: [
      '世の中の型のうち、粗い段をそのまま順位とする型 (TierMaker の S〜F の行、Beli の「好き / ふつう / 好きでない」、League of Legends の「ゴールド II」) を取る。段にいることが立派な位置で、段の中の順は問わないか、あとから足す。比べない人のページも、好みの付いた並びとして完結する',
      '段の見出しをなくし、自分の順位を 1 本の並び (大好き → 好き → ふつう → 合わなかった → 好みがまだ) にする。段の間は細い罫。どの行も、右の端に好みを明朝で置き、比べた品だけ、その前に番号を足す: 「1位 大好き」(金)、「2位 好き」(途中までは墨の薄い色)、「好き」。好みはいつも右の端の同じ所にあり、番号があってもなくても動かないので、番号のない行も欠けて見えない',
      '同じ好みの品とまだ比べていない: 「好き」。同じ好みの品がほかにない: 「ふつう」。この 2 つは見た目では分けない。どちらも、いま分かるいちばん細かい順位まで出ていて、足りないものがないため。違いは読み上げで伝える',
      '好みがまだ: 右の端に金の「好みを付ける」。押すと行の下に 4 つの好みの印が出て、押した好みの段に移り、右の端がその好みになる (順位の外から、粗い順位へ)',
      '比べたあと: 好みの前に番号が足されるだけ (「好き」→「2位 好き」薄い色 →「1位 好き」金)。好みの位置も、行の組みも、写真の大きさも変わらない',
      '比べる: 節の見出しの右に 1 つだけ置く。押すと、まだ比べていない品の多い段から比べるが開く (このスケッチでは、1 問答えたとして並びを替える)。行には頼む言葉を置かない',
      '文字を大きく: 右の端の幅が広がり、名前は折り返す。「1位 合わなかった」のように右の端が行の半分を超えるときは、番号を好みの上に送る (好みは右の端のまま)',
      '読み上げ: 「中華そば、2回、中華そば 青葉、11/24。大好きの1位。」「冷やし中華、家、8/9。好き。好きの中の順位は、比べると付きます。」「味噌らーめん、麺処 さわ、11/19。ふつう。ふつうの品は、これだけです。」「ラーメン、中華 宝来、11/20。好みがまだです。」',
    ],
    refs: [
      'TierMaker (S から F の行に入れるだけで順位になり、行の中の順は問わない。tiermaker.com/how-to)',
      'Beli (まず「好き / ふつう / 好きでない」を選び、比べるのはそのあと。Spoon University)',
      'Netflix (2022 年から、合わない / 好き / 大好き の 3 段。段そのものが好みの順)',
      'League of Legends の段位 (段の名前に、段の中の番号が足される。ゴールド II)',
      '採らなかった型: Goodreads の空の星、Pokémon GO の図鑑のシルエット、Apple のアワードの灰色の輪郭 (どれも、まだの品を欠けとして見せる)',
    ],
    css: `
      ${sharedCss('apps-2')}
      .k-apps-2 .a2-tier + .a2-tier { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--rule); }
      .k-apps-2 .a2-row { display: flex; align-items: center; gap: 8px; }
      .k-apps-2 .a2-open { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 8px 0; }
      .k-apps-2 .a2-open > img, .k-apps-2 .a2-open > .namecard { width: 54px; height: 54px; flex: none; }
      /* the rank at the right end: the 好み always in the same place at the right edge, the number put in front of it
         once compared (so the word never moves, numbered or not) */
      .k-apps-2 .a2-mk { flex: none; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; column-gap: 8px; max-width: 48%; margin-left: 4px; text-align: right; }
      .k-apps-2 .a2-f { font-family: "Hiragino Mincho ProN", serif; font-size: calc(15px * var(--t)); line-height: 1.3; white-space: nowrap; }
      .k-apps-2 .a2-give { flex: none; color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; padding: 13px 0 13px 12px; white-space: nowrap; }
      .k-apps-2 .ap-stamps { padding-left: 66px; }
      .k-apps-2.big .ap-stamps { padding-left: 0; }
    `,
    render(k, api) {
      const tiers = cloneTiers(k)
      const sec = api.el(`<section class="section">${api.heading('自分の順位', { action: '比べる' })}<div class="a2"></div></section>`)
      const cmp = sec.querySelector('.sh .act')
      cmp.dataset.handled = '1'
      cmp.addEventListener('click', () => {
        const t = tiers.filter(comparable).sort((a, b) => b.entries.filter((x) => x.rank.state === 'none').length - a.entries.filter((x) => x.rank.state === 'none').length)[0]
        api.toast(t ? `比べるを開く (${phrase(t.label).items}から) → ${answerOnce(t)}` : '比べるを開く (比べられる品がない)')
        draw()
      })
      const box = sec.querySelector('.a2')
      let giving = null

      /**
       * The rank at the row's right end, and what a screen reader says for it.
       * @param {object} t - Tier.
       * @param {object} x - Entry.
       * @returns {{html: string, words: string}} Markup and words.
       */
      function mark(t, x) {
        const why = reasonOf(t, x)
        if (why === 'open') return { html: `<span class="a2-f">${t.label}</span>`, words: `${t.label}。${phrase(t.label).of}の中の順位は、比べると付きます。` }
        if (why === 'alone') return { html: `<span class="a2-f">${t.label}</span>`, words: `${t.label}。${phrase(t.label).items}は、これだけです。` }
        const num = api.rank(x.rank, 28).replace('role="img"', 'aria-hidden="true"')
        return { html: `${num}<span class="a2-f">${t.label}</span>`, words: `${phrase(t.label).of}の${rankWords(x.rank)}。` }
      }

      /** Draws the one list, tier after tier, with a thin rule between tiers. */
      function draw() {
        box.replaceChildren()
        for (const t of tiers) {
          const tier = api.el(`<div class="a2-tier" role="group" aria-label="${t.label}、${t.entries.length}品"></div>`)
          for (const x of t.entries) {
            const r = api.el(`<div class="a2-row"></div>`)
            if (t.feeling === undefined) {
              r.append(api.el(`<button type="button" class="a2-open" data-open="${x.id}" aria-label="${said(x)}。好みがまだです。">${api.thumb(x, 54)}${textHtml(x)}</button>`))
              const b = api.el(`<button type="button" class="a2-give" aria-label="${x.name}に好みを付ける">好みを付ける</button>`)
              b.dataset.handled = '1'
              b.addEventListener('click', () => {
                giving = giving === x.id ? null : x.id
                api.toast(giving ? `「${x.name}」の下に、好みの印を出す` : '好みの印を閉じる')
                draw()
              })
              r.append(b)
            } else {
              const m = mark(t, x)
              r.append(api.el(`<button type="button" class="a2-open" data-open="${x.id}" aria-label="${said(x)}。${m.words}">${api.thumb(x, 54)}${textHtml(x)}<span class="a2-mk" aria-hidden="true">${m.html}</span></button>`))
            }
            tier.append(r)
            if (giving === x.id) {
              tier.append(stamps(x, (f) => {
                const to = give(tiers, x.id, f)
                giving = null
                api.toast(`「${x.name}」を${to.label}に入れた (右の端が「${to.label}」になる)`)
                draw()
              }, api.el))
            }
          }
          box.append(tier)
        }
      }

      draw()
      return sec
    },
  })
})()
