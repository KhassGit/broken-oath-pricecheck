<script setup>
import { ref } from 'vue';
import { locale } from './locale';
const { current, options } = window.oath.leagueState();
const menu = ref(null),
  trigger = ref(null),
  code = ref('');
function open() {
  const box = trigger.value.getBoundingClientRect();
  menu.value.style.top = box.bottom + 3 + 'px';
  menu.value.style.left = Math.max(4, Math.min(innerWidth - 290, box.left)) + 'px';
  menu.value.showPopover();
}
const select = (id) => window.oath.selectLeague(id);
function add() {
  if (/^[A-Z0-9]{6}$/.test(code.value)) window.oath.selectLeague(null, code.value);
}
</script>
<template>
  <button class="league-trigger" ref="trigger" @click="open" :title="current.name">
    {{ current.name }} ▾
  </button>
  <div class="league-menu" popover="auto" ref="menu">
    <label
      >{{ locale === 'ru' ? 'Лига' : 'League'
      }}<select :value="current.id" @change="select($event.target.value)">
        <option v-for="l in options" :key="l.id" :value="l.id">{{ l.name }}</option>
      </select></label
    >
    <form @submit.prevent="add">
      <label
        >{{ locale === 'ru' ? 'Код приватной лиги' : 'Private league code'
        }}<input
          :value="code"
          @input="code = $event.target.value.trim().toUpperCase()"
          maxlength="6"
          pattern="[A-Z0-9]{6}"
          required
          autocomplete="off" /></label
      ><button>{{ locale === 'ru' ? 'Добавить' : 'Add' }}</button>
    </form>
    <small>{{
      locale === 'ru'
        ? 'Код хранится на этом ПК. Смена лиги перезапускает тулзу.'
        : 'Codes stay on this PC. Switching restarts the overlay.'
    }}</small>
  </div>
</template>
<style scoped>
.league-trigger,
.league-menu {
  -webkit-app-region: no-drag;
}
.league-trigger {
  max-width: 14em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  padding: 3px 6px;
  color: #b5d9d3;
}
.league-menu {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: 14px;
  width: min(280px, 90vw);
  border: 1px solid #435762;
  border-radius: 6px;
  background: #1a2934;
  color: #d9e7ea;
  z-index: 100;
}
.league-menu label {
  display: grid;
  gap: 4px;
}
.league-menu form {
  display: flex;
  align-items: end;
  gap: 6px;
  margin: 12px 0;
}
.league-menu input,
.league-menu select {
  width: 100%;
  min-width: 0;
}
.league-menu small {
  color: #abbbc5;
}
</style>
