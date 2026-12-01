<script setup>
import CraftKeywords from './CraftKeywords.vue';
import LeagueUsage from '../LeagueUsage.vue';
import EntryArt from './EntryArt.vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import FlaskPool from './FlaskPool.vue';
import { defences } from './combatEntries';
import { computed } from 'vue';
const props = defineProps({ entry: Object });
const requirements = new Set(['Level', 'ReqStr', 'ReqDex', 'ReqInt']);
const baseStats = computed(() => {
  const stats = { ...props.entry.stats };
  for (const key of requirements) delete stats[key];
  if (stats.DamageMin != null && stats.DamageMax != null) {
    const damage = stats.DamageMin + '–' + stats.DamageMax;
    delete stats.DamageMin;
    delete stats.DamageMax;
    return { Damage: damage, ...stats };
  }
  return stats;
});
const displayStats = computed(() => {
  if (props.entry.category === 'bases') return baseStats.value;
  const stats = { ...props.entry.stats };
  if (stats.SpellMin != null && stats.SpellMax != null) {
    const range = stats.SpellMin + '–' + stats.SpellMax;
    delete stats.SpellMin;
    delete stats.SpellMax;
    return { SpellDamage: range, ...stats };
  }
  return stats;
});
defineEmits(['read', 'builds', 'tag']);
const msg = (t) => translate(t, locale.value);
const labels = {
  Damage: 'Damage|Урон|伤害|피해',
  Level: 'Required level|Требуемый уровень',
  DamageMin: 'Minimum damage|Минимальный урон',
  DamageMax: 'Maximum damage|Максимальный урон',
  AttacksPerSecond: 'Attacks per second|Атак в секунду',
  Crit: 'Critical chance (%)|Шанс крита (%)',
  ReqStr: 'Required Strength|Требуется силы',
  ReqDex: 'Required Dexterity|Требуется ловкости',
  ReqInt: 'Required Intelligence|Требуется интеллекта',
  ManaMultiplier: 'Mana multiplier|Множитель маны',
  ManaCost: 'Base mana cost|Базовая стоимость маны',
  WeaponKinds: 'Weapons|Оружие',
  ExcludeTags: 'Excluded tags|Исключённые теги',
  SpellDamage: 'Base spell damage|Базовый урон чар|基础法术伤害|기본 주문 피해',
  SpellMin: 'Base spell damage (min)|Базовый урон чар (мин.)',
  SpellMax: 'Base spell damage (max)|Базовый урон чар (макс.)',
  Effectiveness: 'Weapon damage multiplier|Множитель урона оружия',
  CastTime: 'Cast time (s)|Время применения (с)',
  Cooldown: 'Cooldown (s)|Перезарядка (с)',
  Delivery: 'Skill mechanic|Механика умения|技能机制|스킬 방식',
  Attribute: 'Attribute|Атрибут|属性|능력치',
  DamageType: 'Damage type|Тип урона',
  EnergyShield: 'Energy shield|Энергетический щит',
};
</script>
<template>
  <article class="entry" :class="{ base: entry.category === 'bases' }">
    <header>
      <EntryArt :entry="entry" />
      <div>
        <small>{{
          entry.gameBuild
            ? 'Broken Oath · Build ' + entry.gameBuild
            : entry.kind ||
              msg(
                entry.group === 'support' ? 'Support gem|Гем поддержки' : 'Skill gem|Активный гем',
              )
        }}</small>
        <h1>{{ entry.name }}</h1>
      </div>
    </header>
    <p v-if="entry.desc">
      <CraftKeywords :text="entry.desc" :current="entry" @read="$emit('read', $event)" />
    </p>
    <h3 v-if="entry.group === 'support' && entry.tags.length">
      {{ msg('Requires any tag|Нужен один из тегов') }}
    </h3>
    <div class="tags">
      <button
        type="button"
        v-for="tag in entry.tags"
        :key="tag"
        @click="$emit('tag', tag)"
        :class="{ special: tag === 'CoreTouched' }"
      >
        {{ tag.replace(/([a-z])([A-Z])/g, '$1 $2') }}
      </button>
    </div>
    <div
      v-if="
        entry.category === 'bases' &&
        Object.keys(entry.stats || {}).some((k) => requirements.has(k))
      "
      class="requirements"
    >
      <strong>{{ msg('Requirements|Требования|需求|요구 사항') }}</strong>
      <template v-for="key in requirements" :key="key"
        ><span v-if="entry.stats[key] != null"
          >{{ msg(labels[key]).replace(/^(Required |Требуемый |Требуется )/i, '') }}
          <b>{{ entry.stats[key] }}</b></span
        ></template
      >
    </div>
    <dl :class="{ gemStats: entry.category === 'gems' }" v-if="Object.keys(displayStats).length">
      <div v-for="(value, key) in displayStats" :key="key">
        <dt>{{ msg(labels[key] || key) }}</dt>
        <dd>{{ Array.isArray(value) ? value.join(', ') : value }}</dd>
      </div>
    </dl>
    <section v-if="entry.home?.length">
      <h3>{{ msg('Home classes|Родные классы') }}</h3>
      {{ entry.home.join(' · ') }}
    </section>
    <section class="implicits" v-if="entry.imp?.length">
      <h3>{{ msg('Implicit modifiers|Встроенные модификаторы') }}</h3>
      <p v-for="line in entry.imp" :key="line">
        <CraftKeywords :text="line" :current="entry" @read="$emit('read', $event)" />
      </p>
    </section>
    <FlaskPool v-if="entry.pool" :entry="entry" :key="entry.id" />
    <section v-if="entry.attacks?.length">
      <h3>{{ msg('Attacks|Атаки') }}</h3>
      <div v-for="a in entry.attacks">
        {{ a.Kind }} · ×{{ a.Damage ?? '—' }} · {{ a.Cooldown ?? '—' }} s
      </div>
    </section>
    <section v-if="entry.defenceLinks">
      <h3>{{ msg('Defences|Защита') }}</h3>
      <div class="tags">
        <button v-for="d in defences" @click="$emit('read', d)">{{ d.title }} ›</button>
      </div>
    </section>
    <LeagueUsage
      v-if="entry.category === 'gems'"
      :skill="entry.group === 'active' ? entry.id : undefined"
      :support="entry.group === 'support' ? entry.id : undefined"
      @read="$emit('read', $event)"
      @builds="$emit('builds', $event)"
    />
  </article>
