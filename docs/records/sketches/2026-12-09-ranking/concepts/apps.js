// Concepts from personal ranking and shelf apps (tier lists, Netflix Top 10, Letterboxd, Goodreads).
// apps-1: every 好み is a shelf that runs sideways; a number is printed beside a photo only once it is compared.
// apps-2: one list of the kind's items with two orders (好きな順 / 新しい順); the rank is the row's trailing mark.

/**
 * What a screen reader says for one item's rank. 「まだ比べていない」 only where 比べる is offered (大好き, 好き).
 * @param {{state: string, value?: number}} r - Rank.
 * @param {string} [feeling] - The item's 好み (love, like, ok, bad, or undefined).
 * @returns {string} Words (ends with 、 when not empty).
 */
function appsRankWords(r, feeling) {
  if (r.state === 'decided') return `${r.value}位、`
  if (r.state === 'tentative') return `途中まで比べて${r.value}位、`
  return feeling === 'love' || feeling === 'like' ? 'まだ比べていない、' : ''
}

/**
 * Whether a tier can be compared now: 大好き or 好き (比べる orders the things one likes), two items or more,
 * and at least one not decided.
 * @param {object} t - Tier.
 * @returns {boolean} True when 比べる is offered on the tier.
 */
function appsCanCompare(t) {
  return (t.feeling === 'love' || t.feeling === 'like') && t.entries.length >= 2 && t.entries.some((x) => x.rank.state !== 'decided')
}

/**
 * A tier's 比べる link (right-aligned), which opens 比べる for that 好み only.
 * @param {object} t - Tier.
 * @param {object} api - Sketch api.
 * @returns {HTMLElement} The button.
 */
function appsCompareLink(t, api) {
  const b = api.el(`<button type="button" class="link" aria-label="${t.label}の品どうしを比べる">比べる</button>`)
  b.dataset.handled = '1'
  b.addEventListener('click', () => api.toast(`比べるを開く (${t.label}の品どうしで、2 品から好きなほうを選ぶ)`))
  return b
}

