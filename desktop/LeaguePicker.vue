<script setup>
import { computed, nextTick, ref } from 'vue';
import { locale } from './locale';
const { current, options = [] } = window.oath.leagueState();
const leagueLabel = computed(
  () =>
    current?.displayName ||
    current?.name ||
    (locale.value === 'ru' ? 'Выбор лиги' : 'Select league'),
);
const trigger = ref(null),
  menu = ref(null),
  dialog = ref(null),
  field = ref(null);
const code = ref(''),
  expanded = ref(false),
  pending = ref(false),
  error = ref('');
const validCode = computed(() => /^[A-Z0-9]{6}$/.test(code.value));
const existingLeague = computed(() =>
  options.find((league) => league.id === 'local:' + code.value),
);
const alreadySelected = computed(
  () => existingLeague.value && existingLeague.value.id === current?.id,
);
const editingRates = ref(false),
  gold = ref(''),
  silver = ref('');
const validRate = (v) => v === '' || (Number.isFinite(v) && v > 0 && Number.isFinite(1 / v));
const ratesValid = computed(() => validRate(gold.value) && validRate(silver.value));
function openRates() {
  const { rates } = window.oath.leagueState();
  gold.value = rates?.gold ?? '';
  silver.value = rates?.gloomsilver ?? '';
  openForm(true);
}
async function submit() {
  if (!editingRates.value) {
    if (validCode.value && !alreadySelected.value) return select(null, code.value);
    return;
  }
  if (pending.value || !ratesValid.value) return;
  pending.value = true;
  error.value = '';
  try {
    await window.oath.saveLeagueRates({
      gold: gold.value === '' ? null : Number(gold.value),
      gloomsilver: silver.value === '' ? null : Number(silver.value),
    });
    dialog.value.close();
  } catch {
    error.value = locale.value === 'ru' ? 'Не удалось сохранить курсы.' : 'Could not save rates.';
  } finally {
    pending.value = false;
  }
}
function positionMenu() {
  const box = trigger.value.getBoundingClientRect();
  menu.value.style.top = box.bottom + 5 + 'px';
  menu.value.style.left =
    Math.max(8, Math.min(innerWidth - menu.value.offsetWidth - 8, box.left)) + 'px';
}
function openForm(rates = false) {
  editingRates.value = rates;
  menu.value.hidePopover();
  code.value = '';
  error.value = '';
  dialog.value.showModal();
  nextTick(() => field.value.focus());
}
async function select(id, privateCode) {
  if (pending.value) return;
  pending.value = true;
  error.value = '';
  try {
    await window.oath.selectLeague(id, privateCode);
    menu.value.hidePopover();
    if (dialog.value.open) dialog.value.close();
  } catch {
    error.value =
      locale.value === 'ru' ? 'Не удалось сохранить выбор.' : 'Could not save your selection.';
  } finally {
    pending.value = false;
  }
}
</script>
<template>
  <button
    ref="trigger"
    class="league-trigger"
    popovertarget="league-options"
    :aria-expanded="expanded"
    :title="leagueLabel"
  >
    <span>{{ leagueLabel }}</span><i aria-hidden="true"></i>
  </button>
  <Teleport to="body">
    <div
      id="league-options"
      ref="menu"
      class="league-panel league-menu"
      popover="auto"
      @toggle="
        expanded = $event.newState === 'open';
        if (expanded) positionMenu();
      "
    >
      <strong>{{ locale === 'ru' ? 'Выбор лиги' : 'Select league' }}</strong>
      <div class="league-list">
        <small v-if="!options.length">{{
          locale === 'ru' ? 'Список лиг пуст.' : 'No leagues available.'
        }}</small>
        <button
          v-for="league in options"
          :key="league.id"
          :aria-pressed="league.id === current?.id"
          @click="select(league.id)"
        >
          {{ league.displayName || league.name }}
          <span v-if="league.id === current?.id" aria-hidden="true">✓</span>
        </button>
      </div>
      <button v-if="current?.private" class="private-action" @click="openRates">
        {{ locale === 'ru' ? 'Курсы валют' : 'Exchange rates' }}
      </button>
      <button class="private-action" @click="openForm()">
        ＋ {{ locale === 'ru' ? 'Добавить приватную лигу' : 'Add private league' }}
      </button>
      <small v-if="error" role="alert">{{ error }}</small>
    </div>
    <dialog
      ref="dialog"
      class="league-panel league-dialog"
      aria-labelledby="private-title"
      @close="
        error = '';
        trigger.focus();
      "
    >
      <form @submit.prevent="submit">
        <strong v-if="!editingRates" id="private-title">{{
          locale === 'ru' ? 'Добавить приватную лигу' : 'Add private league'
        }}</strong>
        <template v-if="editingRates">
          <strong id="private-title"
            >{{ locale === 'ru' ? 'Курсы валют' : 'Exchange rates' }} · {{ leagueLabel }}</strong
          >
          <small>{{
            locale === 'ru'
              ? 'Сколько единиц валюты стоит 1 Rivenstone для HUD и истории лута. Оставьте поле пустым, если курс неизвестен.'
              : 'Units per Rivenstone for your HUD and loot history. Leave blank if the rate is unknown.'
          }}</small>
          <label
            >Gold<input
              ref="field"
              v-model="gold"
              :aria-invalid="!validRate(gold)"
              type="number"
              step="any"
              min="0"
          /></label>
          <label
            >Gloomsilver<input
              v-model="silver"
              :aria-invalid="!validRate(silver)"
              type="number"
              step="any"
              min="0"
          /></label>
          <small v-if="!ratesValid" role="status">{{
            locale === 'ru'
              ? 'Введите положительный курс или оставьте поле пустым.'
              : 'Enter a positive rate or leave the field blank.'
          }}</small>
        </template>
        <label v-else
          >{{ locale === 'ru' ? 'Код лиги' : 'League code' }}
          <input
            ref="field"
            :value="code"
            :aria-invalid="Boolean(code) && !validCode"
            :aria-describedby="code && !validCode ? 'league-code-hint' : undefined"
            placeholder="ABC123"
            pattern="[A-Z0-9]{6}"
            required
            autocomplete="off"
            spellcheck="false"
            @input="
              code = $event.target.value.trim().toUpperCase();
              $event.target.value = code;
            "
          />
        </label>
        <small v-if="!editingRates && code && !validCode" id="league-code-hint">{{
          locale === 'ru'
            ? 'Код должен содержать 6 символов: латинские буквы или цифры.'
            : 'Enter 6 letters (A–Z) or digits (0–9).'
        }}</small>
        <small v-if="!editingRates && existingLeague" role="status">{{
          alreadySelected
            ? locale === 'ru'
              ? 'Эта лига уже выбрана.'
              : 'This league is already selected.'
            : locale === 'ru'
              ? 'Эта лига уже в списке. Можно переключиться на неё.'
              : 'This league is already in your list. You can switch to it.'
        }}</small>
        <small v-else-if="!editingRates">{{
          locale === 'ru'
            ? 'Код сохранится на этом ПК. После перезапуска рынок и прайсчек покажут цены активной SC Trade.'
            : 'The code stays on this PC. After restart, the market and price check use prices from the active SC Trade league.'
        }}</small>
        <small v-if="error" role="alert">{{ error }}</small>
        <div class="dialog-actions">
          <button type="button" @click="dialog.close()">
            {{ locale === 'ru' ? 'Отмена' : 'Cancel' }}</button><button
            class="confirm"
            :disabled="pending || (editingRates ? !ratesValid : !validCode || alreadySelected)"
          >
            {{
              editingRates
                ? locale === 'ru'
                  ? 'Сохранить'
                  : 'Save'
                : existingLeague
                  ? locale === 'ru'
                    ? 'Выбрать лигу'
                    : 'Select league'
                  : locale === 'ru'
                    ? 'Добавить'
                    : 'Add league'
            }}
          </button>
        </div>
      </form>
    </dialog>
  </Teleport>
