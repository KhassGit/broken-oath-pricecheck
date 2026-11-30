export function modifierScore(label, query) {
  const text = label.toLowerCase();
  const input = query.trim().toLowerCase();
  const fuzzy = input.startsWith('*');
  const parts = (fuzzy ? input.slice(1) : input).trim().split(/\s+/).filter(Boolean);
  let score = 0;
  const words = text.split(/[^\p{L}\p{N}]+/u);
  for (const part of parts) {
    if (text.includes(part)) {
      if (fuzzy) score += words.includes(part) ? 4 : 2;
      continue;
    }
    if (
      !fuzzy ||
      !words.some((word) => {
        if (word[0] !== part[0]) return false;
        let index = 0;
        for (const letter of word) if (letter === part[index]) index++;
        return index === part.length;
      })
    )
      return -1;
  }
  return score;
}
