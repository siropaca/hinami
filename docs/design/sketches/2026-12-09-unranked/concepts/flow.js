// flow: two concepts seen as 操作と流れ — the mark of an item with no rank is the way in to its rank.
// flow-1 「?位」: the rank moves to the right end of the line. An item with no rank shows ?位 there, and under it how far
//   it is from a rank (1問, あと1問, 相手待ち, 好み待ち). That spot is its own button: it compares that one item.
// flow-2 「順不同」: a number says the order is decided. The items whose order is not decided are gathered in the same
//   column by one thin bracket marked 順不同 (the Japanese note for a list in no particular order); the bracket compares them.
// Both share a small model (binary insertion as compare.md 「順位の決め方」) and a 比べる screen inside the phone, so a tap
// really places the item and the same spot turns into its rank.
;(() => {
  /** The four 好み, in the app's order. */
  const FEELINGS = [
    ['love', '大好き'],
    ['like', '好き'],
    ['ok', 'ふつう'],
    ['bad', '合わなかった'],
  ]
  /** Tier order on the page (好みがまだ last). */
  const TIER_ORDER = ['love', 'like', 'ok', 'bad', undefined]

  /**
   * Sort key of a short date.
   * @param {string} s - "m/d".
   * @returns {number} m * 100 + d.
   */
  function dateKey(s) {
    const [m, d] = s.split('/').map(Number)
    return m * 100 + d
  }

  /**
   * Long date for the screen reader.
   * @param {string} s - "m/d".
   * @returns {string} "m月d日".
   */
  function longDate(s) {
    const [m, d] = s.split('/')
    return `${m}月${d}日`
  }

  /**
   * A working copy of a kind's ranking for one phone: per tier, the decided items in order, the items compared part
   * way (with the nearest item known to be liked more and less), and the items not compared (newest first).
   * @param {object} k - Kind.
   * @returns {{kind: object, items: Map<string, object>, tiers: object[]}} Model.
   */
  function makeModel(k) {
    const items = new Map()
    const tiers = k.tiers.map((t) => {
      const tier = { feeling: t.feeling, label: t.label, order: [], part: new Map(), loose: [], cannot: new Set() }
      tier.order = t.entries
        .filter((x) => x.rank.state === 'decided')
        .sort((a, b) => a.rank.value - b.rank.value)
        .map((x) => x.id)
      for (const x of t.entries) {
        items.set(x.id, { ...x })
        if (x.rank.state === 'tentative') tier.part.set(x.id, { better: tier.order[x.rank.value - 2] ?? null, worse: null })
        else if (x.rank.state === 'none') tier.loose.push(x.id)
      }
      return tier
    })
    return { kind: k, items, tiers }
  }

  /**
   * Number of items in a tier.
   * @param {object} t - Tier.
   * @returns {number} Count.
   */
  function size(t) {
    return t.order.length + t.part.size + t.loose.length
  }

  /**
   * Where an item not decided can still go: insertion places lo..hi in the tier's order.
   * @param {object} t - Tier.
   * @param {string} id - Item.
   * @returns {[number, number]} [lo, hi].
   */
  function range(t, id) {
    const p = t.part.get(id)
    const lo = p?.better ? t.order.indexOf(p.better) + 1 : 0
    const hi = p?.worse ? t.order.indexOf(p.worse) : t.order.length
    return [lo, hi]
  }

  /**
   * Why an item has the mark it has: decided, part (compared part way), loose (not compared, has others),
   * alone (no other item with this 好み), nofeeling (no 好み yet).
   * @param {object} t - Tier.
   * @param {string} id - Item.
   * @returns {string} State.
   */
  function stateOf(t, id) {
    if (t.order.includes(id)) return 'decided'
    if (!t.feeling) return 'nofeeling'
    if (t.part.has(id)) return 'part'
    if (size(t) < 2) return 'alone'
    return 'loose'
  }

  /**
   * The rank to print: decided (its place), tentative (the highest place it can still take), or none.
   * @param {object} t - Tier.
   * @param {string} id - Item.
   * @returns {{state: string, value?: number}} Rank.
   */
  function rankOf(t, id) {
    const i = t.order.indexOf(id)
    if (i >= 0) return { state: 'decided', value: i + 1 }
    if (t.part.has(id)) return { state: 'tentative', value: range(t, id)[0] + 1 }
    return { state: 'none' }
  }

  /**
   * Questions left before an item is placed. Binary insertion halves the places each time; in a tier where nothing
   * is decided yet, the first question places two items at once.
   * @param {object} t - Tier.
   * @param {string} id - Item.
   * @returns {number} Questions.
   */
  function questions(t, id) {
    if (t.order.length === 0) return 1
    const [lo, hi] = range(t, id)
    return Math.ceil(Math.log2(hi - lo + 1))
  }

  /**
   * Item ids of a tier in page order: decided and part way by rank (decided first on a tie), then the rest newest first.
   * @param {object} t - Tier.
   * @returns {string[]} Ids.
   */
  function rowsOf(t) {
    const ranked = [
      ...t.order.map((id, i) => ({ id, v: i + 1, d: 0 })),
      ...[...t.part.keys()].map((id) => ({ id, v: range(t, id)[0] + 1, d: 1 })),
    ].sort((a, b) => a.v - b.v || a.d - b.d)
    return [...ranked.map((r) => r.id), ...t.loose]
  }

  /**
   * Key of a pair that was marked 比べられない.
   * @param {string} a - Item.
   * @param {string} b - Item.
   * @returns {string} Key.
   */
  function pairKey(a, b) {
    return [a, b].sort().join('|')
  }

  /**
   * The next question for an item: the item in the middle of where it can still go (or the nearest one not marked
   * 比べられない). In a tier with nothing decided, another item of the tier.
   * @param {object} t - Tier.
   * @param {string} id - Item.
   * @returns {{opponent: string, pair?: boolean} | null} Question, or null when no one is left to ask about.
   */
  function nextQuestion(t, id) {
    if (t.order.length === 0) {
      const other = [...t.part.keys(), ...t.loose].find((x) => x !== id && !t.cannot.has(pairKey(id, x)))
      return other ? { opponent: other, pair: true } : null
    }
    const [lo, hi] = range(t, id)
    const mid = Math.floor((lo + hi) / 2)
    for (let d = 0; d <= hi - lo; d++) {
      for (const j of d ? [mid + d, mid - d] : [mid]) {
        if (j >= lo && j < hi && !t.cannot.has(pairKey(id, t.order[j]))) return { opponent: t.order[j] }
      }
    }
    return null
  }

  /**
   * Records one answer. Returns the items placed by it (none while the item is still between two places).
   * @param {object} t - Tier.
   * @param {string} id - The item being placed.
   * @param {{opponent: string, pair?: boolean}} q - The question.
   * @param {boolean} won - True when the item was liked more than the opponent.
   * @returns {string[]} Ids placed.
   */
  function answer(t, id, q, won) {
    if (q.pair) {
      t.loose = t.loose.filter((x) => x !== id && x !== q.opponent)
      t.part.delete(id)
      t.part.delete(q.opponent)
      t.order = won ? [id, q.opponent] : [q.opponent, id]
      return [id, q.opponent]
    }
    const p = t.part.get(id) ?? { better: null, worse: null }
    if (won) p.worse = q.opponent
    else p.better = q.opponent
    t.loose = t.loose.filter((x) => x !== id)
    t.part.set(id, p)
    const [lo, hi] = range(t, id)
    if (lo < hi) return []
    t.part.delete(id)
    t.order.splice(lo, 0, id)
    return [id]
  }

  /**
   * Gives an item of the 好みがまだ tier a 好み: it leaves that tier and joins the tier of that 好み, not compared.
   * @param {object} m - Model.
   * @param {string} id - Item.
   * @param {string} feeling - love / like / ok / bad.
   * @returns {object} The tier it joined.
   */
  function setFeeling(m, id, feeling) {
    const from = m.tiers.find((t) => !t.feeling && t.loose.includes(id))
    from.loose = from.loose.filter((x) => x !== id)
    let to = m.tiers.find((t) => t.feeling === feeling)
    if (!to) {
      const label = FEELINGS.find(([f]) => f === feeling)[1]
      to = { feeling, label, order: [], part: new Map(), loose: [], cannot: new Set() }
      const at = m.tiers.findIndex((t) => TIER_ORDER.indexOf(t.feeling) > TIER_ORDER.indexOf(feeling))
      m.tiers.splice(at < 0 ? m.tiers.length : at, 0, to)
    }
    to.loose.push(id)
    to.loose.sort((a, b) => dateKey(m.items.get(b).date) - dateKey(m.items.get(a).date))
    if (size(from) === 0) m.tiers.splice(m.tiers.indexOf(from), 1)
    return to
  }

  /**
   * Everything 見出しの「比べる」 goes through: in each tier that can be compared, the items compared part way
   * (continue them first), then the items not compared, newest first.
   * @param {object} m - Model.
   * @returns {{tier: object, id: string}[]} Queue.
   */
  function everything(m) {
    return m.tiers
      .filter((t) => t.feeling && size(t) >= 2)
      .flatMap((t) => [...t.part.keys(), ...t.loose].map((id) => ({ tier: t, id })))
  }

  /**
   * Line under the name: place, date, times eaten.
   * @param {object} x - Item.
   * @returns {string} Text.
   */
  function meta(x) {
    return `${x.place} · ${x.date}${x.times > 1 ? ` · ${x.times}回` : ''}`
  }

  /**
   * What the screen reader says of the rank of an item, with the reason when it has none.
   * @param {object} t - Tier.
   * @param {string} id - Item.
   * @param {string} [loose] - Words for an item not compared (each concept names that state its own way).
   * @returns {string} Words.
   */
  function rankWords(t, id, loose = '順位はまだありません。同じ好みの品と、まだ比べていません') {
    const r = rankOf(t, id)
    switch (stateOf(t, id)) {
      case 'decided':
        return `${r.value}位`
      case 'part':
        return `${r.value}位、途中まで比べた`
      case 'alone':
        return `順位はまだありません。${t.label}の品はこの1品だけなので、比べる相手を待っています`
      case 'nofeeling':
        return '好みを付けたあと、同じ好みの品と比べると順位が付きます'
      default:
        return loose
    }
  }

  /**
   * The row's own label for the screen reader: 好み, name, place, date, times, rank.
   * @param {object} t - Tier.
   * @param {object} x - Item.
   * @param {string} rank - Rank words.
   * @returns {string} Label.
   */
  function rowWords(t, x, rank) {
    return [t.label, x.name, x.place, longDate(x.date), x.times > 1 ? `${x.times}回` : '', rank].filter(Boolean).join('、')
  }

  /**
   * The 4 好み as the app's 好みの印, set out across the line; picking one moves the item.
   * @param {object} api - Sketch api.
   * @param {(feeling: string, label: string) => void} onPick - Called with the 好み picked.
   * @returns {HTMLElement} Panel.
   */
  function feelingPanel(api, onPick) {
    const p = api.el(
      '<div class="fl-kp" role="group" aria-label="好みを付ける"><p>好みを付けると、その好みの段に入り、同じ好みの品と比べられるようになります。</p><div class="inks"></div></div>',
    )
    for (const [f, label] of FEELINGS) {
      const b = api.el(`<button type="button" class="ink">${label}</button>`)
      b.addEventListener('click', () => onPick(f, label))
      p.querySelector('.inks').append(b)
    }
    return p
  }

  /**
   * What to say after an item got a 好み.
   * @param {object} m - Model.
   * @param {object} to - The tier it joined.
   * @param {string} id - Item.
   * @returns {string} Message.
   */
  function joinedWords(m, to, id) {
    const others = [...to.order, ...to.part.keys(), ...to.loose].filter((x) => x !== id)
    if (!others.length) return `「${to.label}」に入れました。${to.label}の品が増えると、比べられます`
    if (others.length === 1) return `「${to.label}」に入れました。${m.items.get(others[0]).name}と比べられるようになりました`
    return `「${to.label}」に入れました。${to.label}の品と、${questions(to, id)}問で比べられます`
  }

  /**
   * Opens 比べる inside the phone and asks about the items one question at a time, as the app's screen does
   * (the kind and the 好み on top, the question, two prints, 比べられない; × stops and keeps the answers).
   * @param {object} api - Sketch api.
   * @param {object} m - Model.
   * @param {{tier: object, id: string}[]} list - Items to place, in order.
   * @param {(placed: string[]) => void} redraw - Redraws the ranking; the placed items settle in.
   */
  function openCompare(api, m, list, redraw) {
    const ov = api.el('<div class="fl-ov" role="dialog" aria-modal="true" aria-label="比べる"></div>')
    api.phone.append(ov)
    const placed = []
    let i = 0
    let said = ''
    let skipped = false
    const close = (msg) => {
      ov.remove()
      redraw(placed)
      if (msg) api.toast(msg)
    }
    const step = () => {
      while (i < list.length) {
        const { tier, id } = list[i]
        const st = stateOf(tier, id)
        if ((st === 'loose' || st === 'part') && nextQuestion(tier, id)) break
        if (st === 'loose' || st === 'part') skipped = true
        i++
      }
      if (i >= list.length) {
        close(said || (skipped ? 'ほかに比べる相手がいないので、まだ比べていないまま残ります' : 'いま比べられる品はありません'))
        return
      }
      const { tier, id } = list[i]
      const q = nextQuestion(tier, id)
      const me = m.items.get(id)
      const you = m.items.get(q.opponent)
      const left = questions(tier, id)
      ov.replaceChildren(
        api.el(`<button type="button" class="circle glass fl-x" aria-label="やめる">${api.icons.close}</button>`),
        api.el(`<p class="cap">${m.kind.name} · 「${tier.label}」の品どうし</p>`),
        api.el('<h4>どちらが好きですか？</h4>'),
        api.el(`<p class="why">${me.name}の順位を決めます · ${tier.part.has(id) ? 'あと' : ''}${left}問</p>`),
        api.el('<div class="pair"></div>'),
        api.el('<div class="foot"><button type="button" class="link">比べられない</button></div>'),
      )
      for (const [x, won] of [
        [me, true],
        [you, false],
      ]) {
        const b = api.el(
          `<button type="button" class="pick" aria-label="${x.name}、${x.place}、${longDate(x.date)}">${api.thumb(x, 168)}<span class="n">${x.name}</span><span class="s">${x.place} · ${x.date}</span></button>`,
        )
        b.addEventListener('click', () => {
          ov.querySelectorAll('.pick').forEach((p) => {
            p.disabled = true
          })
          b.classList.add('chosen')
          setTimeout(() => {
            const got = answer(tier, id, q, won)
            if (got.length) {
              placed.push(...got)
              said =
                got.length === 2
                  ? `${m.items.get(tier.order[0]).name}が1位、${m.items.get(tier.order[1]).name}が2位になりました`
                  : `${me.name}は「${tier.label}」の${rankOf(tier, id).value}位になりました`
              i++
            }
            step()
          }, 260)
        })
        ov.querySelector('.pair').append(b)
      }
      ov.querySelector('.foot button').addEventListener('click', () => {
        tier.cannot.add(pairKey(id, q.opponent))
        api.toast('この組み合わせは、もう聞きません')
        step()
      })
      ov.querySelector('.fl-x').addEventListener('click', () => {
        const r = rankOf(tier, id)
        close(
          r.state === 'tentative'
            ? `${me.name}は、いまの答えで入りうるいちばん上の${r.value}位にしました。続きは、あと${questions(tier, id)}問です`
            : said || 'やめました。答えたところまでは残ります',
        )
      })
      ov.querySelector('.pick').focus?.()
    }
    step()
  }

  /** CSS both concepts share (the 比べる screen, the 好み panel, the settling rank), scoped to a key. */
  const shared = (k) => `
    .k-${k} .fl-tier + .fl-tier { margin-top: calc(18px * var(--t)); }
    .k-${k} .th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
    .k-${k} .th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
    .k-${k} .th span { font-size: calc(12px * var(--t)); color: var(--sub); }
    .k-${k} .main { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; min-width: 0; }
    .k-${k} .main img, .k-${k} .main .namecard { flex: none; }
    .k-${k} .main .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .k-${k} .main .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.45; }
    .k-${k} .main .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
    /* the 好み panel: the 4 好みの印, each keeping its word's width, the rest of the line shared out */
    .k-${k} .fl-kp { padding: 2px 0 14px; }
    .k-${k} .fl-kp p { font-size: calc(12px * var(--t)); line-height: 1.6; color: var(--sub); margin-bottom: 10px; }
    .k-${k} .fl-kp .inks { display: flex; flex-wrap: wrap; gap: 8px; }
    .k-${k} .fl-kp .ink { flex: 1 1 auto; position: relative; text-align: center; padding: calc(8px * var(--t)) 10px; border: 2px solid var(--ink); border-radius: 2px;
      font-family: "Hiragino Mincho ProN", serif; font-size: calc(13px * var(--t)); line-height: 1.3; white-space: nowrap; min-height: 44px; }
    .k-${k} .fl-kp .ink::after { content: ""; position: absolute; inset: 2px; border: .75px solid var(--ink); pointer-events: none; }
    .k-${k} .fl-kp .ink:active { background: var(--ink); color: var(--bg); }
    /* the rank pressed in, as the app's gold foil: falls a little, faster as it goes, then sits */
    @keyframes fl-press { 0% { transform: translateY(-5px) scale(1.22); opacity: 0; } 65% { opacity: 1; } 100% { transform: none; opacity: 1; } }
    .k-${k} .fl-new .rk { animation: fl-press .44s cubic-bezier(.55, 0, 1, .45) both; }
    /* 比べる inside the phone (under the status bar, over everything else) */
    @keyframes fl-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
    .k-${k} .fl-ov { position: absolute; inset: 0; z-index: 38; background: var(--bg); padding: 64px 20px 40px; display: flex; flex-direction: column; animation: fl-in .24s ease-out; overflow-y: auto; }
    .k-${k} .fl-ov .fl-x { position: absolute; top: 58px; right: 16px; }
    .k-${k} .fl-ov .cap { margin: 10px 56px 0 0; font-size: calc(12px * var(--t)); color: var(--sub); }
    .k-${k} .fl-ov h4 { margin-top: 6px; font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(22px * var(--t)); line-height: 1.45; }
    .k-${k} .fl-ov .why { margin-top: 4px; font-size: calc(13px * var(--t)); line-height: 1.6; color: var(--sub); }
    .k-${k} .fl-ov .pair { display: flex; gap: 14px; margin-top: 28px; }
    .k-${k} .fl-ov .pick { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; transition: opacity .24s; }
    .k-${k} .fl-ov .pick img, .k-${k} .fl-ov .pick .namecard { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; margin-bottom: 8px; }
    .k-${k} .fl-ov .pick .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.45; }
    .k-${k} .fl-ov .pick .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
    .k-${k} .fl-ov .pick.chosen img, .k-${k} .fl-ov .pick.chosen .namecard { outline: 2px solid var(--gold); outline-offset: 3px; }
    .k-${k} .fl-ov .pick:disabled:not(.chosen) { opacity: .3; }
    .k-${k} .fl-ov .foot { display: flex; justify-content: flex-end; margin-top: 22px; }
    .k-${k} .fl-ov .foot .link { padding: 12px 0 12px 16px; }
  `

  /**
   * Sets up the section and its heading's 比べる (everything, tier by tier).
   * @param {object} api - Sketch api.
   * @param {object} m - Model.
   * @param {() => (placed: string[]) => void} redrawer - Gives the redraw function.
   * @returns {{sec: HTMLElement, box: HTMLElement}} Section and the box the tiers go in.
   */
  function section(api, m, redrawer) {
    const sec = api.el(`<section class="section">${api.heading('自分の順位', { action: '比べる' })}<div class="fl-tiers"></div></section>`)
    const act = sec.querySelector('.sh .act')
    act.dataset.handled = '1'
    act.setAttribute('aria-label', '比べる。途中の品の続きと、まだ比べていない品を、段ごとに聞きます')
    act.addEventListener('click', () => openCompare(api, m, everything(m), redrawer()))
    return { sec, box: sec.querySelector('.fl-tiers') }
  }

  // ---------------------------------------------------------------- flow-1 「?位」

  /**
   * The mark in flow-1's rank spot: the rank as the app prints it, or ?位 (pale) when there is none yet.
   * @param {{state: string, value?: number}} r - Rank.
   * @param {object} api - Sketch api.
   * @returns {string} Markup.
   */
  function mark1(r, api) {
    if (r.state !== 'none') return api.rank(r, 30)
    return '<span class="rk q" aria-hidden="true" style="font-size:calc(30px * min(var(--t), 1.2))"><span class="num">?</span><span class="u">位</span></span>'
  }

  Sketch.add({
    key: 'flow-1',
    name: '?位: 順位の所から、その品を比べる',
    lens: '操作と流れ',
    idea:
      'まだ順位のない品は、順位の所に「?位」を出し、その下に順位までの道のり (1問、あと1問、相手待ち、好み待ち) を小さく添えます。順位を行の右の端に移し、この欄をその品だけの比べるの入口にするので、なぜまだないかと、どうすれば付くかが、順位が入る同じ所で分かります。',
    points: [
      '順位は行の右の端に置きます。決まった品は金の「1位」、途中まで比べた品は墨の薄い「2位」、まだの品は墨の薄い「?位」。どの品も同じ所に同じ大きさの印が立ち、比べると「?」が数字に替わって金で押されます。順位があってもなくても、行の組みは変わりません',
      'まだ比べていない: 「?位」の下に、決まるまでの問いの数。二分で挿し込むので、同じ好みで決まった品が 2 品なら 2 問、7 品なら 3 問。何も決まっていない段 (カクテル、コーヒーの好き) は、2 品を比べる 1 問で 2 品とも決まるので「1問」',
      '途中まで比べた: 入りうるいちばん上の順位を薄く出し、下に「あと1問」。押すと、止めた所から続きを聞きます',
      '同じ好みの品がほかにない: 「?位」の下に「相手待ち」。押すと、なぜ比べられないかを知らせます。好みがまだの品に同じ好みを付けると、相手が来て「1問」に替わります (ラーメンの好みがまだの品に「ふつう」を付けて試せます)',
      '好みがまだ: 「?位」の下に「好み待ち」。押すと行の下に好みの印が 4 つ開き、付けるとその好みの段へ移ります',
      '押せる所は 2 つに分けます。行の写真と名前は詳細、右の端の欄 (幅 60pt、行の高さいっぱい) はその品の比べる。決まった順位の欄は入口にせず、押すと行と同じく詳細を開きます',
      '見出しの「比べる」はまとめて (途中の品の続き → まだの品を新しい順に、段ごとに)、「?位」はその品だけ。今日食べた 1 品だけを決めたいとき、段の全部を回らずに済みます。比べるの画面の上には「ギムレットの順位を決めます · 1問」と出します',
      '比べない人に催促に見せないため、「?位」と道のりは墨の薄い色で描き、金を使いません。まだの品の数 (「まだ 6 品」) も出しません',
      '文字を大きくすると、順位と「?」は 1.2 倍で止め、欄を広げ、名前は句の切れ目で折り返します',
      '読み上げ: 行は「好き、ギムレット、バー 月、11月25日、順位はまだありません。同じ好みの品と、まだ比べていません」。右の欄は「ギムレットを比べる。1問で順位が決まります」のボタン',
    ],
    refs: [
      'IMDb のアプリ: 作品のページで、まだ評価していないときは線だけの星と「Rate」を、自分の評価が入る所に出す。押すとその場で付けられ、同じ所が自分の点に替わる',
      'Goodreads の My Books: 自分の評価の列に、まだの本は空の星が並び、押した星がそのまま評価になる',
      'Beli: 2 品から好きなほうを選ぶのを繰り返し、二分で自分の順位に挿し込む',
      'Medium の「3 min read」: 読む前に重さを目安として見せる。催促でなく、始めるかどうかを決める材料にする',
    ],
    css: `${shared('flow-1')}
      .k-flow-1 .fr { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: stretch; }
      .k-flow-1 .fr .fl-kp { grid-column: 1 / -1; }
      /* the rank spot: right end, the mark on the photo's middle, the way to a rank hung under it */
      .k-flow-1 .fl-slot { position: relative; width: calc(60px * var(--t)); min-height: 44px; display: flex; align-items: center; justify-content: flex-end; }
      .k-flow-1 button.fl-slot { cursor: pointer; }
      .k-flow-1 .fl-slot .rk { line-height: 1; }
      .k-flow-1 .rk.q { color: var(--sub); }
      .k-flow-1 .rk.q .num { opacity: .85; }
      .k-flow-1 .fl-slot .go { position: absolute; right: 0; top: calc(50% + 17px * min(var(--t), 1.2)); font-size: calc(11px * var(--t)); line-height: 1.25; color: var(--sub); white-space: nowrap; }
      .k-flow-1 .fr.open .fl-slot .go { color: var(--ink); }
    `,
    render(k, api) {
      const m = makeModel(k)
      let panelFor = null
      let draw = () => {}
      const { sec, box } = section(api, m, () => draw)
      draw = (settled = []) => {
        box.replaceChildren()
        for (const t of m.tiers) {
          const tier = api.el(
            `<div class="fl-tier"><div class="th" role="heading" aria-level="4" aria-label="${t.label}、${size(t)}品"><b aria-hidden="true">${t.label}</b><span aria-hidden="true">${size(t)}品</span></div></div>`,
          )
          for (const id of rowsOf(t)) tier.append(row(t, id, settled.includes(id)))
          box.append(tier)
        }
      }
      const row = (t, id, settled) => {
        const x = m.items.get(id)
        const st = stateOf(t, id)
        const r = api.el(
          `<div class="fr${settled ? ' fl-new' : ''}${panelFor === id ? ' open' : ''}"><button type="button" class="main" data-open="${id}" aria-label="${rowWords(t, x, rankWords(t, id))}">${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${x.name}</span><span class="s">${meta(x)}</span></span></button></div>`,
        )
        const mk = mark1(rankOf(t, id), api)
        if (st === 'decided') {
          r.append(api.el(`<span class="fl-slot" data-open="${id}" aria-hidden="true">${mk}</span>`))
          return r
        }
        const q = st === 'loose' || st === 'part' ? questions(t, id) : 0
        const go = { part: `あと${q}問`, loose: `${q}問`, alone: '相手待ち', nofeeling: '好み待ち' }[st]
        const said = {
          part: `${x.name}の続きを比べる。あと${q}問で順位が決まります`,
          loose: `${x.name}を比べる。${q}問で順位が決まります`,
          alone: `${x.name}は、まだ比べられません。理由を聞く`,
          nofeeling: `${x.name}に好みを付ける`,
        }[st]
        const b = api.el(`<button type="button" class="fl-slot" aria-label="${said}" ${st === 'nofeeling' ? `aria-expanded="${panelFor === id}"` : ''}>${mk}<span class="go" aria-hidden="true">${go}</span></button>`)
        b.dataset.handled = '1'
        b.addEventListener('click', () => {
          if (st === 'loose' || st === 'part') openCompare(api, m, [{ tier: t, id }], draw)
          else if (st === 'alone') api.toast(`「${t.label}」の${m.kind.name}は、この1品だけです。${t.label}の品が増えると、比べられます`)
          else {
            panelFor = panelFor === id ? null : id
            draw()
          }
        })
        r.append(b)
        if (panelFor === id) {
          r.append(
            feelingPanel(api, (f) => {
              panelFor = null
              const to = setFeeling(m, id, f)
              draw([id])
              api.toast(joinedWords(m, to, id))
            }),
          )
        }
        return r
      }
      draw()
      return sec
    },
  })

  // ---------------------------------------------------------------- flow-2 「順不同」

  Sketch.add({
    key: 'flow-2',
    name: '順不同: 並べていない品は、並べていないと書く',
    lens: '操作と流れ (順位が何を表すかから)',
    idea:
      '順位の数字は「この並びは自分で決めた」ことを表す、と考え直します。まだ並べていない品は順位が欠けた品ではなく、名簿の「順不同」と同じ、順番に意味のない並びです。順位の列で、その品たちを細い括弧でまとめて縦に「順不同」と書き、括弧そのものを、その品たちを比べる入口にします。',
    points: [
      '順位の列は行の右の端 (親指の側)。決まった品は金の「1位」、途中まで比べた品は墨の薄い「2位」を行ごとに置き、まだ並べていない品は 1 本の括弧でまとめます。順位が 1 つもない段も、全部が決まった段も、同じ列の同じ組みです',
      'まだ比べていない: 括弧に縦書きで「順不同」。新しい順に並んでいるだけで、順番に意味はないと伝えます。名簿の「順不同」と同じく、比べない人には、それで済んだ一覧に読めます。足りないものの印ではありません',
      '同じ好みの品がほかにない: 1 行の括弧に「相手待ち」。押すと、同じ好みの品が増えると比べられると知らせます',
      '好みがまだ: 括弧に「好み待ち」。押すと、いちばん上の品の下に好みの印が 4 つ開き、付けるとその好みの段の括弧に入ります。続けてあれば、次の品の印が開きます',
      '比べたら: 決まった品は括弧を出て、上の順位の列に入り、その行に金の順位が押されます。括弧は 1 品ずつ縮み、最後の品が決まると消えます。途中でやめた品は、括弧を出て薄い順位になります',
      '押せる所: 括弧 (列の幅、まとめた行の高さいっぱい) は、その段のまだの品を新しい順に比べる。薄い順位はその品の続き。見出しの「比べる」は、すべての段をまとめて。行は詳細。括弧は段に 1 つなので、品が増えても押せる所は増えません',
      '問いの数は一覧には出さず、比べるの画面の上に出します (「カフェラテの順位を決めます · 1問」)。一覧を静かに保つため',
      '文字を大きくすると、列を広げ、縦の文字も大きくします。括弧はまとめた行の高さに合わせて伸びます',
      '読み上げ: 括弧は「順不同。好きの4品は、まだ並べていません。比べて順位を決める」のボタン。行は「好き、カフェラテ、喫茶 ゆげ、11月29日、5回、順不同。まだ比べていません」',
    ],
    refs: [
      '「順不同」: 名簿、寄付をくれた人の一覧、出演者の一覧で、並びに意味がないことを示す日本の書き方 (「五十音順・順不同」)',
      'Letterboxd のリスト: 「Ranked list」をオンにしたリストだけに番号が付く。番号のあるなしを、作品の欠けではなく、リストの並べ方として扱う',
      'ゴルフの順位表 (PGA TOUR のアプリなど): 同じ所にいる選手は番号を空けずに「T3」と書き、まとまりとして示す',
    ],
    css: `${shared('flow-2')}
      .k-flow-2 .g { display: grid; grid-template-columns: minmax(0, 1fr) calc(46px * min(var(--t), 1.2)); column-gap: 8px; }
      .k-flow-2 .cell { grid-column: 1; min-width: 0; }
      .k-flow-2 .rkc { grid-column: 2; display: flex; align-items: center; justify-content: center; min-height: 44px; }
      .k-flow-2 .rkc .rk { line-height: 1; }
      /* the bracket: a thin ] facing the lines it gathers, the state set vertically beside it */
      .k-flow-2 .br { grid-column: 2; position: relative; display: flex; align-items: center; justify-content: center; margin: 8px 0; min-height: 44px; padding: 6px 0 6px 10px; }
      .k-flow-2 .br .ln { position: absolute; left: 2px; top: 0; bottom: 0; width: 6px; border: 1px solid var(--sub); border-left: 0; opacity: .75; }
      .k-flow-2 .br .lb { writing-mode: vertical-rl; font-family: "Hiragino Mincho ProN", serif; font-size: calc(12px * var(--t)); line-height: 1; letter-spacing: .14em; color: var(--sub); white-space: nowrap; }
      .k-flow-2 .br.open .lb { color: var(--ink); }
      /* a bracket over one line keeps to that line's height (its words capped like the rank, set closer) */
      .k-flow-2 .br.one { margin: 4px 0; padding: 0 0 0 10px; }
      .k-flow-2 .br.one .lb { font-size: calc(12px * min(var(--t), 1.2)); letter-spacing: .04em; }
    `,
    render(k, api) {
      const m = makeModel(k)
      let panelFor = null
      let draw = () => {}
      const { sec, box } = section(api, m, () => draw)
      draw = (settled = []) => {
        box.replaceChildren()
        for (const t of m.tiers) {
          const tier = api.el(
            `<div class="fl-tier"><div class="th" role="heading" aria-level="4" aria-label="${t.label}、${size(t)}品"><b aria-hidden="true">${t.label}</b><span aria-hidden="true">${size(t)}品</span></div><div class="g"></div></div>`,
          )
          const g = tier.querySelector('.g')
          const ids = rowsOf(t)
          const group = ids.filter((id) => !['decided', 'part'].includes(stateOf(t, id)))
          const kind = group.length ? stateOf(t, group[0]) : null
          const label = { loose: '順不同', alone: '相手待ち', nofeeling: '好み待ち' }[kind]
          const looseWords = '順不同。まだ比べていません'
          ids.forEach((id, n) => {
            const x = m.items.get(id)
            const st = stateOf(t, id)
            const words = st === 'loose' ? looseWords : rankWords(t, id)
            const cell = api.el(
              `<div class="cell${settled.includes(id) ? ' fl-new' : ''}" style="grid-row:${n + 1}"><button type="button" class="main" data-open="${id}" aria-label="${rowWords(t, x, words)}">${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${x.name}</span><span class="s">${meta(x)}</span></span></button></div>`,
            )
            if (panelFor === id) {
              cell.append(
                feelingPanel(api, (f) => {
                  const to = setFeeling(m, id, f)
                  const rest = m.tiers.find((tt) => !tt.feeling)
                  panelFor = rest ? rest.loose[0] : null
                  draw([id])
                  api.toast(joinedWords(m, to, id))
                }),
              )
            }
            g.append(cell)
            if (st === 'decided') {
              g.append(api.el(`<span class="rkc${settled.includes(id) ? ' fl-new' : ''}" style="grid-row:${n + 1}" data-open="${id}" aria-hidden="true">${api.rank(rankOf(t, id), 30)}</span>`))
            } else if (st === 'part') {
              const q = questions(t, id)
              const b = api.el(
                `<button type="button" class="rkc" style="grid-row:${n + 1}" aria-label="${x.name}の続きを比べる。あと${q}問で順位が決まります">${api.rank(rankOf(t, id), 30)}</button>`,
              )
              b.dataset.handled = '1'
              b.addEventListener('click', () => openCompare(api, m, [{ tier: t, id }], draw))
              g.append(b)
            }
          })
          if (group.length) {
            const start = ids.indexOf(group[0]) + 1
            const said = {
              loose: `順不同。${t.label}の${group.length}品は、まだ並べていません。比べて順位を決める`,
              alone: `相手待ち。${t.label}の品はこの1品だけなので、まだ比べられません。理由を聞く`,
              nofeeling: `好み待ち。${group.length}品に、好みを付ける`,
            }[kind]
            const open = kind === 'nofeeling' && group.includes(panelFor)
            const br = api.el(
              `<button type="button" class="br${open ? ' open' : ''}${group.length === 1 ? ' one' : ''}" style="grid-row:${start} / span ${group.length}" aria-label="${said}" ${kind === 'nofeeling' ? `aria-expanded="${open}"` : ''}><span class="ln" aria-hidden="true"></span><span class="lb" aria-hidden="true">${label}</span></button>`,
            )
            br.dataset.handled = '1'
            br.addEventListener('click', () => {
              if (kind === 'loose') openCompare(api, m, group.map((id) => ({ tier: t, id })), draw)
              else if (kind === 'alone') api.toast(`「${t.label}」の${m.kind.name}は、この1品だけです。${t.label}の品が増えると、比べられます`)
              else {
                panelFor = open ? null : group[0]
                draw()
              }
            })
            g.append(br)
          }
          box.append(tier)
        }
      }
      draw()
      return sec
    },
  })
})()
