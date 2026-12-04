<script setup>
defineOptions({ name: 'FavoriteBookmark' });
import { computed } from 'vue';
import { destinations, destinationId, setDestinationSaved } from './destinations';
import { t } from './locale';
const props = defineProps({
  route: { type: Object, default: undefined },
  title: { type: String, default: undefined },
  icon: { type: String, default: undefined },
});
const saved = computed(() =>
  destinations.value.some((entry) => entry.id === destinationId(props.route)),
);
</script>
<template>
  <button
    class="bookmark"
    type="button"
    :aria-pressed="saved"
    :title="t(saved ? 'Из избранного' : 'В избранное') + ' · ' + title"
    :aria-label="t('Избранное') + ' · ' + title"
    @click="setDestinationSaved(route, title, icon, !saved)"
  >
    {{ saved ? '★' : '☆' }}
  </button>
</template>
<style scoped>
button.bookmark {
  display: inline-grid;
  place-items: center;
  min-width: 30px;
  min-height: 28px;
  color: #edc16c;
  background: #202d38;
  border: 1px solid #405462;
  border-radius: 5px;
  font-size: 18px;
  line-height: 1;
  -webkit-app-region: no-drag;
}
button.bookmark[aria-pressed='true'] {
  background: #423b28;
}
</style>
