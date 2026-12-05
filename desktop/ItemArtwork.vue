<script setup>
import { computed, ref, watch } from 'vue';
import { gameArtSrc } from './gameArtSrc.mjs';

const props = defineProps({ src: { type: String, default: '' } });
const failed = ref(false);
const source = computed(() => gameArtSrc(props.src));
watch(source, () => {
  failed.value = false;
});
const missing = computed(() => !source.value || source.value === './tray.png' || failed.value);
</script>

<template>
  <img
    :key="source"
    :src="missing ? './wiki-nav/missing-art.svg' : source"
    :data-art-missing="missing || undefined"
    alt=""
    referrerpolicy="no-referrer"
    @error="failed = true"
  />
</template>
