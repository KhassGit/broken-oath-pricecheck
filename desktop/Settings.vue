<script setup>
import { version } from './package.json';
import { message } from './locale';
defineProps({ updateState: Object });
import WindowGlyph from './WindowGlyph.vue';
import { ref } from 'vue';
import { locale, languages, t } from './locale';
const open = ref(false),
  editing = ref(''),
  keys = ref({}),
  error = ref('');
const windowControl = (action) => window.oath.control(action);
const windowGit = () => window.oath.control('github');
const reportBug = () => window.oath.control('issues');
const usage = ref(false);

async function changeUsage(event) {
  usage.value = await window.oath.usageSetting(event.target.checked);
}
const labels = {
  capture: 'Проверить предмет',
  overlay: 'Открыть прайсчек',
  trade: 'Поиск предметов',
  home: 'Главная',
  market: 'Рынок',
  guides: 'Вики',
  ladder: 'Ладдер',
  hud: 'HUD',
  hudSettings: 'Настройки HUD',
};
async function toggle() {
  open.value = !open.value;
  editing.value = '';
  error.value = '';
  if (open.value) {
    keys.value = await window.oath.bindings();
    usage.value = await window.oath.usageSetting();
  }
}
async function save(action, key) {
  const result = await window.oath.bindings({ action, key });
  if (result.error) {
    error.value = t('Сочетание занято');
    return;
  }
  keys.value = result;
  editing.value = '';
  error.value = '';
}
function record(e, action) {
  if (editing.value !== action) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === 'Escape') {
    editing.value = '';
    return;
  }
  const key = e.code.replace(/^Key|^Digit/g, '');
  if (
    !/^(?:[A-Z0-9]|F(?:[1-9]|1[0-9]|2[0-4]))$/.test(key) ||
    !(e.ctrlKey || e.altKey || e.shiftKey || /^F\d+$/.test(key))
  )
    return;
  save(
    action,
    [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', key].filter(Boolean).join('+'),
  );
}
</script>
<template>
  <div
    class="settings"
    @keydown.esc.stop="open = false"
    @focusout="
      (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) open = false;
      }
    "
  >
    <button
      :aria-label="t('Настройки')"
      :title="t('Настройки')"
      :aria-expanded="open"
      @click="toggle"
    >
      <WindowGlyph />
    </button>
    <div v-if="open" class="settings-panel">
      <section class="version-row">
        <strong>oath.tools v{{ version }}</strong
        ><button :disabled="!updateState?.action" @click="windowControl(updateState.action)">
          {{
            updateState?.action === 'install'
              ? t('Перезапустить сейчас')
              : updateState?.action === 'check'
                ? locale === 'ru'
                  ? 'Проверить обновление'
                  : 'Check for updates'
                : message(updateState?.message || '')
          }}</button
        ><small v-if="updateState?.message && updateState.message !== 'Проверить GitHub'">{{
          message(updateState.message)
        }}</small>
      </section>
      <label
        >{{ t('Язык') }}
        <select v-model="locale">
          <option v-for="(name, id) in languages" :key="id" :value="id">{{ name }}</option>
        </select></label
      >
      <label
        :title="
          t(
            'Для улучшения приложения отправляются открытия разделов, счётчики проверок, фарм, ник и класс персонажа.',
          )
        "
        ><input
          type="checkbox"
          :aria-description="
            t(
              'Для улучшения приложения отправляются открытия разделов, счётчики проверок, фарм, ник и класс персонажа.',
            )
          "
          :checked="usage"
          @change="changeUsage"
        />{{ t('Статистика использования') }}</label
      >
      <b>{{ t('Горячие клавиши') }}</b>
      <div v-for="(name, id) in labels" :key="id" class="binding">
        <span>{{ t(name) }}</span><button
          @click="
            editing = id;
            error = '';
          "
          @keydown="record($event, id)"
        >
          {{ editing === id ? t('Нажми сочетание') : keys[id] || t('Назначить') }}</button
        ><button v-if="keys[id]" :aria-label="t('Удалить') + ' ' + t(name)" @click="save(id, '')">
          ×
        </button>
      </div>
      <small v-if="error" role="alert">{{ error }}</small><button class="repo" @click="windowGit">
        GitHub ↗
      </button>
      <button class="repo" @click="reportBug">{{ t('Сообщить об ошибке') }} ↗</button>
    </div>
  </div>
</template>

<style scoped>
.settings {
  display: inline-flex;
  align-items: center;
  position: relative;
  -webkit-app-region: no-drag;
}
.settings-panel {
  position: absolute;
  right: 0;
  top: 100%;
  z-index: 30;
  width: min(352px, calc(100vw - 32px));
  max-height: 75vh;
  overflow: auto;
  background: #202c39;
  color: #e2eaf4;
  padding: 16px;
  border: 1px solid #46586a;
  border-radius: 8px;
  box-shadow: 0 8px 24px #0008;
  display: grid;
  gap: 8px;
}
.settings-panel label,
.binding {
  display: flex;
  align-items: center;
  gap: 5px;
}
.settings-panel label select {
  margin-left: auto;
}
.binding span {
  flex: 1;
}
.settings-panel b {
  border-top: 1px solid #40505e;
  padding-top: 8px;
}
.settings-panel button {
  font: inherit;
}
.settings-panel [role='alert'] {
  color: #ffb7a8;
}
.repo {
  justify-self: start;
}
.version-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  border-bottom: 1px solid #41505e;
  padding-bottom: 8px;
}
.version-row small {
  width: 100%;
}
.version-row button {
  color: #a3e4cf;
}
</style>
