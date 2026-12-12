// c 「好みの棚」 (from page-2, after the reviews): the ranking is one grid of same-size square photos, read row by row.
// Each 好み tier puts its name on the shelf edge above its photos, and a tier with few items shares the row with the
// next one (a shelf with dividers), so a row is never left two-thirds empty. A rank is printed on the paper in the
// photo's top-left corner. The cover stays as in the app; すべての記録 is the shared dated ledger (api.ledger).
;(() => {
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
   * One item read aloud: tier, rank, name, place, date.
   * @param {object} t - Tier.
   * @param {object} x - Entry.
   * @returns {string} Label.
   */
  function speech(t, x) {
    return [t.label, rankSpeech(x.rank), x.name, x.place, longDate(x.date)].join('、')
  }

  /**
   * Lays the tiers into rows of `cols` cells, in order, without breaking a row: a tier starts where the last one
   * ended. Folded, a tier shows what fits in the rest of its row (a whole row when it starts one) and the rest waits
   * behind ほかN品を見る; opened, it runs on into the next rows.
   * @param {object[]} tiers - Tiers in order.
   * @param {Set<number>} open - Opened tiers (by index).
   * @param {number} cols - Columns.
   * @returns {{segs: object[]}[]} Rows; a segment is one tier's run of cells in one row.
   */
  function layout(tiers, open, cols) {
    const rows = []
    let row = null
    let col = cols
    for (const [ti, t] of tiers.entries()) {
      const n = t.entries.length
      if (!n) continue
      if (col >= cols) {
        row = { segs: [] }
        rows.push(row)
        col = 0
      }
      const foldable = n > cols - col
      const isOpen = foldable && open.has(ti)
      const count = foldable && !isOpen ? cols - col : n
      let i = 0
      let seg = null
      while (i < count) {
        if (col >= cols) {
          row = { segs: [] }
          rows.push(row)
          col = 0
        }
        const take = Math.min(count - i, cols - col)
        seg = { t, ti, items: t.entries.slice(i, i + take), col, first: i === 0 }
        row.segs.push(seg)
        i += take
        col += take
      }
      if (foldable) seg.fold = { isOpen, hidden: n - count }
    }
    return rows
  }

  Sketch.add({
    key: 'pick-c',
    name: '好みの棚: 同じ大きさの写真を好みで仕切る',
    lens: '情報設計 (分ける)',
    idea: '自分の順位を、同じ大きさの正方形の写真の格子にします。好みの段の名前は、店の棚の縁に区分の名前を貼るように、写真の上の線に書きます。品の少ない段は、次の段と同じ行に仕切って並べます。順位は、写真の左上の角を空けて紙に刷ります。',
    points: [
      '格子は 3 列 (文字を大きくすると 2 列) で、どの写真も同じ大きさです。番号のない写真は角が欠けないだけなので、まだ比べていなくても欠けて見えません',
      '品の少ない段は、次の段と同じ行に入ります (ラーメンなら ふつう · 合わなかった · 好みがまだ が 1 行)。1 品だけの段が続いても、空いた行が積み重なりません',
      '畳んだときは、どの段も行の終わりまでを見せ (行の頭から始まる段なら 3 品)、残りは右の「ほかN品を見る」で開きます (開くと「閉じる」)',
      '「比べる」は、比べられる段 (2 品以上あり、まだ順位が決まっていない品がある段) の名前の線の右の端にだけ、小さな金の言葉で出します',
      'すべての記録は、写真のない日付の帳にします (1 回食べたら 1 行。月ごとに「日 · 品名 · 店」)。何が好きかは棚が、いつどこで食べたかは帳が受け持ちます',
      '手で並べ替える: 写真のアルバムのように、写真を長く押してつかみ、同じ好みの段の中で動かします。ほかの段には移せません',
      'Duo を開いたとき: 種類のページは右の頁 (約 372pt、SE とほぼ同じ幅) に入るので、3 列のまま使えます',
    ],
    refs: [
      'Letterboxd (観た映画は自分の評価で 1 本ずつ、観た回は日付の「Diary」に残る。letterboxd.com/about/faq)',
      'Apple の写真 (同じ大きさの正方形の格子。長く押してつかむと、アルバムの中で並べ替えられる)',
      '店の棚 (棚の縁に区分の名前を貼り、品の少ない区分は仕切って 1 段に並べる)',
    ],
    css: `
      .k-pick-c .rw { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 12px; align-items: start; }
      .k-pick-c.big .rw { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .k-pick-c .rw + .rw { margin-top: calc(22px * var(--t)); }
      /* the tier's name on the shelf edge: a line over its photos, 比べる at its right end */
      .k-pick-c .hd { grid-row: 1; align-self: end; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; min-width: 0;
        padding-bottom: 5px; margin-bottom: 10px; border-bottom: 1px solid var(--rule); }
      .k-pick-c .hd .nm { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.4; letter-spacing: .04em; }
      .k-pick-c .hd.cont .nm { color: var(--sub); }
      .k-pick-c .hd .cmp { position: relative; margin-left: auto; color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; }
      .k-pick-c .hd .cmp::after { content: ""; position: absolute; inset: -12px -6px -12px -12px; }
      .k-pick-c .it { grid-row: 2; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .k-pick-c .ph { position: relative; display: block; }
      .k-pick-c .ph img, .k-pick-c .ph .namecard { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; }
      /* a thumb without a photo is set like the app's slip: the name on the surface, no ink frame */
      .k-pick-c .ph .namecard.named { border: 0; background: var(--surface); }
      .k-pick-c .ph .namecard.named > span { font-size: 15px; }
      .k-pick-c.big .ph .namecard.named > span { font-size: 18px; }
      /* the rank is printed on the paper; the photo leaves its top-left corner open for it */
      .k-pick-c .notch { position: absolute; left: 0; top: 0; display: flex; background: var(--bg); padding: 0 7px 3px 0; border-bottom-right-radius: 4px; }
      .k-pick-c .it .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(14px * var(--t)); line-height: 1.45; }
      .k-pick-c .fold { grid-row: 3; justify-self: end; color: var(--gold); font-size: calc(13px * var(--t)); padding: 10px 0 10px 16px; margin-bottom: -10px; }
    `,
    render(k, api) {
      const total = k.tiers.reduce((n, t) => n + t.entries.length, 0)
      const sec = api.el(`<section class="section">${api.heading('自分の順位', { note: `${total}品` })}<div class="shelf"></div></section>`)
      const box = sec.querySelector('.shelf')
      const cols = api.phone.classList.contains('big') ? 2 : 3
      const size = cols === 3 ? 113 : 175
      const open = new Set()
      const draw = () => {
        box.replaceChildren()
        for (const row of layout(k.tiers, open, cols)) {
          const rw = api.el('<div class="rw"></div>')
          for (const [si, seg] of row.segs.entries()) {
            const t = seg.t
            const last = si === row.segs.length - 1
            // The last tier in a row runs its line to the row's end, so 比べる and ほかN品を見る sit at the right edge.
            const span = last ? cols - seg.col : seg.items.length
            const at = `grid-column:${seg.col + 1} / span ${span}`
            const hd = seg.first
              ? api.el(`<div class="hd" style="${at}"><span class="nm" role="heading" aria-level="4" aria-label="${t.label}、${t.entries.length}品">${t.label}</span></div>`)
              : api.el(`<div class="hd cont" style="${at}" aria-hidden="true"><span class="nm">${t.label}</span></div>`)
            if (seg.first && comparable(t)) {
              const b = api.el(`<button type="button" class="cmp" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
              b.dataset.handled = '1'
              b.addEventListener('click', () => api.toast(`比べるを開く (${t.label}の品どうしで、まだ決まっていない品から)`))
              hd.append(b)
            }
            rw.append(hd)
            for (const [i, x] of seg.items.entries()) {
              const mark = api.rank(x.rank, 28)
              rw.append(api.el(`<button type="button" class="it" style="grid-column:${seg.col + i + 1}" data-open="${x.id}" aria-label="${speech(t, x)}">
                <span class="ph" aria-hidden="true">${api.thumb(x, size)}${mark ? `<span class="notch">${mark}</span>` : ''}</span>
                <span class="n" aria-hidden="true">${x.name}</span></button>`))
            }
            if (seg.fold) {
              const { isOpen, hidden } = seg.fold
              const fold = api.el(`<button type="button" class="fold" style="${at}" aria-expanded="${isOpen}" aria-label="${isOpen ? `${t.label}を閉じる` : `${t.label}のほか${hidden}品を見る`}">${isOpen ? '閉じる' : `ほか${hidden}品を見る`}</button>`)
              fold.dataset.handled = '1'
              fold.addEventListener('click', () => {
                if (isOpen) open.delete(seg.ti)
                else open.add(seg.ti)
                draw()
              })
              rw.append(fold)
            }
          }
          box.append(rw)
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
