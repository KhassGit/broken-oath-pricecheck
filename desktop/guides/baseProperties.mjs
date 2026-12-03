import index from './gameIndex.json' with { type: 'json' };
import { translate } from './catalog.mjs';

const bases = new Map(index.bases.map((base) => [base.id, base]));
const labels = {
  DamageMin: 'Damage|Урон|伤害|피해',
  AttacksPerSecond: 'Attacks per second|Атак в секунду|每秒攻击次数|초당 공격',
  Crit: 'Critical chance|Шанс критического удара|暴击率|치명타 확률',
  Armour: 'Armour|Броня|护甲|방어도',
  Evasion: 'Evasion|Уклонение|闪避|회피',
  EnergyShield: 'Energy Shield|Энергетический щит|能量护盾|에너지 보호막',
  Block: 'Block|Блок|格挡|막기',
};
export function baseProperties(id, language) {
  const stats = bases.get(id)?.stats;
  if (!stats) return [];
  return Object.entries(labels).flatMap(([key, label]) => {
    if (stats[key] == null) return [];
    let value = String(stats[key]);
    if (key === 'DamageMin' && stats.DamageMax != null) value += '–' + stats.DamageMax;
    if (key === 'Block' || key === 'Crit') value += '%';
    return [translate(label, language) + ' · ' + value];
  });
}
