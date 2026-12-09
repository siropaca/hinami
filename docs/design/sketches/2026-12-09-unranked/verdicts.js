// What the reviews said of each concept: [group, letter, verdict]. Concepts in a group not listed in groups.js are not drawn.
;(() => {
  const v = {
    current: ['ref', 'いま', null],
  }
  for (const c of Sketch.concepts) {
    const x = v[c.key]
    if (!x) continue
    c.group = x[0]
    c.letter = x[1]
    c.verdict = x[2]
  }
})()
