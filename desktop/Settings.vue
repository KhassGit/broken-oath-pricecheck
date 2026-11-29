<script setup>
import {ref} from 'vue'
import {locale,languages,t} from './locale'
const open=ref(false)
</script>
<template><div class="settings" @keydown.esc.stop="open=false" @focusout="e=>{if(!e.currentTarget.contains(e.relatedTarget))open=false}"><button :aria-label="t('Настройки')" :title="t('Настройки')" :aria-expanded="open" @click="open=!open">⚙</button><label v-if="open">{{t('Язык')}}<select v-model="locale"><option v-for="(name,id) in languages" :value="id">{{name}}</option></select></label></div></template>
<style scoped>.settings{position:relative;-webkit-app-region:no-drag}.settings label{position:absolute;right:0;top:100%;z-index:12;background:#262e3c;padding:10px;border:1px solid #465060;border-radius:7px;display:grid;gap:5px;min-width:150px}.settings button{font-size:18px}</style>
