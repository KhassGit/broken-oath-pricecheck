import { combatSourceTables } from './damageTypes.js';

const effects = [
  [
    'poison',
    'Poison|Отравление|中毒|중독',
    ['Poisons', 'Poisoned', 'яд', 'отравления'],
    /\bpoison(?:s|ed|ing)?\b/i,
    'damage-poison',
    'Deep Wounds gives the supported skill +40% to Damage over Time Multiplier. This scales its Poison ticks while leaving its hit damage unchanged.|Deep Wounds даёт связанному умению +40% к множителю периодического урона. Это усиливает тики отравления. Урон самого попадания остаётся прежним.',
  ],
  [
    'ignite',
    'Ignite|Поджог|点燃|점화',
    ['Ignites', 'Ignited', 'Igniting', 'поджога'],
    /\bignit(?:e|es|ed|ing)\b/i,
    'damage-fire',
    'Contagious Flame adds 15% chance to Ignite with Fire hits. When the burning enemy dies, the Ignite spreads within 4.5 metres. Each second it can also spread to the nearest enemy within 3 metres.|Contagious Flame добавляет 15% шанса поджечь огненным попаданием. Когда горящий враг погибает, поджог распространяется в радиусе 4,5 метра. Раз в секунду он также может перейти на ближайшего врага в пределах 3 метров.',
  ],
  [
    'bleed',
    'Bleeding|Кровотечение|流血|출혈',
    ['Bleed', 'Bleeds', 'кровотечения'],
    /\bbleed(?:s|ing)?\b/i,
    'damage-physical',
    'Rend gives physical hits a 50% chance to cause Bleeding and grants 30% more Bleeding damage. With this support, slams and critical hits deal 50% of the next 4 seconds of Bleeding at once.|С поддержкой Rend физическое попадание вызывает кровотечение с шансом 50%, а кровотечение наносит на 30% больше урона. С этой поддержкой Slam и критическое попадание сразу наносят половину урона кровотечения за следующие 4 секунды.',
  ],
];
const dot = 'codex-dot';
export const ailmentPages = effects.map(([key, title, aliases, term, damage, example]) => ({
  id: 'ailment-' + key,
  category: 'codex',
  group: 'glossary',
  title,
  aliases,
  keys: aliases.join(' '),
  recipe: title.split('|')[0],
  imageSrc: './currency/oathshard.png',
  headings: [
    'Damage over time|Периодический урон',
    'Support gem interaction|Эффект камня поддержки',
  ],
  paragraphs: [
    'Ticks deal damage independently of hits. On-hit effects and leech require a hit.|Тики наносят урон отдельно от попаданий. Для срабатывания эффектов при попадании и похищения требуется попадание.',
    example,
  ],
  related: [dot, damage],
  damageTables: combatSourceTables(term),
}));
export const dotDetails = {
  headings: ['Ticks|Тики', 'Scaling|Как усилить урон'],
  paragraphs: [
    'Poison, Ignite and Bleed deal damage in ticks. Ticks do not trigger on-hit effects or leech.|Отравление, поджог и кровотечение наносят урон тиками. Тики не активируют эффекты при попадании и похищение.',
    'Damage over time and the corresponding ailment modifiers increase tick damage. Critical strikes do not directly increase it. Deep Wounds gives the supported skill +40% to Damage over Time Multiplier.|Модификаторы периодического урона и соответствующего состояния усиливают тики. Критический удар сам по себе их не усиливает. Deep Wounds даёт связанному умению +40% к множителю периодического урона.',
  ],
  imageSrc: './currency/oathshard.png',
  damageTables: combatSourceTables(/\bdamage over time\b/i),
};
