// Two concepts from the growth lens: 自分の順位 as something that fills in as you compare.
// Shared here (not the app's code): a per-phone model of each tier's order (binary insertion, as in
// docs/ux/compare.md「順位の決め方」), a full-screen 比べる inside the phone, a FLIP slide, and the
// gold-foil press of a numeral (descends while speeding up, touches the paper, settles into gold).
;(() => {
  const md = (s) => {
    const [m, d] = s.split('/').map(Number)
    return m * 100 + d
  }

  /**
   * Builds the ranking model for one phone (copies the entries; never touches Sketch.kinds).
   * A tier keeps `order` (decided ids, best first). A tentative item keeps the insert range [lo, hi].
   * @param {object} k - Kind.
   * @returns {{tiers: object[]}} Model.
   */
  function makeModel(k) {
    const tiers = k.tiers.map((t) => {
      const items = t.entries.map((x) => ({ ...x, skip: new Set() }))
      const order = items
        .filter((x) => x.rank.state === 'decided')
        .sort((a, b) => a.rank.value - b.rank.value)
        .map((x) => x.id)
      for (const x of items) {
        if (x.rank.state === 'tentative') {
          x.lo = x.rank.value - 1
          x.hi = Math.min(order.length, x.lo + 1)
        }
      }
      return { feeling: t.feeling, label: t.label, items, order }
    })
    return { tiers }
  }

  /**
   * Where an item stands in its tier.
   * @param {object} t - Tier.
   * @param {object} x - Item.
   * @returns {'decided'|'tentative'|'none'} State.
   */
  function stateOf(t, x) {
    if (t.order.includes(x.id)) return 'decided'
    if (x.lo !== undefined) return 'tentative'
    return 'none'
  }

  /**
   * The rank to print: decided = place in the order, tentative = the highest place it can still reach.
   * @param {object} t - Tier.
   * @param {object} x - Item.
   * @returns {{state: string, value?: number}} Rank.
   */
  function rankOf(t, x) {
    const s = stateOf(t, x)
    if (s === 'decided') return { state: s, value: t.order.indexOf(x.id) + 1 }
    if (s === 'tentative') return { state: s, value: x.lo + 1 }
    return { state: s }
  }

  /**
   * The tier in reading order: numbered items (decided, each tentative right after the decided item that
   * shares its number), then items not compared, newest first.
   * @param {object} t - Tier.
   * @returns {{numbered: object[], none: object[], all: object[]}} Items.
   */
  function sorted(t) {
    const byId = (id) => t.items.find((x) => x.id === id)
    const ten = t.items.filter((x) => stateOf(t, x) === 'tentative').sort((a, b) => a.lo - b.lo || md(b.date) - md(a.date))
    const numbered = []
    for (let i = 0; i <= t.order.length; i++) {
      if (i < t.order.length) numbered.push(byId(t.order[i]))
      numbered.push(...ten.filter((x) => x.lo === i))
    }
    const none = t.items.filter((x) => stateOf(t, x) === 'none').sort((a, b) => md(b.date) - md(a.date))
    return { numbered, none, all: [...numbered, ...none] }
  }

  /**
   * The next question in a tier: carry on with an item half placed, else the newest item not compared.
   * With no order yet, the two newest items are compared (both get a place). Returns null when nothing is left.
   * @param {object} t - Tier.
   * @returns {object|null} Pair.
   */
  function nextPair(t) {
    if (!t.feeling) return null
    const s = sorted(t)
    const queue = [...s.numbered.filter((x) => stateOf(t, x) === 'tentative'), ...s.none].filter((x) => !x.stuck)
    for (const x of queue) {
      if (t.order.length === 0) {
        const y = s.none.find((z) => z.id !== x.id && !x.skip.has(z.id))
        if (y) return { x, y, seed: true }
      } else {
        const lo = x.lo ?? 0
        const hi = x.hi ?? t.order.length
        const mid = Math.floor((lo + hi) / 2)
        const tries = []
        for (let m = lo; m < hi; m++) tries.push(m)
        tries.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))
        const m = tries.find((i) => !x.skip.has(t.order[i]))
        if (m !== undefined) return { x, y: t.items.find((z) => z.id === t.order[m]), m }
      }
      x.stuck = true
    }
    return null
  }

  /**
   * Puts x into the order at p. Tentative items whose range p falls inside widen; ranges below shift down.
   * @param {object} t - Tier.
   * @param {object} x - Item.
   * @param {number} p - Insert position.
   */
  function insert(t, x, p) {
    delete x.lo
    delete x.hi
    for (const z of t.items) {
      if (z === x || z.lo === undefined) continue
      if (p < z.lo) {
        z.lo++
        z.hi++
      } else if (p <= z.hi) z.hi++
    }
    t.order.splice(p, 0, x.id)
  }

  /**
   * Applies one answer.
   * @param {object} t - Tier.
   * @param {object} pair - The pair asked.
   * @param {boolean} xWins - The item being placed was preferred.
   * @returns {string[]} Ids that got a decided place with this answer.
   */
  function answer(t, pair, xWins) {
    const { x, y } = pair
    if (pair.seed) {
      const [w, l] = xWins ? [x, y] : [y, x]
      t.order.push(w.id, l.id)
      return [w.id, l.id]
    }
    let lo = x.lo ?? 0
    let hi = x.hi ?? t.order.length
    if (xWins) hi = pair.m
    else lo = pair.m + 1
    if (lo === hi) {
      insert(t, x, lo)
      return [x.id]
    }
    x.lo = lo
    x.hi = hi
    return []
  }

  /**
   * Every item's rank, to see what an answer changed.
   * @param {object} model - Model.
   * @returns {Map<string, object>} Id to rank.
   */
  function ranksOf(model) {
    const m = new Map()
    for (const t of model.tiers) for (const x of t.items) m.set(x.id, rankOf(t, x))
    return m
  }

  /**
   * Records where every [data-id] sits, for a FLIP slide after a redraw.
   * @param {HTMLElement} root - Container.
   * @returns {Map<string, DOMRect>} Rects.
   */
  function flipCapture(root) {
    const m = new Map()
    for (const e of root.querySelectorAll('[data-id]')) m.set(e.dataset.id, e.getBoundingClientRect())
    return m
  }

  /**
   * Slides each moved [data-id] from where it was to where it is (a print laid in its new place).
   * @param {HTMLElement} root - Container.
   * @param {Map<string, DOMRect>} old - Rects before.
   */
  function flipPlay(root, old) {
    for (const e of root.querySelectorAll('[data-id]')) {
      const o = old.get(e.dataset.id)
      if (!o) continue
      const n = e.getBoundingClientRect()
      const dx = o.left - n.left
      const dy = o.top - n.top
      if (Math.abs(dx) + Math.abs(dy) < 1) continue
      e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
  }

  /**
   * Marks the numerals that changed so their press plays: none → decided presses gold foil,
   * tentative → decided settles from pale into gold, none → tentative is set down pale.
   * @param {HTMLElement} root - Container.
   * @param {Map<string, object>} before - Ranks before.
   * @param {Map<string, object>} after - Ranks after.
   * @returns {object[]} What changed ({id, from, to}).
   */
  function pressChanged(root, before, after) {
    const changed = []
    for (const [id, a] of after) {
      const b = before.get(id)
      let cls = ''
      if (a.state === 'decided' && b.state === 'none') cls = 'gx-press'
      else if (a.state === 'decided' && b.state === 'tentative') cls = 'gx-settle'
      else if (a.state === 'tentative' && b.state === 'none') cls = 'gx-pale'
      if (!cls) continue
      changed.push({ id, from: b, to: a })
      const rk = root.querySelector(`[data-id="${id}"] .rk`)
      if (rk) rk.classList.add(cls)
    }
    return changed
  }

  /**
   * Opens 比べる over the whole phone (a full-screen cover, closed at the top right) for one tier.
   * Each answer narrows the place by half; when the place is decided the cover closes and onDone runs.
   * @param {object} api - Sketch api.
   * @param {object} model - Model.
   * @param {object} t - Tier.
   * @param {(before: Map<string, object>) => void} onDone - Called after the cover is gone.
   */
  function openCompare(api, model, t, onDone) {
    const before = ranksOf(model)
    let pair = nextPair(t)
    if (!pair) return
    let answered = 0
    const box = api.el('<div class="gx-cmp" role="dialog" aria-modal="true" aria-label="比べる"></div>')
    const close = (said) => {
      box.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 260, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
      setTimeout(() => {
        box.remove()
        onDone(before, said)
      }, 260)
    }
    const side = (x, who) =>
      `<button type="button" class="gx-side" data-who="${who}" aria-label="${x.name}、${x.place}">${api.thumb(x, 166)}<span class="n">${x.name}</span><span class="s">${x.place} · ${x.date}</span></button>`
    const draw = (swap) => {
      box.innerHTML = `
        <div class="gx-top"><button type="button" class="circle glass gx-close" aria-label="比べるを閉じる">${api.icons.close}</button></div>
        <div class="gx-q"><p class="gx-sub">${t.label}の${api.kind.name}どうし</p><h3>どちらが好きですか？</h3></div>
        <div class="gx-band">${side(pair.x, 'x')}${side(pair.y, 'y')}</div>
        <div class="gx-foot"><button type="button" class="gx-skip">比べられない</button></div>`
      if (swap) box.querySelector('[data-who="y"]').animate([{ opacity: 0, transform: 'translateY(-6px) scale(1.015)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
    box.addEventListener('click', (ev) => {
      const b = ev.target.closest('button')
      if (!b) return
      if (b.classList.contains('gx-close')) {
        const r = rankOf(t, pair.x)
        close(answered && r.state === 'tentative'
          ? `やめました。途中までの答えは残り、${pair.x.name}は入りうるいちばん上の${r.value}位を薄い色で出します`
          : 'やめました')
        return
      }
      if (b.classList.contains('gx-skip')) {
        pair.x.skip.add(pair.y.id)
        const x = pair.x
        const next = nextPair(t)
        if (next && next.x === x) {
          pair = next
          api.toast('この組み合わせは、もう聞きません。別の相手に替えます')
          draw(true)
        } else close(`ほかに比べる相手がいないので、${x.name}はまだ比べていないまま残ります`)
        return
      }
      if (b.dataset.who) {
        answered++
        const x = pair.x
        const got = answer(t, pair, b.dataset.who === 'x')
        if (got.length) {
          const names = got.map((id) => {
            const z = t.items.find((i) => i.id === id)
            return `${z.name}が${t.label}の${rankOf(t, z).value}位`
          })
          close(`${names.join('、')}に決まりました (金の番号が押され、ごく軽く 1 回振動)`)
          return
        }
        pair = nextPair(t)
        if (!pair) close('比べられる品がなくなりました')
        else {
          api.toast(`${x.name}は${x.lo + 1}位から${x.hi + 1}位のどこかです。続けて答えるか、右上で閉じます`)
          draw(pair.x === x)
        }
      }
    })
    draw(false)
    api.phone.append(box)
  }

  /**
   * CSS shared by both concepts (compare cover, numeral press), scoped to one concept.
   * @param {string} key - Concept key.
   * @returns {string} CSS.
   */
  function sharedCss(key) {
    const p = `.k-${key}`
    const kf = key.replace(/[^a-z0-9]/g, '')
    return `
    ${p} .gx-cmp { position: absolute; inset: 0; z-index: 38; background: var(--bg); padding: 54px 20px 40px; display: flex; flex-direction: column;
      animation: ${kf}-up .32s cubic-bezier(.2,.8,.2,1); }
    ${p} .gx-top { height: 52px; display: flex; justify-content: flex-end; align-items: center; margin-right: -4px; }
    ${p} .gx-q { margin-top: 28px; }
    ${p} .gx-sub { font-size: calc(13px * var(--t)); color: var(--sub); }
    ${p} .gx-q h3 { margin-top: 4px; font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(22px * var(--t)); line-height: 1.45; }
    ${p} .gx-band { margin-top: 24px; padding: 20px 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    ${p} .gx-side { display: flex; flex-direction: column; min-width: 0; }
    ${p} .gx-side img, ${p} .gx-side .namecard { width: 100% !important; height: auto !important; aspect-ratio: 1 / 1; }
    ${p} .gx-side .n { margin-top: 10px; font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; }
    ${p} .gx-side .s { font-size: calc(12px * var(--t)); color: var(--sub); line-height: 1.5; }
    ${p} .gx-side:active img { transform: scale(.97); }
    ${p} .gx-foot { display: flex; justify-content: flex-end; margin-top: 4px; }
    ${p} .gx-skip { color: var(--sub); font-size: calc(13px * var(--t)); min-height: 44px; }
    @keyframes ${kf}-up { from { transform: translateY(100%); } to { transform: none; } }
    /* the gold-foil press: falls while speeding up, touches, sinks a hair into the paper, settles gold (no overshoot) */
    @keyframes ${kf}-press {
      0% { opacity: 0; transform: translateY(-9px) scale(1.18); color: var(--sub); animation-timing-function: cubic-bezier(.55,0,1,.6); }
      58% { opacity: 1; transform: translateY(0) scale(1); color: var(--sub); animation-timing-function: cubic-bezier(0,0,.3,1); }
      70% { transform: scale(.955); color: var(--gold); }
      100% { transform: scale(1); color: var(--gold); }
    }
    @keyframes ${kf}-settle {
      0% { transform: translateY(-4px) scale(1.08); color: var(--sub); animation-timing-function: cubic-bezier(.55,0,1,.6); }
      58% { transform: translateY(0) scale(1); color: var(--sub); animation-timing-function: cubic-bezier(0,0,.3,1); }
      70% { transform: scale(.955); color: var(--gold); }
      100% { transform: scale(1); color: var(--gold); }
    }
    @keyframes ${kf}-pale { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
    ${p} .rk.gx-press { animation: ${kf}-press .46s .34s both; }
    ${p} .rk.gx-settle { animation: ${kf}-settle .42s .34s both; }
    ${p} .rk.gx-pale { animation: ${kf}-pale .26s .34s both; }
    ${p} .gx-link { color: var(--gold); font-size: calc(13px * var(--t)); min-height: 32px; }
    `
  }

  /**
   * What the screen reader says for one item.
   * @param {object} t - Tier.
   * @param {object} x - Item.
   * @returns {string} Label.
   */
  function speak(t, x) {
    const r = rankOf(t, x)
    const feel = t.feeling ? t.label : '好みがまだ'
    const rank = r.state === 'decided' ? `の${r.value}位` : r.state === 'tentative' ? `の${r.value}位、比べている途中` : t.feeling ? '、まだ比べていません' : ''
    return `${x.name}${x.times > 1 ? `、${x.times}回` : ''}、${feel}${rank}、${x.place}、${x.date}`
  }

  // ---------------------------------------------------------------- growth-1

  Sketch.add({
    key: 'growth-1',
    name: '右の端に、順位が満ちていく',
    lens: '状態が育つ (インタラクション)',
    idea: '行はいつも「写真 → 名前」で始め、順位は比べた品にだけ、行の右の端に押す。段の右の端を「順番の欄」とし、比べる はいつも次の番号が入る所に置くので、比べるほど金の番号が上から満ち、比べる が下がっていく。すべての記録はこの一覧に入れて、品を 1 度だけ並べる。',
    points: [
      '行の骨は 写真 → 名前 と店・日付。番号の列を取らないので、比べる前の行も欠けて見えない。順位は行の右の端に、比べた品にだけ足す (決まりは金、途中は墨の薄い色)',
      '比べる は、次の番号が入る所に置く。何も比べていない段は見出しの右、途中の段は番号の付いた品のすぐ下の境目の右。比べるほど境目が下がり、段がすべて決まると 比べる は消える。比べられるのは同じ好みどうしなので、入口も段ごとに持つ',
      '段の中は、決まった順位 → 途中の品 (同じ数字の決まった品のすぐ後ろ) → まだ比べていない品 (新しい順)。境目の下は新しい順だと、並びで分かる',
      'すべての記録の節は外し、この一覧を種類のページのただ 1 つの一覧にする。新しい順は日々と検索で見る。6 品を超える段は、番号の付いた上 3 品と境目と 2 品を見せ、右に「ほかN品を見る」',
      '比べたら、比べるの画面が下がり、品の行が新しい位置へすべり、右の端に番号が箔押しのように押される (加速して降り、触れたら金に落ち着く。ごく軽く 1 回振動)。途中でやめた品は、薄い色の番号がそっと置かれる。動きを減らす設定ではフェードにする',
      '読み上げ: 「塩らーめん、2回、好きの1位、らーめん 凪、11/21」「冷やし中華、好き、まだ比べていません、…」。比べる は「好きの品を比べる」と読む',
    ],
    refs: [
      'Beli (比べて、すでに並んだ品の中に挿し込み、そこで初めて点が付く)',
      'ポケモン GO の図鑑 (番号の並びは初めからあり、捕まえた所から埋まる)',
      '番付表 (階級が骨で、その中の位置は取組の結果であとから決まる)',
    ],
    css: sharedCss('growth-1') + `
      .k-growth-1 .tier + .tier { margin-top: 20px; }
      .k-growth-1 .th { display: flex; align-items: center; gap: 8px; min-height: 32px; }
      .k-growth-1 .th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-growth-1 .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-growth-1 .th .sp { flex: 1; }
      .k-growth-1 .rows { list-style: none; }
      .k-growth-1 .row { display: flex; align-items: center; gap: 12px; padding: 6px 0; width: 100%; min-height: 68px; }
      .k-growth-1 .row > img, .k-growth-1 .row > .namecard { width: 56px !important; height: 56px !important; flex: none; }
      .k-growth-1 .row .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-growth-1 .row .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .k-growth-1 .row .n small { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(12px * var(--t)); color: var(--sub); margin-left: 6px; }
      .k-growth-1 .row .s { font-size: calc(12px * var(--t)); color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.5; }
      .k-growth-1 .row .rk { flex: none; justify-content: flex-end; min-width: 36px; margin-left: 4px; }
      /* the growing edge: where the next number goes. A hairline from the names' left edge, 比べる at the right end */
      .k-growth-1 .front { display: flex; align-items: center; gap: 12px; padding-left: 68px; min-height: 36px; }
      .k-growth-1 .front i { flex: 1; height: 1px; background: var(--rule); }
      .k-growth-1 .more { display: flex; justify-content: flex-end; margin-top: 2px; }
      .k-growth-1.big .row > img, .k-growth-1.big .row > .namecard { width: 64px !important; height: 64px !important; }
      .k-growth-1.big .front { padding-left: 76px; }
    `,
    render(k, api) {
      const model = makeModel(k)
      const total = model.tiers.reduce((n, t) => n + t.items.length, 0)
      const sec = api.el(`<section class="section">${api.heading('自分の順位', { note: `${total}品` })}<div class="tiers"></div></section>`)
      const box = sec.querySelector('.tiers')
      const open = new Set()
      const row = (t, x) => {
        const r = rankOf(t, x)
        return `<li><button type="button" class="row" data-open="${x.id}" data-id="${x.id}" aria-label="${speak(t, x)}">${api.thumb(x, 56)}<span class="t"><span class="n">${x.name}${x.times > 1 ? `<small>×${x.times}</small>` : ''}</span><span class="s">${x.place} · ${x.date}</span></span>${api.rank(r, 30)}</button></li>`
      }
      const cmp = (ti, t) => `<button type="button" class="gx-link" data-cmp="${ti}" aria-label="${t.label}の品を比べる">比べる</button>`
      const draw = () => {
        box.replaceChildren()
        model.tiers.forEach((t, ti) => {
          if (!t.items.length) return
          const s = sorted(t)
          const can = !!nextPair(t)
          const tier = api.el(`<div class="tier" role="group" aria-label="${t.label}、${t.items.length}品"><div class="th"><b>${t.label}</b><span class="c">${t.items.length}品</span><span class="sp"></span>${can && !s.numbered.length ? cmp(ti, t) : ''}</div><ul class="rows"></ul></div>`)
          const ul = tier.querySelector('.rows')
          const folded = t.items.length > 6 && !open.has(ti)
          const nums = folded ? s.numbered.slice(0, 3) : s.numbered
          const rest = folded ? s.none.slice(0, 2) : s.none
          ul.insertAdjacentHTML('beforeend', nums.map((x) => row(t, x)).join(''))
          if (can && s.numbered.length) ul.insertAdjacentHTML('beforeend', `<li class="front"><i></i>${cmp(ti, t)}</li>`)
          ul.insertAdjacentHTML('beforeend', rest.map((x) => row(t, x)).join(''))
          const hidden = t.items.length - nums.length - rest.length
          if (hidden > 0) tier.append(api.el(`<div class="more"><button type="button" class="gx-link" data-more="${ti}">ほか${hidden}品を見る</button></div>`))
          box.append(tier)
        })
      }
      box.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-cmp],[data-more]')
        if (!b) return
        if (b.dataset.more) {
          open.add(Number(b.dataset.more))
          draw()
          return
        }
        openCompare(api, model, model.tiers[Number(b.dataset.cmp)], (before, said) => {
          const old = flipCapture(box)
          draw()
          flipPlay(box, old)
          pressChanged(box, before, ranksOf(model))
          if (said) api.toast(said)
        })
      })
      draw()
      return sec
    },
    // すべての記録 joins the list above: every item is shown once
    setup(k, api) {
      api.records()?.remove()
    },
  })

  // ---------------------------------------------------------------- growth-2

  Sketch.add({
    key: 'growth-2',
    name: '好みの棚に、番号を差していく',
    lens: '状態が育つ (インタラクション)',
    idea: '好みの段を、写真を横に送る 1 列の棚にする。番号は写真の左に、比べた品にだけ差し込む。表の列ではなく 1 本の並びなので、番号のない品の左に空きは生まれず、比べるほど棚の左から番号の付いた品が並んでいく。品の言葉 (店、日付) はすべての記録が受け持ち、自分の順位は写真と番号の並びだけを受け持つ。',
    points: [
      '段の骨は 見出し (大好き · 好き …、品の数) と、写真の棚 1 列。2 品でも 30 品でも 1 列のまま横に送るので、段の高さは変わらず、畳む必要もない',
      '番号は写真の左に、写真の下の端にそろえて置く。並びは左から 決まった順位 → 途中 (薄い色) → まだ比べていない品 (新しい順)。何も比べていない段は、写真が並んだ棚としてそのまま整って見える (Netflix の Top 10 の列と同じ、番号が写真の手前に立つ組み)',
      '比べる は段の見出しの右。比べられる品が残る段にだけ出し、段がすべて決まると消える',
      '比べたら、後ろの写真が右へすべって間をあけ、そこに番号が箔押しのように押される (棚に札を差し込む動き。ごく軽く 1 回振動)。番号の付いた品が棚の外にあるときは、棚がそこまで送られる',
      'すべての記録は今の縦の一覧のまま、いつ・どこで を読む所として残す。自分の順位は写真と番号だけで、店と日付を出さない。同じ品が 2 か所に出るが、形と受け持つものが違う',
      '読み上げ: 段は「好き、5品」のまとまり、品は「塩らーめん、2回、好きの1位、…」。横の棚も、1 品ずつ順に読む',
    ],
    refs: [
      'Netflix の Top 10 の列 (番号を写真の手前に立てた横の棚)',
      'Netflix のホームの行 (種類ごとの行を縦に、品を横に送る)',
      'ティアリストのアプリ (段は初めからあり、品を段の中に差し込んで順を付ける)',
    ],
    css: sharedCss('growth-2') + `
      .k-growth-2 { --tile: calc(88px * min(var(--t), 1.3)); }
      .k-growth-2 .tier + .tier { margin-top: 18px; }
      .k-growth-2 .th { display: flex; align-items: center; gap: 8px; min-height: 32px; margin-bottom: 6px; }
      .k-growth-2 .th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-growth-2 .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-growth-2 .th .sp { flex: 1; }
      .k-growth-2 .shelf { position: relative; display: flex; gap: 12px; overflow-x: auto; margin: 0 -20px; padding: 0 20px 2px; scrollbar-width: none; scroll-padding: 0 20px; }
      .k-growth-2 .shelf::-webkit-scrollbar { display: none; }
      .k-growth-2 .unit { flex: none; display: flex; align-items: flex-start; gap: 6px; }
      .k-growth-2 .unit .no { height: var(--tile); display: flex; align-items: flex-end; }
      .k-growth-2 .unit .no .rk { line-height: .9; }
      .k-growth-2 .fig { width: var(--tile); display: flex; flex-direction: column; }
      .k-growth-2 .fig img, .k-growth-2 .fig .namecard { width: var(--tile) !important; height: var(--tile) !important; }
      .k-growth-2 .fig .namecard { font-size: calc(var(--tile) * .42) !important; }
      .k-growth-2 .fig .n { margin-top: 6px; font-family: "Hiragino Mincho ProN", serif; font-weight: 600; font-size: calc(13px * var(--t)); line-height: 1.45; line-break: strict; text-wrap-style: pretty;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .k-growth-2 .unit:active .fig img { transform: scale(.97); }
    `,
    render(k, api) {
      const model = makeModel(k)
      const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="tiers"></div></section>`)
      const box = sec.querySelector('.tiers')
      const unit = (t, x) => {
        const mark = api.rank(rankOf(t, x), 32)
        return `<button type="button" class="unit" role="listitem" data-open="${x.id}" data-id="${x.id}" aria-label="${speak(t, x)}">${mark ? `<span class="no">${mark}</span>` : ''}<span class="fig">${api.thumb(x, 88)}<span class="n">${x.name}</span></span></button>`
      }
      const keepScroll = () => new Map([...box.querySelectorAll('.shelf')].map((s) => [s.dataset.tier, s.scrollLeft]))
      const draw = (scroll) => {
        box.replaceChildren()
        model.tiers.forEach((t, ti) => {
          if (!t.items.length) return
          const can = !!nextPair(t)
          const tier = api.el(`<div class="tier" role="group" aria-label="${t.label}、${t.items.length}品"><div class="th"><b>${t.label}</b><span class="c">${t.items.length}品</span><span class="sp"></span>${can ? `<button type="button" class="gx-link" data-cmp="${ti}" aria-label="${t.label}の品を比べる">比べる</button>` : ''}</div><div class="shelf" role="list" data-tier="${ti}">${sorted(t).all.map((x) => unit(t, x)).join('')}</div></div>`)
          box.append(tier)
          if (scroll?.has(String(ti))) tier.querySelector('.shelf').scrollLeft = scroll.get(String(ti))
        })
      }
      box.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-cmp]')
        if (!b) return
        openCompare(api, model, model.tiers[Number(b.dataset.cmp)], (before, said) => {
          const scroll = keepScroll()
          const old = flipCapture(box)
          draw(scroll)
          flipPlay(box, old)
          const changed = pressChanged(box, before, ranksOf(model))
          // bring the newly numbered print into view on its shelf
          const first = changed[0] && box.querySelector(`[data-id="${changed[0].id}"]`)
          const shelf = first?.closest('.shelf')
          if (shelf && (first.offsetLeft < shelf.scrollLeft || first.offsetLeft + first.offsetWidth > shelf.scrollLeft + shelf.clientWidth)) {
            shelf.scrollTo({ left: Math.max(0, first.offsetLeft - 20), behavior: 'smooth' })
          }
          if (said) api.toast(said)
        })
      })
      draw()
      return sec
    },
  })
})()
