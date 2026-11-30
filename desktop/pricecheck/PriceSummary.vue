<script setup>
import PriceEquivalent from '../PriceEquivalent.vue';
import ItemTrend from '../ItemTrend.vue';
import { coinName, coinIcon } from '../marketArt';
import { t, locale } from '../locale';
defineProps({
  item: Object,
  offer: Array,
  groups: Array,
  currency: String,
  searchBase: String,
  searchRarity: String,
  exactUnique: Boolean,
  showConversions: Boolean,
  exchange: Object,
});
const fmt = (n) => Number(n.toFixed(2)).toLocaleString(locale.value);
</script>
<template>
  <section class="quote-summary">
    <div v-if="offer" class="offer-quote">
      <div class="offer-heading">{{ t('Цена за шт.') }}</div>
      <div class="offer-amount">
        <span v-for="([coin, amount], i) in Object.entries(offer[4])" :key="coin"
          ><em v-if="i">+</em><b>{{ fmt(amount / offer[7]) }}</b
          ><img v-if="coinIcon(coin)" :src="coinIcon(coin)" :alt="coinName(coin)" />{{
            coinName(coin)
          }}</span
        >
      </div>
      <PriceEquivalent
        v-if="showConversions"
        :book="exchange || {}"
        :prices="offer[4]"
        :count="offer[7]"
      />
      <div class="offer-seller">
        {{ t('Продавец') }} <strong>{{ offer[5] }}</strong>
      </div>
    </div>
    <ItemTrend
      v-if="item?.base && (exactUnique || searchBase === item.base)"
      :item="item"
      :coin="currency || Object.keys(offer?.[4] || {})[0]"
      :rarity="searchRarity === 'Non-unique' ? item.rarity : searchRarity"
      :exact="exactUnique"
    />
    <details v-if="groups.length" :key="item" class="priceband">
      <summary>{{ t('Диапазоны цен по валютам') }}</summary>
      <div class="stats">
        <div class="sthead">
          <span>{{ t('Валюта') }}</span><span>{{ t('Лотов') }}</span
          ><span>{{ t('Мин.') }}</span
          ><span>{{ t('Медиана') }}</span
          ><span>{{ t('Макс.') }}</span>
        </div>
        <div v-for="g in groups" :key="g.c">
          <b
            ><img
              :title="coinName(g.c)"
              v-if="coinIcon(g.c)"
              class="coin"
              :src="coinIcon(g.c)"
              alt=""
            />{{ coinName(g.c) }}</b
          ><span>{{ g.n }}</span
          ><span>{{ fmt(g.min) }}</span
          ><strong>{{ fmt(g.mid) }}</strong
          ><span>{{ fmt(g.max) }}</span>
        </div>
      </div>
    </details>
  </section>
</template>
<style scoped src="./PriceSummary.css"></style>
