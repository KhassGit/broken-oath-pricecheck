<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { locale, t } from './locale';
import { income } from './personal/income.mjs';
import { coinIcon } from './marketArt';
import MarketSparkline from './MarketSparkline.vue';
const props = defineProps({ catalog: Object });
defineEmits(['open']);
const openGitHub = () => window.oath.control('github');
const stats = ref(null);
const today = ref(new Date().toLocaleDateString(undefined, { dateStyle: 'long' }));
let timer,
  stopped = false;
async function refresh() {
  today.value = new Date().toLocaleDateString(undefined, { dateStyle: 'long' });
  try {
    stats.value = await window.oath.stats();
  } catch {
    stats.value = null;
  } finally {
    if (!stopped) timer = setTimeout(refresh, 4000);
  }
}
onMounted(refresh);
onUnmounted(() => {
  stopped = true;
  clearTimeout(timer);
});
const farm = computed(() => stats.value?.sessions.find((s) => s.id === stats.value.current)?.farm);
const estimate = computed(() =>
  income(farm.value ? [farm.value] : [], props.catalog.exchange || {}),
);
const format = (v) =>
  v == null ? '—' : v.toLocaleString(locale.value, { maximumFractionDigits: 2 });
const quote = computed(() => props.catalog.exchange?.rivenstone);
const silver = computed(() => farm.value?.coins.gloomsilver?.gain ?? 0);
const links = [
  ['market', 'Рынок', 'Сравнить цены и лоты', 'currency/gloomsilver.png'],
  ['search', 'Поиск предметов', 'Подобрать базу и моды', 'market-art/i_wpn_u_overclock_coil.webp'],
  ['guides', 'Вики', 'Крафт, механики и боссы', 'currency/forgeheart.png'],
  ['ladder', 'Ладдер', 'Найти сборку персонажа', 'ladder-art/rank.svg'],
  ['bosses', 'Дроп боссов', 'Посмотреть источники уников', 'mechanics/boss.webp'],
  ['hud', 'HUD', 'Настроить игровой HUD', 'tray.png'],
];
</script>
<template>
  <div class="dashboard">
    <header class="home-title">
      <h1>{{ t('Главная') }}</h1>
      <span>{{ today }}</span>
    </header>
    <div class="summary">
      <button class="metric farm" @click="$emit('open', 'stats')">
        <span class="heading">{{ t('Фарм за сессию') }} <i>↗</i></span>
        <strong>{{
          estimate.total == null
            ? farm
              ? format(silver) + ' Gloomsilver'
              : t('Нет данных')
            : '≈ ' + format(estimate.total) + ' Rivenstone'
        }}</strong>
        <span v-if="estimate.perHour != null"
          >{{ t('За час') }} · {{ format(estimate.perHour) }} Rivenstone</span
        >
        <span v-if="estimate.missing.length && estimate.total != null">{{
          t('Оценённая часть')
        }}</span>
        <MarketSparkline
          v-if="estimate.points.length"
          smooth
          :points="estimate.points"
          currency="Rivenstone"
          :locale="locale"
        />
        <span v-if="estimate.points.length" class="farm-axis"
          ><span v-for="point in [estimate.points[0], estimate.points.at(-1)]"
            >{{
              new Date(point[0] * 86400000).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              })
            }}
            · {{ format(point[1]) }} Rivenstone</span
          ></span
        >
        <span v-if="estimate.total != null" class="raw"
          >{{ t('Подобрано на картах') }} ·
          {{ format(farm ? farm.coins.gloomsilver?.gain || 0 : null) }} Gloomsilver</span
        >
      </button>
      <button class="metric rate" @click="$emit('open', 'currency')">
        <span class="heading"
          ><img :src="coinIcon('rivenstone')" alt="" />{{
            quote?.buy > 0 ? t('Покупка 1 Rivenstone') : t('Обменный курс')
          }}
          <i>↗</i></span
        >
        <strong>{{
          quote?.buy > 0
            ? '1 Rivenstone = ' + format(quote.buy) + ' Gloomsilver'
            : quote?.rate > 0
              ? '1 Rivenstone ≈ ' + format(quote.rate) + ' Gloomsilver'
              : catalog.date
                ? t('Нет предложений за Gloomsilver')
                : t('Нет данных')
        }}</strong>
        <span v-if="!(quote?.buy > 0) && quote?.rate > 0">{{
          t('Нет предложений за Gloomsilver')
        }}</span>
        <span v-if="catalog.date">{{ new Date(catalog.date).toLocaleString() }}</span>
      </button>
    </div>
    <nav>
      <button v-for="[id, title, desc, icon] in links" :key="id" @click="$emit('open', id)">
        <img :src="'./' + icon" alt="" /><span
          ><b>{{ t(title) }}</b
          ><small>{{ t(desc) }}</small></span
        ><i>›</i>
      </button>
    </nav>
    <button class="project-link" @click="openGitHub">
      GitHub <span aria-hidden="true">↗</span>
    </button>
  </div>
</template>
<style scoped>
.dashboard {
  grid-column: 1/-1;
  min-width: 0;
  overflow: auto;
  padding: clamp(16px, 3vw, 40px);
  background: radial-gradient(ellipse at top left, #21363c, transparent 58%), #151e28;
  color: #e0e9ed;
}
.home-title {
  display: flex;
  align-items: baseline;
  gap: 14px;
  flex-wrap: wrap;
  color: #bfced6;
}
h1 {
  font-size: 2rem;
  margin: 0 0 1rem;
}
.summary,
nav {
  display: grid;
  gap: 12px;
}
.summary {
  grid-template-columns: 1.2fr 1fr;
  margin-bottom: 22px;
}
.dashboard button {
  border: 1px solid #354952;
  border-radius: 10px;
  text-align: left;
  cursor: pointer;
  color: inherit;
  background: #20303b;
  padding: 16px;
  min-width: 0;
}
.dashboard button:hover,
.dashboard button:focus-visible {
  border-color: #85c9b8;
  background: #283e49;
}
.metric {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}
.dashboard .farm {
  background: linear-gradient(125deg, #203f3c, #1b2b35);
}
.dashboard .rate {
  background: linear-gradient(125deg, #38352e, #222e38);
}
.heading,
nav button {
  display: flex;
  align-items: center;
  gap: 10px;
}
.heading {
  font-weight: 700;
  color: #c4dfdb;
}
.rate .heading {
  color: #efd397;
}
.heading img {
  width: 20px;
}
.metric strong {
  font-size: clamp(18px, 2.1vw, 30px);
  line-height: 1.2;
}
.metric span:not(.heading),
small {
  color: #bfced6;
}
.farm :deep(svg) {
  height: 52px;
  width: 100%;
}
.raw {
  margin-top: auto;
}
i {
  margin-left: auto;
  font-style: normal;
  color: #a6bbb9;
}
nav {
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
}
nav img {
  width: 38px;
  height: 38px;
  object-fit: contain;
}
nav span {
  display: grid;
  gap: 4px;
}
small {
  font-size: 0.84em;
}
.dashboard .project-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  margin-top: 16px;
  padding: 6px 12px;
  font: inherit;
  color: #bfced6;
  background: transparent;
}
@media (max-width: 640px) {
  .summary {
    grid-template-columns: 1fr;
  }
}
.farm-axis {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11px;
}
</style>
