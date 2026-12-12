// Two concepts from the page's information architecture (how 表紙, 自分の順位 and すべての記録 share the page).
// page-1 merges the ranking and the records into one list with two orders; page-2 splits their roles
// (items on photo shelves by 好み, occasions in a dated ledger).
;(() => {
  /** Tiers whose items can be compared (the app's copy: 大好きや好きの品どうしを比べる). */
  const comparable = (t) => (t.feeling === 'love' || t.feeling === 'like') && t.entries.length > 1 && t.entries.some((x) => x.rank.state !== 'decided')

  /**
   * What a screen reader says for a rank.
   * @param {{state: string, value?: number}} r - Rank.
   * @returns {string} Words, or '' when not compared.
   */
  function rankWords(r) {
    if (r.state === 'decided') return `${r.value}位`
    if (r.state === 'tentative') return `${r.value}位、途中まで比べた順位`
    return ''
  }

  /**
   * The words a screen reader says for one item.
   * @param {string} [tier] - The 好み label.
   * @param {object} x - Entry.
   * @returns {string} Label.
   */
  function itemWords(tier, x) {
    const t = !tier || tier === 'まだ' ? '好みがまだ' : tier
    return [t, rankWords(x.rank), x.name, x.place, x.date, x.times > 1 ? `${x.times}回` : ''].filter(Boolean).join('、')
  }

  /**
   * A per-tier 比べる link (right of the tier's line), opening 比べる for that tier only.
   * @param {object} t - Tier.
   * @param {object} api - Sketch api.
   * @returns {HTMLElement} Button.
   */
  function compareLink(t, api) {
    const b = api.el(`<button type="button" class="cmp" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
    b.dataset.handled = '1'
    b.addEventListener('click', () => api.toast(`比べるを開く (${t.label}の品どうしで、まだ決まっていない品から)`))
    return b
  }

  const order = (s) => {
    const [m, d] = s.split('/').map(Number)
    return m * 100 + d
  }

  // ---------------------------------------------------------------- page-1
  Sketch.add({
    key: 'page-1',
    name: '一つの並び、二つの順',
    lens: '情報設計 (合わせる)',
    idea: '自分の順位とすべての記録を 1 つの並びに合わせ、見出しの右で「好みの順」と「新しい順」を切り替える。どちらの順でも、いつもあるのはまとまり (好みの段か月) と行で、順位は行の右の端に足されるだけ。表紙は別に置かず、並びの先頭の品を大きく出したものにする。',
    points: [
      '同じ品はページに 1 度だけ。並びの中身は同じで、まとめ方 (好みの段 / 月) と順番だけが替わる。行の形は両方で同じ',
      '番号は行の右の端。名前の長さで右がそろわないのは文字の並びの自然な姿で、番号の無い行に空きが生まれない。番号の列を取らないので、比べた品が増えても行の形は変わらない',
      '比べるは、好みの順の、比べられる段 (大好き · 好きで、まだ決まっていない品がある段) の右に置く。比べるのは同じ好みどうしなので、その段から開く。新しい順には出さない (Spotify も、自分で並べた順でだけ並べ替えられる)',
      '表紙は並びの先頭。好みの順では大好きの 1位 (いまのいちばん)、まだ比べていなければいちばん上の段のいちばん新しい品。新しい順では最近の一品。いちばんが下の行にもう 1 度出ることがない',
      '見出しは、好みの順で「自分の順位」、新しい順で「すべての記録」。2 つの役目は残し、置き場を 1 つにする',
      'ページの並び: 題 → 好みがまだの品 → この並び (表紙を兼ねる) → このページのしるし。しるしは並びの後ろに移る',
    ],
    refs: [
      'Spotify のプレイリスト (同じ一覧を「カスタム順」と「最近追加した順」で切り替え。並べ替えはカスタム順でだけ。community.spotify.com)',
      'Untappd の自分のビール一覧 (1 本 1 行の一覧を、評価や日付で並べ替える。help.untappd.com「View/Sort Unique Beers」)',
      'Beli (「Your top restaurants, ranked.」1 店 1 行の順位の一覧。App Store)',
    ],
    css: `
      .k-page-1 .p1 { margin-top: 24px; }
      .k-page-1 .p1 .sh { margin-bottom: 20px; }
      .k-page-1 .sw { display: flex; align-items: baseline; gap: 6px; margin-bottom: 3px; font-size: calc(13px * var(--t)); }
      .k-page-1 .sw button { color: var(--sub); padding: 4px 0; }
      .k-page-1 .sw button[aria-pressed="true"] { color: var(--gold); font-weight: 600; }
      .k-page-1 .sw i { font-style: normal; color: var(--rule); }
      .k-page-1 .grp + .grp { margin-top: 24px; }
      .k-page-1 .gh { display: flex; align-items: baseline; gap: 8px; margin-bottom: 4px; }
      .k-page-1 .gh b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-page-1 .gh .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-page-1 .gh .sp { flex: 1; }
      .k-page-1 .cmp { color: var(--gold); font-size: calc(13px * var(--t)); padding: 4px 0; }
      .k-page-1 .hero { display: block; width: 100%; margin: 4px 0 8px; }
      .k-page-1 .hero img, .k-page-1 .hero .namecard { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; }
      .k-page-1 .hl { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
      .k-page-1 .hl .t, .k-page-1 .r .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-page-1 .hl .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(18px * var(--t)); line-height: 1.5; }
      .k-page-1 .r { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
      .k-page-1 .r img, .k-page-1 .r .namecard { flex: none; }
      .k-page-1 .r .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-page-1 .s { font-size: calc(12px * var(--t)); color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-page-1 .x { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(12px * var(--t)); color: var(--sub); margin-left: .4em; }
      .k-page-1 .rk { flex: none; }
    `,
    render(k, api) {
      let byTime = false
      const sec = api.el('<section class="section p1"></section>')
      const entries = k.tiers.flatMap((t) => t.entries)

      /** One line: thumb, name and where/when, the rank (if any) at the right end. */
      const row = (x, tier, withTier) => {
        const sub = [x.place, x.date, withTier && tier ? tier : ''].filter(Boolean).join(' · ')
        return api.el(`<button type="button" class="r" data-open="${x.id}" aria-label="${itemWords(tier, x)}">${api.thumb(x, 54)}<span class="t"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${sub}</span></span>${api.rank(x.rank, 30)}</button>`)
      }
      /** The head of the list, drawn large: it is the page's cover. */
      const hero = (x, tier, withTier) => {
        const sub = [x.place, x.date, withTier && tier ? tier : ''].filter(Boolean).join(' · ')
        const img = x.photo ? `<img alt="" src="${api.photo(x.photo, 362)}">` : api.thumb(x, 362)
        return api.el(`<button type="button" class="hero" data-open="${x.id}" aria-label="${itemWords(tier, x)}">${img}<span class="hl"><span class="t"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${sub}</span></span>${api.rank(x.rank, 36)}</span></button>`)
      }

      const draw = () => {
        sec.replaceChildren()
        const head = api.el(`<div class="sh"><h3>${byTime ? 'すべての記録' : '自分の順位'}</h3><span class="note">${entries.length}品</span><span class="sp"></span>
          <span class="sw" role="group" aria-label="並べ方"><button type="button" aria-pressed="${!byTime}">好みの順</button><i>/</i><button type="button" aria-pressed="${byTime}">新しい順</button></span></div>`)
        head.querySelectorAll('.sw button').forEach((b, i) => {
          b.dataset.handled = '1'
          b.addEventListener('click', () => {
            if (byTime === (i === 1)) return
            byTime = i === 1
            draw()
          })
        })
        sec.append(head)
        // Groups: 好み tiers (always there) or months (newest first). Same rows in both.
        const groups = byTime
          ? (() => {
              const m = new Map()
              for (const r of k.records) {
                const mo = `${Number(r.date.split('/')[0])}月`
                if (!m.has(mo)) m.set(mo, [])
                m.get(mo).push(r)
              }
              return [...m].map(([label, list]) => ({ label, entries: list.map((x) => ({ x, tier: x.feeling })) }))
            })()
          : k.tiers.map((t) => ({ label: t.label, tier: t, entries: t.entries.map((x) => ({ x, tier: t.label })) }))
        let first = true
        for (const g of groups) {
          const box = api.el(`<div class="grp"><div class="gh"><b role="heading" aria-level="4">${g.label}</b><span class="c">${g.entries.length}品</span><span class="sp"></span></div></div>`)
          if (!byTime && g.tier && comparable(g.tier)) box.querySelector('.gh').append(compareLink(g.tier, api))
          for (const { x, tier } of g.entries) {
            box.append(first ? hero(x, tier, byTime) : row(x, tier, byTime))
            first = false
          }
          sec.append(box)
        }
      }
      draw()
      return sec
    },
    setup(k, api) {
      // The cover is the head of the list now; すべての記録 is the same list in the other order.
      api.body.querySelector('.kp-cover')?.remove()
      api.records()?.remove()
    },
  })

  // ---------------------------------------------------------------- page-2
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  /**
   * A date some days earlier (sketch data: the earlier times an item was eaten).
   * @param {string} md - "m/d".
   * @param {number} n - Days back.
   * @returns {string} "m/d".
   */
  function back(md, n) {
    let [m, d] = md.split('/').map(Number)
    d -= n
    while (d < 1) {
      m -= 1
      d += monthDays[m - 1]
    }
    return `${m}/${d}`
  }

  Sketch.add({
    key: 'page-2',
    name: '好みは写真の棚、記録は日付の帳',
    lens: '情報設計 (分ける)',
    idea: '2 つの節の役目を分ける。自分の順位は品ごとに 1 度だけ、好みの段の写真の棚に並べ、順位は写真の角を空けて紙に刷る。すべての記録は写真を持たない日付の帳にし、食べた回ごとに「いつ、どこで」を引けるようにする。',
    points: [
      '自分の順位 = 何が好きか (品。写真と名前だけ)。すべての記録 = いつ、どこで (回。日付と店だけ)。同じ品を同じ形で 2 度並べない。前の形は、2 つとも「写真 · 名前 · 店 · 日付」の行で、中身が同じだった。何度口にしたかは、帳の行の数で分かるので、棚には「×3」を添えない',
      '棚は好みの段ごとの正方形の格子 (3 列、文字を大きくで 2 列)。いつもあるのは段と写真で、順位は、写真の左上の角を空けて紙に刷った番号として足される。比べていない品は角の欠けない写真のままで、空きは生まれない',
      '表紙は棚の先頭。いちばん上の段の最初の品を、段の中で幅いっぱいに出す (大好きの 1位 = いまのいちばん。まだ比べていなければ、その段でいちばん新しい品)。表紙と 1位が別々に 2 度出ない',
      '比べるは、比べられる段 (大好き · 好きで、まだ決まっていない品がある段) の右に置く',
      '日付の帳は月の扉 (Cormorant の月の数字) で区切り、1 行に 日 · 品名 · 店。同じ品を何度も口にしたら、その回ごとに 1 行。新しい 2 か月を出し、前の月は右の「前の月を見る」で開く。押すと、その回の食事の詳細を開く',
      'ページの並び: 題 → 好みがまだの品 → 自分の順位 (表紙を兼ねる) → このページのしるし → すべての記録 (日付の帳)。この見本では、回ごとの前の日付をスケッチ用に足している',
    ],
    refs: [
      'Letterboxd (観た映画は 1 本 1 回の「Films」に自分の評価で、観た回ごとの「Diary」に日付で残る。letterboxd.com/about/faq)',
      'Untappd (自分のビールは 1 本 1 行の一覧、飲んだ回はチェックインの履歴。help.untappd.com)',
      'Apple の写真 (正方形の格子で並べ、開くと撮ったままの比率。iOS 18 の写真)',
    ],
    css: `
      .k-page-2 .p2 { margin-top: 24px; }
      .k-page-2 .p2 .sh { margin-bottom: 20px; }
      .k-page-2 .shelf + .shelf { margin-top: 28px; }
      .k-page-2 .gh { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; }
      .k-page-2 .gh b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-page-2 .gh .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-page-2 .gh .sp { flex: 1; }
      .k-page-2 .cmp { color: var(--gold); font-size: calc(13px * var(--t)); padding: 4px 0; }
      .k-page-2 .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 8px; }
      .k-page-2.big .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .k-page-2 .cell { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .k-page-2 .cell.hero { grid-column: 1 / -1; gap: 10px; }
      .k-page-2 .ph { position: relative; display: block; }
      .k-page-2 .ph img, .k-page-2 .ph .namecard { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; }
      /* the rank is printed on the page; the photo leaves its top-left corner open for it */
      .k-page-2 .notch { position: absolute; left: 0; top: 0; background: var(--bg); padding: 0 7px 3px 0; border-bottom-right-radius: 4px; display: flex; }
      .k-page-2 .hero .notch { padding: 0 10px 5px 0; }
      .k-page-2 .cell .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(14px * var(--t)); line-height: 1.45;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .k-page-2 .cell.hero .n { font-size: calc(18px * var(--t)); line-height: 1.5; }
      .k-page-2 .cell .s { font-size: calc(12px * var(--t)); color: var(--sub); margin-top: -4px; }
      .k-page-2 .x { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(11px * var(--t)); color: var(--sub); margin-left: .35em; }
      /* the dated ledger */
      .k-page-2 .log .sh { margin-bottom: 8px; }
      .k-page-2 .mo + .mo { margin-top: 20px; }
      .k-page-2 .mh { display: flex; align-items: baseline; gap: .12em; padding: 4px 0 6px; }
      .k-page-2 .mh .num { font-family: "Cormorant Garamond", serif; font-weight: 500; font-size: calc(30px * min(var(--t), 1.2)); line-height: 1; }
      .k-page-2 .mh .u { font-family: "Hiragino Mincho ProN", serif; font-size: calc(9px * min(var(--t), 1.2)); }
      .k-page-2 .ln { display: flex; align-items: baseline; gap: 12px; width: 100%; padding: 9px 0; border-top: 1px solid var(--rule); }
      .k-page-2 .ln .d { flex: none; width: 1.6em; text-align: right; font-size: calc(13px * var(--t)); color: var(--sub); }
      .k-page-2 .ln .n { flex: 1; min-width: 0; font-family: "Hiragino Mincho ProN", serif; font-size: calc(15px * var(--t)); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-page-2 .ln .p { flex: 0 1 auto; max-width: 44%; font-size: calc(12px * var(--t)); color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: right; }
      .k-page-2.big .ln { flex-wrap: wrap; row-gap: 0; }
      .k-page-2.big .ln .p { flex-basis: 100%; max-width: none; text-align: left; padding-left: calc(1.6em * 13 / 12 + 12px); }
      .k-page-2 .log .more { display: block; margin: 12px 0 0 auto; padding: 4px 0; }
    `,
    render(k, api) {
      const entries = k.tiers.flatMap((t) => t.entries)
      const sec = api.el(`<section class="section p2">${api.heading('自分の順位', { note: `${entries.length}品` })}</section>`)
      let first = true
      for (const t of k.tiers) {
        const shelf = api.el(`<div class="shelf"><div class="gh"><b role="heading" aria-level="4">${t.label}</b><span class="c">${t.entries.length}品</span><span class="sp"></span></div><div class="grid"></div></div>`)
        if (comparable(t)) shelf.querySelector('.gh').append(compareLink(t, api))
        const grid = shelf.querySelector('.grid')
        for (const x of t.entries) {
          const big = first
          first = false
          const img = x.photo ? `<img alt="" src="${api.photo(x.photo, big ? 362 : 120)}">` : api.thumb(x, big ? 362 : 114)
          const mark = api.rank(x.rank, big ? 40 : 28)
          const cell = api.el(`<button type="button" class="cell${big ? ' hero' : ''}" data-open="${x.id}" aria-label="${itemWords(t.label, x)}">
            <span class="ph">${img}${mark ? `<span class="notch">${mark}</span>` : ''}</span>
            <span class="n">${x.name}</span>
            ${big ? `<span class="s">${x.place} · ${x.date}</span>` : ''}</button>`)
          grid.append(cell)
        }
        sec.append(shelf)
      }
      return sec
    },
    setup(k, api) {
      api.body.querySelector('.kp-cover')?.remove()
      // すべての記録 becomes the dated ledger: one line per time eaten (no photos), months newest first.
      const times = []
      for (const x of k.records) {
        const n = x.times ?? 1
        for (let i = 0; i < n; i++) times.push({ ...x, date: i === 0 ? x.date : back(x.date, 19 * i + (x.id.length % 3) * 4) })
      }
      times.sort((a, b) => order(b.date) - order(a.date))
      const months = new Map()
      for (const r of times) {
        const m = Number(r.date.split('/')[0])
        if (!months.has(m)) months.set(m, [])
        months.get(m).push(r)
      }
      const log = api.el(`<section class="section records log">${api.heading('すべての記録', { note: `${times.length}回` })}<div class="months"></div></section>`)
      const box = log.querySelector('.months')
      let open = false
      const draw = () => {
        box.replaceChildren()
        const list = [...months]
        for (const [m, rs] of open ? list : list.slice(0, 2)) {
          const mo = api.el(`<div class="mo"><div class="mh" role="heading" aria-level="4" aria-label="${m}月"><span class="num">${m}</span><span class="u">月</span></div></div>`)
          for (const r of rs) {
            const d = Number(r.date.split('/')[1])
            mo.append(api.el(`<button type="button" class="ln" data-open="${r.id}" aria-label="${m}月${d}日、${r.name}、${r.place}"><span class="d">${d}</span><span class="n">${r.name}</span><span class="p">${r.place}</span></button>`))
          }
          box.append(mo)
        }
        if (!open && list.length > 2) {
          const more = api.el('<button type="button" class="link more">前の月を見る</button>')
          more.dataset.handled = '1'
          more.addEventListener('click', () => {
            open = true
            draw()
          })
          box.append(more)
        }
      }
      draw()
      api.records()?.replaceWith(log)
    },
  })
})()
