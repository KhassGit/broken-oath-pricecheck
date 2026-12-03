<script setup>
import { coinIcon } from '../marketArt.js';
import { ref } from 'vue';
import LadderTooltip from '../LadderTooltip.vue';
import { locale } from '../locale';
const tip = ref(null);
const props = defineProps({
  entries: { type: Array, required: true },
  recipe: { type: String, default: undefined },
});
function art(entry) {
  if (entry.icon) return entry.icon;
  const name = (entry.name || '').toLowerCase();

  if (name.includes('rune')) return './market-art/i_rune_gebo_r64.webp';
  return coinIcon(name.replaceAll(' ', '_'));
}
function inspect(event, entry) {
  tip.value.show(event.currentTarget, {
    title: entry.name,
    imageSrc: art(entry),
    kind: props.recipe,
    desc: entry.description,
    usage: (locale.value === 'ru' ? 'Количество' : 'Quantity') + ' × ' + (entry.count || 1),
  });
}
</script>
<template>
  <div class="cube-tray">
    <div class="cube-grid">
      <component
        v-for="(entry, i) in entries"
        :key="i"
        :is="entry.choose ? 'button' : 'div'"
        class="cube-cell full"
        tabindex="0"
        @mouseenter="inspect($event, entry)"
        @focus="inspect($event, entry)"
        @mouseleave="tip.close()"
        @blur="tip.close()"
        :aria-label="entry.name"
        @click="entry.choose?.()"
      >
        <img v-if="art(entry)" :src="art(entry)" alt="" /><span
          v-else
          class="material-glyph"
          aria-hidden="true"
          >◆</span
        ><b v-if="entry.count > 1">×{{ entry.count }}</b>
      </component>
      <div v-for="i in Math.max(0, 12 - entries.length)" :key="'empty' + i" class="cube-cell"></div>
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
  <LadderTooltip ref="tip" />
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
.cube-grid {
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
  width: min(100%, 208px);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 3px;
  padding: 4px;
  background: #14191c;
  border: 1px solid #695b41;
  border-radius: 5px;
}
.cube-cell {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  background: #21262a;
  border: 1px solid #3c4141;
  color: #e5cc98;
}
.cube-cell.full {
  border-color: #947d52;
  background: #233831;
}
.cube-grid button:hover,
.cube-grid button:focus-visible {
  outline: 2px solid #abdcca;
  outline-offset: -2px;
  cursor: pointer;
}
.cube-cell img {
  position: absolute;
  inset: 9%;
  width: 82%;
  height: 82%;
  object-fit: contain;
}
.material-glyph {
  color: #bfb2ee;
  font-size: 1.6em;
  text-shadow: 0 2px 3px #101822;
}
.cube-cell b {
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
