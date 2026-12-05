// Only curated names are linked; a substring of a longer name never leads to a different article.
export const patchTermTargets = [
  ['mechanics', 'cogfall-yards', 'The Cogfall Yards', 'Cogfall Yards'],
  ['mechanics', 'gnomes', 'The Gnome Realms', 'Gnome Realms', '侏儒王国'],
  ['mechanics', 'riven-atlas', 'Riven Atlas', 'Атлас', 'Атласа', '裂隙地图集'],
  [
    'mechanics',
    'summit-eighth-sigil-slot',
    'the Summit',
    'Summit',
    'Uber Pinnacles',
    'Uber Pinnacle',
    '超级巅峰首领',
  ],
  ['sigils', 'rupture-sigils', 'Tempered Sigils', 'закалённые сигилы', '淬炼印记', '강화 인장'],
  ['bestiary', 'bestiary-sunscar_colossus93', 'Sunscar Colossus'],
  ['gems', 'power_shot', 'Power Shot', 'Piercing Shot', '强力射击'],
  ['gems', 'split_shot', 'Split Shot', '分裂射击'],
  ['gems', 'arc', 'Chain Lightning', '连锁闪电'],
  ['gems', 'frost_nova', 'Frost Nova', '冰霜新星'],
  ['gems', 'fuse_arrow', 'Fuse Arrow'],
  ['gems', 'ground_slam', 'Ground Slam'],
  ['gems', 'earthshatter', 'Earthshatter'],
  ['gems', 'grave_reap', 'Gravereap'],
  ['gems', 'leap_slam', 'Leap Slam'],
  ['gems', 'arrow_rain', 'Rain of Arrows'],
  ['gems', 'caustic_arrow', 'Caustic Arrow'],
  ['gems', 'sentence_of_rot', 'Sentence of Rot'],
  ['codex', 'dragonling-paladin_a2_hammerbearer_war', 'Orbit of the Forge'],
  ['passiveNodes', 'passive-aegis_rebuke', 'Aegis Rebuke'],
  ['passiveNodes', 'passive-oath_of_the_red_harvest', 'Oath of the Red Harvest'],
  ['passiveNodes', 'passive-r113_persona_rang_wildquiver', 'Wild Quiver'],
  ['uniqueItems', 'unique-halo_of_the_restless_saint', 'Halo of the Restless Saint'],
  ['uniqueItems', 'unique-heart_of_the_white_silence', 'Heart of the White Silence'],
  [
    'uniqueItems',
    'unique-community_wild_trogs_thunderchord',
    "Wild Trog's Thunderchord",
    'Wild Trog’s Thunderchord',
  ],
  ['uniqueItems', 'unique-the_oath_unspoken', 'The Oath Unspoken'],
];

const names = new Map(
  patchTermTargets.flatMap(([category, id, ...labels]) =>
    labels.map((label) => [label.toLowerCase(), { category, id }]),
  ),
);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = new RegExp(
  '(?<![\\p{Script=Latin}\\p{Script=Cyrillic}\\p{N}_])(' +
    [...names.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escape)
      .join('|') +
    ')(?![\\p{Script=Latin}\\p{Script=Cyrillic}\\p{N}_])',
  'giu',
);

export function patchTermSegments(text, catalog) {
  return text.split(pattern).map((text, index) => {
    const target = index % 2 ? names.get(text.toLowerCase()) : undefined;
    return {
      text,
      entry:
        target && catalog.find((row) => row.category === target.category && row.id === target.id),
    };
  });
}
