<script setup>
import {computed} from 'vue'
import {coinIcon,coinName} from './marketArt'
import {locale} from './locale'
const p=defineProps({prices:Object,count:{type:Number,default:1}})
const quote=computed(()=>{
 const keys=Object.keys(p.prices||{})
 if(!keys.length||keys.some(k=>!['gloomsilver','rivenstone'].includes(k))||!(p.count>0))return null
 const silver=((p.prices.gloomsilver||0)+60*(p.prices.rivenstone||0))/p.count
 const unit=keys.length===1&&keys[0]==='rivenstone'?'gloomsilver':'rivenstone'
 const value=unit==='rivenstone'?silver/60:silver
 return {unit,text:new Intl.NumberFormat(locale.value,{maximumSignificantDigits:4}).format(value)}
})
</script>
<template><span v-if="quote" class="equivalent" :title="'1 Rivenstone = 60 Gloomsilver'">≈ {{quote.text}} <img :src="coinIcon(quote.unit)" :alt="coinName(quote.unit)" :title="coinName(quote.unit)"></span></template>
<style scoped>.equivalent{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;font-size:11px;color:#b6c6d4;font-variant-numeric:tabular-nums}.equivalent img{width:15px;height:15px;object-fit:contain}</style>
