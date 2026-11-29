<script setup>
import {ref,computed,onMounted,watch} from 'vue'
import {locale,t} from './locale'
import {loadHistory} from './history'
import Settings from './Settings.vue'
import art from './art.json'
const closeMarket=()=>window.close()
const data=ref({}),catalog=ref({bases:{},uniques:{}}),error=ref(false),loading=ref(false)
const category=ref('Все предметы'),query=ref(''),currency=ref('gloomsilver'),slot=ref(''),min=ref(1),days=ref(7),sort=ref(5),descending=ref(true),page=ref(0)
const categories=['Все предметы','Руны','Уники','Идолы','Прочее']
const dates=computed(()=>Object.keys(data.value).sort())
const last=computed(()=>dates.value.at(-1))
const current=computed(()=>data.value[last.value]?.rows||[])
const dayNumber=k=>Date.parse(k)/86400000
const period=computed(()=>dates.value.filter(k=>dayNumber(last.value)-dayNumber(k)<days.value))
const key=r=>JSON.stringify(r.slice(0,5))
const history=computed(()=>{
 const result=new Map()
 for(const day of period.value)for(const row of data.value[day].rows){
  const id=key(row);if(!result.has(id))result.set(id,[])
  result.get(id).push([dayNumber(day),row[5]])
 }
 return result
})
function group(r){return r[1]?'Уники':r[0].includes('rune')?'Руны':r[0].includes('idol')?'Идолы':'Прочее'}
function name(r){return catalog.value.uniques[r[1]]?.[0]||catalog.value.bases[r[0]]||(r[1]||r[0]).replaceAll('_',' ')}
function icon(r){const id=art.uniq[r[1]]||art.base[r[0]]||art.rune[r[0].replace(/^rune_/,'')];return id?'https://builder.lilshrimper.dev/ic/'+encodeURIComponent(id)+'.webp':''}
const coins=computed(()=>[...new Set(current.value.map(r=>r[4]))].sort())
const slots=computed(()=>[...new Set(current.value.map(r=>r[3]).filter(Boolean))].sort())
function change(r){const pts=history.value.get(key(r));return pts?.length>1&&pts[0][1]>0?100*(r[5]/pts[0][1]-1):null}
const focus=ref(null)
const rows=computed(()=>current.value.filter(r=>(!focus.value||(r[0]===focus.value.base&&r[1]===focus.value.uid&&(!focus.value.rarity||r[2]===focus.value.rarity)))&&r[4]===currency.value&&(!slot.value||r[3]===slot.value)&&r[7]>=min.value&&(category.value===categories[0]||group(r)===category.value||(category.value==='Руны'&&r[0].includes('rune'))||(category.value==='Идолы'&&r[0].includes('idol')))&&(name(r)+' '+r[0]+' '+r[1]).toLowerCase().includes(query.value.toLowerCase())).sort((a,b)=>{
 const value=r=>sort.value===8?change(r):r[sort.value]
 const x=value(a),y=value(b);return (x==null)-(y==null)||(descending.value?y-x:x-y)||name(a).localeCompare(name(b))
}))
function order(i){descending.value=sort.value===i?!descending.value:true;sort.value=i}
watch([category,currency,query,slot,min,sort,days],()=>page.value=0)
const shown=computed(()=>rows.value.slice(page.value*50,page.value*50+50))
function line(r){
 const pts=history.value.get(key(r)),vs=pts.map(p=>p[1]),lo=Math.min(...vs),hi=Math.max(...vs)
 return pts.map(([d,v],i)=>(i&&d-pts[i-1][0]===1?'L':'M')+(2+96*(1-(dayNumber(last.value)-d)/(days.value-1)))+' '+(hi===lo?12:22-20*(v-lo)/(hi-lo))).join(' ')
}
const fmt=n=>new Intl.NumberFormat(locale.value,{maximumFractionDigits:2}).format(n)
async function load(){loading.value=true;error.value=false;try{
 data.value=await loadHistory()
}catch{error.value=true}finally{loading.value=false}}
onMounted(()=>{window.oath.listen(d=>{if(d.kind==='catalog')catalog.value=d; if(d.kind==='trend'){focus.value=d;query.value='';category.value=categories[0];currency.value=d.coin;days.value=d.days;min.value=1;slot.value='';page.value=0}});load()})
</script>
<template><main class="economy"><header><img src="/tray.png" alt="">Oath Pricecheck <b>SC Trade</b><Settings/><button @click="closeMarket" :title="t('Закрыть')">×</button></header>
<aside><h2>{{t('Категории')}}</h2><button v-for="c in categories" :class="{active:c===category}" @click="focus=null;category=c">{{t(c)}}</button></aside>
<section><h1>{{focus ? name([focus.base,focus.uid]) : t(category)}} <button v-if="focus" @click="focus=null" :title="t('Все предметы')">×</button></h1><p>{{t('Цены выставления')}} · {{data[last]?.time?.slice(0,16).replace('T',' ')}} UTC · {{t('Снимков за период')}}: {{period.length}} <span v-if="data[last]?.capped"> · {{t('Лимит API')}}</span></p>
<div class="econfilters"><label>{{t('Предмет')}}<input v-model="query" :placeholder="t('Поиск по названию')"></label><label>{{t('Валюта')}}<select v-model="currency"><option v-for="c in coins">{{c}}</option></select></label><label>{{t('Слот')}}<select v-model="slot"><option value="">{{t('Все слоты')}}</option><option v-for="s in slots">{{s}}</option></select></label><label>{{t('Мин. лотов')}}<input type="number" min="1" v-model.number="min"></label><label>{{t('Период')}}<select v-model.number="days"><option v-for="n in [7,30]" :value="n">{{n}} {{t('дн.')}}</option></select></label></div>
<p v-if="loading">{{t('Загрузка…')}}</p><p v-else-if="error">{{t('Не удалось загрузить историю')}} <button @click="load">{{t('Повторить')}}</button></p>
<table v-else><thead><tr><th>{{t('Предмет')}}</th><th v-for="[i,k] in [[5,'Медиана'],[6,'Цена от'],[8,'За период'],[7,'Лотов']]"><button @click="order(i)">{{t(k)}} {{sort===i?(descending?'↓':'↑'):''}}</button></th><th>{{t('Динамика')}}</th></tr></thead><tbody><tr v-for="r in shown" :key="key(r)"><td><img v-if="icon(r)" :src="icon(r)" loading="lazy" alt="" @error="e=>e.target.style.visibility='hidden'">{{name(r)}} <small>{{t(r[2])}}</small></td><td>{{fmt(r[5])}}</td><td>{{fmt(r[6])}}</td><td>{{change(r)==null?'—':fmt(change(r))+'%'}}</td><td>{{r[7]}}</td><td><svg v-if="history.get(key(r)).length>1" viewBox="0 0 100 24"><path :d="line(r)" fill="none" stroke="#77cfac" stroke-width="2"/></svg><span v-else>—</span></td></tr></tbody></table>
<p v-if="!loading&&!error&&!rows.length">{{t('Нет совпадений')}}</p>
<nav v-if="rows.length>50"><button :disabled="page===0" @click="page--">{{t('Предыдущая')}}</button> {{page+1}} / {{Math.ceil(rows.length/50)}} <button :disabled="(page+1)*50>=rows.length" @click="page++">{{t('Следующая')}}</button></nav></section></main></template>
<style scoped>
.economy{height:100vh;display:grid;grid-template:40px minmax(0,1fr)/145px minmax(0,1fr);background:#141923;border:1px solid #434e60;border-radius:10px;overflow:hidden}
header{grid-column:1/3;display:flex;align-items:center;gap:10px;padding:0 14px;background:#202733;-webkit-app-region:drag}header img{width:21px}header b{flex:1;color:#a8b6c6;font-size:12px}header button{font-size:21px}
aside{padding:18px 8px;border-right:1px solid #333d4a}aside h2{padding-left:8px;color:#99a9ba}aside button{display:block;border-radius:6px;width:100%;text-align:left;padding:8px}.active{background:#2c3c41;color:#b3e3cb}section{padding:18px 22px;overflow:auto}h1{color:#f2e2c1}p{color:#abb6c7;margin:4px 0 12px}.econfilters{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.econfilters label{display:grid;gap:3px;color:#b5c2d1;font-size:12px}.econfilters input,.econfilters select{border:1px solid #414c5b;background:#202733;padding:5px;border-radius:5px}.econfilters input[type=number]{width:65px}td,th{text-align:right}td:first-child,th:first-child{text-align:left}td img{width:28px;height:28px;object-fit:contain;display:inline-block;margin-right:7px;vertical-align:middle}td small{margin-left:5px}td svg{width:78px;height:24px;margin-left:auto}nav{display:flex;gap:15px;align-items:center;justify-content:center;margin:12px}button:disabled{opacity:.4}
</style>
