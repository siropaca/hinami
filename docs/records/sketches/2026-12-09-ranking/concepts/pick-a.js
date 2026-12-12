// a 「番付」 (from editorial-2, after the reviews): the 好み tier sets the photo size, as a banzuke sets the size of
// the names. A rank is a small line above the name, so an item without one simply starts at its name.
// A tier of 5 or more shows its top 3 and folds the rest (folding one item only adds a tap); すべての記録 is the shared dated ledger (api.ledger).
;(() => {
  /** Photo size per tier, in pt: the stronger the 好み, the larger the photo. */
  const SIZE = { love: 112, like: 76 }
  /** Rank numeral size per tier, in pt (Cormorant from 28pt). */
  const RANK = { love: 36, like: 30 }
  /** Items shown in a folded tier. */
  const SHOW = 3

  /**
   * Long date for the screen reader.
   * @param {string} s - Short date ("11/21").
   * @returns {string} "11月21日".
   */
  function longDate(s) {
    const [m, d] = s.split('/')
    return `${m}月${d}日`
  }

  /**
   * What the screen reader says for a rank.
   * @param {{state: string, value?: number}} r - Rank.
   * @returns {string} Words.
   */
  function rankSpeech(r) {
    if (r.state === 'decided') return `${r.value}位`
    if (r.state === 'tentative') return `${r.value}位、途中まで比べた`
    return 'まだ比べていない'
  }

  /**
   * Whether 比べる is offered on a tier: it has a 好み, 2 items or more, and not every one is decided.
   * @param {object} t - Tier.
   * @returns {boolean} True when the tier can be compared.
   */
  function comparable(t) {
    return Boolean(t.feeling) && t.entries.length >= 2 && t.entries.some((x) => x.rank.state !== 'decided')
  }

  /**
   * One item read aloud: tier, rank, name, place, date, times.
   * @param {object} t - Tier.
   * @param {object} x - Entry.
   * @returns {string} Label.
   */
  function speech(t, x) {
    return [t.label, rankSpeech(x.rank), x.name, x.place, longDate(x.date), x.times > 1 ? `${x.times}回` : '']
      .filter(Boolean)
      .join('、')
  }

  Sketch.add({
    key: 'pick-a',
    name: '番付: 好きなほど写真が大きい',
    lens: '雑誌と本の編集デザイナー',
    idea: '好みの段で写真の大きさを変えます。大好きは大きく、好きは中くらい、ふつうから下は小さく。相撲の番付が上の位ほど名を大きく書くのと同じで、番号がひとつもなくても、何が好きかがひと目で分かります。順位は、名前の上に小さく添えます。',
    points: [
      '番号は名前の上の 1 行に足すだけです。番号のない品は名前から始まるので、まだ比べていなくても欠けて見えません。番号のための列は取りません',
      '5 品以上の段は上から 3 品を見せ、残りは段の右下の「ほかN品を見る」で開きます (1 品だけ畳んでも押す手間が増えるだけなので、4 品までは畳みません) (開くと「閉じる」)。60 品あっても、ページが写真で長く続きません',
      '「比べる」は、比べられる段 (2 品以上あり、まだ順位が決まっていない品がある段) の名前の行の右の端にだけ、小さな金の言葉で出します',
      'すべての記録は、写真のない日付の帳にします (1 回食べたら 1 行。月ごとに「日 · 品名 · 店」)。何が好きかは番付が、いつどこで食べたかは帳が受け持ちます',
      '手で並べ替える: 「…」から並べ替えを選ぶと、行の右につまみが出て (iOS の一覧の編集と同じ形)、同じ好みの段の中だけで動かせます',
      'Duo を開いたとき: 種類のページは右の頁 (約 372pt、SE とほぼ同じ幅) に入るので、この組みのまま使えます',
    ],
    refs: [
      '相撲の番付 (上の位ほど名を大きく書く。The Japan Times「Sumo 101: Banzuke」)',
      '見立番付 (江戸の料理屋や惣菜を、番付の形で格付けした一枚刷り。和樂web)',
      'iOS の一覧の編集 (並べ替えのつまみが行の右に出る。Apple のリマインダーやミュージックのプレイリスト)',
    ],
    css: `
      .k-pick-a .bz .tier + .tier { margin-top: calc(28px * var(--t)); }
      .k-pick-a .th { display: flex; align-items: baseline; gap: 8px; }
      .k-pick-a .th h4 { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(18px * var(--t)); line-height: 1.4; letter-spacing: .06em; }
      .k-pick-a .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-pick-a .th .sp { flex: 1; }
      .k-pick-a .th .cmp { color: var(--gold); font-size: calc(13px * var(--t)); padding: 4px 0 4px 12px; }
      .k-pick-a .it { display: flex; align-items: center; gap: 14px; width: 100%; padding-top: calc(10px * var(--t)); }
      .k-pick-a .love .it { gap: 16px; padding-top: calc(12px * var(--t)); }
      .k-pick-a .it img, .k-pick-a .it .namecard { flex: none; }
      /* a large thumb without a photo is set like the app's slip: the name on the surface, no ink frame */
      .k-pick-a .namecard.named { border: 0; background: var(--surface); }
      .k-pick-a .namecard.named > span { font-size: 15px; }
      .k-pick-a .love .namecard.named > span { font-size: 17px; }
      .k-pick-a .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-pick-a .tx .rk { align-self: flex-start; line-height: 1; margin-bottom: 2px; }
      .k-pick-a .tx .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-pick-a .love .tx .n { font-size: calc(18px * var(--t)); line-height: 1.45; }
      .k-pick-a .tx .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
      .k-pick-a .fold { display: block; margin: calc(6px * var(--t)) 0 calc(-6px * var(--t)) auto; padding: 10px 0 10px 16px; }
    `,
    render(k, api) {
      const total = k.tiers.reduce((n, t) => n + t.entries.length, 0)
      const sec = api.el(`<section class="section">${api.heading('自分の順位', { note: `${total}品` })}<div class="bz"></div></section>`)
      const box = sec.querySelector('.bz')
      const open = new Set()
      const draw = () => {
        box.replaceChildren()
        for (const [i, t] of k.tiers.entries()) {
          const size = SIZE[t.feeling] ?? 52
          const long = t.entries.length > SHOW + 1 // folding a single item only adds a tap
          const shown = long && !open.has(i) ? t.entries.slice(0, SHOW) : t.entries
          const tier = api.el(`<div class="tier ${t.feeling ?? 'yet'}"><div class="th"><h4 aria-label="${t.label}、${t.entries.length}品">${t.label}</h4><span class="c" aria-hidden="true">${t.entries.length}品</span><span class="sp"></span></div></div>`)
          if (comparable(t)) {
            const b = api.el(`<button type="button" class="cmp" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
            b.dataset.handled = '1'
            b.addEventListener('click', () => api.toast(`比べるを開く (${t.label}の品どうしで、まだ決まっていない品から)`))
            tier.querySelector('.th').append(b)
          }
          for (const x of shown) {
            const mark = x.rank.state === 'none' ? '' : api.rank(x.rank, RANK[t.feeling] ?? 28)
            const meta = `${x.place} · ${x.date}${x.times > 1 ? ` · ${x.times}回` : ''}`
            tier.append(api.el(`<button type="button" class="it" data-open="${x.id}" aria-label="${speech(t, x)}">${api.thumb(x, size)}<span class="tx" aria-hidden="true">${mark}<span class="n">${x.name}</span><span class="s">${meta}</span></span></button>`))
          }
          if (long) {
            const isOpen = open.has(i)
            const fold = api.el(`<button type="button" class="link fold" aria-expanded="${isOpen}">${isOpen ? '閉じる' : `ほか${t.entries.length - SHOW}品を見る`}</button>`)
            fold.dataset.handled = '1'
            fold.addEventListener('click', () => {
              if (isOpen) open.delete(i)
              else open.add(i)
              draw()
              if (isOpen) box.children[i]?.scrollIntoView({ block: 'nearest' })
            })
            tier.append(fold)
          }
          box.append(tier)
        }
      }
      draw()
      return sec
    },
    setup(k, api) {
      api.records().replaceWith(api.ledger(k))
    },
  })
})()