Sketch.add({
  key: 'apps-1',
  name: '好みの棚',
  lens: 'ランキングと棚のアプリ',
  idea:
    '好みの段を、横に流れる写真の棚にする。写真を好きな順に左から並べ、比べて順位が付いた品にだけ、写真の左に「1位」が足される。縦に番号の列を持たないので、番号のない品で空きが生まれない。すべての記録 (新しい順の文字の一覧) とは、写真の棚という形で分かれる。',
  points: [
    '骨は好みの段。大好きと好きは 1 段ずつ、見出し (「好き 5品」) と、横に流れる写真の棚を置く (ティアリストの形)。何も比べていなくても、好みごとの写真の棚として完結している',
    'ふつう・合わなかった・まだは、1 つの棚に、段の名前を添えて続けて並べる。写真も小さく (72。大好きと好きは 92) し、好きなものほど大きく見せる。1 品ずつの段が縦に 3 つ並んで、右がまるごと空く形にしない',
    '番号は、比べた品の写真の左に、写真の下の端にそろえて足す (Netflix のトップ 10 の、作品の横の大きな数字の形)。横に流れる並びには列がないので、番号がある品は少し幅が増えるだけで、ない品の所に空きはできない',
    '並びは、決まった順位 (金) → 途中まで比べた順位 (墨の薄い色) → まだ比べていない品 (新しい順)。左から読む順が、そのまま好きな順になる',
    '「比べる」は、大好きと好きの見出しの右に置く。比べるのは同じ好みどうしで、好きなものの順番を決めるためなので、2 品以上あって、まだ決まっていない品がある段にだけ出る',
    '30 品の段も、棚が横に長くなるだけで、ページの縦は伸びない。畳む操作はいらない。4 枚目が右の端から覗き、横に送れることが分かる',
    'すべての記録は今のまま (新しい順の、店と日付の文字の一覧)。自分の順位は写真の棚で好みの形を見せ、記録は日付の順の日記として読ませる',
    '読み上げは、段を 1 つのまとまり (「好き、5品」) にし、品を「1位、塩らーめん、らーめん 凪、11/21」のように読む。まだ比べていない品は「まだ比べていない」と読む',
  ],
  refs: [
    'ティアリストのアプリ (段ごとの横の行に、画像を左から並べる。段に入れる前の品はまとめて置く)',
    'Netflix のトップ 10 の行 (2020 年。作品の画像の横に大きな数字を置き、横に送る)',
    'Letterboxd のリスト (同じポスターの並びに、順位付きのリストにしたときだけ番号を足す)',
  ],
  css: `
    .k-apps-1 .a1-tier + .a1-tier { margin-top: 24px; }
    .k-apps-1 .a1-th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; white-space: nowrap; }
    .k-apps-1 .a1-th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
    .k-apps-1 .a1-th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
    .k-apps-1 .a1-th .sp { flex: 1; }
    .k-apps-1 .a1-run { display: flex; align-items: flex-start; gap: 14px; overflow-x: auto; margin: 0 -20px; padding: 0 20px; scrollbar-width: none; }
    .k-apps-1 .a1-run::-webkit-scrollbar { display: none; }
    .k-apps-1 .a1-low { gap: 28px; }
    .k-apps-1 .a1-grp { flex: none; display: flex; flex-direction: column; }
    .k-apps-1 .a1-grp .a1-items { display: flex; align-items: flex-start; gap: 14px; }
    .k-apps-1 .a1-it { flex: none; display: flex; align-items: flex-start; gap: 4px; }
    .k-apps-1 .a1-no { display: flex; align-items: flex-end; }
    .k-apps-1 .a1-no .rk { line-height: .8; }
    .k-apps-1 .a1-fig { display: flex; flex-direction: column; }
    .k-apps-1 .a1-fig img, .k-apps-1 .a1-fig .namecard { flex: none; }
    .k-apps-1 .a1-nm { margin-top: 6px; font-family: "Hiragino Mincho ProN", serif; font-weight: 600; font-size: calc(13px * var(--t)); line-height: 1.4;
      display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; line-break: strict; text-wrap-style: pretty; }
  `,
  render(k, api) {
    const sec = api.el(`<section class="section">${api.heading('自分の順位')}<div class="a1-tiers"></div></section>`)
    const box = sec.querySelector('.a1-tiers')

    /**
     * One item on a shelf: the rank (only when compared) at the left of the photo, the name under the photo.
     * @param {object} x - Entry.
     * @param {number} size - Photo size.
     * @param {number} numSize - Numeral size.
     * @param {string} [feeling] - The tier's 好み.
     * @returns {HTMLElement} The button.
     */
    function item(x, size, numSize, feeling) {
      const mark = api.rank(x.rank, numSize)
      const label = `${appsRankWords(x.rank, feeling)}${x.name}、${x.place}、${x.date}${x.times > 1 ? `、${x.times}回` : ''}`
      return api.el(`<button type="button" class="a1-it" data-open="${x.id}" aria-label="${label}">
        ${mark ? `<span class="a1-no" aria-hidden="true" style="height:${size}px">${mark}</span>` : ''}
        <span class="a1-fig" aria-hidden="true" style="width:${size}px">${api.thumb(x, size)}<span class="a1-nm">${x.name}</span></span>
      </button>`)
    }

    const upper = k.tiers.filter((t) => t.feeling === 'love' || t.feeling === 'like')
    const lower = k.tiers.filter((t) => !upper.includes(t))
    for (const t of upper) {
      const tier = api.el(`<div class="a1-tier" role="group" aria-label="${t.label}、${t.entries.length}品">
        <div class="a1-th"><b>${t.label}</b><span class="c">${t.entries.length}品</span><span class="sp"></span></div>
        <div class="a1-run"></div></div>`)
      if (appsCanCompare(t)) tier.querySelector('.a1-th').append(appsCompareLink(t, api))
      for (const x of t.entries) tier.querySelector('.a1-run').append(item(x, 92, 36, t.feeling))
      box.append(tier)
    }
    if (lower.length) {
      const shelf = api.el(`<div class="a1-tier"><div class="a1-run a1-low"></div></div>`)
      for (const t of lower) {
        const grp = api.el(`<div class="a1-grp" role="group" aria-label="${t.label}、${t.entries.length}品">
          <div class="a1-th"><b>${t.label}</b><span class="c">${t.entries.length}品</span></div><div class="a1-items"></div></div>`)
        for (const x of t.entries) grp.querySelector('.a1-items').append(item(x, 72, 28, t.feeling))
        shelf.querySelector('.a1-run').append(grp)
      }
      box.append(shelf)
    }
    return sec
  },
})