</template>
<style scoped>
.entry {
  padding: 20px;
  background: #1a2934;
  border: 1px solid #384e5d;
  border-radius: 8px;
}
.entry header,
.tags {
  display: flex;
  align-items: center;
  gap: 12px;
}
.entry h1,
.entry dd {
  margin: 0;
}
.entry small,
.entry dt {
  color: #a7bac7;
}
.entry header .entry-art {
  width: 48px;
  height: 48px;
}
.tags {
  flex-wrap: wrap;
  gap: 6px;
}
.tags span,
.tags button {
  background: #263e44;
  padding: 4px 8px;
  border-radius: 4px;
}
.tags button:hover,
.tags button:focus-visible {
  background: #315447;
  color: #c4f4e3;
  cursor: pointer;
}
.entry dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1px;
  background: #334650;
}
.entry dl div {
  background: #1c2b36;
  padding: 10px;
}
.entry section {
  margin-top: 16px;
}
.entry h3 {
  margin: 0 0 7px;
}
.entry header {
  margin-bottom: 14px;
}
.base header .entry-art {
  box-sizing: border-box;
  padding: 6px;
  width: 64px;
  height: 64px;
  border: 1px solid #605642;
  border-radius: 8px;
  background: #1a2228;
}
.tags .special {
  color: #f3c489;
  background: #46382c;
}
.requirements {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin: 16px 0;
  color: #b9c9d2;
}
.requirements b {
  color: #eaf1f3;
}
.entry dl {
  background: transparent;
  gap: 6px;
}
.entry dl div {
  border: 1px solid #324854;
  border-radius: 6px;
}
.entry dd {
  color: #c7eadd;
  font-size: 17px;
}
.implicits {
  border-left: 2px solid #729ba7;
  padding: 8px 14px;
  background: #182630;
}
.implicits p {
  margin: 4px 0;
  color: #c3d9eb;
}
</style>

<style scoped>
.entry dl.gemStats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 0 18px;
  background: transparent;
  margin: 14px 0;
}
.entry dl.gemStats > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  padding: 8px 0;
  background: transparent;
  border: 0;
  border-bottom: 1px solid #344854;
  border-radius: 0;
}
.gemStats dd {
  color: #a7dfcc;
  text-align: right;
}
</style>
