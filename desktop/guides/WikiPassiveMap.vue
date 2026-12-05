<script setup>
import { computed, shallowRef, watch } from 'vue';
import { leagueFile } from '../leagueData';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { compactPassiveLayout, passiveMap } from './passiveMap.mjs';
import bundled from './passiveMapLayout.json';
import baseline from './passiveStatSourcesVersion.json';

const props = defineProps({
  nodeId: { type: String, required: true },
  name: { type: String, required: true },
  version: { type: Object, required: true },
});
const layout = shallowRef(bundled.nodes);
const map = computed(() => passiveMap(layout.value, props.nodeId));
const heading = computed(() =>
  translate(
    'Location on the passive tree|Расположение в дереве пассивок|天赋树位置|패시브 트리 위치',
    locale.value,
  ),
);
const unavailable = computed(() =>
  translate(
    'Map location unavailable|Расположение на карте недоступно|地图位置不可用|지도 위치를 확인할 수 없음',
    locale.value,
  ),
);
const url = 'https://api.playbrokenoath.com/v1/game-data/passive_tree.json';
watch(
  () => [props.nodeId, props.version],
  async ([id, version], _prev, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    layout.value = bundled.nodes;
    if (version.build === baseline.build && version.hotfix === baseline.hotfix && map.value) return;
    try {
      const next = compactPassiveLayout((await leagueFile(url, 3600000)).nodes);
      if (current && next.some(([found]) => found === id)) layout.value = next;
    } catch {
      // Keep the bundled tree for nodes with known positions; don't guess other locations.
    }
  },
  { immediate: true },
);
</script>

<template>
  <figure class="wiki-passive-map">
    <figcaption>{{ heading }}</figcaption>
    <svg v-if="map" :viewBox="map.viewBox" role="img" :aria-label="heading + ': ' + name">
      <path
        :d="map.lines"
        fill="none"
        stroke="#3b4d57"
        stroke-width="0.55"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="map.dots"
        fill="none"
        stroke="#62717a"
        stroke-width="0.9"
        vector-effect="non-scaling-stroke"
        stroke-linecap="round"
      />
      <circle
        class="selected-passive"
        :data-passive-node="nodeId"
        :cx="map.selected.x"
        :cy="map.selected.y"
        r="160"
        fill="#f2c573"
        stroke="#101b23"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      >
        <title>{{ name }}</title>
      </circle>
    </svg>
    <p v-else>{{ unavailable }}</p>
  </figure>
</template>

<style scoped>
.wiki-passive-map {
  inline-size: min(100%, 390px);
  margin: 0 0 var(--wiki-pad, 12px);
  border: 1px solid #374a57;
  border-radius: 8px;
  background: #101b23;
  color: #e2edf1;
}
.wiki-passive-map figcaption,
.wiki-passive-map p {
  margin: 0;
  padding: 8px 12px;
}
.wiki-passive-map figcaption {
  font-weight: 600;
}
.wiki-passive-map svg {
  width: 100%;
  max-height: 340px;
  display: block;
}
</style>