Sketch.add({
  key: 'apps-2',
  name: 'ひとつの一覧を、好きな順と新しい順で',
  lens: 'ランキングと棚のアプリ',
  idea:
    '自分の順位とすべての記録を 1 つの一覧にまとめ、並べ方を「好きな順」と「新しい順」で切り替える。好きな順が自分の順位になる。順位は品の行の右の端に添える印にし、行は写真と名前から始まるので、番号のない品も欠けて見えない。',
  points: [
    '種類のページに品の一覧は 1 つだけ。同じ品が 2 度並ばない。自分の順位は、記録をどう並べるかの 1 つ (好みの段ごとに、好きな順) として形に出る',
    '見出しの右に「好きな順 · 新しい順」。選んだほうを金にする (金は選んだものの色)。初めは好きな順',
    '好きな順: 好みの段 (大好き → 好き → ふつう → 合わなかった → まだ) の見出しの下に、品の行を並べる。段の中は、決まった順位 → 途中まで比べた順位 → まだ比べていない品 (新しい順)',
    '行は「写真 → 名前と店・日付 → 右の端に順位」。順位は行の終わりに添える印で、写真と名前の位置はどの行も同じ。番号のない行は、名前が右まで伸びるだけで、どこにも空きができない (評価を行の右に置く、記録のアプリの行の形)',
    '新しい順: 段の見出しを外して日付の順に並べ、店・日付の後ろに好みを添える。順位は品に付いたものなので、並べ方を変えても右の端に付いたまま',
    '「比べる」は、好きな順の大好きと好きの見出しの右に置く。比べるのは同じ好みどうしで、好きなものの順番を決めるためなので、2 品以上あって、まだ決まっていない品がある段にだけ出る',
    '畳まない。種類のページの品の一覧はこれ 1 つなので、前のすべての記録と同じく全部を出す。30 品でも行が増えるだけ',
    '読み上げは、段を 1 つのまとまり (「好き、5品」) にし、行を「1位、塩らーめん、らーめん 凪、11/21」と読む。新しい順では「塩らーめん、らーめん 凪、11/21、好き、1位」と読む',
  ],
  refs: [
    'Letterboxd (見た映画を、日付の順と自分の評価の順で並べ替える。日記の行は評価を右に置く)',
    'Goodreads の My Books (読んだ本を、自分の評価の順と読んだ日の順で並べ替える)',
    'Beli (行った店の一覧が、そのまま並べ替えられる順位の一覧になっている)',
  ],
  css: `
    .k-apps-2 .a2-sw { display: flex; gap: 14px; margin-bottom: 3px; }
    .k-apps-2 .a2-sw button { font-size: calc(13px * var(--t)); color: var(--sub); }
    .k-apps-2 .a2-sw button[aria-pressed="true"] { color: var(--gold); }
    .k-apps-2 .a2-tier + .a2-tier { margin-top: 20px; }
    .k-apps-2 .a2-th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
    .k-apps-2 .a2-th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); line-height: 1.5; }
    .k-apps-2 .a2-th .c { font-size: calc(12px * var(--t)); color: var(--sub); }
    .k-apps-2 .a2-th .sp { flex: 1; }
    .k-apps-2 .a2-ln { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
    .k-apps-2 .a2-ln img, .k-apps-2 .a2-ln .namecard { width: 56px; height: 56px; flex: none; }
    .k-apps-2 .a2-ln .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .k-apps-2 .a2-ln .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k-apps-2 .a2-ln .s { font-size: calc(12px * var(--t)); color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k-apps-2 .a2-ln .rk { flex: none; margin-left: 4px; }
  `,
  setup(k, api) {
    api.records()?.remove()
  },
  render(k, api) {
    let order = 'taste'
    const sec = api.el(`<section class="section"><div class="sh"><h3>記録</h3><span class="note">${k.count}品</span><span class="sp"></span>
      <span class="a2-sw" role="group" aria-label="並べ方"><button type="button" data-o="taste">好きな順</button><button type="button" data-o="new">新しい順</button></span></div>
      <div class="a2-list"></div></section>`)
    const list = sec.querySelector('.a2-list')
    const tierOf = new Map(k.tiers.flatMap((t) => t.entries.map((x) => [x.id, t])))

    /**
     * One item's row: photo, name with place and date, and the rank at the end when it has one.
     * @param {object} x - Entry.
     * @param {boolean} withFeeling - Add the 好み after the date (新しい順).
     * @returns {HTMLElement} The row.
     */
    function line(x, withFeeling) {
      const t = tierOf.get(x.id)
      const feeling = t.feeling ? t.label : undefined
      const sub = `${x.place} · ${x.date}${withFeeling && feeling ? ` · ${feeling}` : ''}`
      const rankWords = appsRankWords(x.rank, t.feeling)
      const times = x.times > 1 ? `、${x.times}回` : ''
      const words = withFeeling
        ? `${x.name}、${x.place}、${x.date}${times}、${feeling ?? '好みがまだ'}${rankWords ? `、${rankWords.replace(/、$/, '')}` : ''}`
        : `${rankWords}${x.name}、${x.place}、${x.date}${times}`
      return api.el(`<button type="button" class="a2-ln" data-open="${x.id}" aria-label="${words}">${api.thumb(x, 56)}
        <span class="t" aria-hidden="true"><span class="n">${x.times > 1 ? `${x.name}  ×${x.times}` : x.name}</span><span class="s">${sub}</span></span>
        ${api.rank(x.rank, 32).replace('<span class="rk', '<span aria-hidden="true" class="rk')}</button>`)
    }

    function draw() {
      list.replaceChildren()
      for (const b of sec.querySelectorAll('.a2-sw button')) b.setAttribute('aria-pressed', String(b.dataset.o === order))
      if (order === 'new') {
        for (const x of k.records) list.append(line(x, true))
        return
      }
      for (const t of k.tiers) {
        const tier = api.el(`<div class="a2-tier" role="group" aria-label="${t.label}、${t.entries.length}品">
          <div class="a2-th"><b>${t.label}</b><span class="c">${t.entries.length}品</span><span class="sp"></span></div></div>`)
        if (appsCanCompare(t)) tier.querySelector('.a2-th').append(appsCompareLink(t, api))
        for (const x of t.entries) tier.append(line(x, false))
        list.append(tier)
      }
    }

    for (const b of sec.querySelectorAll('.a2-sw button')) {
      b.addEventListener('click', () => {
        order = b.dataset.o
        draw()
      })
    }
    draw()
    return sec
  },
})
