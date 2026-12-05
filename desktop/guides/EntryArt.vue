<script setup>
import sheet from '../ladderArt.json';
import { gameArtSrc } from '../gameArtSrc.mjs';
import { computed, ref, watch } from 'vue';
const props = defineProps({ entry: { type: Object, default: undefined } });
const failed = ref(false);
watch(
  () => props.entry,
  () => {
    failed.value = false;
  },
);
const sprite = computed(() => {
  const i = props.entry.sprite,
    { cols, rows } = sheet.gem;
  return {
    backgroundImage: 'url(./ladder-art/gem.webp)',
    backgroundSize: cols * 100 + '% ' + rows * 100 + '%',
    backgroundPosition:
      (100 * (i % cols)) / (cols - 1) + '% ' + (100 * Math.floor(i / cols)) / (rows - 1) + '%',
  };
});
</script>
<template>
  <i v-if="entry.sprite != null" class="entry-art" :style="sprite" aria-hidden="true"></i
  ><img
    v-else
    class="entry-art"
    alt=""
    :src="
      failed
        ? './currency/oathshard.png'
        : gameArtSrc(entry.imageSrc || './market-art/' + entry.icon + '.webp')
    "
    @error="failed = true"
  />
</template>
<style scoped>
.entry-art {
  display: inline-block;
  width: 36px;
  height: 36px;
  flex: none;
  object-fit: contain;
}
</style>
