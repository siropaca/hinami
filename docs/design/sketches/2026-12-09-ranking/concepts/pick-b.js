// pick-b: one list of the kind's items with two orders (好きな順 / 新しい順), finished from apps-2 and page-1
// after the reviews. The cover stays as the app has it; the rank is a mark added at the row's right end.
;(() => {
  /** The order chosen last (the app keeps it as one setting for every kind page). ?order=new starts in 新しい順 (screenshots). */
  let remembered = new URLSearchParams(location.search).get('order') === 'new' ? 'new' : 'taste'
  /** Rows a long tier shows before it folds. */
  const shown = 3
  /** A tier folds from this many items (folding a single row away saves nothing). */
  const long = 5

  /**
   * Whether 比べる is offered on a tier: 大好き or 好き (the app's copy: 大好きや好きの品どうしを比べる),
   * two items or more, and at least one not decided.
   * @param {object} t - Tier.
   * @returns {boolean} True when the tier can be compared now.
   */
  function comparable(t) {
    return t.feeling !== undefined && t.entries.length >= 2 && t.entries.some((x) => x.rank.state !== 'decided')
  }

  /**
   * What a screen reader says for a rank (as api.rank says it).
   * @param {{state: string, value?: number}} r - Rank.
   * @returns {string} Words, or '' when not compared.
   */
  function rankWords(r) {
    if (r.state === 'decided') return `${r.value}位`
    if (r.state === 'tentative') return `${r.value}位、途中まで比べた`
    return ''
  }

  Sketch.add({
    key: 'pick-b',
    name: 'ひとつの並びを、好きな順と新しい順で',
    lens: 'apps-2 と page-1 の仕上げ',
    idea:
      '自分の順位とすべての記録を、1 つの品の並びにまとめ、見出しの右で「好きな順」と「新しい順」を切り替える。順位は比べた品の行の右の端に足されるだけなので、何も比べていない種類でも、行は欠けて見えない。',
    points: [
      '品の並びはページに 1 つだけで、同じ品が 2 度並ばない。見出しは、好きな順のとき「自分の順位」、新しい順のとき「すべての記録」。最後に選んだ並べ方を覚えておき、どの種類のページも同じ並べ方で開く。表紙は今のまま (いまのいちばん / 最近の一品)',
      '行はどちらの順でも「写真 → 品名と店 · 日付 → 右の端に順位」。順位は比べた品にだけ足されるので、何も比べていないカクテルも、途中のラーメンも、決まった段のあるコーヒーも、同じ骨組みに見える。名前は「…」で切らず、2 行まで折る',
      '切り替えは、細かい種類の切り替え (すべて · 浅煎り · 深煎り) と同じ枠のある丸い札にし、選んだほうを金の枠と金の太い文字で示す (選んだものは金、の決まりどおり)。枠があるので、枠のない「比べる」の言葉と見分けられる。押せる高さは 44pt、読み上げは「好きな順、選択中」',
      '好きな順: 好みの段の名前を小見出しにし、段の中は 決まった順位 → 途中まで比べた順位 → まだ比べていない品 (新しい順)。5 品以上の段は上の 3 品だけ見せ、「ほかN品を見る」で開く。「比べる」は、比べられる段 (好みのある段で 2 品以上あり、まだ決まっていない品がある) の小見出しの右に小さく置く。新しい順: 段を外して全部を日付の順に並べ、2 行目に好みを添える',
      '手で並べ替えるとき (compare.md「手で並べ替える」) は、好きな順で iOS の編集の形にする。右の端の順位が、つまみに替わる',
      '「このページのしるし」は並びの上に置く。品が増えても、長い並びの下に沈まない',
      'Duo の広い画面では、行の幅に上限を付ける。右の端の順位が、名前から離れすぎないように',
    ],
    refs: [
      'Apple の写真 (iOS 18。同じ写真を、下の切り替えで年・月・すべてに替える。並べ方は撮影日と追加日から選べる)',
      'Letterboxd (観た映画を、自分の評価の順と観た日の順で並べ替える。選んだ並べ方を覚えないことに、App Store のレビューで不満の声がある)',
      'Untappd (飲んだビールの一覧を、自分の評価や日付で並べ替える。help.untappd.com「View/Sort Unique Beers」)',
      'Goodreads の My Books (読んだ本の棚を、自分の評価や読んだ日で並べ替える)',
    ],
    css: `
      .k-pick-b .pb-sh { margin-bottom: 20px; }
      /* the order switch: two halves, the chosen one filled with ink; 44pt to press (the face is smaller) */
      .k-pick-b .pb-seg { display: flex; gap: 8px; margin: -5px 0 -5px auto; }
      .k-pick-b .pb-seg button { padding: 5px 0; }
      .k-pick-b .pb-seg span { display: flex; align-items: center; height: calc(34px * min(var(--t), 1.2)); padding: 0 14px; border: 1px solid var(--rule); border-radius: 999px; font-size: calc(13px * var(--t)); color: var(--sub); white-space: nowrap; }
      .k-pick-b .pb-seg button[aria-pressed="true"] span { border-color: var(--gold); color: var(--gold); font-weight: 600; }
      /* tiers (好きな順) */
      .k-pick-b .pb-tier + .pb-tier { margin-top: 24px; }
      .k-pick-b .pb-th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
      .k-pick-b .pb-th .h { display: flex; align-items: baseline; gap: 8px; }
      .k-pick-b .pb-th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-pick-b .pb-th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-pick-b .pb-th .sp { flex: 1; }
      .k-pick-b .pb-cmp { color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; padding: 13px 0 13px 16px; margin: -13px 0; }
      .k-pick-b .pb-fold { display: block; margin: -3px 0 -11px auto; padding: 13px 0 13px 16px; color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; }
      /* one item's row, the same in both orders */
      .k-pick-b .pb-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
      .k-pick-b .pb-row > img, .k-pick-b .pb-row > .namecard { width: 56px; height: 56px; flex: none; }
      .k-pick-b .pb-row .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
      .k-pick-b .pb-row .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.45; }
      .k-pick-b .pb-row .x { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(12px * var(--t)); color: var(--sub); margin-left: .4em; white-space: nowrap; }
      .k-pick-b .pb-row .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
      .k-pick-b .pb-row .s .nw { white-space: nowrap; }
      .k-pick-b .pb-row .rk { flex: none; margin-left: 4px; }
    `,
    setup(k, api) {
      // The page has one list of items now; すべての記録 is this list in the other order.
      api.records()?.remove()
    },
    render(k, api) {
      let order = remembered
      const unfolded = new Set()
      const sec = api.el('<section class="section pb"></section>')
      const tierOf = new Map(k.tiers.flatMap((t) => t.entries.map((x) => [x.id, t])))
      const total = k.tiers.reduce((n, t) => n + t.entries.length, 0)

      /**
       * One item's row: photo, name with place and date (and the 好み in 新しい順), the rank at the right end.
       * @param {object} x - Entry.
       * @param {boolean} byTime - 新しい順 (adds the 好み to the second line).
       * @returns {HTMLElement} The row.
       */
      function row(x, byTime) {
        const t = tierOf.get(x.id)
        const feeling = t.feeling ? t.label : '好みがまだ'
        const times = x.times > 1 ? `${x.times}回` : ''
        const said = byTime
          ? [x.name, times, x.place, x.date, feeling, rankWords(x.rank)]
          : [rankWords(x.rank), x.name, times, x.place, x.date]
        // Keep the date (and the 好み) together; a long place breaks after its separator, never before it
        const tail = `${x.place}\u00a0· <span class="nw">${x.date}${byTime ? ` · ${feeling}` : ''}</span>`
        const mark = api.rank(x.rank, 30).replace('<span class="rk', '<span aria-hidden="true" class="rk')
        return api.el(`<button type="button" class="pb-row" data-open="${x.id}" aria-label="${said.filter(Boolean).join('、')}">${api.thumb(x, 56)}<span class="t" aria-hidden="true"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${tail}</span></span>${mark}</button>`)
      }

      /**
       * A small gold link that opens 比べる for one tier.
       * @param {object} t - Tier.
       * @returns {HTMLElement} The button.
       */
      function compareLink(t) {
        const b = api.el(`<button type="button" class="pb-cmp" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
        b.dataset.handled = '1'
        b.addEventListener('click', () => api.toast(`比べるを開く (${t.label}の品どうしで、まだ決まっていない品から)`))
        return b
      }

      /**
       * One 好み tier: its subheading (a heading for a screen reader), its rows, and the fold.
       * @param {object} t - Tier.
       * @returns {HTMLElement} The tier.
       */
      function tier(t) {
        const box = api.el(`<div class="pb-tier"><div class="pb-th"><span class="h" role="heading" aria-level="4" aria-label="${t.label}、${t.entries.length}品"><b>${t.label}</b><span class="c">${t.entries.length}品</span></span><span class="sp"></span></div></div>`)
        if (comparable(t)) box.querySelector('.pb-th').append(compareLink(t))
        const folds = t.entries.length >= long
        const open = !folds || unfolded.has(t.label)
        for (const x of open ? t.entries : t.entries.slice(0, shown)) box.append(row(x, false))
        if (folds) {
          const more = api.el(`<button type="button" class="pb-fold">${open ? '閉じる' : `ほか${t.entries.length - shown}品を見る`}</button>`)
          more.dataset.handled = '1'
          more.addEventListener('click', () => {
            if (open) unfolded.delete(t.label)
            else unfolded.add(t.label)
            draw()
          })
          box.append(more)
        }
        return box
      }

      /** Draws the heading (its title follows the order) and the list in the chosen order. */
      function draw() {
        sec.replaceChildren()
        const byTime = order === 'new'
        const head = api.el(`<div class="sh pb-sh"><h3>${byTime ? 'すべての記録' : '自分の順位'}</h3><span class="note">${total}品</span><span class="sp"></span>
          <span class="pb-seg" role="group" aria-label="並べ方"><button type="button" data-o="taste" aria-pressed="${!byTime}"><span>好きな順</span></button><button type="button" data-o="new" aria-pressed="${byTime}"><span>新しい順</span></button></span></div>`)
        for (const b of head.querySelectorAll('.pb-seg button')) {
          b.addEventListener('click', () => {
            if (order === b.dataset.o) return
            order = b.dataset.o
            remembered = order
            draw()
          })
        }
        sec.append(head)
        if (byTime) {
          for (const x of k.records) sec.append(row(x, true))
          return
        }
        for (const t of k.tiers) sec.append(tier(t))
      }

      draw()
      return sec
    },
  })
})()
