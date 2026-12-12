// Concepts from the paper and the album world (lens: printed matter, the 印 of HINAMI).
// seal-1 「順不同」: the rank column stays; items with no rank are bracketed in that column with the note printed
//   lists use for an unordered run (順不同), or この品だけ when nothing can be compared; an item with no 好み shows
//   the 好みの印 not pressed yet (the 捺印欄 the app already uses for しるし not earned).
// seal-2 「余白の書き込み」: the rank closes the line at the right end; for items with no rank, that end carries the
//   app's margin note (a thin rule on its left) covering the run, saying what would give them a rank, with the action.
// Both keep the photo size and the row the same whether ranked or not; tapping 比べる here presses a rank to show the change.
;(() => {
  /** Rank numeral size in pt (Cormorant from 28pt). */
  const RANK = 32

  /**
   * Why an entry has no rank, or null when it has one.
   * @param {object} t - Tier.
   * @param {object} x - Entry.
   * @returns {'yet'|'alone'|'open'|null} yet: no 好み, alone: nothing else with the same 好み, open: not compared yet.
   */
  function reason(t, x) {
    if (x.rank.state !== 'none') return null
    if (t.feeling === undefined) return 'yet'
    if (t.entries.length === 1) return 'alone'
    return 'open'
  }

  /**
   * Long date for the screen reader.
   * @param {string} s - Short date ("11/21").
   * @returns {string} "11月21日".
   */
  function longDate(s) {
    const [m, d] = s.split('/')
    return `${m}月${d}日`
  }

  /** What the screen reader says for each state, after the tier's name. */
  const SAID = {
    open: 'まだ比べていないので、順位はありません。比べると付きます',
    alone: 'この好みは、この品だけなので、順位はありません。同じ好みの品が増えると比べられます',
    yet: '好みがまだなので、順位はありません。好みを付けると、その好みに入ります',
  }

  /**
   * One line read aloud: tier, rank or why there is none, name, place, date, times.
   * @param {object} t - Tier.
   * @param {object} x - Entry.
   * @param {string} [lead] - Words said before the reason (seal-1 says the note printed in its bracket).
   * @returns {string} Label.
   */
  function speech(t, x, lead = '') {
    const r = reason(t, x)
    const rank = r ? `${lead}${SAID[r]}` : x.rank.state === 'tentative' ? `${x.rank.value}位、途中まで比べた` : `${x.rank.value}位`
    return [t.label, rank, x.name, x.place, longDate(x.date), x.times > 1 ? `${x.times}回` : ''].filter(Boolean).join('、')
  }

  /**
   * Whether 比べる is offered on a tier: it has a 好み, 2 items or more, and one not compared yet.
   * @param {object} t - Tier.
   * @returns {boolean} True when comparing can give a rank here.
   */
  function comparable(t) {
    return Boolean(t.feeling) && t.entries.length >= 2 && t.entries.some((x) => x.rank.state === 'none')
  }

  /**
   * The kind's tiers with the ranks pressed in this phone (the sketch's stand-in for finishing 比べる), ranked first.
   * @param {object} k - Kind.
   * @param {Map<string, {state: string, value: number}>} won - Ranks pressed here, by entry id.
   * @returns {object[]} Tiers.
   */
  function tiersWith(k, won) {
    return k.tiers.map((t) => {
      const entries = t.entries.map((x) => ({ ...x, rank: won.get(x.id) ?? x.rank }))
      const ranked = entries.filter((x) => x.rank.state !== 'none').sort((a, b) => a.rank.value - b.rank.value)
      return { ...t, entries: [...ranked, ...entries.filter((x) => x.rank.state === 'none')] }
    })
  }

  /**
   * Splits a tier into the ranked lines and the runs of lines with the same reason for having no rank.
   * @param {object} t - Tier.
   * @returns {{reason: string|null, items: object[]}[]} Groups in order.
   */
  function groups(t) {
    const out = []
    for (const x of t.entries) {
      const r = reason(t, x)
      const last = out[out.length - 1]
      if (r && last && last.reason === r) last.items.push(x)
      else out.push({ reason: r, items: [x] })
    }
    return out
  }

  /**
   * Presses a rank on the first item of the tier not compared yet (what 比べる ends in), and says so.
   * @param {object} t - Tier (as drawn).
   * @param {Map<string, object>} won - Ranks pressed here.
   * @param {object} api - Sketch api.
   * @returns {string|undefined} The id pressed.
   */
  function pressNext(t, won, api) {
    const x = t.entries.find((y) => y.rank.state === 'none')
    if (!x) return undefined
    const value = t.entries.filter((y) => y.rank.state !== 'none').length + 1
    won.set(x.id, { state: 'decided', value })
    api.toast(`比べるを開く (${t.label}の品どうし)。この見本では、答え終えたとして「${x.name}」に${value}位を押します`)
    return x.id
  }

  /**
   * A name with break points where direction.md allows them: at spaces, and where the script changes (kana and
   * katakana, latin and Japanese, kana to kanji). Between a kanji and the kana after it only when the kana is a word of
   * its own (3 or more, as らーめん), so 送り仮名 and particles (煮干し, 浅煎り) stay with their word. The lines use
   * keep-all, so these are the only places a name breaks.
   * @param {string} name - Name.
   * @returns {string} Markup with <wbr>.
   */
  function breakable(name) {
    const kind = (c) => (/[\u4E00-\u9FFF々]/.test(c) ? 'k' : /[\u3040-\u309F]/.test(c) ? 'h' : /[\u30A0-\u30FF]/.test(c) ? 't' : /\s/.test(c) ? 's' : 'l')
    const cs = [...name]
    let out = ''
    let prev = ''
    for (const [i, c] of cs.entries()) {
      const k = c === 'ー' && prev ? prev : kind(c)
      let run = 0
      while (k === 'h' && i + run < cs.length && (kind(cs[i + run]) === 'h' || cs[i + run] === 'ー')) run++
      const okurigana = prev === 'k' && k === 'h' && run < 3
      if (prev && k !== prev && !okurigana && prev !== 's' && k !== 's') out += '<wbr>'
      out += c
      prev = k
    }
    return out
  }
  const nameOf = (x) => breakable(x.times > 1 ? `${x.name} ×${x.times}` : x.name)
  const meta = (x) => `${x.place} · ${x.date}`

  // ---------------------------------------------------------------- seal-1
  Sketch.add({
    key: 'seal-1',
    name: '順不同: 順位の列に、並びの断り書きを刷る',
    lens: '世界観と紙の印刷物',
    idea: '名簿や協賛の一覧は、順に意味がないとき「順不同」と刷り添えて、欠けた一覧ではなく、そういう並びだと伝えます。まだ比べていない品は、順位の列に括弧を引いてまとめ、縦に「順不同」と添えます。比べる相手がいない品は「この品だけ」、好みがまだの品は、まだ押されていない好みの印の枠 (捺印欄) を置き、順位がないわけを、順位と同じ所で伝えます。',
    points: [
      '順位の列は、順位があってもなくても同じ 52pt。決まった順位は金、途中まで比べた順位は墨の薄い色。順位のない品は、その列に、まとまりごとの括弧と、縦組みの短い断り書きを置きます。1 品ずつに線を引かないので、何品あっても同じ言葉が並びません',
      'まだ比べていない (カクテル、コーヒーの好きとふつう、ラーメンの好きの下 2 品): 括弧に「順不同」。順位が付いた品の下に続くときも同じです。並びは新しい順ですが、好きな順ではないことを、印刷物で見慣れた言葉で伝えます。一生比べない人のページも「順不同」の一覧として完結し、欠けて見えません',
      '比べる相手がいない (ラーメンのふつう、合わなかった): 括弧に「この品だけ」。比べようがないので、比べるの入口は出しません',
      '好みがまだ (ラーメンとコーヒーの好みがまだ): 順位の列に、好みの印の捺印欄 (外の枠と内の枠を罫の色で引き、「好み」と刷る) を置きます。しるしのまだの枠と同じ作法で、まだ押されていないことが分かります。押せるのは段の名前の右の金の「好みを付ける」で、好みの印を出し、押すとその好みの段に、まだ比べていない品として入ります',
      '比べるの入口は、比べられる段 (好みがあり 2 品以上で、まだ比べていない品がある段) の名前の右に、金の「比べる」で置きます。押すと、その段の品どうしで比べるが開きます。ここでは、答え終えたとして、括弧の中の品に金の順位を押します (加速しながら降りて落ち着く、箔押しの動き)。品は括弧から出て順位の付いた品の下に入り、括弧は 1 品分縮み、最後の 1 品が出ると消えます',
      '文字を大きくすると、断り書きは順位と同じく 1.2 倍までにし、括弧が行より長くなるときは、行のほうを広げます。「この品だけ」は 1 品の行に収まるよう「この品 / だけ」の 2 列に組みます。名前と店は折り返し、切りません',
      '読み上げ: 品ごとに「好き、順不同。まだ比べていないので、順位はありません。比べると付きます、ギムレット、バー 月、11月25日」「ふつう、この好みは、この品だけなので、順位はありません。同じ好みの品が増えると比べられます、…」「好みがまだ、好みがまだなので、順位はありません。好みを付けると、その好みに入ります、…」。括弧と断り書きは読まず、品の行で読みます',
    ],
    refs: [
      '名簿、協賛や芳名の一覧の断り書き「順不同」「敬称略・順不同」(並びに意味がないことを、一覧の側に刷り添える印刷物の慣習)',
      '番付や辞書の、括弧でくくって縦に添える注記 (組の中で、まとまりに一言を添える)',
      'HINAMI の捺印欄 (direction.md の「朱印」: まだのしるしは、同じ形の枠を罫の色で引く。友だちの印も、友だちになる前は捺印欄で置く)',
      'Letterboxd のリスト (順位を付けるリストと付けないリストを作り分けられ、付けないリストは番号を出さずに並べる)',
    ],
    css: `
      .k-seal-1 .tier + .tier { margin-top: calc(20px * var(--t)); }
      .k-seal-1 .th { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 8px; margin-bottom: 2px; }
      .k-seal-1 .th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-seal-1 .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      .k-seal-1 .th .sp { flex: 1; }
      .k-seal-1 .th .go { color: var(--gold); font-size: calc(13px * var(--t)); padding: 8px 0 8px 16px; margin: -8px 0; }
      .k-seal-1 .rr { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
      .k-seal-1 .slotr { width: 52px; flex: none; display: flex; justify-content: center; align-items: center; min-height: 34px; }
      .k-seal-1 .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-seal-1 .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; word-break: keep-all; overflow-wrap: break-word; text-wrap: balance; }
      .k-seal-1 .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
      /* a run with no rank: the bracket column (same 52pt as the rank column) beside the lines */
      .k-seal-1 .run { display: grid; grid-template-columns: 52px minmax(0, 1fr); column-gap: 12px; }
      .k-seal-1 .run .rr { gap: 12px; }
      .k-seal-1 .brk { position: relative; display: flex; align-items: center; justify-content: center; padding: 10px 10px 10px 0; }
      .k-seal-1 .brk::before { content: ""; position: absolute; right: 2px; top: 9px; bottom: 9px; width: 5px;
        border: 1px solid var(--sub); border-right: 0; opacity: .6; }
      .k-seal-1 .brk span { writing-mode: vertical-rl; font-family: "Hiragino Mincho ProN", serif; color: var(--sub);
        font-size: calc(13px * min(var(--t), 1.2)); letter-spacing: .22em; line-height: 1.35; white-space: nowrap; }
      /* the 好みの印 not pressed yet (捺印欄): outer and inner frames in the rule colour */
      .k-seal-1 .pend { display: inline-flex; padding: 2.5px; border: 2px solid var(--rule); border-radius: 2px; }
      .k-seal-1 .pend i { font-style: normal; display: block; border: 1px solid var(--rule); padding: 5px 6px 4px;
        font-family: "Hiragino Mincho ProN", serif; font-size: calc(13px * min(var(--t), 1.2)); line-height: 1.3; color: var(--sub); white-space: nowrap; letter-spacing: .08em; }
      /* a rank pressed just now: falls a little, speeding up, and settles with no overshoot */
      .k-seal-1 .rk.fresh, .k-seal-2 .rk.fresh { animation: seal-press .32s cubic-bezier(.55, 0, 1, .45) both; }
      @keyframes seal-press { from { transform: scale(1.35); opacity: 0; } 70% { opacity: 1; } to { transform: scale(1); opacity: 1; } }
      @media (prefers-reduced-motion: reduce) { .k-seal-1 .rk.fresh, .k-seal-2 .rk.fresh { animation: seal-fade .2s both; } }
      @keyframes seal-fade { from { opacity: 0; } to { opacity: 1; } }
    `,
    render(k, api) {
      const total = k.tiers.reduce((n, t) => n + t.entries.length, 0)
      const sec = api.el(`<section class="section">${api.heading('自分の順位', { note: `${total}品` })}<div class="tiers"></div></section>`)
      const box = sec.querySelector('.tiers')
      const won = new Map()
      let fresh
      const row = (t, x, mark) =>
        `<button type="button" class="rr" data-open="${x.id}" aria-label="${speech(t, x, reason(t, x) === 'open' ? '順不同。' : '')}">${mark === undefined ? '' : `<span class="slotr" aria-hidden="true">${mark}</span>`}${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${nameOf(x)}</span><span class="s">${meta(x)}</span></span></button>`
      const draw = () => {
        box.replaceChildren()
        for (const t of tiersWith(k, won)) {
          const tier = api.el(`<div class="tier"><div class="th"><b>${t.label}</b><span class="c">${t.entries.length}品</span><span class="sp"></span></div></div>`)
          const th = tier.querySelector('.th')
          if (comparable(t)) {
            const go = api.el(`<button type="button" class="go" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
            go.dataset.handled = '1'
            go.addEventListener('click', () => {
              fresh = pressNext(t, won, api)
              draw()
            })
            th.append(go)
          } else if (t.feeling === undefined) {
            const go = api.el(`<button type="button" class="go">好みを付ける</button>`)
            go.dataset.handled = '1'
            go.addEventListener('click', () => api.toast('好みの印 (大好き · 好き · ふつう · 合わなかった) を出す。押すと、その好みの段に、まだ比べていない品として入る'))
            th.append(go)
          }
          for (const g of groups(t)) {
            if (g.reason === null) {
              for (const x of g.items) {
                const mark = api.rank(x.rank, RANK).replace('class="rk ', `class="rk ${x.id === fresh ? 'fresh ' : ''}`)
                tier.append(api.el(row(t, x, mark)))
              }
            } else if (g.reason === 'yet') {
              for (const x of g.items) tier.append(api.el(row(t, x, '<span class="pend"><i>好み</i></span>')))
            } else {
              const label = g.reason === 'open' ? '順不同' : 'この品<br>だけ'
              const run = api.el(`<div class="run ${g.reason}"><span class="brk" aria-hidden="true"><span>${label}</span></span><div class="lines"></div></div>`)
              for (const x of g.items) run.querySelector('.lines').append(api.el(row(t, x)))
              tier.append(run)
            }
          }
          box.append(tier)
        }
        fresh = undefined
      }
      draw()
      return sec
    },
  })

  // ---------------------------------------------------------------- seal-2
  /** The margin note for a run with no rank: what is true now and what would give a rank, with the action if any. */
  const NOTE = {
    open: { text: '比べると、順位が付きます。', act: '比べる' },
    alone: { text: '比べる相手が、まだありません。' },
    yet: { text: '好みを付けると、比べられます。', act: '好みを付ける' },
  }

  Sketch.add({
    key: 'seal-2',
    name: '余白の書き込み: 順位は行の結び、まだの品には一言',
    lens: '世界観と紙の印刷物',
    idea: '順位の欄を「この品の順位について、いま言えること」の欄と考え直します。行は写真から始め、順位は行の結び (右の端) に、品書きの値のように置きます。言えることが数字なら「1位」、まだ数字でないなら、アルバムの余白の書き込み (左に細い線を引いた注釈) で、どうすれば付くかを一言で書き、その下に押せる言葉を置きます。',
    points: [
      '行は「写真 → 名前と店 → 結び」で、順位があってもなくても同じ。写真は左の端からそろうので、写真の左に空きはできません。結びの欄は 100pt で、決まった順位は金、途中まで比べた順位は墨の薄い色',
      'まだ比べていない: 続く品をまとめて、結びの欄に書き込みを 1 つ置きます。左の細い線が、その品の行の高さだけ伸び、どの品の話かを示します。言葉は「比べると、順位が付きます。」、下に金の「比べる」。品ごとにくり返さないので、4 品でも 1 言です',
      '比べる相手がいない: 「比べる相手が、まだありません。」押せる言葉は置きません (いまできることがないため)。同じ好みの品を残すと、その品と比べられるようになり、書き込みは「比べると、順位が付きます。」に替わります',
      '好みがまだ: 「好みを付けると、比べられます。」、下に金の「好みを付ける」。押すと好みの印を出し、押した好みの段に、まだ比べていない品として入ります',
      '比べたあと: 「比べる」を押すと、その段の品どうしで比べるが開きます。ここでは、答え終えたとして、書き込みの中の先頭の品に金の順位を押します。品は順位の付いた品の下に入り、線は 1 品分縮み、最後の 1 品が出ると書き込みは消えます。押せる言葉はいつも右の端にあり、片手の親指が届きます',
      '文字を大きくすると、結びの欄を 125pt まで広げ、書き込みは折り返して行が増えます。書き込みが品の行より長いときは、行のほうを広げます。順位の数字は 1.2 倍まで。名前と店は折り返し、切りません',
      '読み上げ: 品ごとに「好き、まだ比べていないので、順位はありません。比べると付きます、ギムレット、バー 月、11月25日」。書き込みの「比べる」は「好きの品どうしを比べる」と読みます',
    ],
    refs: [
      'HINAMI の「余白の書き込み」(direction.md の「アルバムの作法」: 記録から読み取った好みは、左に細い線を引いた注釈にする)',
      '品書きとワインリスト (名前を左、値を右の端に置く。値が決まっていない品には、値の所に「時価」のような言葉を書き、空けない)',
      '本の目次 (項目の結びにノンブルを置き、行の書き出しをそろえる)',
    ],
    css: `
      .k-seal-2 .tier + .tier { margin-top: calc(20px * var(--t)); }
      .k-seal-2 .th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
      .k-seal-2 .th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
      .k-seal-2 .th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
      /* every line: photo, words, and the end (84pt) */
      .k-seal-2 .ln, .k-seal-2 .run { display: grid; grid-template-columns: minmax(0, 1fr) calc(100px * min(var(--t), 1.25)); column-gap: 12px; }
      .k-seal-2 .it { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; min-width: 0; }
      .k-seal-2 .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .k-seal-2 .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; word-break: keep-all; overflow-wrap: break-word; text-wrap: balance; }
      .k-seal-2 .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
      .k-seal-2 .end { display: flex; align-items: center; justify-content: flex-end; padding-right: 2px; }
      /* the margin note: a thin rule on its left as tall as the lines it speaks for */
      .k-seal-2 .memo { position: relative; display: flex; flex-direction: column; justify-content: center; align-items: flex-start;
        padding: 12px 0 12px 11px; }
      .k-seal-2 .memo::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 1px; background: var(--sub); opacity: .45; }
      .k-seal-2 .memo p { font-size: calc(12px * var(--t)); line-height: 1.6; color: var(--sub); word-break: auto-phrase; overflow-wrap: anywhere; }
      .k-seal-2 .memo .go { color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; padding: 6px 0; margin-bottom: -6px; }
    `,
    render(k, api) {
      const total = k.tiers.reduce((n, t) => n + t.entries.length, 0)
      const sec = api.el(`<section class="section">${api.heading('自分の順位', { note: `${total}品` })}<div class="tiers"></div></section>`)
      const box = sec.querySelector('.tiers')
      const won = new Map()
      let fresh
      const item = (t, x) =>
        `<button type="button" class="it" data-open="${x.id}" aria-label="${speech(t, x)}">${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${nameOf(x)}</span><span class="s">${meta(x)}</span></span></button>`
      const draw = () => {
        box.replaceChildren()
        for (const t of tiersWith(k, won)) {
          const tier = api.el(`<div class="tier"><div class="th"><b>${t.label}</b><span class="c">${t.entries.length}品</span></div></div>`)
          for (const g of groups(t)) {
            if (g.reason === null) {
              for (const x of g.items) {
                const mark = api.rank(x.rank, RANK).replace('class="rk ', `class="rk ${x.id === fresh ? 'fresh ' : ''}`)
                tier.append(api.el(`<div class="ln">${item(t, x)}<span class="end" aria-hidden="true">${mark}</span></div>`))
              }
              continue
            }
            const note = NOTE[g.reason]
            const run = api.el(`<div class="run ${g.reason}"><div class="lines"></div><div class="memo"><p aria-hidden="true">${note.text}</p></div></div>`)
            for (const x of g.items) run.querySelector('.lines').append(api.el(item(t, x)))
            if (note.act) {
              const go = api.el(`<button type="button" class="go">${note.act}</button>`)
              go.dataset.handled = '1'
              if (g.reason === 'open') {
                go.setAttribute('aria-label', `${t.label}の品どうしを比べる`)
                go.addEventListener('click', () => {
                  fresh = pressNext(t, won, api)
                  draw()
                })
              } else {
                go.addEventListener('click', () => api.toast('好みの印 (大好き · 好き · ふつう · 合わなかった) を出す。押すと、その好みの段に、まだ比べていない品として入る'))
              }
              run.querySelector('.memo').append(go)
            }
            tier.append(run)
          }
          box.append(tier)
        }
        fresh = undefined
      }
      draw()
      return sec
    },
  })
})()
