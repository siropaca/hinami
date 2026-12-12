// Two concepts by an editorial designer (magazines, guidebooks, tasting notebooks, albums).
// Both give the ranking and すべての記録 different jobs, so the same item is never shown twice in the same form.
//   editorial-1 「品書き」: the ranking is typeset like a wine list (no photos); the rank sits in the right margin
//                         like a price, so a missing rank is only a shorter line. すべての記録 becomes the photo sheet.
//   editorial-2 「番付」  : the 好み tier sets the photo size (as a banzuke sets the size of the names); a rank is a
//                         kicker line above the name. すべての記録 becomes a text index by date.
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
   * The tier's name as shown (the tier without 好み gets its full name).
   * @param {object} t - Tier.
   * @returns {string} Label.
   */
  function tierLabel(t) {
    return t.feeling ? t.label : '好みがまだ'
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
   * Whether a tier has something left to compare: it has a 好み, 2 items or more, and not every one is decided.
   * @param {object} t - Tier.
   * @returns {boolean} True when 比べる is offered.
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
    return [tierLabel(t), rankSpeech(x.rank), x.name, x.place, longDate(x.date), x.times > 1 ? `${x.times}回` : '']
      .filter(Boolean)
      .join('、')
  }

  /**
   * The gold 比べる at the right of a tier heading. It opens 比べる for that tier only.
   * @param {object} api - Sketch api.
   * @param {object} t - Tier.
   * @returns {HTMLElement} Button.
   */
  function compareLink(api, t) {
    const b = api.el(`<button type="button" class="act" aria-label="「${tierLabel(t)}」の${t.entries.length}品を比べる">比べる</button>`)
    b.addEventListener('click', () => api.toast(`比べるを開く (「${tierLabel(t)}」の品どうしで、好きなほうを選ぶ)`))
    return b
  }

  /**
   * A tier heading: the 好み in mincho, the count, and 比べる at the right when there is something to compare.
   * @param {object} api - Sketch api.
   * @param {object} t - Tier.
   * @returns {HTMLElement} Heading row.
   */
  function tierHead(api, t) {
    const h = api.el(`<div class="th"><h4>${tierLabel(t)}</h4><span class="c">${t.entries.length}品</span><span class="sp"></span></div>`)
    if (comparable(t)) h.append(compareLink(api, t))
    return h
  }

  // ---------------------------------------------------------------- editorial-1 「品書き」
  Sketch.add({
    key: 'editorial-1',
    name: '品書き',
    lens: '雑誌と本の編集デザイナー',
    idea: '自分の順位を、ワインリストや品書きのように言葉だけで組む。名前は左の端、順位は値段のように右の余白に置くので、順位のない品は行が短く終わるだけで、空きにならない。写真は表紙と、すべての記録の写真の一覧が受け持つ。',
    points: [
      '左の端にはいつもある物 (名前と店) だけを置き、右の余白に足される物 (順位) を置く。品書きの値段、目次のページ番号と同じ置き方',
      '好みの段を、品書きの見出し (泡 · 白 · 赤) のように立てる。段の数と品の数は、順位がなくても同じ形で出る',
      '「比べる」は節の頭ではなく、比べられる段の見出しの右に置く。2品以上あり、まだ決まっていない品がある段だけに出る。どこで比べられるかが形で分かる',
      '大好きと好きを開き、ふつう · 合わなかった · 好みがまだは、段の名前と数だけを 1 行に並べて畳む',
      'すべての記録は、新しい順の正方形の写真の一覧にする (日付だけを添える)。言葉の順位と、写真の記録で、同じ品を同じ形で 2 度見せない',
    ],
    refs: [
      'ワインリストの組み (区分の見出し、どの品にも値段、揃えた左の端。Vinography「How to Properly Design a Wine List」)',
      '品書きの値段と目次のページ番号 (名前と値をつなぐ右の揃え。CreativePro のタブリーダーの記事)',
      'ミシュランガイド、食べログアワード (星や Gold · Silver · Bronze の段が見出しで、段の中に番号を振らない)',
    ],
    css: `
      .k-editorial-1 .menu .tier + .tier { margin-top: calc(28px * var(--t)); }
      .k-editorial-1 .th { display: flex; align-items: baseline; gap: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--rule); }
      .k-editorial-1 .th h4 { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(18px * var(--t)); line-height: 1.4; letter-spacing: .06em; }
      .k-editorial-1 .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-editorial-1 .th .sp { flex: 1; }
      .k-editorial-1 .th .act { color: var(--gold); font-size: calc(13px * var(--t)); }
      .k-editorial-1 .row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 16px; width: 100%; padding: calc(12px * var(--t)) 0 0; }
      .k-editorial-1 .row .t { display: flex; flex-direction: column; min-width: 0; }
      .k-editorial-1 .row .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; text-wrap: pretty; }
      .k-editorial-1 .row .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-editorial-1 .row .r { justify-self: end; }
      .k-editorial-1 .fold { display: flex; align-items: baseline; gap: 12px; margin-top: calc(24px * var(--t)); padding-top: 10px; border-top: 1px solid var(--rule); }
      .k-editorial-1 .fold .sk { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: calc(13px * var(--t)); color: var(--sub); }
      .k-editorial-1 .fold .sk b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; color: var(--ink); margin-right: 4px; }
      .k-editorial-1 .fold .link { flex: none; margin-left: auto; }
      /* すべての記録 as the photo sheet */
      .k-editorial-1 .sheet .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px 8px; }
      .k-editorial-1.big .sheet .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .k-editorial-1 .sheet .pic { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .k-editorial-1 .sheet .pic img, .k-editorial-1 .sheet .pic .namecard { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; }
      .k-editorial-1 .sheet .pic .namecard { font-size: 28px !important; }
      .k-editorial-1 .sheet .d { font-size: calc(11px * var(--t)); line-height: 1.4; color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    `,
    render(k, api) {
      const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="menu"></div></section>`)
      const box = sec.querySelector('.menu')
      const LIMIT = 5
      let open = false
      const draw = () => {
        box.replaceChildren()
        const lead = k.tiers.filter((t) => t.feeling === 'love' || t.feeling === 'like')
        const head = lead.length ? lead : k.tiers.slice(0, 1)
        const rest = []
        let hidden = 0
        for (const t of k.tiers) {
          if (!open && !head.includes(t)) {
            rest.push(t)
            hidden += t.entries.length
            continue
          }
          const shown = open ? t.entries : t.entries.slice(0, LIMIT)
          hidden += t.entries.length - shown.length
          const tier = api.el(`<div class="tier" role="group" aria-label="${tierLabel(t)}、${t.entries.length}品"></div>`)
          tier.append(tierHead(api, t))
          for (const x of shown) {
            const mark = x.rank.state === 'none' ? '' : `<span class="r" aria-hidden="true">${api.rank(x.rank, 30)}</span>`
            const meta = `${x.place} · ${x.date}${x.times > 1 ? ` · ${x.times}回` : ''}`
            tier.append(api.el(`<button type="button" class="row" data-open="${x.id}" aria-label="${speech(t, x)}"><span class="t" aria-hidden="true"><span class="n">${x.name}</span><span class="s">${meta}</span></span>${mark}</button>`))
          }
          box.append(tier)
        }
        if (hidden > 0) {
          const sk = rest.map((t) => `<span><b>${tierLabel(t)}</b>${t.entries.length}品</span>`).join('')
          const line = api.el(`<div class="fold"><span class="sk">${sk}</span><button type="button" class="link">ほか${hidden}品を見る</button></div>`)
          line.querySelector('button').addEventListener('click', () => {
            open = true
            draw()
          })
          box.append(line)
        }
      }
      draw()
      return sec
    },
    setup(k, api) {
      const sec = api.el(`<section class="section records sheet">${api.heading('すべての記録', { note: `${k.count}品` })}<div class="grid"></div></section>`)
      const grid = sec.querySelector('.grid')
      for (const r of k.records) {
        const label = [r.name, r.place, longDate(r.date), r.feeling ?? '好みがまだ'].join('、')
        grid.append(api.el(`<button type="button" class="pic" data-open="${r.id}" aria-label="${label}">${api.thumb(r, 86)}<span class="d" aria-hidden="true">${r.date}${r.times > 1 ? ` · ${r.times}回` : ''}</span></button>`))
      }
      api.records().replaceWith(sec)
    },
  })

  // ---------------------------------------------------------------- editorial-2 「番付」
  /** Photo size per tier, in pt: the stronger the 好み, the larger the photo (a banzuke sizes its names this way). */
  const SIZE = { love: 112, like: 76 }
  /** Rank numeral size per tier, in pt (Cormorant from 28pt). */
  const RANK = { love: 36, like: 30 }
  /** Items shown before folding, per tier. */
  const SHOW = { love: 3, like: 5 }

  Sketch.add({
    key: 'editorial-2',
    name: '番付',
    lens: '雑誌と本の編集デザイナー',
    idea: '好みの段が、写真の大きさを決める (大好きは大きく、好きは中ほど、ふつうから下は小さく)。相撲や見立ての番付が、上の位ほど名を大きく書くのと同じで、番号がひとつもなくても、好みの形がひと目で分かる。順位は、名前の上に小さな見出しのように添える。',
    points: [
      'いつもある好みの段が、写真の大きさという骨を決める。番号は名前の上に足される 1 行で、番号のない品は名前から始まるだけ。番号のための列を取らない',
      '段の中は、決まった順位 → 途中まで比べた順位 → まだ比べていない品 (新しい順)。比べた品が増えると、名前の上に数字が増えていくだけで、形は変わらない',
      '「比べる」は、比べられる段の見出しの右に置く (2品以上あり、まだ決まっていない品がある段)',
      '写真は正方形のまま、大きさだけを段で変える (112 · 76 · 52pt)。1 品だけの段も 1 行で終わり、格子のような空きが出ない',
      'すべての記録は、写真を外して、月ごとの日付の索引にする。写真と好みは番付が、いつ口にしたかは索引が受け持つ',
    ],
    refs: [
      '相撲の番付 (上の位ほど名を大きく書き、下の位ほど小さくなる。Wikipedia「Banzuke」、The Japan Times「Sumo 101: Banzuke」)',
      '見立番付 (江戸の料理屋や惣菜を、相撲の番付の形で格付けした一枚刷り。和樂web)',
      '料理誌のベスト特集の、写真の大きさで重みを付ける組みと、記事の頭の小さな見出し (キッカー)',
    ],
    css: `
      .k-editorial-2 .bz .tier + .tier { margin-top: calc(28px * var(--t)); }
      .k-editorial-2 .th { display: flex; align-items: baseline; gap: 8px; margin-bottom: calc(4px * var(--t)); }
      .k-editorial-2 .th h4 { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(18px * var(--t)); line-height: 1.4; letter-spacing: .06em; }
      .k-editorial-2 .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-editorial-2 .th .sp { flex: 1; }
      .k-editorial-2 .th .act { color: var(--gold); font-size: calc(13px * var(--t)); }
      .k-editorial-2 .it { display: flex; align-items: center; gap: 14px; width: 100%; padding-top: calc(10px * var(--t)); }
      .k-editorial-2 .it img, .k-editorial-2 .it .namecard { flex: none; }
      .k-editorial-2 .love .it { gap: 16px; padding-top: calc(12px * var(--t)); }
      .k-editorial-2 .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-editorial-2 .tx .rk { align-self: flex-start; line-height: 1; margin-bottom: 2px; }
      .k-editorial-2 .tx .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; text-wrap: pretty; }
      .k-editorial-2 .love .tx .n { font-size: calc(18px * var(--t)); line-height: 1.45; }
      .k-editorial-2 .tx .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-editorial-2 .more { display: block; margin: calc(16px * var(--t)) 0 0 auto; }
      /* すべての記録 as an index by date */
      .k-editorial-2 .log .mh { font-family: "Hiragino Mincho ProN", serif; font-size: calc(15px * var(--t)); color: var(--sub); letter-spacing: .06em; padding-bottom: 4px; border-bottom: 1px solid var(--rule); }
      .k-editorial-2 .log .mo + .mo { margin-top: calc(20px * var(--t)); }
      .k-editorial-2 .log .ln { display: grid; grid-template-columns: calc(3em) minmax(0, 1fr); column-gap: 8px; width: 100%; padding: calc(8px * var(--t)) 0 0; align-items: baseline; }
      .k-editorial-2 .log .d { font-size: calc(13px * var(--t)); color: var(--sub); font-variant-numeric: tabular-nums; }
      .k-editorial-2 .log .t { display: flex; flex-direction: column; min-width: 0; }
      .k-editorial-2 .log .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-editorial-2 .log .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    `,
    render(k, api) {
      const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="bz"></div></section>`)
      const box = sec.querySelector('.bz')
      let open = false
      const draw = () => {
        box.replaceChildren()
        let hidden = 0
        for (const t of k.tiers) {
          const size = SIZE[t.feeling] ?? 52
          const shown = open ? t.entries : t.entries.slice(0, SHOW[t.feeling] ?? 2)
          hidden += t.entries.length - shown.length
          const tier = api.el(`<div class="tier ${t.feeling ?? 'yet'}" role="group" aria-label="${tierLabel(t)}、${t.entries.length}品"></div>`)
          tier.append(tierHead(api, t))
          for (const x of shown) {
            const mark = x.rank.state === 'none' ? '' : api.rank(x.rank, RANK[t.feeling] ?? 28)
            const meta = `${x.place} · ${x.date}${x.times > 1 ? ` · ${x.times}回` : ''}`
            tier.append(api.el(`<button type="button" class="it" data-open="${x.id}" aria-label="${speech(t, x)}">${api.thumb(x, size)}<span class="tx" aria-hidden="true">${mark}<span class="n">${x.name}</span><span class="s">${meta}</span></span></button>`))
          }
          box.append(tier)
        }
        if (hidden > 0) {
          const more = api.el(`<button type="button" class="link more">ほか${hidden}品を見る</button>`)
          more.addEventListener('click', () => {
            open = true
            draw()
          })
          box.append(more)
        }
      }
      draw()
      return sec
    },
    setup(k, api) {
      const sec = api.el(`<section class="section records log">${api.heading('すべての記録', { note: `${k.count}品` })}<div class="months"></div></section>`)
      const months = sec.querySelector('.months')
      let mo = null
      let cur = ''
      for (const r of k.records) {
        const [m, d] = r.date.split('/')
        if (m !== cur) {
          cur = m
          mo = api.el(`<div class="mo"><div class="mh">${m}月</div></div>`)
          months.append(mo)
        }
        const label = [r.name, r.place, longDate(r.date), r.feeling ?? '好みがまだ'].join('、')
        const meta = `${r.place}${r.times > 1 ? ` · ${r.times}回` : ''}`
        mo.append(api.el(`<button type="button" class="ln" data-open="${r.id}" aria-label="${label}"><span class="d" aria-hidden="true">${d}日</span><span class="t" aria-hidden="true"><span class="n">${r.name}</span><span class="s">${meta}</span></span></button>`))
      }
      api.records().replaceWith(sec)
    },
  })
})()
