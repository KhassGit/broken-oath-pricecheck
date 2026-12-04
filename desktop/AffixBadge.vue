<script setup>
defineProps({ kind: { type: String, default: undefined } });
</script>
<template>
  <span v-if="kind" class="affix-badge" :data-kind="kind.toLowerCase()">{{ kind }}</span>
</template>
<style scoped>
.affix-badge {
  display: inline-block;
  flex: none;
  align-self: center;
  padding: 1px 5px;
  border-radius: 3px;
  background: #293f48;
  color: #b9dbe5;
  font: 600 10px/1.5 system-ui;
  text-transform: capitalize;
}
.affix-badge[data-kind='suffix'] {
  background: #38354a;
  color: #d4c7e9;
}
.affix-badge[data-kind='unique'] {
  background: #483625;
  color: #f0bb84;
}
.affix-badge[data-kind='implicit'] {
  background: #29394d;
  color: #abc8ec;
}
.affix-badge[data-kind='vow'] {
  background: #443149;
  color: #edc4e6;
}
</style>
