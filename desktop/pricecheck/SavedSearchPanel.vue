<script setup>
import SearchChoice from '../SearchChoice.vue';
defineProps({
  count: Number,
  favoriteLabel: String,
  favoriteUI: Array,
  filteredFavorites: Array,
  emptyFavoriteLabel: String,
  removeLabel: String,
});
const favoriteFilter = defineModel('filter', { type: String });
const favoriteCategory = defineModel('category', { type: [String, Number] });
const emit = defineEmits(['open', 'remove']);
</script>
<template>
  <section class="saved-list">
    <strong>{{ favoriteLabel }} · {{ count }}</strong>
    <div v-if="count" class="saved-filters">
      <input
        type="search"
        v-model="favoriteFilter"
        :placeholder="favoriteUI[0]"
        :aria-label="favoriteUI[0]"
      /><SearchChoice
        v-model="favoriteCategory"
        :label="favoriteUI[1]"
        :options="[
          { value: '', label: favoriteUI[1] },
          ...[2, 3, 4, 5, 6].map((n) => ({ value: n, label: favoriteUI[n] })),
        ]"
      />
    </div>
    <p v-if="!filteredFavorites.length">
      {{ count ? favoriteUI[7] : emptyFavoriteLabel }}
    </p>
    <div v-for="v in filteredFavorites" :key="v.entry.id" class="saved-row">
      <button class="saved-open" @click="emit('open', v.entry)">
        <img :src="v.icon" alt="" @error.once="$event.target.src = './tray.png'" /><span
          ><b>{{ v.entry.title || v.baseName }}</b
          ><small>{{ v.mods || v.baseName || favoriteUI[v.category] }}</small></span
        ></button
      ><button :aria-label="removeLabel" :title="removeLabel" @click="emit('remove', v.entry.id)">
        ×
      </button>
    </div>
  </section>
</template>
<style scoped>
.saved-list {
  flex: none;
  max-height: 35vh;
  overflow: auto;
  padding: 10px 16px;
  background: #202b37;
  border-bottom: 1px solid #405061;
}
.saved-filters,
.saved-row,
.saved-open {
  display: flex;
  align-items: center;
  gap: 8px;
}
.saved-filters {
  margin: 8px 0;
}
.saved-filters input,
.saved-open {
  flex: 1;
  min-width: 0;
}
.saved-filters select {
  max-width: 45%;
}
.saved-row {
  border-top: 1px solid #354352;
}
.saved-open img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}
.saved-open span {
  min-width: 0;
}
.saved-open b,
.saved-open small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.saved-open small {
  color: #aeb9c6;
}
.saved-list button {
  padding: 5px;
  text-align: left;
}
</style>
