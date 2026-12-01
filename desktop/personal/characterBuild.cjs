const fs = require('node:fs/promises');
const path = require('node:path');
const { parse } = require('./gvas.cjs');

async function characterBuild(folder, hero) {
  const files = (await fs.readdir(folder)).filter((f) => /^BO_Char_[a-f0-9]{32}\.sav$/i.test(f));
  const matches = [];
  for (const file of files) {
    try {
      const full = path.join(folder, file);
      const stat = await fs.stat(full);
      if (stat.size > 16 * 1024 * 1024) continue;
      const r = parse(await fs.readFile(full)).props.Record;
      if (r.Summary.Name !== hero.name || (hero.role && r.Summary.ClassId !== hero.role)) continue;
      const valid = (x) => typeof x === 'string' && x.length <= 96 && x && x !== 'None';
      matches.push({
        name: hero.name,
        role: r.Summary.ClassId,
        build: {
          at: Math.trunc(stat.mtimeMs),
          level: r.Summary.Level,
          main: valid(r.MainSkillPin) ? r.MainSkillPin : '',
          skills: (r.Sockets || [])
            .filter((s) => valid(s.SkillId))
            .slice(0, 32)
            .map((s) => [s.SkillId, ...(s.Supports || []).filter(valid).slice(0, 8)]),
          gear: (r.Items || [])
            .filter((i) => valid(i.EquippedSlot) && valid(i.BaseID))
            .slice(0, 40)
            .map((i) => [i.EquippedSlot, valid(i.UniqueID) ? i.UniqueID : i.BaseID]),
        },
      });
    } catch {
      /* A save can be replaced while the game is writing it. */
    }
  }
  return matches.length === 1 ? matches[0] : undefined;
}
module.exports = { characterBuild };
