<script setup>
import { t } from './locale';
</script>
<template>
  <div class="page-loading" role="status">
    <strong>{{ t('Загрузка…') }}</strong>
    <div v-for="row in 5" :key="row" class="loading-row" aria-hidden="true"><i /><i /><i /></div>
  </div>
</template>
<style scoped>
.page-loading {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 12px;
  border: 1px solid var(--ui-border);
  background: #192932;
}
.page-loading strong {
  color: #b9c9d2;
}
.loading-row {
  display: grid;
  grid-template-columns: minmax(0, 3fr) repeat(2, minmax(0, 1fr));
  gap: 8%;
  align-items: center;
  height: 32px;
  border-bottom: 1px solid #30414c;
}
.loading-row i {
  display: block;
  height: 7px;
  background: #344954;
  border-radius: 2px;
}
.loading-row:nth-child(even) i:first-child {
  width: 75%;
}
</style>
