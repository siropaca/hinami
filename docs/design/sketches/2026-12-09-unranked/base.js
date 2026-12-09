// Throwaway sketch page: how an item with no rank yet shows in 自分の順位 (2nd round). Not the app's code.
// A concept file calls Sketch.add({...}) (see README.md in this folder for the contract).
;(() => {
  const PH = {
    ramen: '1614563637806-1d0e645e0940', ramen2: '1557872943-16a5ac26437e', ramen3: '1569718212165-3a8278d5f624',
    ramen5: '1591814468924-caf88d1232e1', laksa: '1617093727343-374698b1b08d',
    cocktail: '1609951651556-5334e2706168', cocktail2: '1514362545857-3bc16c4c7d1b',
    coffee: '1759259639356-7c6e74eed1ec', coffee2: '1495474472287-4d71bcdd2085', coffee3: '1442512595331-e89e73853f31',
    latte: '1769775529747-107551aec610', paperCup: '1566746287471-d88bf58961fd',
    bread: '1767065888377-e5ffb4e39645',
  }

  /**
   * Builds a photo URL (Unsplash placeholder) at twice the size.
   * @param {string} key - Photo key.
   * @param {number} w - Width in CSS px.
   * @param {number} [h] - Height in CSS px.
   * @returns {string} URL.
   */
  function photo(key, w = 120, h = w) {
    return `https://images.unsplash.com/photo-${PH[key]}?w=${w * 2}&h=${h * 2}&fit=crop&crop=entropy&q=72&auto=format`
  }

  /**
   * Makes one element from an HTML string.
   * @param {string} html - Markup with one root element.
   * @returns {HTMLElement} The element.
   */
  function el(html) {
    const t = document.createElement('template')
    t.innerHTML = html.trim()
    return t.content.firstElementChild
  }

  const stroke = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
  const icons = {
    days: stroke('<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/>'),
    camera: stroke('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    taste: stroke('<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="m15 5 3.5-1 3 15.5-3.5 1z"/>'),
    friends: stroke('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.6.2 4.4 2 4.9 4.9"/>'),
    search: stroke('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    forward: stroke('<path d="m9 5 7 7-7 7"/>'),
    back: stroke('<path d="m15 5-7 7 7 7"/>'),
    down: stroke('<path d="m5 9 7 7 7-7"/>'),
    close: stroke('<path d="M6 6l12 12M18 6 6 18"/>'),
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
    compare: stroke('<path d="M7 4v16M17 4v16M4 8l3-4 3 4M14 16l3 4 3-4"/>'),
  }

  const love = '大好き'
  const like = '好き'
  const ok = 'ふつう'
  const bad = '合わなかった'
  const yet = '好みがまだ'

  /**
   * One ranked line. rank: decided (gold) / tentative (pale, the highest place it can reach) / none (not compared).
   * photo is a key, or null for a record without a photo (then char is the one character on its frame).
   */
  const e = (id, name, place, date, photoKey, rank, extra = {}) => ({ id, name, place, date, photo: photoKey, rank, ...extra })
  const D = (v) => ({ state: 'decided', value: v })
  const T = (v) => ({ state: 'tentative', value: v })
  const N = { state: 'none' }

  /**
   * The three kinds every concept is drawn with. Tiers are in the app's order (大好き → 好き → ふつう → 合わなかった → まだ);
   * inside a tier, numbered items first (by number), then items not compared (newest first).
   * records = すべての記録 (newest first; same name at the same place folded, with times).
   */
  const kinds = {
    cocktail: {
      key: 'cocktail', name: 'カクテル', char: '酒', count: 2,
      caption: 'カクテル: 2品、どれもまだ比べていない (作り手が見た状態)',
      cover: { label: '最近の一品', name: 'ギムレット', meta: 'バー 月 · 11/25', photo: 'cocktail2' },
      tiers: [
        { feeling: 'like', label: like, entries: [
          e('c1', 'ギムレット', 'バー 月', '11/25', 'cocktail2', N),
          e('c2', 'ジントニック', 'バー 月', '8/22', 'cocktail', N),
        ] },
      ],
    },
    ramen: {
      key: 'ramen', name: 'ラーメン', char: '麺', count: 13,
      caption: 'ラーメン: 13品、好きは途中まで、ふつうと合わなかったは 1 品だけ',
      cover: { label: 'いまのいちばん', name: '中華そば', meta: '中華そば 青葉 · 11/24', photo: 'ramen2' },
      tiers: [
        { feeling: 'love', label: love, entries: [
          e('r1', '中華そば', '中華そば 青葉', '11/24', 'ramen2', D(1), { times: 2 }),
          e('r0', '鶏白湯らーめん', '鶏そば 朱', '10/12', 'ramen3', D(2)),
        ] },
        { feeling: 'like', label: like, entries: [
          e('r2', '塩らーめん', 'らーめん 凪', '11/21', 'ramen3', D(1), { times: 2 }),
          e('r3', '特製醤油らーめん', '麺屋 ひかり', '10/20', 'ramen', D(2), { times: 3 }),
          e('r4', '担々麺', '家', '11/15', null, T(2)),
          e('r5', '特製濃厚煮干し醤油らーめん', '自家製麺 煮干しそば 一灯 阿佐ヶ谷本店', '11/28', 'ramen5', N),
          e('r6', '冷やし中華', '家', '8/9', 'laksa', N),
        ] },
        { feeling: 'ok', label: ok, entries: [
          e('r7', '味噌らーめん', '麺処 さわ', '11/19', 'ramen5', N),
        ] },
        { feeling: 'bad', label: bad, entries: [
          e('r8', 'つけ麺', '環', '11/7', null, N),
        ] },
        { feeling: undefined, label: yet, entries: [
          e('r9', 'ラーメン', '中華 宝来', '11/20', null, N),
        ] },
      ],
    },
    coffee: {
      key: 'coffee', name: 'コーヒー', char: '珈', count: 11,
      caption: 'コーヒー: 11品、大好きは決まり、好きとふつうはまだ比べていない',
      cover: { label: 'いまのいちばん', name: 'エチオピア イルガチェフェ', meta: 'ROAST 11 · 11/26', photo: 'coffee' },
      tiers: [
        { feeling: 'love', label: love, entries: [
          e('k1', 'エチオピア イルガチェフェ', 'ROAST 11', '11/26', 'coffee', D(1), { times: 3 }),
          e('k2', 'ケニア', '喫茶 ゆげ', '11/2', 'coffee3', D(2)),
          e('k3', '浅煎りブレンド', '家', '10/30', 'coffee2', D(3), { times: 4 }),
        ] },
        { feeling: 'like', label: like, entries: [
          e('k4', 'カフェラテ', '喫茶 ゆげ', '11/29', 'latte', N, { times: 5 }),
          e('k5', 'マンデリン', 'ROAST 11', '11/12', 'coffee3', N),
          e('k6', 'コロンビア', '喫茶 ゆげ', '9/14', 'coffee2', N),
          e('k7', '水出しコーヒー', '家', '8/20', null, N),
        ] },
        { feeling: 'ok', label: ok, entries: [
          e('k8', 'ブレンド', 'コーヒースタンド 駅前', '11/5', 'paperCup', N),
          e('k9', 'アメリカーノ', '喫茶 ひだまり', '10/8', 'coffee', N),
        ] },
        { feeling: undefined, label: yet, entries: [
          e('k10', 'コーヒー', '喫茶 ゆげ', '11/28', null, N),
        ] },
      ],
    },
  }
  // すべての記録: every ranked entry, newest first (plus the ones the ranking leaves out are not modelled here)
  const order = (s) => {
    const [m, d] = s.split('/').map(Number)
    return m * 100 + d
  }
  for (const k of Object.values(kinds)) {
    k.records = k.tiers
      .flatMap((t) => t.entries.map((x) => ({ ...x, feeling: t.feeling ? t.label : undefined })))
      .sort((a, b) => order(b.date) - order(a.date))
  }

  /**
   * The rank mark as the app draws it now: Cormorant numeral, small mincho 位 (30%), gold when decided,
   * pale ink when tentative. Returns '' for an item not compared.
   * @param {{state: string, value?: number}} rank - Rank.
   * @param {number} [size] - Numeral size in pt (scaled by 文字を大きく up to 1.2).
   * @returns {string} Markup.
   */
  function rank(rank, size = 32) {
    if (rank.state === 'none' || rank.value === undefined) return ''
    const said = rank.state === 'tentative' ? `${rank.value}位、途中まで比べた` : `${rank.value}位`
    return `<span class="rk ${rank.state}" role="img" aria-label="${said}" style="font-size:calc(${size}px * min(var(--t), 1.2))"><span class="num">${rank.value}</span><span class="u">位</span></span>`
  }

  /**
   * A square thumb: the photo, or a thin frame when there is no photo. As direction.md says, a frame of 60pt or less
   * carries the kind's one character (the name sits next to it); a larger one sets the item's name in mincho,
   * horizontally, broken only between phrases.
   * @param {object} x - Entry.
   * @param {number} size - Size in px as drawn (pass the real size when CSS stretches it).
   * @param {string} char - The kind's character.
   * @returns {string} Markup.
   */
  function thumb(x, size, char) {
    if (x.photo) return `<img alt="" src="${photo(x.photo, size)}" style="width:${size}px;height:${size}px">`
    if (size <= 60) return `<span class="namecard" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px">${char}</span>`
    return `<span class="namecard named" style="width:${size}px;height:${size}px"><span>${x.name}</span></span>`
  }

  /**
   * The app's section heading (title, optional note, optional gold link at the right, ink rule under).
   * @param {string} title - Title.
   * @param {{note?: string, action?: string}} [o] - Note and link.
   * @returns {string} Markup.
   */
  function heading(title, o = {}) {
    return `<div class="sh"><h3>${title}</h3>${o.note ? `<span class="note">${o.note}</span>` : ''}<span class="sp"></span>${o.action ? `<button type="button" class="act" data-act="${o.actKey ?? 'compare'}">${o.action}</button>` : ''}</div>`
  }

  /**
   * すべての記録 as the app has it now.
   * @param {object} k - Kind.
   * @returns {HTMLElement} The section.
   */
  function recordsSection(k) {
    const sec = el(`<section class="section records">${heading('すべての記録', { note: `${k.count}品` })}<div class="list"></div></section>`)
    const list = sec.querySelector('.list')
    for (const r of k.records) {
      list.append(el(`<button type="button" class="rec" data-open="${r.id}">${thumb(r, 44, k.char)}<span class="t"><span class="n">${r.times > 1 ? `${r.name}  ×${r.times}` : r.name}</span><span class="s">${r.place} · ${r.date}${r.feeling ? ` · ${r.feeling}` : ''}</span></span></button>`))
    }
    return sec
  }

  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  /**
   * A date some days earlier. Sketch data keeps only the last time an item was eaten, so the ledger makes up the
   * earlier times from it.
   * @param {string} md - "m/d".
   * @param {number} n - Days back.
   * @returns {string} "m/d".
   */
  function daysBack(md, n) {
    let [m, d] = md.split('/').map(Number)
    d -= n
    while (d < 1) {
      m -= 1
      d += monthDays[m - 1]
    }
    return `${m}/${d}`
  }

  /**
   * すべての記録 as a dated ledger, shared by the concepts that leave the photos to 自分の順位: one line per time eaten
   * (an item eaten 3 times has 3 lines), months newest first under the month numeral, each line 日 · 品名 · 店 with no
   * photo. A line reads aloud as 「11月29日、カフェラテ、喫茶 ゆげ」 and opens that meal.
   * @param {object} k - Kind.
   * @param {(text: string) => void} [say] - Tells what a tap did (the sketch's caption); without it the line opens the item.
   * @returns {HTMLElement} The section (class records, so api.records() finds it).
   */
  function ledger(k, say) {
    const times = []
    for (const x of k.records) {
      for (let i = 0; i < (x.times ?? 1); i++) {
        times.push({ ...x, date: i === 0 ? x.date : daysBack(x.date, 19 * i + (x.id.length % 3) * 4) })
      }
    }
    times.sort((a, b) => order(b.date) - order(a.date))
    const sec = el(`<section class="section records ledger">${heading('すべての記録', { note: `${times.length}回` })}</section>`)
    let mo = null
    let cur = 0
    for (const r of times) {
      const [m, d] = r.date.split('/').map(Number)
      if (m !== cur) {
        cur = m
        mo = el(`<div class="lg-mo"><div class="lg-mh" role="heading" aria-level="4" aria-label="${m}月"><span class="num" aria-hidden="true">${m}</span><span class="u" aria-hidden="true">月</span></div></div>`)
        sec.append(mo)
      }
      const line = el(`<button type="button" class="lg-ln" data-open="${r.id}" aria-label="${m}月${d}日、${r.name}、${r.place}"><span class="d" aria-hidden="true">${d}</span><span class="n" aria-hidden="true">${r.name}</span><span class="p" aria-hidden="true">${r.place}</span></button>`)
      if (say) {
        line.dataset.handled = '1'
        line.addEventListener('click', () => say(`${m}月${d}日の食事 (${r.place}) を開く`))
      }
      mo.append(line)
    }
    return sec
  }

  /**
   * The phone's screen: status bar, back and more, the kind page (title, cover, ranking slot, records), strip and tab bar.
   * @param {object} k - Kind.
   * @returns {string} Markup.
   */
  function screenHtml(k) {
    return `
      <div class="status"><span>13:05</span><span class="icons">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".4"/></svg>
      </span></div>
      <div class="navrow"><span class="circle glass">${icons.back}</span><span class="circle glass">${icons.more}</span></div>
      <div class="scroller"><div class="screen-body">
        <h2 class="kp-title">${k.name}</h2>
        <div class="kp-cover"><img alt="" src="${photo(k.cover.photo, 362)}"><div class="label">${k.cover.label}</div><div class="name">${k.cover.name}</div><div class="meta">${k.cover.meta}</div></div>
        <div class="slot"></div>
        <div class="after"></div>
      </div></div>
      <div class="strip glass"><span class="pics"><img alt="" src="${photo('coffee', 34)}"><img alt="" src="${photo('bread', 34)}"></span>
        <span class="txt"><small>前の食事</small><b>喫茶 ゆげ</b><i>今日 9:10</i></span><span class="cam">${icons.camera}</span></div>
      <div class="tabrow"><div class="tabbar glass">
        <span class="tab">${icons.days}日々</span><span class="tab on">${icons.taste}好み</span><span class="tab">${icons.friends}友だち<i class="badge">4</i></span>
      </div><span class="circle glass search">${icons.search}</span></div>
      <div class="homebar"></div>`
  }

  /** Every concept, in the order added. */
  const concepts = []
  /** Which kinds each concept is drawn with, in order. */
  const shown = ['cocktail', 'ramen', 'coffee']

  /**
   * Draws one phone with one concept and one kind. Every action is live; 「もう一度」 redraws it.
   * @param {object} c - The concept.
   * @param {string} kindKey - Which kind.
   * @param {boolean} big - 文字を大きく (1.35).
   * @returns {HTMLElement} The cell (caption and phone).
   */
  function cell(c, kindKey, big) {
    const k = kinds[kindKey]
    const wrap = el(`<div class="cell"><div class="cap"><span>${k.caption}${big ? ' · 文字を大きく' : ''}</span><button type="button">↺ もう一度</button></div></div>`)
    const draw = () => {
      const old = wrap.querySelector('.phone')
      const dark = document.body.dataset.theme === 'dark'
      const ph = el(`<div class="phone ${dark ? 'dark' : 'light'} ${big ? 'big' : ''} k-${c.key}">${screenHtml(k)}</div>`)
      const api = makeApi(c, k, ph, () => draw(), dark, wrap.querySelector('.cap'))
      const node = c.render(k, api)
      if (node) ph.querySelector('.slot').append(node)
      ph.querySelector('.after').append(recordsSection(k))
      c.setup?.(k, api)
      // Default taps: data-open="<entry id>" opens the item, data-act="compare" opens 比べる
      ph.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-open],[data-act]')
        if (!t || t.dataset.handled) return
        if (t.dataset.open) {
          const x = k.tiers.flatMap((tier) => tier.entries).find((y) => y.id === t.dataset.open)
          api.toast(`→ ${x ? x.name : '品'}の詳細を開く`)
        } else if (t.dataset.act === 'compare') api.compare()
      })
      if (old) old.replaceWith(ph)
      else wrap.append(ph)
    }
    wrap.querySelector('button').addEventListener('click', draw)
    draw()
    return wrap
  }

  /**
   * The helpers a concept gets for one phone (see README.md).
   * @returns {object} The api.
   */
  function makeApi(c, k, ph, redraw, dark, cap) {
    return {
      kind: k, dark, phone: ph, body: ph.querySelector('.screen-body'), scroller: ph.querySelector('.scroller'),
      photo, el, icons, redraw, heading,
      rank,
      thumb: (x, size) => thumb(x, size, k.char),
      records: () => ph.querySelector('.records'),
      ledger(kind = k) { return ledger(kind, (t) => this.toast(t)) },
      toast(text) {
        cap.querySelector('.said')?.remove()
        const t = el(`<span class="said">→ ${text.replace(/^→ /, '')}</span>`)
        cap.querySelector('span').after(t)
        cap.classList.add('saying')
        clearTimeout(cap.sayTimer)
        cap.sayTimer = setTimeout(() => {
          t.remove()
          cap.classList.remove('saying')
        }, 2600)
      },
      compare() { this.toast('→ 比べるを開く (同じ好みの 2 品から、好きなほうを選ぶ)') },
    }
  }

  /**
   * Adds a concept to the page.
   * @param {object} c - The concept (see README.md).
   */
  function add(c) {
    concepts.push(c)
  }

  /** Draws every concept, grouped as each concept says. */
  function render() {
    const root = document.querySelector('#concepts')
    root.replaceChildren()
    const nav = document.querySelector('#nav')
    nav.replaceChildren()
    const big = document.body.dataset.big === '1'
    const groups = window.SKETCH_GROUPS ?? [{ id: undefined, title: '' }]
    let n = 0
    for (const g of groups) {
      const list = concepts.filter((c) => (g.id === undefined ? true : (c.group ?? 'draft') === g.id))
      if (!list.length) continue
      list.sort((a, b) => (Number.parseInt(a.letter, 10) || 0) - (Number.parseInt(b.letter, 10) || 0))
      if (g.title) {
        root.append(el(`<h2 class="group-title">${g.title}</h2>`))
        if (g.note) root.append(el(`<p class="group-note">${g.note}</p>`))
      }
      for (const c of list) {
        const letter = c.letter ?? (c.group === 'ref' ? 'いま' : String.fromCharCode(97 + n++))
        if (c.css && !document.getElementById(`css-${c.key}`)) {
          const style = el(`<style id="css-${c.key}"></style>`)
          style.textContent = c.css
          document.head.append(style)
        }
        const sec = el(`<section class="concept" id="${c.key}">
          <div class="ch"><span class="letter">${letter}</span><h2>${c.name}</h2>${c.lens ? `<span class="lens">${c.lens}</span>` : ''}</div>
          <p class="idea">${c.idea ?? ''}</p>
          ${c.points?.length ? `<ul class="points">${c.points.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}
          ${c.refs?.length ? `<p class="refs">事例: ${c.refs.join(' / ')}</p>` : ''}
          ${c.verdict ? `<p class="verdict">${c.verdict}</p>` : ''}
          <div class="row"></div></section>`)
        for (const kk of c.kinds ?? shown) sec.querySelector('.row').append(cell(c, kk, big))
        root.append(sec)
        nav.append(el(`<a href="#${c.key}">${letter}. ${c.name}</a>`))
      }
    }
  }

  window.Sketch = { add, render, kinds, photo, el, icons, rank, thumb, heading, ledger, concepts }
})()
