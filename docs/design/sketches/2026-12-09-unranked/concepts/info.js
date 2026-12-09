// info: two concepts from information design and accessibility.
// info-1 ends every row with its answer (a rank, or the word that says why there is none yet);
// info-2 rethinks the left column as "why this row sits here" (a rank, or the day it was eaten, since those rows go newest first).
;(() => {
  /** The reasons an item has no rank yet, with the word shown and what a screen reader adds as a hint. */
  const WHY = {
    open: { word: '比べる<wbr>前', said: '比べる前', hint: (t) => `${t.label}の品どうしを比べると、順位が付きます。` },
    alone: { word: 'ひとつ<wbr>だけ', said: 'ひとつだけ', hint: (t) => `${t.label}の品は、まだこの1品だけです。${t.label}の品が増えると、比べられます。` },
    yet: { word: '好みを<wbr>付ける前', said: '好みを付ける前', hint: () => '好みを付けると、同じ好みの品と並びます。' },
  }

  /**
   * Why an item has no rank: 'yet' (no 好み), 'alone' (the only item of its 好み), 'open' (not compared with
   * the others of its 好み), or null when it has a number.
   * @param {object} t - Tier.
   * @param {object} x - Entry.
   * @returns {string|null} Reason key.
   */
  function reason(t, x) {
    if (t.feeling === undefined) return 'yet'
    if (x.rank.state !== 'none') return null
    return t.entries.length === 1 ? 'alone' : 'open'
  }

  /**
   * Copies a kind's tiers, so one phone can play 比べる and 好みを付ける without touching the shared data.
   * @param {object} k - Kind.
   * @returns {object[]} Tiers.
   */
  function cloneTiers(k) {
    return k.tiers.map((t) => ({ ...t, entries: t.entries.map((x) => ({ ...x, rank: { ...x.rank } })) }))
  }

  /**
   * "11/28" as read aloud.
   * @param {string} s - Short date.
   * @returns {string} "11月28日".
   */
  function longDate(s) {
    const [m, d] = s.split('/')
    return `${m}月${d}日`
  }

  /**
   * Orders a tier as the app does: decided by number, then tentative by number, then the rest newest first.
   * @param {object} t - Tier (sorted in place).
   */
  function resort(t) {
    const rankOf = (x) => (x.rank.state === 'decided' ? x.rank.value : x.rank.state === 'tentative' ? 1000 + x.rank.value : 1e6)
    const day = (s) => {
      const [m, d] = s.split('/').map(Number)
      return m * 100 + d
    }
    t.entries.sort((a, b) => rankOf(a) - rankOf(b) || day(b.date) - day(a.date))
  }

  /**
   * Whether a tier offers 比べる: it has a 好み, 2 items or more, and not every one is decided.
   * @param {object} t - Tier.
   * @returns {boolean} True when the tier can be compared now.
   */
  function comparable(t) {
    return t.feeling !== undefined && t.entries.length >= 2 && t.entries.some((x) => x.rank.state !== 'decided')
  }

  /**
   * Plays one round of 比べる on a tier (the sketch's stand-in for the two-choice screen): two items never compared
   * are decided by one answer; a tentative item is settled; otherwise the newest item not compared is put in the middle.
   * @param {object} t - Tier (changed in place).
   * @returns {string} What happened, for the caption.
   */
  function compareOnce(t) {
    const decided = t.entries.filter((x) => x.rank.state === 'decided')
    const tentative = t.entries.filter((x) => x.rank.state === 'tentative')
    const open = t.entries.filter((x) => x.rank.state === 'none')
    let said
    if (!decided.length && !tentative.length && open.length >= 2) {
      const [a, b] = open
      a.rank = { state: 'decided', value: 1 }
      b.rank = { state: 'decided', value: 2 }
      said = `1問答えて、${a.name}が1位、${b.name}が2位に決まりました`
    } else if (tentative.length) {
      const x = tentative[0]
      x.rank = { state: 'decided', value: decided.length + 1 }
      said = `続きを1問答えて、${x.name}が${x.rank.value}位に決まりました`
    } else if (open.length) {
      const x = open[0]
      const at = Math.ceil((decided.length + 1) / 2)
      for (const y of decided) if (y.rank.value >= at) y.rank.value += 1
      x.rank = { state: 'decided', value: at }
      said = `${Math.max(1, Math.ceil(Math.log2(decided.length + 1)))}問答えて、${x.name}が${at}位に決まりました`
    }
    resort(t)
    return said ?? 'いま比べられる品はありません'
  }

  /**
   * Plays 好みを付ける on the first item without a 好み: it is answered 好き here, and joins 好き as an item not compared.
   * @param {object[]} tiers - Tiers (changed in place).
   * @param {object} yet - The 好みがまだ tier.
   * @returns {string} What happened, for the caption.
   */
  function giveTaste(tiers, yet) {
    const x = yet.entries.shift()
    const like = tiers.find((t) => t.feeling === 'like')
    x.rank = { state: 'none' }
    like.entries.push(x)
    resort(like)
    if (!yet.entries.length) tiers.splice(tiers.indexOf(yet), 1)
    return `好みを付ける画面で「好き」を選ぶと、${x.name}は好きの段に、比べる前の品として入ります`
  }

  /**
   * A tier's heading: 好み and count (a heading for a screen reader), and at the right the gold action that gives
   * this tier's items a rank: 比べる where items can be compared, 好みを付ける on 好みがまだ, nothing on a tier of one.
   * @param {object} t - Tier.
   * @param {string} cls - Class prefix of the concept.
   * @param {object} api - Sketch api.
   * @param {() => void} onCompare - Runs 比べる on this tier.
   * @param {() => void} onTaste - Runs 好みを付ける.
   * @returns {HTMLElement} The heading.
   */
  function tierHead(t, cls, api, onCompare, onTaste) {
    const n = t.entries.length
    const head = api.el(`<div class="${cls}-th"><span class="h" role="heading" aria-level="4" aria-label="${t.label}、${n}品"><b aria-hidden="true">${t.label}</b><span class="c" aria-hidden="true">${n}品</span></span><span class="sp"></span></div>`)
    let act = null
    if (t.feeling === undefined) {
      act = api.el(`<button type="button" class="${cls}-act" aria-label="好みがまだの品に、好みを付ける">好みを付ける</button>`)
      act.addEventListener('click', onTaste)
    } else if (comparable(t)) {
      act = api.el(`<button type="button" class="${cls}-act" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
      act.addEventListener('click', onCompare)
    }
    if (act) {
      act.dataset.handled = '1'
      head.append(act)
    }
    return head
  }

  /**
   * Shared tier loop: draws each tier with the concept's row, and replays 比べる / 好みを付ける in place.
   * @param {object} k - Kind.
   * @param {object} api - Sketch api.
   * @param {string} cls - Class prefix.
   * @param {(t: object, x: object) => HTMLElement} row - Draws one row.
   * @returns {HTMLElement} The section.
   */
  function section(k, api, cls, row) {
    const tiers = cloneTiers(k)
    const sec = api.el(`<section class="section ${cls}">${api.heading('自分の順位')}<div class="${cls}-tiers"></div></section>`)
    const box = sec.querySelector(`.${cls}-tiers`)
    const draw = () => {
      box.replaceChildren()
      for (const t of tiers) {
        const tier = api.el(`<div class="${cls}-tier"></div>`)
        tier.append(
          tierHead(
            t, cls, api,
            () => {
              api.toast(`比べる (${t.label}) → ${compareOnce(t)}`)
              draw()
            },
            () => {
              api.toast(giveTaste(tiers, t))
              draw()
            },
          ),
        )
        for (const x of t.entries) tier.append(row(t, x))
        box.append(tier)
      }
    }
    draw()
    return sec
  }

  /**
   * CSS shared by both concepts: tier heading and action, the row's name and place, a tentative rank.
   * @param {string} key - Concept key (the phone carries .k-<key>).
   * @param {string} c - Class prefix.
   * @returns {string} CSS.
   */
  function tierCss(key, c) {
    const k = `.k-${key}`
    return `
    ${k} .${c}-tier + .${c}-tier { margin-top: 20px; }
    ${k} .${c}-th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
    ${k} .${c}-th .h { display: flex; align-items: baseline; gap: 8px; }
    ${k} .${c}-th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
    ${k} .${c}-th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
    ${k} .${c}-th .sp { flex: 1; }
    ${k} .${c}-act { color: var(--gold); font-size: calc(13px * var(--t)); line-height: 1.4; padding: 13px 0 13px 16px; margin: -13px 0; white-space: nowrap; }
    /* a name is never cut: it wraps (keeping phrases), × and the date stay with what they follow */
    ${k} .${c}-row .t { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    ${k} .${c}-row .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.45; }
    ${k} .${c}-row .x { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(12px * var(--t)); color: var(--sub); margin-left: .4em; white-space: nowrap; }
    ${k} .${c}-row .s { font-size: calc(12px * var(--t)); line-height: 1.5; color: var(--sub); }
    ${k} .${c}-row .s .nw { white-space: nowrap; }
    ${k} .${c}-row > img, ${k} .${c}-row > .namecard { width: 54px; height: 54px; }
    /* a tentative rank says 途中 under its number, so it does not rest on colour alone (WCAG 1.4.1) */
    ${k} .${c}-tent { display: inline-flex; flex-direction: column; align-items: center; }
    ${k} .${c}-tent .rk { line-height: 1; }
    ${k} .${c}-tent i { font-style: normal; font-family: "Hiragino Mincho ProN", serif; font-size: calc(10px * min(var(--t), 1.2)); line-height: 1.2; color: var(--sub); margin-top: 2px; }
  `
  }

  /**
   * The rank as drawn in a row (hidden from the screen reader, which reads the row's label).
   * @param {object} x - Entry.
   * @param {object} api - Sketch api.
   * @param {string} cls - Class prefix.
   * @param {number} size - Numeral size.
   * @returns {string} Markup.
   */
  function rankMark(x, api, cls, size) {
    const mark = api.rank(x.rank, size).replace('role="img"', 'aria-hidden="true"')
    return x.rank.state === 'tentative' ? `<span class="${cls}-tent">${mark}<i>途中</i></span>` : mark
  }

  /**
   * What a screen reader says for a rank.
   * @param {object} x - Entry.
   * @returns {string} Words.
   */
  function rankSaid(x) {
    return x.rank.state === 'tentative' ? `${x.rank.value}位、途中まで比べた` : `${x.rank.value}位`
  }

  // ---------------------------------------------------------------------------------------------------------------
  Sketch.add({
    key: 'info-1',
    name: '行の終わりに、いまの答え',
    lens: '情報設計とアクセシビリティ',
    idea:
      'どの行も「写真 → 名前 → いまの答え」で終わる。答えは、比べて決まった品なら「1位」、まだの品なら順位がまだの訳を言う短いことば (比べる前 · ひとつだけ · 好みを付ける前) で、訳ごとに違う「順位が付く道」まで、線 1 本にまとめずに言い分ける。',
    points: [
      '順位のない訳は 3 つとも描き分ける。比べる前 (同じ好みの品と、まだ比べていない): 段の見出しの右に金の「比べる」がある。ひとつだけ (同じ好みの品がほかにない): 比べる相手がいないので、段に「比べる」を出さない。押せないものを押せそうに見せない。好みを付ける前 (好みがまだ): 段の見出しの右に金の「好みを付ける」がある。ことばは「〜前」「〜だけ」の状態の言い方にし、「まだ」「未」のような欠けや宿題に聞こえる言い方を避ける (「発売前」「公開前」と同じ型)。一生比べない人には、ことばが状態の説明として読め、することの一覧にならない',
      '答えの欄は行の右の端に、どの行も同じ幅で取る。順位を左の頭に置くと、順位のない品ほど行の頭が欠けて見え、比べない人のページが「まだ」で始まる行の列になる。品 (写真と名前) を頭に、答えを終わりに置くと、まず何の品かを読み、次にいまどうなっているかを読む。表紙とすべての記録の写真と、左の端もそろう',
      '答えの欄は、段の見出しの右の「比べる」「好みを付ける」の真下に並ぶ。押す言葉と、押すと替わる答えが、同じ縦の筋に乗る',
      '比べたあと: 同じ所の「比べる前」が「1位」に替わる。途中でやめた品は、薄い墨の「2位」の下に小さく「途中」と出す。金と薄い墨の違いは色だけでは見分けにくい人がいるため (色覚の多様性。WCAG 1.4.1 色だけで伝えない)。好みを付けたあと: 品はその好みの段に移り、答えが「比べる前」に替わる。電話の中で「比べる」「好みを付ける」を押すと、その替わり方が見られる',
      '押したら: 行はどこを押しても品の詳細を開く。答えのことばは押す所にしない (行の中にボタンを入れ子にしない。読み上げで 1 行が 1 つの要素のまま)。順位を付ける入口は、段の見出しの金のことばだけ',
      '文字を大きくしたとき (1.35 倍): 答えの欄は、ことばの大きさの 5 字分の幅で取り、ことばは決めた所 (比べる / 前、ひとつ / だけ、好みを / 付ける前) でだけ折る。順位の数字は 1.2 倍で止める。名前は「…」で切らずに 2 行に折る',
      '読み上げ: 1 行を 1 つの要素にし、見たままの順で「カフェラテ、5回、喫茶 ゆげ、11月29日、比べる前」と読む。どうすれば順位が付くかは、ヒント (accessibilityHint) で「好きの品どうしを比べると、順位が付きます。」と添える。ヒントは間を置いて読まれ、慣れた人は切れるので、30 品並んでも毎回の長い説明にならない。段の見出しは見出しとして「好き、5品」と読む',
    ],
    refs: [
      'Apple Human Interface Guidelines「VoiceOver」と UIKit「Supporting VoiceOver in your app」(ラベルは短く、言い過ぎる分はヒントへ。ヒントは押すと何が起きるかを言う)',
      'WCAG 2.2 達成基準 1.4.1「色の使用」(色だけで情報を伝えない)',
      'Netflix、Apple TV (配信前の作品に「近日配信」のような状態のことばを、どの作品も同じ所に出す。状態のことばは「〜前」の型)',
      'Beli (店の一覧で、どの行も右の端の同じ所に答え (点) を出す)',
    ],
    css: `
      ${tierCss('info-1', 'i1')}
      .k-info-1 { --i1-sw: calc(13px * var(--t) * 5.1); }
      .k-info-1 .i1-row { display: grid; grid-template-columns: 54px minmax(0, 1fr) var(--i1-sw); column-gap: 12px; align-items: center; width: 100%; padding: 8px 0; }
      .k-info-1 .i1-row .a { justify-self: end; text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
      .k-info-1 .i1-row .a .rk { line-height: 1; }
      .k-info-1 .i1-w { font-family: "Hiragino Mincho ProN", serif; font-size: calc(13px * var(--t)); line-height: 1.4; color: var(--sub); word-break: keep-all; overflow-wrap: normal; }
    `,
    render(k, api) {
      return section(k, api, 'i1', (t, x) => {
        const why = reason(t, x)
        const answer = why ? `<span class="i1-w">${WHY[why].word}</span>` : rankMark(x, api, 'i1', 30)
        const said = [x.name, x.times > 1 ? `${x.times}回` : '', x.place, longDate(x.date), why ? WHY[why].said : rankSaid(x)]
        const hint = why ? WHY[why].hint(t) : ''
        const tail = `${x.place} · <span class="nw">${x.date}</span>`
        return api.el(`<button type="button" class="i1-row" data-open="${x.id}" aria-label="${said.filter(Boolean).join('、')}"${hint ? ` aria-description="${hint}"` : ''}>${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${tail}</span></span><span class="a" aria-hidden="true">${answer}</span></button>`)
      })
    },
  })

  // ---------------------------------------------------------------------------------------------------------------
  Sketch.add({
    key: 'info-2',
    name: '左の欄は、並んでいる訳',
    lens: '情報設計とアクセシビリティ (順位の表示を考え直す)',
    idea:
      '左の欄を「何位か」の欄から「この品がここに並んでいる訳」の欄に考え直す。比べた品は好きな順に並ぶので順位を、まだ順位のない品は新しい順に並ぶので食べた日を、同じ所に同じ重さで出し、欄はいつも埋まって、どの数も本当のことを言う。',
    points: [
      '自分の順位の段の中は、比べた品が好きな順、まだの品が新しい順という、2 つの決まりで並んでいる (compare.md「好みが同じ品の順」)。いまの短い線は「ここには何もない」としか言わないが、まだの品にも、そこに並んでいる訳 (食べた日) はある。その訳を、順位と同じ欄に出す',
      '日付は、月を小さく上に、日を Cormorant の数字に小さな「日」を添えて下に組む (日めくりの形)。順位の「1位」と同じ「数字 + 小さな単位」の組みで、単位の字 (位か日か) が何の数かを言う。月を上に添えるので、順位と読み違えない。墨の薄い色にし、金は決まった順位だけに残す。食べた日は左の欄に移るので、その行の 2 行目は店だけにし、同じ日付を 2 度書かない',
      '比べる前、ひとつだけ、好みがまだの 3 つの訳は、見た目では描き分けない。どれも「新しい順に並んでいる」点は同じで、訳は段から読める (好みがまだの段、1品の段、それ以外)。墨を増やさないため。読み上げでは、段を見ずに 1 行ずつ聞く人のために、訳を言葉で添える',
      '順位を付ける道は、段の見出しの右の金のことば: 比べられる段に「比べる」、好みがまだの段に「好みを付ける」。1 品の段には出さない。比べたあとは、日付があった所に順位が入り、日付は 2 行目に戻る。途中でやめた品は、薄い墨の「2位」の下に小さく「途中」(色だけに頼らない)。電話の中で「比べる」「好みを付ける」を押すと、その替わり方が見られる',
      '一生比べない人のページは、好みごとの、食べた日の並びになる。日付は宿題に見えず、HINAMI がいちばん大事にする「いつ食べたか」が、そのまま並びの見出しになる',
      '押したら: 行はどこを押しても品の詳細を開く。文字を大きくしたとき: 左の欄の幅は変えず、順位と日の数字は 1.2 倍で止める。名前は「…」で切らずに 2 行に折る',
      '読み上げ: 見たままの順で「11月28日、特製濃厚煮干し醤油らーめん、自家製麺 煮干しそば 一灯 阿佐ヶ谷本店、比べる前」と読み、ヒントで「新しい順に並んでいます。好きの品どうしを比べると、順位が付きます。」と添える。順位のある品は「1位、塩らーめん、2回、らーめん 凪、11月21日」',
    ],
    refs: [
      'Letterboxd の日記 (Diary。観た映画を、左の欄の日の数字で並べる。並びの基準を、いちばん左の欄に出す)',
      'Billboard やオリコンのチャート (順位を出せない曲には、順位の欄に「NEW」のような訳を出し、欄を空けない)',
      'Apple HIG「VoiceOver」(ラベルは短く、どうなるかはヒントへ)、WCAG 2.2 1.4.1「色の使用」',
    ],
    css: `
      ${tierCss('info-2', 'i2')}
      .k-info-2 .i2-row { display: grid; grid-template-columns: 56px 54px minmax(0, 1fr); column-gap: 12px; align-items: center; width: 100%; padding: 8px 0; }
      .k-info-2 .i2-row .key { display: flex; justify-content: center; align-items: center; }
      .k-info-2 .i2-row .key .rk { line-height: 1; }
      /* the day an item without a rank was eaten: month small on top, the day in Cormorant with a small 日 (built like 1位), pale ink */
      .k-info-2 .i2-day { display: inline-flex; flex-direction: column; align-items: center; color: var(--sub); }
      .k-info-2 .i2-day .m { font-family: -apple-system, "Hiragino Sans", sans-serif; font-size: calc(10px * min(var(--t), 1.2)); line-height: 1.2; letter-spacing: .02em; }
      .k-info-2 .i2-day .d { display: inline-flex; align-items: baseline; gap: .12em; font-size: calc(28px * min(var(--t), 1.2)); line-height: 1; }
      .k-info-2 .i2-day .d .num { font-family: "Cormorant Garamond", serif; font-weight: 500; font-variant-numeric: lining-nums tabular-nums; }
      .k-info-2 .i2-day .d .u { font-family: "Hiragino Mincho ProN", serif; font-size: .3em; }
    `,
    render(k, api) {
      return section(k, api, 'i2', (t, x) => {
        const why = reason(t, x)
        const [m, d] = x.date.split('/')
        const key = why ? `<span class="i2-day"><span class="m">${m}月</span><span class="d"><span class="num">${d}</span><span class="u">日</span></span></span>` : rankMark(x, api, 'i2', 32)
        const said = why
          ? [longDate(x.date), x.name, x.times > 1 ? `${x.times}回` : '', x.place, WHY[why].said]
          : [rankSaid(x), x.name, x.times > 1 ? `${x.times}回` : '', x.place, longDate(x.date)]
        const hint = why ? `新しい順に並んでいます。${WHY[why].hint(t)}` : ''
        const tail = why ? x.place : `${x.place} · <span class="nw">${x.date}</span>`
        return api.el(`<button type="button" class="i2-row" data-open="${x.id}" aria-label="${said.filter(Boolean).join('、')}"${hint ? ` aria-description="${hint}"` : ''}><span class="key" aria-hidden="true">${key}</span>${api.thumb(x, 54)}<span class="t" aria-hidden="true"><span class="n">${x.name}${x.times > 1 ? `<span class="x">×${x.times}</span>` : ''}</span><span class="s">${tail}</span></span></button>`)
      })
    },
  })
})()
