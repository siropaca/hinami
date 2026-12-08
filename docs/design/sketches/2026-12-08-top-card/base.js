// Throwaway sketch page: the card at the top of 日々. Not the app's code.
// A concept file calls Sketch.add({...}) (see README.md in this folder for the contract).
;(() => {
  const PH = {
    ramen: '1614563637806-1d0e645e0940', ramen2: '1557872943-16a5ac26437e', ramen3: '1569718212165-3a8278d5f624',
    gyoza: '1588182728399-e8f2df121744', coffee: '1759259639356-7c6e74eed1ec', bread: '1767065888377-e5ffb4e39645',
    sakeBottle: '1626379907753-406934326e2c', izakaya: '1766762462673-85a4dbfff363', yakitori: '1775379995350-43098b52d8ed',
    french: '1514326640560-7d063ef2aed5', wagashi: '1783192485699-618ba677e671', coffee3: '1442512595331-e89e73853f31',
    latte: '1769775529747-107551aec610', wine: '1610458034932-dc165f29499e', cake: '1602663491496-73f07481dbea',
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
    cal: stroke('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    map: stroke('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'),
    gear: stroke('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    camera: stroke('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    taste: stroke('<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="m15 5 3.5-1 3 15.5-3.5 1z"/>'),
    friends: stroke('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.6.2 4.4 2 4.9 4.9"/>'),
    search: stroke('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    forward: stroke('<path d="m9 5 7 7-7 7"/>'),
    back: stroke('<path d="m15 5-7 7 7 7"/>'),
    close: stroke('<path d="M6 6l12 12M18 6 6 18"/>'),
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
    clock: stroke('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
    check: stroke('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    minus: stroke('<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>'),
    pencil: stroke('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  }

  /** The cards that appear at the top of 日々 (mock words, as in the app). */
  const cards = {
    feeling: {
      type: 'feeling', head: '麺屋 ひかり · 昨日', photo: 'ramen', name: '特製醤油らーめん',
      title: '特製醤油らーめんは、いかがでしたか？', opens: '食事の詳細',
      answers: ['大好き', '好き', 'ふつう', '合わなかった'],
      dismiss: { label: 'あとで', a11y: 'あとで答える' },
      never: { label: '好みに入れない', long: 'この品は、好みに入れない', receipt: '特製醤油らーめんは、好みに入れません。' },
    },
    yearly: {
      type: 'yearly', head: '毎年の楽しみ', photo: 'ramen3', name: '特製醤油らーめん',
      title: '去年の秋も、特製醤油らーめんを大好きと残しています', note: '2025年11月30日 · 麺屋 ひかり', opens: '去年の食事',
      dismiss: { label: '閉じる', a11y: '今日は閉じる' },
      never: { label: 'もう出さない', long: 'この品は、毎年の楽しみにもう出さない', receipt: '特製醤油らーめんは、毎年の楽しみに出しません。' },
    },
    notice: {
      type: 'notice', head: 'HINAMI からのお知らせ', title: '地図が新しくなりました',
      note: '行った店の印を、通った回数で大きくしました。', opens: 'お知らせ',
      dismiss: { label: '閉じる', a11y: 'お知らせを閉じる' },
    },
    feelingLong: {
      type: 'feeling', head: '中華そば 青葉 · 昨日', photo: 'ramen2', name: '濃厚魚介豚骨つけ麺 特製全部のせ 大盛り',
      title: '濃厚魚介豚骨つけ麺 特製全部のせ 大盛りは、いかがでしたか？', opens: '食事の詳細',
      answers: ['大好き', '好き', 'ふつう', '合わなかった'],
      dismiss: { label: 'あとで', a11y: 'あとで答える' },
      never: { label: '好みに入れない', long: 'この品は、好みに入れない', receipt: '濃厚魚介豚骨つけ麺 特製全部のせ 大盛りは、好みに入れません。' },
      startAs: 'never',
    },
    yearlyLong: {
      type: 'yearly', head: '毎年の楽しみ', photo: 'cake', name: '季節のフルーツタルト いちじくと和栗のモンブラン仕立て',
      title: '去年の秋も、季節のフルーツタルト いちじくと和栗のモンブラン仕立てを大好きと残しています', note: '2025年10月12日 · 菓子工房 くり', opens: '去年の食事',
      dismiss: { label: '閉じる', a11y: '今日は閉じる' },
      never: { label: 'もう出さない', long: 'この品は、毎年の楽しみにもう出さない', receipt: '季節のフルーツタルト いちじくと和栗のモンブラン仕立ては、毎年の楽しみに出しません。' },
      startAs: 'never',
    },
    feelingFirst: {
      type: 'feeling', head: '酒処 蔵や · 昨日', photo: 'sakeBottle', name: '而今 純米吟醸',
      title: '而今 純米吟醸は、いかがでしたか？', aside: '回答は、あなたにだけ見えます。', opens: '食事の詳細',
      answers: ['大好き', '好き', 'ふつう', '合わなかった'],
      dismiss: { label: 'あとで', a11y: 'あとで答える' },
      never: { label: '好みに入れない', long: 'この品は、好みに入れない', receipt: '而今 純米吟醸は、好みに入れません。' },
    },
    best: {
      type: 'best', head: 'ラーメンのページ', photo: 'ramen2', title: 'ランキングが替わりました',
      note: '中華そば · 中華そば 青葉', opens: 'ラーメンのページ', dismiss: { label: '閉じる' },
    },
    album: {
      type: 'album', head: '2026 秋のアルバム', title: '9月から11月を作成しました', note: '48品 · 21の店',
      photos: ['french', 'wagashi', 'sakeBottle', 'coffee3'], opens: 'アルバム',
      dismiss: { label: '閉じる', a11y: 'アルバムの知らせを閉じる' },
    },
    achievements: {
      type: 'achievements', head: 'しるし', title: 'しるしを2つ獲得しました',
      note: 'HINAMI に新しいしるしが加わり、これまでの記録で獲得しました。', seal: { subject: 'パン', date: '26.12.07' },
      opens: 'しるしの一覧', dismiss: { label: '閉じる' },
    },
    hint: {
      type: 'hint', head: 'はじめに', title: '撮るだけで残ります',
      note: '下の金の丸を押すと、カメラが開きます。長く押すと、写真なしで残せます。', opens: null,
      dismiss: { label: '閉じる' },
    },
  }

  /** The three cards drawn in full phones, then the rest in short phones. */
  const mainCards = ['feeling', 'yearly', 'notice']
  const otherCards = ['feelingFirst', 'best', 'album', 'achievements', 'hint']
  const capOf = {
    feeling: '好みの1問 (あとで / 好みに入れない)', yearly: '毎年の楽しみ (閉じる / もう出さない)', notice: 'お知らせ (閉じる)',
    feelingFirst: '好みの1問 (はじめて)', best: 'ランキングが替わりました', album: 'アルバムを作成しました',
    achievements: 'さかのぼって獲得したしるし', hint: 'はじめのヒント',
    feelingLong: '名前が長い品 (好みに入れないを押したあと)', yearlyLong: '名前が長い品 (もう出さないを押したあと)',
  }

  /**
   * The card's lead: one photo, one seal or one small album (60pt column).
   * @param {object} card - Card data.
   * @param {number} [size] - Photo size.
   * @returns {HTMLElement | null} The lead.
   */
  function lead(card, size = 60) {
    if (card.photo) return el(`<img alt="" src="${photo(card.photo, size)}" style="width:${size}px;height:${size}px">`)
    if (card.seal) return el(`<div class="seal"><b>${card.seal.subject}</b><span>${card.seal.date}</span></div>`)
    if (card.photos) return el(`<div class="minialbum"><img alt="" src="${photo(card.photos[0], 30)}"></div>`)
    return null
  }

  /**
   * The phone's screen around the card: status bar, top bar, two days, the strip and the tab bar.
   * @param {boolean} short - Leave out the bottom bars (short phones for the other cards).
   * @returns {string} Markup.
   */
  function screenHtml(short) {
    const meal = (place, meta, keys) =>
      `<div class="entry"><div class="h"><b>${place}</b><span>${meta}</span></div><div class="thumbs">${keys.map((k) => `<img alt="" src="${photo(k, 116)}">`).join('')}</div></div>`
    return `
      <div class="status"><span>13:05</span><span class="icons">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".4"/></svg>
      </span></div>
      <div class="scroller"><div class="screen-body">
        <div class="topbar"><span class="logo">HINAMI</span><span class="actions">
          <span class="viewswitch glass"><span class="on">${icons.days}</span><span>${icons.cal}</span><span>${icons.map}</span></span>
          <span class="circle glass">${icons.gear}</span></span></div>
        <div class="slot"></div>
        <div class="days">
          <section class="day"><h3 class="dayh"><span class="p">今日</span><span class="s">12月8日 月曜日</span></h3>
            ${meal('喫茶 ゆげ', '9:10 · 西荻窪', ['coffee', 'bread'])}</section>
          <section class="day"><h3 class="dayh"><span class="p">昨日</span><span class="s">12月7日 日曜日</span></h3>
            ${meal('酒処 蔵や', '19:30 · 神楽坂 · お品書き', ['sakeBottle', 'izakaya', 'yakitori'])}
            ${meal('麺屋 ひかり', '12:30 · 神保町', ['ramen', 'gyoza'])}</section>
        </div>
      </div></div>
      ${short ? '' : `
      <div class="strip glass"><span class="pics"><img alt="" src="${photo('coffee', 34)}"><img alt="" src="${photo('bread', 34)}"></span>
        <span class="txt"><small>前の食事</small><b>喫茶 ゆげ</b><i>今日 9:10</i></span><span class="cam">${icons.camera}</span></div>
      <div class="tabrow"><div class="tabbar glass">
        <span class="tab on">${icons.days}日々</span><span class="tab">${icons.taste}好み</span><span class="tab">${icons.friends}友だち<i class="badge">4</i></span>
      </div><span class="circle glass search">${icons.search}</span></div>
      <div class="homebar"></div>`}`
  }

  /** Every concept, in the order added. */
  const concepts = []

  /**
   * Draws one phone with one concept and one card. Every action is live; 「もう一度」 redraws it.
   * @param {object} c - The concept.
   * @param {string} cardKey - Which card.
   * @param {boolean} short - A short phone (the other cards).
   * @returns {HTMLElement} The cell (caption and phone).
   */
  function cell(c, cardKey, short) {
    const wrap = el(`<div class="cell"><div class="cap"><span>${capOf[cardKey]}</span><button type="button">↺ もう一度</button></div></div>`)
    const draw = (fresh) => {
      const card = { ...cards[cardKey] }
      const old = wrap.querySelector('.phone')
      const dark = document.body.dataset.theme === 'dark'
      const ph = el(`<div class="phone ${dark ? 'dark' : 'light'} k-${c.key}" style="${short ? 'height:430px;border-radius:56px 56px 18px 18px' : ''}">${screenHtml(short)}</div>`)
      const slot = ph.querySelector('.slot')
      const api = makeApi(c, card, ph, slot, () => draw(false), dark, wrap.querySelector('.cap'))
      const node = c.render(card, api)
      if (node) slot.append(node)
      c.setup?.(api)
      // A card that starts as already put away (the one-line receipt); 取り消す brings the card back
      if (fresh && card.startAs === 'never') api.never()
      if (old) old.replaceWith(ph)
      else wrap.append(ph)
    }
    wrap.querySelector('button').addEventListener('click', () => draw(true))
    draw(true)
    return wrap
  }

  /**
   * The helpers a concept gets for one phone.
   * @returns {object} The api (see README.md).
   */
  function makeApi(c, card, ph, slot, redraw, dark, cap) {
    const api = {
      card, dark, phone: ph, slot, scroller: ph.querySelector('.scroller'), body: ph.querySelector('.screen-body'),
      photo, el, icons, lead, redraw,
      // What happened, said on the caption above the phone: a note of the sketch, not the app's UI
      // (the app has no toasts; its notices go to the strip above the tab bar)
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
      stamps(opts = {}) {
        const box = el(`<div class="stamps ${opts.className ?? ''}"></div>`)
        for (const a of card.answers ?? []) {
          const b = el(`<button type="button" class="fst"><i class="fr"></i><span>${a}</span></button>`)
          b.addEventListener('click', (e) => {
            e.stopPropagation()
            if (box.dataset.done) return
            box.dataset.done = '1'
            b.classList.add('on')
            api.answer(a)
          })
          box.append(b)
        }
        return box
      },
      answer(label) { setTimeout(() => api.finish('answered', label), 450) },
      later() { api.finish('later') },
      close() { api.finish('closed') },
      never() { api.finish('never') },
      open() { api.toast(card.opens ? `→ ${card.opens}を開く` : '開く先はありません') },
      finish(kind, label) {
        const custom = c.after?.(kind, card, api, label)
        if (custom !== undefined) return
        if (kind === 'never') {
          const r = el(`<div class="receipt"><span>${card.never.receipt}</span><button type="button">取り消す</button></div>`)
          r.querySelector('button').addEventListener('click', redraw)
          api.replace(r)
          return
        }
        api.collapse()
        api.toast(kind === 'answered' ? `「${label}」を付けました` : `${card.dismiss.label}: いまは片付けました`)
      },
      replace(node) { slot.replaceChildren(node) },
      collapse() {
        const h = slot.offsetHeight
        slot.style.cssText = `max-height:${h}px;overflow:hidden;transition:max-height .35s,opacity .25s,margin .35s`
        requestAnimationFrame(() => { slot.style.maxHeight = '0px'; slot.style.opacity = '0'; slot.style.marginTop = '0' })
      },
    }
    return api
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
        let style = document.getElementById(`css-${c.key}`)
        if (!style && c.css) {
          style = el(`<style id="css-${c.key}"></style>`)
          style.textContent = c.css
          document.head.append(style)
        }
        const sec = el(`<section class="concept" id="${c.key}">
          <div class="ch"><span class="letter">${letter}</span><h2>${c.name}</h2>${c.lens ? `<span class="lens">${c.lens}</span>` : ''}</div>
          <p class="idea">${c.idea ?? ''}</p>
          ${c.points?.length ? `<ul class="points">${c.points.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}
          ${c.refs?.length ? `<p class="refs">事例: ${c.refs.join(' / ')}</p>` : ''}
          ${c.verdict ? `<p class="verdict">${c.verdict}</p>` : ''}
          <div class="row main"></div><div class="row more"></div></section>`)
        for (const k of mainCards) sec.querySelector('.row.main').append(cell(c, k, false))
        for (const k of [...otherCards, ...(c.extraCards ?? [])]) sec.querySelector('.row.more').append(cell(c, k, true))
        root.append(sec)
        nav.append(el(`<a href="#${c.key}">${letter}. ${c.name}</a>`))
      }
    }
  }

  window.Sketch = { add, render, cards, photo, el, icons, lead, concepts }
})()
