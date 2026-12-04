const fs = require('node:fs/promises');
const { createHash } = require('node:crypto');
const path = require('node:path');
const gvas = require('./gvas.cjs');

function reportGameLeague(id, publicIds) {
  if (publicIds.includes(id)) return id;
  if (typeof id === 'string' && /^cl-[a-f0-9]+$/i.test(id))
    return 'private-' + createHash('sha256').update(id).digest('hex').slice(0, 16);
}

async function characterBuild(folder, hero, gameLeague, publicIds = []) {
  // A name alone never identifies the source league of a build.
  if (!gameLeague) return;
  const files = (await fs.readdir(folder)).filter((f) => /^BO_Char_[a-f0-9]{32}\.sav$/i.test(f));
  const matches = [];
  for (const file of files) {
    try {
      const full = path.join(folder, file);
      const stat = await fs.stat(full);
      if (stat.size > 16 * 1024 * 1024) continue;
      const r = gvas.parse(await fs.readFile(full)).props.Record;
      if (r.Summary.League !== gameLeague) continue;
      if (r.Summary.Name !== hero.name || (hero.role && r.Summary.ClassId !== hero.role)) continue;
      const valid = (x) => typeof x === 'string' && x.length <= 96 && x && x !== 'None';
      const equipped = (r.Items || [])
        .filter((item) => valid(item.EquippedSlot) && valid(item.BaseID))
        .slice(0, 40);
      matches.push({
        name: hero.name,
        role: r.Summary.ClassId,
        build: {
          gameLeague: reportGameLeague(r.Summary.League, publicIds),
          at: Math.trunc(stat.mtimeMs),
          level: r.Summary.Level,
          main: valid(r.MainSkillPin) ? r.MainSkillPin : '',
          gemLevels:
            r.GemLevels &&
            Object.fromEntries(
              (r.Sockets || [])
                .filter((s) => valid(s.SkillId))
                .slice(0, 32)
                .map((s) => [s.SkillId, r.GemLevels[s.SkillId]])
                .filter(([, level]) => Number.isSafeInteger(level) && level > 0),
            ),
          skills: (r.Sockets || [])
            .filter((s) => valid(s.SkillId))
            .slice(0, 32)
            .map((s) => [s.SkillId, ...(s.Supports || []).filter(valid).slice(0, 8)]),
          gear: equipped.map((i) => [i.EquippedSlot, valid(i.UniqueID) ? i.UniqueID : i.BaseID]),
          atlasNodes: Array.isArray(r.RiftMap?.RivenAtlas103)
            ? r.RiftMap.RivenAtlas103.filter(valid)
            : undefined,
          passives: (r.PassiveNodeIds || []).filter(valid),
          items: equipped.map((i) => ({
            slot: i.EquippedSlot,
            base: i.BaseID,
            unique: valid(i.UniqueID) ? i.UniqueID : '',
            name: valid(i.Name) ? i.Name : '',
            rarity: i.Rarity,
            quality: i.Quality,
            baseGrade: i.BaseGrade95,
            runes: (i.Runes || []).filter(valid),
            affixes: (i.Affixes || [])
              .filter((a) => valid(a.AffixId))
              .map((a) => ({
                id: a.AffixId,
                tier: a.Tier,
                v: a.Value,
                v2: a.Value2,
              })),
          })),
        },
      });
    } catch {
      /* A save can be replaced while the game is writing it. */
    }
  }
  return matches.length === 1 ? matches[0] : undefined;
}
module.exports = { characterBuild, reportGameLeague };