</template>
<style scoped>
.league-trigger,
.league-panel {
  -webkit-app-region: no-drag;
}
button.league-trigger {
  display: inline-flex;
  align-items: center;
  align-self: center;
  gap: 7px;
  height: 27px;
  padding: 0 6px;
  min-width: 0;
  max-width: min(16em, 30vw);
  font: inherit;
  font-weight: 400;
  line-height: 1;
  color: #b5c5d3;
  border: 0;
  background: transparent;
}
.league-trigger span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.league-trigger i {
  width: 6px;
  height: 6px;
  flex: none;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: translateY(-2px) rotate(45deg);
}
.league-trigger[aria-expanded='true'] i {
  transform: translateY(2px) rotate(225deg);
}
.league-panel {
  box-sizing: border-box;
  border: 1px solid #435762;
  border-radius: 7px;
  background: #1b2935;
  color: #dce7eb;
  box-shadow: 0 8px 26px #0006;
  font-size: 14px;
  line-height: 1.4;
}
.league-menu {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: 12px;
  width: min(278px, calc(100vw - 16px));
}
.league-panel strong {
  display: block;
  color: #f3ce88;
}
.league-list {
  display: grid;
  gap: 2px;
  max-height: min(45vh, 280px);
  overflow: auto;
  margin: 8px 0;
}
.league-panel button {
  padding: 6px 10px;
  border-radius: 4px;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.league-list button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  background: transparent;
}
.league-list button:hover,
.league-panel .private-action:hover {
  background: #293e4b;
}
.league-list button[aria-pressed='true'] {
  color: #b6edda;
  background: #294641;
}
.league-panel .private-action {
  width: 100%;
  text-align: left;
  background: #243744;
  color: #afe3d6;
}
.private-action + .private-action {
  margin-top: 6px;
}
.league-dialog {
  margin: auto;
  padding: 20px;
  width: min(360px, calc(100vw - 24px));
}
.league-dialog strong {
  font-size: 17px;
  line-height: 1.25;
}
.league-dialog .dialog-actions button {
  min-height: 32px;
  padding: 5px 14px;
}
.league-dialog::backdrop {
  background: #091119aa;
}
.league-dialog form,
.league-dialog label {
  display: grid;
  gap: 12px;
}
.league-dialog label {
  gap: 5px;
}
.league-dialog input {
  padding: 8px 10px;
  background: #12212b;
  color: inherit;
  border: 1px solid #4f6571;
  border-radius: 4px;
  letter-spacing: 0.12em;
}
.league-panel small {
  color: #adc0cd;
}
.league-dialog .dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.league-dialog .dialog-actions button {
  background: #293c49;
}
.league-dialog .dialog-actions .confirm:not(:disabled) {
  background: #a6ddca;
  color: #14261f;
}
.league-dialog .dialog-actions button:disabled {
  color: #a4b7c3;
  opacity: 0.65;
  cursor: default;
}
</style>
