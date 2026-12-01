<script setup>
import { dropSourcePages, worldDropPage } from './guides/craftingDatabase';
defineEmits(['read']);
import { t } from './locale';
defineProps({ dropInfo: Object });
</script>
<template>
  <div v-if="dropInfo" class="drop-info">
    <small
      >{{ dropInfo.flags.join(' · ') }}
      <template v-if="dropInfo.weight > 0"
        >{{ t('Вес выпадения') }} {{ dropInfo.weight }}</template
      ></small
    ><small v-for="source in dropInfo.sources" :key="source"
      >{{ t('Источник') }} ·
      <button
        class="source-link"
        @click.stop="$emit('read', dropSourcePages.get(source.split(' · ')[0]))"
      >
        {{ source.split(' · ')[0] }} ↗</button
      >{{ source.slice(source.split(' · ')[0].length) }}</small
    >
    <small v-if="dropInfo.pool === 'World'"
      ><button class="source-link" @click.stop="$emit('read', worldDropPage)">
        {{ t('Общий пул выпадения') }} ↗
      </button></small
    >
    <small v-if="dropInfo.favoured">
      <button
        class="source-link"
        @click.stop="$emit('read', dropSourcePages.get(dropInfo.favoured.zone))"
      >
        {{ dropInfo.favoured.zone }} ↗
      </button>
      · ×{{ dropInfo.favoured.weightMultiplier }}
      {{ t('к весу в этой зоне') }}
    </small>
    <small v-if="!dropInfo.sources.length && !dropInfo.pool">{{
      t('Источник не подтверждён')
    }}</small>
  </div>
</template>
<style scoped>
.source-link {
  color: #a6ddcc;
  text-decoration: underline;
  text-underline-offset: 3px;
  background: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
  border: 0;
}
.drop-info {
  display: grid;
  gap: 3px;
  margin: 6px 0;
  color: #c7c1af;
  line-height: 1.35;
}
.drop-info small:empty {
  display: none;
}
</style>
