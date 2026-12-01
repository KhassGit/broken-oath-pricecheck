<script setup>
import { computed, ref, watch } from 'vue';
import { itemIcon } from '../marketArt';
import { locale, t } from '../locale';
const props = defineProps({ item: Object, currentBase: String, saveLabel: String, saved: Boolean });
defineEmits(['toggleFavorite', 'startTrade', 'togglePicker']);
function openMarketItem() {
  const { base, uid, rarity } = props.item;
  window.oath.marketItem([base, uid || '', rarity || '']);
}
const artUrl = computed(() => itemIcon(props.item?.base, props.item?.uid));
const failedArt = ref('');
watch(
  () => props.item,
  (item) => {
    if (!item?.background) failedArt.value = '';
  },
);
</script>
<template>
  <div class="itembar" :class="item?.rarity?.toLowerCase()">
    <component
      :is="item?.base ? 'button' : 'div'"
      class="market-identity"
      :title="
        item?.base
          ? locale === 'ru'
            ? 'Открыть предмет на рынке'
            : 'Open item on Market'
          : undefined
      "
      @click="item?.base && openMarketItem()"
    >
      <div v-if="item" class="portrait">
        <img
          :title="item.title"
          v-if="artUrl && failedArt !== artUrl"
          :src="artUrl"
          :alt="item.title"
          referrerpolicy="no-referrer"
          @error="failedArt = artUrl"
        /><img title="oath.tools" v-else src="/tray.png" alt="" />
      </div>
      <div class="identity filter-name">
        <h1>
          {{ item?.source === 'trade' ? t('Поиск предметов') : item?.title || t('Проверка цены') }}
        </h1>
        <span>{{
          item
            ? [
                t(item.rarity),
                currentBase,
                item.family && !currentBase.includes(item.family) ? item.family : '',
                item.ilvl ? 'ilvl ' + item.ilvl : '',
                item.uid
                  ? (item.primal ?? item.uid.endsWith('_primal'))
                    ? 'Primal'
                    : t('Обычный уник')
                  : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : t('Наведи на предмет в Broken Oath и нажми Ctrl+D')
        }}</span>
      </div>
    </component>
    <button
      v-if="item"
      class="pickerBtn lot-star"
      :title="saveLabel"
      :aria-label="saveLabel"
      :aria-pressed="saved"
      @click="$emit('toggleFavorite')"
    >
      {{ saved ? '★' : '☆' }}</button><button
      class="pickerBtn"
      :title="t('Поиск предметов')"
      :aria-label="t('Поиск предметов')"
      @click="$emit('startTrade')"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </svg></button
    ><button
      class="pickerBtn"
      :title="t('Выбрать предмет')"
      :aria-label="t('Выбрать предмет')"
      @click="$emit('togglePicker')"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" />
      </svg>
    </button>
  </div>
</template>
<style scoped src="./ItemCard.css"></style>
