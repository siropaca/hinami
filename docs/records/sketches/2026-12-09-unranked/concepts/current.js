// The app as it is now (reference): tiers by 好み, a rank column on every line, a short rule where
// no number is printed yet. Drawn with every tier open here, so each reason for having no rank shows.
Sketch.add({
  key: 'current',
  group: 'ref',
  name: 'いまのアプリ',
  lens: '比べるため',
  idea: '好みの段ごとに、番号の列 → 写真 → 名前と並べる。まだ順位のない品は、理由によらず、番号の所に短い線を引く (2026-12-09 の 2 回目の直し)。アプリでは大好きと好きの上 3 品だけを見せて残りを畳むが、ここでは順位のない理由がどれも見えるよう、全部を開いて描く。',
  css: `
    .k-current .tier + .tier { margin-top: 16px; }
    .k-current .th { display: flex; align-items: baseline; gap: 8px; margin-bottom: 4px; }
    .k-current .th b { font-family: "Hiragino Mincho ProN", serif; font-weight: 400; font-size: calc(16px * var(--t)); }
    .k-current .th span { font-size: calc(12px * var(--t)); color: var(--sub); }
    .k-current .rr { display: flex; align-items: center; gap: 12px; padding: 8px 0; width: 100%; }
    .k-current .slotr { width: 52px; flex: none; display: flex; justify-content: center; align-items: center; min-height: 34px; }
    .k-current .dash { width: 19px; height: 1.5px; background: var(--sub); opacity: .6; }
    .k-current .rr .t { flex: 1; min-width: 0; }
    .k-current .rr .n { font-family: "Hiragino Mincho ProN", serif; font-size: calc(16px * var(--t)); line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
    .k-current .rr .s { font-size: calc(12px * var(--t)); color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
    .k-current .more { display: block; margin: 8px 0 0 auto; }
  `,
  render(k, api) {
    const sec = api.el(`<section class="section">${api.heading('自分の順位', { action: '比べる' })}<div class="tiers"></div></section>`)
    const box = sec.querySelector('.tiers')
    let open = true
    const draw = () => {
      box.replaceChildren()
      const head = k.tiers.filter((t) => t.feeling === 'love' || t.feeling === 'like')
      const tiers = open ? k.tiers : head
      let hidden = 0
      for (const t of k.tiers) hidden += head.includes(t) ? Math.max(0, t.entries.length - 3) : t.entries.length
      for (const t of tiers) {
        const tier = api.el(`<div class="tier"><div class="th"><b>${t.label}</b><span>${t.entries.length}品</span></div></div>`)
        for (const x of open ? t.entries : t.entries.slice(0, 3)) {
          const mark = api.rank(x.rank, 32) || '<span class="dash"></span>'
          tier.append(api.el(`<button type="button" class="rr" data-open="${x.id}"><span class="slotr">${mark}</span>${api.thumb(x, 54)}<span class="t"><span class="n">${x.times > 1 ? `${x.name}  ×${x.times}` : x.name}</span><span class="s">${x.place} · ${x.date}</span></span></button>`))
        }
        box.append(tier)
      }
      if (hidden > 0 && !open) {
        const more = api.el(`<button type="button" class="link more">ほか${hidden}品を見る</button>`)
        more.dataset.handled = '1'
        more.addEventListener('click', () => { open = true; draw() })
        box.append(more)
      }
    }
    draw()
    return sec
  },
})
