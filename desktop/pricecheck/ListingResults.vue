<script setup>
import AffixBadge from '../AffixBadge.vue';
import { computed, ref, shallowRef, onBeforeUnmount } from 'vue';
import { itemIcon, coinIcon, coinName } from '../marketArt';
import SearchChoice from '../SearchChoice.vue';
import PriceEquivalent from '../PriceEquivalent.vue';
import { locale, t } from '../locale';
const props = defineProps({
  display: Array,
  selectedCount: Number,
  coins: Array,
  countSeller: Number,
  showConversions: Boolean,
  catalog: Object,
  searchBase: String,
  loading: Boolean,
});
const primalIds = computed(() => new Set(props.catalog.primalUniques));
const currency = defineModel('currency', { type: String });
defineEmits(['toggleConversions']);
const section = ref(null);
function focusResults() {
  section.value?.scrollIntoView({ block: 'start' });
  section.value?.focus({ preventScroll: true });
}
function clearTip() {
  holdTip();
  lotTip.value = null;
}
function receiveCard(data) {
  if (lotTip.value?.id === data.id)
    lotTip.value = data.card ? { ...lotTip.value, card: data.card } : null;
}
defineExpose({ focusResults, clearTip, receiveCard });
onBeforeUnmount(holdTip);
const fmt = (n) => Number(n.toFixed(2)).toLocaleString(locale.value);
const lotTip = shallowRef(null);
let tipTimer;
function holdTip() {
  clearTimeout(tipTimer);
}
function leaveTip() {
  holdTip();
  tipTimer = setTimeout(() => (lotTip.value = null), 240);
}
function inspectLot(row, event) {
  holdTip();
  const id = row[9]?.[0];
  if (id == null) {
    lotTip.value = null;
    return;
  }
  const rect = event.currentTarget.getBoundingClientRect();
  const above = rect.top > innerHeight - rect.bottom;
  const style = {
    left: Math.max(12, rect.left) + 'px',
    right: Math.max(12, innerWidth - rect.right) + 'px',
    maxHeight: Math.max(60, (above ? rect.top : innerHeight - rect.bottom) - 12) + 'px',
    ...(above ? { bottom: innerHeight - rect.top + 2 + 'px' } : { top: rect.bottom + 2 + 'px' }),
  };
  lotTip.value = { id, row, style };
  window.oath.listingCard(id);
}
</script>
<template>
  <section class="listings" ref="section" tabindex="-1">
    <h2 aria-live="polite">
      {{ t('Предложения') }} <span>{{ display.length }}</span><small v-if="selectedCount"
        >{{ t('По выбранным модам') }} · {{ selectedCount }}</small
      >
      <small
        class="rate-note"
        :style="{ visibility: showConversions ? 'visible' : 'hidden' }"
        v-if="display.length && catalog.exchange?.rivenstone?.rate"
        >1 Rivenstone ≈ {{ fmt(catalog.exchange.rivenstone.rate) }} Gloomsilver</small
      >
    </h2>

    <div class="marketbar">
      <button
        class="fx-toggle"
        :title="t('Пересчёт валют')"
        :aria-label="t('Пересчёт валют')"
        :aria-pressed="showConversions"
        @click="$emit('toggleConversions')"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.7"
        >
          <path d="M3 8h16l-4-4m6 12H5l4 4" />
        </svg></button
      ><SearchChoice
        v-model="currency"
        :options="
          ['', ...coins].map((id) => ({
            value: id,
            label: id ? coinName(id) : t('Все валюты'),
            icon: coinIcon(id),
          }))
        "
      /><small>{{ t('Продавцов') }} {{ countSeller }}</small>
    </div>

    <table class="table-stripped" v-if="display.length">
      <colgroup>
        <col style="width: 54%" />
        <col />
        <col style="width: 3.3em" />
      </colgroup>
      <thead>
        <tr>
          <th class="aw-heading">
            <div>{{ t('Цена за шт.') }} ↑</div>
          </th>
          <th>{{ t('Продавец') }}</th>
          <th>ilvl</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(r, i) in display.slice(0, 250)"
          :key="r[9]?.[0] ?? i"
          tabindex="0"
          @mouseenter="inspectLot(r, $event)"
          @mouseleave="leaveTip"
          @focus="inspectLot(r, $event)"
          @blur="leaveTip"
          @keydown.esc.stop="lotTip = null"
        >
          <td>
            <template v-for="([c, n], j) in Object.entries(r[4])" :key="c"
              ><span v-if="j"> + </span
              ><span class="ask-price" :title="coinName(c)"
                ><img v-if="coinIcon(c)" class="coin" :src="coinIcon(c)" :alt="coinName(c)" /><b>{{
                  fmt(n / r[7])
                }}</b
                ><span class="currency-name">{{ coinName(c) }}</span></span
              ></template
            ><span v-if="primalIds.has(r[1])" class="primal-label">Primal</span
            ><PriceEquivalent
              v-if="showConversions"
              :book="catalog.exchange || {}"
              :prices="r[4]"
              :count="r[7]"
            />
          </td>
          <td>
            {{ r[5] }}<small v-if="!searchBase">{{ catalog.bases[r[0]] || r[0] }}</small>
          </td>
          <td>{{ r[6] }}</td>
        </tr>
      </tbody>
    </table>
    <Teleport to="body"
      ><aside
        v-if="lotTip?.card"
        class="listing-card oath-item-tip"
        :data-rarity="lotTip.row[2]?.toLowerCase()"
        role="tooltip"
        tabindex="0"
        :style="lotTip.style"
        @mouseenter="holdTip"
        @mouseleave="leaveTip"
        @focus="holdTip"
        @blur="leaveTip"
        @keydown.esc.stop="lotTip = null"
      >
        <header>
          <img :src="itemIcon(lotTip.row[0], lotTip.row[1]) || './tray.png'" alt="" />
          <div>
            <strong>{{
              lotTip.card.title ||
              catalog.uniques[lotTip.row[1]]?.[0] ||
              catalog.bases[lotTip.row[0]] ||
              lotTip.row[0]
            }}</strong><small
              >{{ t(lotTip.row[2]) }} · {{ catalog.bases[lotTip.row[0]] || lotTip.row[0] }} · ilvl
              {{ lotTip.card.level
              }}<span v-if="primalIds.has(lotTip.row[1])" class="primal-label">Primal</span></small
            >
          </div>
        </header>
        <div v-for="line in catalog.implicits?.[lotTip.row[0]]" class="lot-implicit">
          <AffixBadge kind="Implicit" /> {{ line }}
        </div>
        <div v-for="(mod, n) in lotTip.card.mods" :key="n" class="lot-affix">
          <span>{{ mod.text }}</span><span
            ><AffixBadge v-for="origin in mod.origins" :key="origin" :kind="origin" /><AffixBadge
              :kind="mod.kind" /></span
          ><b>{{ mod.rank }}</b>
        </div>
        <footer>{{ t('Продавец') }} · {{ lotTip.card.seller }}</footer>
      </aside></Teleport
    >
    <p v-if="loading" class="empty">
      {{ t('Загрузка…') }}
    </p>
    <p v-else-if="!display.length" class="empty">
      {{ t('В полученном снимке нет совпадений.') }}
      <span v-if="catalog.capped">{{ t('Лимит API') }}</span>
    </p>
  </section>
</template>
<style scoped src="./ListingResults.css"></style>
