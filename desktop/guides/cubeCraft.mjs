import vowRules from './vowRules.json' with { type: 'json' };
import { rollMagic, awaken, infuseIdol } from './idolRoute.mjs';
import { nextPool } from './idolProgression.mjs';
import { rollLine } from './idolSimulator.mjs';

export function formatLine(r) {
  return r.label.replace(/\bX\b/g, r.roll).replace(/\bY\b/g, r.roll2 ?? 0);
}
export function fits(mod, base) {
  return (
    (!mod.tags.length || mod.tags.some((t) => base.tags.includes(t))) &&
    !mod.exclude.some((t) => base.tags.includes(t))
  );
}
function randomValue(lo, hi) {
  const scale = 10 ** Math.max(...[lo, hi].map((n) => (String(n).split('.')[1] || '').length));
  return (
    (Math.round(lo * scale) +
      Math.floor(Math.random() * (Math.round(hi * scale) - Math.round(lo * scale) + 1))) /
    scale
  );
}
export function poolsFor(mods) {
  const pool = mods
    .map((m) => ({
      ...m,
      name: m.label,
      tiers: Object.entries(m.tiers)
        .filter(([rank, t]) => Number(rank) > 0 && t[5] > 0)
        .map(([rank, t]) => ({ rank: Number(rank), weight: t[5], min: t[0], max: t[1] })),
    }))
    .filter((m) => m.tiers.length);
  return Object.fromEntries(
    ['Prefix', 'Suffix'].map((side) => [side, pool.filter((m) => m.side === side)]),
  );
}
export function simulateCraft(ctx) {
  const { recipe, pools, mods, rows, donors, family, level, unique, material, product, marked } =
    ctx;
  const lines = rows.map((r) => ({ id: r.id, rank: r.tier, text: formatLine(r) }));
  const all = [...pools.Prefix, ...pools.Suffix];
  const out = (lines, extra = '') => ({ lines, extra });
  const text = (s) => ({ id: s, text: s });
  const enrich = (line) => {
    const mod = mods.find((m) => m.id === line.id);
    if (!mod || !line.text.includes('Y')) return line;
    const t = mod.tiers[line.rank];
    return { ...line, text: line.text.replace('Y', randomValue(t[2], t[3])) };
  };
  switch (recipe) {
    case 'Restring':
      return out(rollMagic(pools).map(enrich));
    case 'Family Infusing':
      return out(infuseIdol(pools, lines, family)?.lines || lines);
    case 'Awakening':
      return out(awaken(pools, lines, level).lines);
    case 'Idol Tempering':
      return out(lines.map((l) => rollLine(all.filter((m) => m.id === l.id))).filter(Boolean));
    case 'Idol Filling': {
      const l = rollLine(nextPool(pools, lines));
      return out(l ? [...lines, l] : lines);
    }
    case 'Idol Binding':
    case 'Vowbinding: a Vow': {
      const allowed =
        recipe === 'Idol Binding'
          ? new Set(nextPool(pools, lines).map((m) => m.id))
          : new Set(
              mods
                .filter(
                  (m) => !unique.lines.some((l) => JSON.stringify(l.key) === JSON.stringify(m.key)),
                )
                .map((m) => m.id),
            );
      const eligible = donors.filter(
        (r) =>
          allowed.has(r.id) &&
          !r.group.toLowerCase().includes('oathsworn') &&
          !/afterimages|orbiting projectiles|additional projectile/i.test(r.label),
      );
      const best = eligible.filter((r) => r.tier === Math.min(...eligible.map((m) => m.tier)));
      const original = recipe === 'Idol Binding' ? lines : ctx.uniqueLines;
      if (best.length !== 1)
        return {
          lines: original,
          error: best.length ? 'tie' : 'ineligible',
          candidates: best.map(formatLine),
        };
      const winner = best[0];
      return out(
        [...original, { id: winner.id, rank: winner.tier, text: formatLine(winner) }],
        recipe === 'Vowbinding: a Vow' && ctx.vowNumber > 1
          ? 'Vow ' +
              ctx.vowNumber +
              ' · ' +
              Math.round(vowRules.Shares[ctx.vowNumber - 1] * 100) +
              '%'
          : '',
      );
    }
    case 'Socket Boring':
      return out(lines, '+1 socket');
    case 'Vowbinding: the Mark':
      return out(ctx.uniqueLines, marked?.implicit.join(' · '));
    case 'Red Reawakening':
      return out(
        unique.lines.map((l, i) => ({
          id: String(i),
          text: l.label.replace(/\bX\b/g, randomValue(l.lo, l.hi)),
        })),
      );
    case 'Jewel Polishing':
      return out([text(product)]);
    case 'Rune Pressing': {
      const pool = ctx.jewels.filter((j) => j.tier === material.tier + 1);
      return out([text(pool[Math.floor(Math.random() * pool.length)].name)]);
    }
    case 'Family Imbuing':
    case 'Family Reforge': {
      if (!all.some((m) => m.families.includes(family))) return { lines, error: 'ineligible' };
      for (let i = 0; i < 200; i++) {
        const roll =
          recipe === 'Family Imbuing' ? rollMagic(pools) : awaken(pools, [], level).lines;
        if (roll.some((l) => mods.find((m) => m.id === l.id)?.families.includes(family)))
          return out(roll.map(enrich));
      }
      return { lines, error: 'ineligible' };
    }
  }
}
