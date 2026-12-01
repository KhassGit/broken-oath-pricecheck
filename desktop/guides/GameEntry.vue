<script setup>
import EntryArt from './EntryArt.vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { supportById } from './gameIndex';
defineProps({ entry: Object });
defineEmits(['read']);
const msg = (t) => translate(t, locale.value);
const labels = {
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
  SpellMin: 'Base spell damage (min)|Базовый урон чар (мин.)',
  SpellMax: 'Base spell damage (max)|Базовый урон чар (макс.)',
  Effectiveness: 'Weapon damage multiplier|Множитель урона оружия',
  CastTime: 'Cast time (s)|Время применения (с)',
  Cooldown: 'Cooldown (s)|Перезарядка (с)',
  DamageType: 'Damage type|Тип урона',
  EnergyShield: 'Energy shield|Энергетический щит',
};
</script>
<template>
  <article class="entry">
    <header>
      <EntryArt :entry="entry" />
      <div>
        <small>{{
          entry.kind ||
          msg(entry.group === 'support' ? 'Support gem|Гем поддержки' : 'Skill gem|Активный гем')
        }}</small>
        <h1>{{ entry.name }}</h1>
      </div>
    </header>
    <p v-if="entry.desc">{{ entry.desc }}</p>
    <h3 v-if="entry.group === 'support' && entry.tags.length">
      {{ msg('Requires any tag|Нужен один из тегов') }}
    </h3>
    <div class="tags">
      <span v-for="tag in entry.tags" :key="tag">{{ tag }}</span>
    </div>
    <dl>
      <div v-for="(value, key) in entry.stats" :key="key">
        <dt>{{ msg(labels[key] || key) }}</dt>
        <dd>{{ Array.isArray(value) ? value.join(', ') : value }}</dd>
      </div>
    </dl>
    <section v-if="entry.home?.length">
      <h3>{{ msg('Home classes|Родные классы') }}</h3>
      {{ entry.home.join(' · ') }}
    </section>
    <section v-if="entry.imp?.length">
      <h3>{{ msg('Implicit modifiers|Встроенные модификаторы') }}</h3>
      <p v-for="line in entry.imp" :key="line">{{ line }}</p>
    </section>
    <section v-if="entry.links?.length">
      <h3>{{ msg('Supports used in ladder builds|Саппорты из билдов ладдера') }}</h3>
      <div class="tags">
        <button
          v-for="id in entry.links.filter((id) => supportById.has(id))"
          :key="id"
          @click="$emit('read', supportById.get(id))"
        >
          {{ supportById.get(id).title }} ›
        </button>
      </div>
    </section>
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
</style>
