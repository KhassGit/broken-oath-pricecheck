<script setup>
import ItemArtwork from '../ItemArtwork.vue';
import sheet from '../ladderArt.json';
import { computed } from 'vue';
const props = defineProps({ entry: { type: Object, default: undefined } });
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
  ><ItemArtwork
    v-else
    class="entry-art"
    :src="entry.imageSrc || (entry.icon ? './market-art/' + entry.icon + '.webp' : '')"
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
