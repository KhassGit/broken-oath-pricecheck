<script setup>
import {computed,ref} from 'vue'
import {t} from './locale'
const props=defineProps({options:Array,rules:Array})
const emit=defineEmits(['pick'])
const query=ref(''),active=ref(false),kind=ref('')
const types=['Prefix','Suffix','Unique','Mythic','Other']
const results=computed(()=>{
 const words=query.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
 return props.options.filter(o=>(!kind.value||kind.value===o.side)&&words.every(w=>o.label.toLowerCase().includes(w))&&!props.rules.some(r=>r.key===o.key))
})
function choose(o){if(o){emit('pick',o);query.value='';active.value=false}}
</script>
<template><div class="finder" @focusout="e=>{if(!e.currentTarget.contains(e.relatedTarget))active=false}" @keydown.esc.stop="active=false">
<input type="search" v-model="query" :placeholder="t('Найти мод')" :aria-label="t('Найти мод')" @focus="active=true" @input="active=true" @keydown.enter.prevent="choose(results[0])">
<template v-if="active"><div class="kinds"><button v-for="k in ['',...types.filter(x=>options.some(o=>o.side===x))]" :aria-pressed="kind===k" @click="kind=k">{{k?t(k):t('Всего')}}</button></div>
<div class="options"><section v-for="k in types" v-show="results.some(o=>o.side===k)"><strong>{{t(k)}}</strong><button v-for="o in results.filter(v=>v.side===k)" :key="o.key" @click="choose(o)">{{o.label}}</button></section><small v-if="!results.length">{{t('Совпадений нет')}}</small></div></template></div></template>
<style scoped>
.finder{min-width:0}.finder input{box-sizing:border-box;width:100%;padding:6px 9px;background:#121b26;border:1px solid #506270;border-radius:5px;color:#e2eaf2}.kinds{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0}.kinds button{font-size:11px;padding:2px 6px;border-radius:4px}.kinds [aria-pressed=true]{background:#36594f;color:#c7f4de}.options{max-height:min(210px,24vh);overflow:auto;background:#16202a;border-radius:5px}.options strong,.options button{display:block;padding:5px 8px;text-align:left}.options strong{color:#a6c3cb;font-size:11px}.options button{width:100%;white-space:normal;overflow-wrap:anywhere}.options button:nth-of-type(even){background:#202d39}.options button:hover,.options button:focus-visible{background:#304452}
</style>
