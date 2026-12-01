<script setup>
import { coinIcon } from '../marketArt.js';
import { locale } from '../locale';
defineProps({ entries: { type: Array, required: true }, recipe: String });
function art(entry) {
  if (entry.icon) return entry.icon;
  const name = entry.name.toLowerCase();
  if (name.includes('rune')) return './market-art/i_rune_gebo_r64.webp';
  return coinIcon(name.replaceAll(' ', '_'));
}
</script>
<template>
  <div class="cube-tray">
    <div class="slots" aria-hidden="true">
      <div v-for="(entry, i) in entries" :key="i" class="slot full" :title="entry.name">
        <img v-if="art(entry)" :src="art(entry)" alt="" /><span v-else>{{ i + 1 }}</span
        ><b v-if="entry.count > 1">×{{ entry.count }}</b>
      </div>
      <div v-for="i in Math.max(0, 12 - entries.length)" :key="'empty' + i" class="slot"></div>
    </div>
    <div class="readout">
      <small>{{ locale === 'ru' ? 'Рецепт куба' : 'Cube recipe' }}</small>
      <h3>{{ recipe }}</h3>
      <ul>
        <li v-for="(e, i) in entries" :key="i">
          {{ e.name }} <b v-if="e.count > 1">×{{ e.count }}</b>
        </li>
      </ul>
      <slot />
    </div>
  </div>
</template>
<style scoped>
.cube-tray {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
  padding: 16px;
  background: #1a2228;
  border: 1px solid #625746;
  border-radius: 7px;
  margin: 12px 0;
}
.slots {
  width: min(100%, 208px);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
  padding: 4px;
  background: #14191c;
  border: 1px solid #695b41;
  border-radius: 5px;
}
.slot {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  background: #21262a;
  border: 1px solid #3c4141;
  color: #e5cc98;
}
.slot.full {
  border-color: #947d52;
  background: #233831;
}
.slot img {
  width: 82%;
  height: 82%;
  object-fit: contain;
}
.slot b {
  position: absolute;
  right: 0;
  bottom: 0;
  background: #171d22;
  color: #f7d191;
  font-size: 10px;
  padding: 0 2px;
}
.readout {
  flex: 1;
  min-width: 145px;
}
.readout h3 {
  margin: 2px 0;
  color: #efd59f;
}
.readout small {
  color: #b4c4cb;
}
.readout ul {
  list-style: none;
  padding: 0;
  margin: 6px 0;
  display: flex;
  gap: 4px 10px;
  flex-wrap: wrap;
}
.readout li {
  color: #d8e2e4;
}
</style>
