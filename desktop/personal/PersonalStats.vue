<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { coinIcon, coinName, currencyList } from '../marketArt';
import IncomeChart from './IncomeChart.vue';
import { locale } from '../locale';
const props = defineProps({ setupHud: Boolean });
const source = ref('map'),
  shortcut = ref('');
const tr = (en, ru) => (locale.value === 'ru' ? ru : en);
const hud = location.search.includes('hud=1'),
  data = ref(),
  scope = ref('current'),
  error = ref(false);
let timer;
async function refresh() {
  try {
    data.value = await window.oath.stats();
    error.value = false;
  } catch {
    error.value = true;
  }
}
onMounted(() => {
  window.oath.bindings().then((v) => (shortcut.value = v.hud || ''));
  refresh();
  timer = setInterval(refresh, 2000);
  if (hud) document.body.classList.add('hud-body');
});
onUnmounted(() => clearInterval(timer));
const settings = computed(() => data.value?.settings);
async function change(key, value) {
  await window.oath.setHud({ [key]: value });
  await refresh();
}
const sessions = computed(() =>
  (data.value?.sessions || []).filter((s) =>
    hud || scope.value === 'current'
      ? s.id === data.value.current
      : scope.value === 'all' || scope.value === s.id,
  ),
);
const selected = computed(() =>
  hud || props.setupHud || source.value === 'map'
    ? sessions.value.map((s) => s.farm).filter(Boolean)
    : sessions.value,
);
const totals = computed(() => {
  const out = {};
  for (const session of selected.value) {
    for (const [id, c] of Object.entries(session.coins)) {
      const r = (out[id] ||= { gain: 0, spent: 0 });
      r.gain += c.gain;
      r.spent += c.spent;
    }
  }
  return out;
});
const corners = computed(() => ({
  'left-below-party': tr('Left, below party', 'Слева под группой'),
  'top-left': tr('Top left', 'Сверху слева'),
  'top-right': tr('Top right', 'Сверху справа'),
  'bottom-left': tr('Bottom left', 'Снизу слева'),
  'bottom-right': tr('Bottom right', 'Снизу справа'),
}));
const fmt = (n) => n.toLocaleString(locale.value);
</script>
<template>
  <div
    v-if="hud && settings"
    class="personal-hud"
    :style="{ fontSize: 13 * settings.scale + 'px' }"
  >
    <b>{{ tr('Map pickups', 'Фарм на картах') }}</b>
    <IncomeChart compact :sessions="selected" :book="data.exchange || {}" />
    <div v-for="id in settings.coins" :key="id">
      <span><img v-if="coinIcon(id)" :src="coinIcon(id)" />{{ coinName(id) }}</span
      ><strong>{{ fmt(totals[id]?.gain || 0) }}</strong>
    </div>
  </div>
  <div v-else-if="!hud" class="personal">
    <h1>{{ setupHud ? 'HUD' : tr('Personal stats', 'Личная статистика') }}</h1>
    <p v-if="error">{{ tr('Tracker unavailable', 'Трекер недоступен') }}</p>
    <template v-if="settings"
      ><p v-if="setupHud">
        {{ tr('Toggle in game', 'Переключить в игре') }} ·
        <kbd>{{ shortcut || tr('Unassigned', 'Не назначено') }}</kbd> ·
        {{ tr('Change in Settings', 'Изменить в настройках') }}
      </p>
      <label v-else
        >{{ tr('Source', 'Источник') }}
        <select v-model="source">
          <option value="map">{{ tr('Map pickups', 'Фарм на картах') }}</option>
          <option value="wallet">
            {{ tr('All wallet transactions', 'Все операции кошелька') }}
          </option>
        </select></label
      >
      <label v-if="!setupHud"
        >{{ tr('Game session', 'Игровая сессия') }}
        <select v-model="scope">
          <option value="all">{{ tr('All sessions', 'Все сессии') }}</option>
          <option value="current">{{ tr('Current game log', 'Текущая сессия') }}</option>
          <option v-for="s in [...data.sessions].reverse()" :value="s.id">
            {{ s.date }} · {{ s.id.slice(0, 6) }}
          </option>
        </select></label
      >
      <p v-if="setupHud || source === 'map'">
        {{
          tr(
            'Confirmed currency pickups per hour spent in Rifts. Sales are excluded.',
            'Учтена подобранная валюта за время в Разломах. Продажи исключены.',
          )
        }}
      </p>
      <IncomeChart :sessions="selected" :book="data.exchange || {}" :quote-date="data.quoteDate" />
      <table v-if="!setupHud">
        <thead>
          <tr>
            <th>{{ tr('Currency', 'Валюта') }}</th>
            <th>{{ tr('Received', 'Получено') }}</th>
            <th v-if="source === 'wallet'">{{ tr('Spent', 'Потрачено') }}</th>
            <th v-if="source === 'wallet'">{{ tr('Net', 'Изменение') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(c, id) in totals" :key="id">
            <td><img v-if="coinIcon(id)" :src="coinIcon(id)" />{{ coinName(id) }}</td>
            <td>{{ fmt(c.gain) }}</td>
            <td v-if="source === 'wallet'">{{ fmt(c.spent) }}</td>
            <td v-if="source === 'wallet'">{{ fmt(c.gain - c.spent) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!Object.keys(totals).length">{{ data.status }}</p>
      <template v-if="setupHud"
        ><h2>{{ tr('Display', 'Отображение') }}</h2>
        <label
          ><input
            type="checkbox"
            :checked="settings.enabled"
            @change="change('enabled', $event.target.checked)"
          />
          {{ tr('Show session gains over the game', 'Показывать доход поверх игры') }}</label
        >
        <div class="layout">
          <label
            >{{ tr('Scale', 'Масштаб') }} {{ Math.round(settings.scale * 100) }}%
            <input
              type="range"
              min=".7"
              max="2"
              step=".1"
              :value="settings.scale"
              @change="change('scale', +$event.target.value)" /></label
          ><label
            >{{ tr('Opacity', 'Непрозрачность') }} {{ Math.round(settings.opacity * 100) }}%
            <input
              type="range"
              min=".3"
              max="1"
              step=".05"
              :value="settings.opacity"
              @change="change('opacity', +$event.target.value)" /></label
          ><label
            >{{ tr('Monitor', 'Монитор') }}
            <select :value="settings.display" @change="change('display', +$event.target.value)">
              <option :value="0">{{ tr('Automatic', 'Автоматически') }}</option>
              <option v-for="d in data.displays" :value="d.id">{{ d.name }}</option>
            </select></label
          ><label
            >{{ tr('Position', 'Положение') }}
            <select :value="settings.corner" @change="change('corner', $event.target.value)">
              <option v-for="(label, s) in corners" :key="s" :value="s">
                {{ label }}
              </option>
            </select></label
          >
        </div>
        <fieldset>
          <legend>{{ tr('HUD currencies · up to 8', 'Валюты HUD · до 8') }}</legend>
          <label v-for="id in currencyList(Object.keys(totals))"
            ><input
              type="checkbox"
              :checked="settings.coins.includes(id)"
              :disabled="settings.coins.length >= 8 && !settings.coins.includes(id)"
              @change="
                change(
                  'coins',
                  $event.target.checked
                    ? [...settings.coins, id]
                    : settings.coins.filter((c) => c !== id),
                )
              "
            />{{ coinName(id) }}</label
          >
        </fieldset></template
      ></template
    >
  </div>
</template>
<style scoped>
.personal {
  max-width: 900px;
}
.personal table {
  border-collapse: collapse;
  width: 100%;
  margin: 16px 0;
}
.personal :is(th, td) {
  padding: 6px 12px;
  border-bottom: 1px solid #334453;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.personal :is(th, td):first-child {
  text-align: left;
}
.personal img,
.personal-hud img {
  height: 1.15em;
  vertical-align: middle;
  margin-right: 0.45em;
}
.layout,
fieldset {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin: 15px 0;
}
.layout label {
  display: grid;
  gap: 6px;
}
fieldset {
  border: 1px solid #405161;
  padding: 12px;
}
select {
  color: inherit;
  background: #182531;
  padding: 5px;
}
.personal-hud {
  box-sizing: border-box;
  background: #101b25ed;
  color: #eff4f8;
  border-radius: 6px;
  padding: 0.4em 0.8em;
  line-height: 1.6;
  font-variant-numeric: tabular-nums;
}
.personal-hud div {
  display: flex;
  justify-content: space-between;
}
.personal-hud b {
  color: #abdcca;
}
:global(body.hud-body),
:global(.hud-body #app) {
  background: transparent !important;
  border: none !important;
}
</style>
