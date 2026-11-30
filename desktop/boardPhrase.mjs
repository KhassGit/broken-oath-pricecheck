const observed = new Map([
  ['increased effect of your curses', 'Curs'],
  ['increased effect of your vows', 'Vo'],
  ['fire resistance', 'Fire Re'],
  ['increased mana regeneration rate', 'Mana Re'],
  ['to intelligence', 'Int'],
  ['to level of all skill gems', 'Skill G'],
]);

// The board accepts partial English phrases. Seven characters is a candidate
// length observed on two stats; the preview lets players review or edit it.
function fragments(literal) {
  const terms = [];
  for (const match of literal.matchAll(/\b[A-Za-z]{2,}/g)) {
    if (
      /^(?:increased|reduced|more|less|to|your|the|of|have|has|are|deal|deals|and|with|when|while|maximum|minimum|you|gain|on|per|for|as|all)$/i.test(
        match[0],
      )
    )
      continue;
    const term = literal.slice(match.index, match.index + 7).trimEnd();
    if (!terms.includes(term)) terms.push(term);
  }
  return terms;
}

export function boardPhrase(literal, catalog) {
  if (!literal) return literal;
  const known = observed.get(literal.toLowerCase());
  if (known) return known;
  // Count possible substring collisions among the labels available for this search.
  // Prefer the earliest fragment on ties so suggestions are deterministic.
  let best;
  let fewest = Infinity;
  for (const candidate of fragments(literal)) {
    const key = candidate.toLowerCase();
    let matches = 0;
    for (const label of catalog) {
      if (label.includes(key) && ++matches >= fewest) break;
    }
    if (matches < fewest) {
      best = candidate;
      fewest = matches;
    }
  }
  return best || literal;
}
