<script setup>
import { t } from './locale';
defineProps({ active: String });
defineEmits(['navigate']);
const navLinks = [
  ['home', 'Главная', 'tray.png'],
  ['market', 'Рынок', 'currency/gloomsilver.png'],
  ['search', 'Поиск предметов', 'market-art/i_wpn_u_overclock_coil.webp'],
  ['guides', 'Вики', 'currency/forgeheart.png'],
  ['ladder', 'Ладдер', 'ladder-art/rank.svg'],
  ['hud', 'HUD', 'currency/gold.png'],
];
</script>
<template>
  <nav class="section-nav" :aria-label="t('Разделы')">
    <button
      v-for="[id, label, icon] in navLinks"
      :key="id"
      class="tab"
      :aria-current="id === active ? 'page' : undefined"
      :title="t(label)"
      :aria-label="t(label)"
      @click="$emit('navigate', id)"
    >
      <img :src="'./' + icon" alt="" /><span>{{ t(label) }}</span>
    </button>
  </nav>
</template>
<style scoped>
.section-nav {
  display: flex;
  align-items: center;
  margin-left: auto;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: thin;
  -webkit-app-region: drag;
}
.section-nav .tab {
  -webkit-app-region: no-drag;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  white-space: nowrap;
  padding: 6px 9px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: #c7d4df;
  cursor: pointer;
}
.tab img {
  width: 16px;
  height: 16px;
  object-fit: contain;
}
.section-nav .tab:hover,
.section-nav .tab:focus-visible {
  background: #34495a;
}
#app .section-nav .tab[aria-current='page'] {
  color: #c4f6e5;
  background: #274642;
  border-color: #527b70;
  box-shadow: none;
}
#app .section-nav .tab:focus-visible {
  outline: 2px solid #a2e8ce;
  outline-offset: -3px;
}
@media (max-width: 850px) {
  .shell .tab span {
    display: none;
  }
  .shell .tab {
    padding: 5px;
  }
}
</style>
