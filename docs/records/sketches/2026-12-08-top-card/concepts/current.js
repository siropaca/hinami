// The card as it is in the app today, to compare against. Not a proposal.
Sketch.add({
  key: 'current',
  group: 'ref',
  name: 'いまのカード',
  idea: '1 行目の右に、片付ける言葉を 1 つだけ置いています。好みの1問には「好みに入れない」の置き場がありません。',
  render(card, api) {
    const opens = card.type !== 'feeling' && card.opens
    const n = api.el(`<div class="card" ${opens ? 'role="button"' : ''}>
      <div class="head" style="padding-right:64px">${card.head}</div>
      <div class="rowx">${api.lead(card) ? '<div class="lead"></div>' : ''}<div class="words"><div class="title">${card.title}</div>${card.note || card.aside ? `<div class="note">${card.note ?? card.aside}</div>` : ''}</div>${opens ? `<span class="fwd">${api.icons.forward}</span>` : ''}</div>
      <button type="button" class="dismiss">${card.type === 'yearly' ? card.never.label : card.dismiss.label}</button></div>`)
    const l = api.lead(card)
    if (l) n.querySelector('.lead').append(l)
    if (card.answers) n.append(api.stamps())
    if (opens) n.addEventListener('click', () => api.open())
    n.querySelector('.dismiss').addEventListener('click', (e) => {
      e.stopPropagation()
      if (card.type === 'yearly') api.never()
      else api.later()
    })
    return n
  },
})
