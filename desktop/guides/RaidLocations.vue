<script setup>
import CraftKeywords from './CraftKeywords.vue';
import { locale } from '../locale';
import { computed } from 'vue';
const props = defineProps({
  maps: { type: Object, default: undefined },
  zones: { type: Array, default: undefined },
  entry: { type: Object, default: undefined },
});
defineEmits(['read']);
const mapExamples = {
  'Straw Tundra': ['Frozen Crags', 'Glacial Col', 'Rimed Peaks'],
  'Gilded Dunes': ['Gilded Tombs', 'Red Oasis'],
};
const extra = computed(() =>
  props.zones.filter((z) => !Object.values(props.maps).flat().includes(z)),
);
</script>
<template>
  <div class="raid-locations">
    <small>{{
      locale === 'ru'
        ? 'Название рейда → земля под заголовком карты'
        : 'Raid title → land beneath the map title'
    }}</small>
    <dl>
      <div v-for="(lands, map) in maps" :key="map">
        <dt>{{ map }}</dt>
        <dd>
          <span v-for="land in lands" :key="land"
            ><CraftKeywords :text="land" :current="entry" @read="$emit('read', $event)"
          /></span>
        </dd>
      </div>
      <div v-for="land in extra" :key="land">
        <dt><CraftKeywords :text="land" :current="entry" @read="$emit('read', $event)" /></dt>
        <dd v-if="mapExamples[land]">
          {{ locale === 'ru' ? 'Примеры карт из лога игры' : 'Map examples from game logs' }} ·
          {{ mapExamples[land].join(', ') }}
        </dd>
        <dd v-else>{{ locale === 'ru' ? 'Название карты неизвестно' : 'Map title unknown' }}</dd>
      </div>
    </dl>
    <small>{{
      locale === 'ru'
        ? 'Возможная встреча в указанной земле.'
        : 'Possible encounter in the listed land.'
    }}</small>
  </div>
</template>
<style scoped>
.raid-locations {
  container-type: inline-size;
  min-width: 0;
  overflow-wrap: anywhere;
  display: grid;
  gap: 0.5rem;
}
.raid-locations dl {
  display: grid;
  gap: 0;
  margin: 0;
}
.raid-locations dl > div {
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border, #364955);
}
.raid-locations dt {
  font-weight: 600;
}
.raid-locations dd {
  margin: 0.2rem 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem 0.65rem;
}
@container (min-width: 24rem) {
  .raid-locations dl > div {
    display: grid;
    grid-template-columns: minmax(7rem, 0.8fr) minmax(0, 1.4fr);
    gap: 0.75rem;
    align-items: baseline;
  }
  .raid-locations dd {
    margin: 0;
  }
}
</style>
