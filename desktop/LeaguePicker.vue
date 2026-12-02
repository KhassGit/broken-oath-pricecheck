<script setup>
import { nextTick, ref } from 'vue';
import { locale } from './locale';
const { current, options } = window.oath.leagueState();
const trigger = ref(null),
  menu = ref(null),
  dialog = ref(null),
  field = ref(null);
const code = ref(''),
  expanded = ref(false),
  error = ref('');
const editingRates = ref(false),
  gold = ref(''),
  silver = ref('');
function openRates() {
  const { rates } = window.oath.leagueState();
  gold.value = rates.gold ?? '';
  silver.value = rates.gloomsilver ?? '';
  openForm(true);
}
async function submit() {
  if (!editingRates.value) return select(null, code.value);
  try {
    await window.oath.saveLeagueRates({
      gold: gold.value === '' ? null : Number(gold.value),
      gloomsilver: silver.value === '' ? null : Number(silver.value),
    });
    dialog.value.close();
  } catch {
    error.value = locale.value === 'ru' ? 'Не удалось сохранить курсы.' : 'Could not save rates.';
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
  try {
    await window.oath.selectLeague(id, privateCode);
    menu.value.hidePopover();
    if (dialog.value.open) dialog.value.close();
  } catch {
    error.value =
      locale.value === 'ru' ? 'Не удалось сохранить выбор.' : 'Could not save your selection.';
  }
}
</script>
<template>
  <button
    class="league-trigger"
    ref="trigger"
    popovertarget="league-options"
    :aria-expanded="expanded"
    :title="current.name"
  >
    <span>{{ current.name }}</span><i aria-hidden="true"></i>
  </button>
  <Teleport to="body">
    <div
      id="league-options"
      class="league-panel league-menu"
      popover="auto"
      ref="menu"
      @toggle="
        expanded = $event.newState === 'open';
        if (expanded) positionMenu();
      "
    >
      <strong>{{ locale === 'ru' ? 'Выбор лиги' : 'Select league' }}</strong>
      <div class="league-list">
        <button
          v-for="league in options"
          :key="league.id"
          :aria-pressed="league.id === current.id"
          @click="select(league.id)"
        >
          {{ league.name }} <span v-if="league.id === current.id" aria-hidden="true">✓</span>
        </button>
      </div>
      <button v-if="current.private" class="private-action" @click="openRates">
        {{ locale === 'ru' ? 'Курсы валют' : 'Exchange rates' }}
      </button>
      <button class="private-action" @click="openForm()">
        ＋ {{ locale === 'ru' ? 'Добавить приватную лигу' : 'Add private league' }}
      </button>
      <small v-if="error" role="alert">{{ error }}</small>
    </div>
    <dialog
      class="league-panel league-dialog"
      ref="dialog"
      aria-labelledby="private-title"
      @close="trigger.focus()"
    >
      <form @submit.prevent="submit">
        <strong id="private-title" v-if="!editingRates">{{
          locale === 'ru' ? 'Добавить приватную лигу' : 'Add private league'
        }}</strong>
        <template v-if="editingRates">
          <strong id="private-title"
            >{{ locale === 'ru' ? 'Курсы валют' : 'Exchange rates' }} · {{ current.name }}</strong
          >
          <small>{{
            locale === 'ru'
              ? 'Количество за 1 Rivenstone. Пустое поле оставляет валюту без оценки.'
              : 'Units per 1 Rivenstone. Leave blank for an unpriced currency.'
          }}</small>
          <label>Gold<input ref="field" v-model="gold" type="number" step="any" min="0" /></label>
          <label>Gloomsilver<input v-model="silver" type="number" step="any" min="0" /></label>
        </template>
        <label v-else
          >{{ locale === 'ru' ? 'Код лиги' : 'League code' }}
          <input
            ref="field"
            :value="code"
            @input="
              code = $event.target.value.trim().toUpperCase();
              $event.target.value = code;
            "
            placeholder="ABC123"
            maxlength="6"
            pattern="[A-Z0-9]{6}"
            required
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <small v-if="!editingRates">{{
          locale === 'ru'
            ? 'Лига появится только на этом ПК. После добавления приложение перезапустится.'
            : 'This league will appear only on this PC. Adding it restarts the overlay.'
        }}</small>
        <small v-if="error" role="alert">{{ error }}</small>
        <div class="dialog-actions">
          <button type="button" @click="dialog.close()">
            {{ locale === 'ru' ? 'Отмена' : 'Cancel' }}</button><button
            class="confirm"
            :disabled="
              editingRates
                ? [gold, silver].some((v) => v !== '' && !(v > 0))
                : !/^[A-Z0-9]{6}$/.test(code)
            "
          >
            {{
              editingRates
                ? locale === 'ru'
                  ? 'Сохранить'
                  : 'Save'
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
