<script setup>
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
      >{{ t('Источник') }} · {{ source }}</small
    >
    <small v-if="dropInfo.pool === 'World'">{{ t('Общий пул выпадения') }}</small>
    <small v-if="dropInfo.favoured">
      {{ dropInfo.favoured.zone }} · ×{{ dropInfo.favoured.weightMultiplier }}
      {{ t('к весу в этой зоне') }}
    </small>
    <small v-if="!dropInfo.sources.length && !dropInfo.pool">{{
      t('Источник не подтверждён')
    }}</small>
  </div>
</template>
<style scoped>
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
