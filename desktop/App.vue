<script setup>
import {ref,shallowRef,computed,onMounted,reactive} from 'vue'
import './vendor/installed-theme.css'
import art from './art.json'
import Logical from './vendor/FilterBtnLogical.vue'
import Numeric from './vendor/FilterBtnNumeric.vue'
import ModifierText from './vendor/ItemModifierText.vue'
const catalog=shallowRef({bases:{},uniques:{},count:0}), item=shallowRef(null)
const status=ref(''), showPicker=ref(true), lookup=ref(''), rarity=ref(''), modQuery=ref(''), currency=ref('')
const mods=ref([]),more=reactive({disabled:true}),raw=reactive({disabled:true})
const searchRun=ref(0), applied=ref([]), failedArt=ref('')
const artFile=computed(()=>{
 const base=item.value?.base||'', uid=item.value?.uid||''
 return art.uniq[uid] || art.uniq[uid.replace(/_primal$/,'')] || art.base[base] ||
   (base.startsWith('rune_') && art.rune[base.slice(5)]) ||
   (base.startsWith('support_') && art.sup[base.slice(8)]) || ''
})
const artUrl=computed(()=>artFile.value?'https://builder.lilshrimper.dev/ic/'+encodeURIComponent(artFile.value)+'.webp':'')
const coinNames={gold:'Gold',ember:'Ember',oathsteel:'Oathsteel',rune:'Glyph Shard',core_ember:'Core Ember',gloomsilver:'Gloomsilver',rivenstone:'Rivenstone'}
function coinName(id){return coinNames[id]||id.replaceAll('_',' ')}
function coinIcon(id){return ['gold','ember','oathsteel'].includes(id)?'./currency/'+id+'.png':''}
function searchMarket(){searchRun.value++;applied.value=JSON.parse(JSON.stringify(selected.value));currency.value=''}
let saved
try{saved=JSON.parse(localStorage.getItem('favorite-mods')||'[]')}catch{saved=[]}
const stars=ref(new Set(Array.isArray(saved)?saved:[]))
function star(name){
 const next=new Set(stars.value)
 if(next.has(name))next.delete(name);else next.add(name)
 stars.value=next
 localStorage.setItem('favorite-mods',JSON.stringify([...next]))
}
const choices=computed(()=>{
 const q=lookup.value.trim().toLowerCase()
 if(!q)return []
 const bases=Object.entries(catalog.value.bases).map(([base,name])=>({base,uid:'',name}))
 const uniques=Object.entries(catalog.value.uniques).map(([uid,[name,base]])=>({base,uid,name}))
 return [...uniques,...bases].filter(r=>(r.name+' '+r.uid+' '+r.base).toLowerCase().includes(q)).slice(0,50)
})
function pick(c){window.oath.pick({base:c.base,uid:c.uid,rarity:c.uid?'Unique':rarity.value})}
function receive(data){
 if(data.kind==='scanning'){item.value=null;mods.value=[];showPicker.value=false;status.value='Распознаю предмет…';return}
 if(data.kind==='catalog'){catalog.value=data;return}
 if(data.kind==='status'){status.value=data.message;return}
 if(data.kind==='unreadable'){item.value=null;mods.value=[];showPicker.value=true;status.value=data.message;return}
 if(data.kind!=='item')return
 const previous=data.background?new Map(mods.value.map(m=>[m.label,m])):new Map()
 item.value=data
 mods.value=Object.entries(data.mods).map(([label,ids])=>{
   const vals=(data.rolls[label]||[]).map(Number),old=previous.get(label)
   const count=Math.max(1,vals.length,/\bY\b/.test(label)?2:1)
   return {label,ids,vals,axes:old?.axes||Array.from({length:count},(_,i)=>({value:vals[i]??0,max:undefined,disabled:true}))}
 })
 if(!data.background){
  searchRun.value=0;applied.value=[];failedArt.value='';raw.disabled=true;more.disabled=data.source==='ocr';modQuery.value='';currency.value=''
  lookup.value='';showPicker.value=false;status.value=''
 }
}
const visibleMods=computed(()=>mods.value.filter(m=>
 (modQuery.value?m.label.toLowerCase().includes(modQuery.value.toLowerCase()):!more.disabled||m.vals.length||m.axes.some(a=>!a.disabled)))
 .sort((a,b)=>Number(!!b.vals.length)-Number(!!a.vals.length)||Number(stars.value.has(b.label))-Number(stars.value.has(a.label))||a.label.localeCompare(b.label)))
const selected=computed(()=>mods.value.filter(m=>m.axes.some(a=>!a.disabled)))
const hits=computed(()=>(item.value?.rows||[]).filter(r=>applied.value.every(m=>
 m.ids.some(id=>r[3][id]&&m.axes.every((axis,i)=>axis.disabled||(r[3][id][i]>=axis.value&&(axis.max==null||r[3][id][i]<=axis.max)))))))
const coins=computed(()=>[...new Set(hits.value.flatMap(r=>Object.keys(r[4])))].sort())
const priceGroup=r=>Object.keys(r[4]).sort().join('+')
const frequencies=computed(()=>{
 const counts=new Map()
 for(const row of hits.value){const key=priceGroup(row);counts.set(key,(counts.get(key)||0)+1)}
 return counts
})
const display=computed(()=>hits.value.filter(r=>!currency.value||r[4][currency.value]!=null).slice().sort((a,b)=>{
 const left=priceGroup(a),right=priceGroup(b)
 return frequencies.value.get(right)-frequencies.value.get(left)||left.localeCompare(right)||Object.values(a[4])[0]/a[7]-Object.values(b[4])[0]/b[7]
}))
const fmt=n=>Number(n.toFixed(2)).toLocaleString('ru')
const groups=computed(()=>{
 const g={}
 for(const r of display.value){
  const entries=Object.entries(r[4]);if(entries.length!==1)continue
  const [c,n]=entries[0];(g[c]??=[]).push(n/r[7])
 }
 return Object.entries(g).sort((a,b)=>b[1].length-a[1].length).map(([c,a])=>{
  a.sort((i,j)=>i-j);const i=Math.floor(a.length/2)
  return {c,min:a[0],max:a[a.length-1],mid:a.length%2?a[i]:(a[i-1]+a[i])/2,n:a.length}
 })
})
const countSeller=computed(()=>new Set(display.value.map(r=>r[5])).size)
const currentBase=computed(()=>catalog.value.bases[item.value?.base]||'')
function toggle(m){const enabled=m.axes.some(a=>!a.disabled);for(const a of m.axes)a.disabled=enabled}
onMounted(()=>{window.oath.listen(receive);window.addEventListener('keydown',e=>{if(e.key==='Escape')window.oath.control('hide')})})
</script>
<template>
<main class="shell">
 <header class="aw-titlebar"><img src="/tray.png" width="18" height="18" alt="Oath Pricecheck"><span>SC Trade</span><button class="aw-close" title="Закрыть" @click="windowClose">✕</button></header>
 <div class="itembar" :class="item?.rarity?.toLowerCase()"><div v-if="item" class="portrait"><img v-if="artUrl && failedArt!==artUrl" :src="artUrl" :alt="item.title" referrerpolicy="no-referrer" @error="failedArt=artUrl"><small v-else>Нет арта</small></div><div class="identity filter-name"><h1>{{ item?.title || 'Проверка цены' }}</h1><span>{{ item ? [item.rarity,currentBase,item.ilvl ? "ilvl "+item.ilvl : "",item.uid?.endsWith('_primal')?'Primal':''].filter(Boolean).join(' · ') : 'Наведи на предмет в Broken Oath и нажми Ctrl+D' }}</span></div><button class="pickerBtn" title="Выбрать предмет" aria-label="Выбрать предмет" @click="showPicker=!showPicker">⌕</button></div>
 <div v-if="groups.length" class="priceband"><strong>Цены за единицу</strong><div class="stats"><div class="sthead"><span>Валюта</span><span>Мин.</span><span>Медиана</span><span>Макс.</span></div><div v-for="g in groups" :key="g.c"><b><img v-if="coinIcon(g.c)" class="coin" :src="coinIcon(g.c)" alt=""><i v-else class="token">{{g.c.slice(0,1).toUpperCase()}}</i>{{coinName(g.c)}}</b><span>{{fmt(g.min)}}</span><strong>{{fmt(g.mid)}}</strong><span>{{fmt(g.max)}}</span></div></div></div>
 <div v-if="showPicker" class="picker"><div><input v-model="lookup" placeholder="Название, база или ID предмета" aria-label="Поиск предмета"><select v-model="rarity"><option value="">Любая редкость</option><option v-for="r in ['Normal','Magic','Rare','Unique']">{{r}}</option></select></div>
 <ul v-if="lookup"><li v-for="c in choices" :key="c.uid+'|'+c.base"><button @click="pick(c)">{{c.name}} <small>{{c.uid||c.base}}</small></button></li><li v-if="!choices.length">Совпадений нет</li></ul></div>
 <p v-if="status" class="status">{{status}}</p>
 <div class="columns">
 <section v-if="item" class="left"><h2>Модификаторы <small v-if="selected.length">{{selected.length}} выбрано</small></h2>
 <div v-if="item?.implicit.length" class="implicit"><b>IMPLICIT</b> {{item.implicit.join(' · ')}}</div>
 <div v-if="item" class="tools"><Logical :filter="more" text="more"/><Logical :filter="raw" text="raw" v-if="item.lines.length"/></div>
 <pre v-if="!raw.disabled && item">{{item.lines.join('\n')}}</pre>
 <input v-if="!more.disabled" class="search" v-model="modQuery" placeholder="Найти мод">
 <div v-for="m in visibleMods" :key="m.label" class="mod" :class="{on:m.axes.some(a=>!a.disabled)}">
 <button class="check" role="checkbox" :aria-checked="m.axes.some(a=>!a.disabled)" :aria-label="m.label" @click="toggle(m)"><i>{{m.axes.some(a=>!a.disabled)?'✓':''}}</i><span><ModifierText :text="m.label.replace(/\bX\b/g,'#').replace(/\bY\b/g,String(m.vals[1]??'Y'))" :roll="m.vals[0]"/></span></button>
 <button class="star" @click="star(m.label)" :title="stars.has(m.label)?'Из избранного':'В избранное'">{{stars.has(m.label)?'★':'☆'}}</button>
 <div class="ranges"><Numeric v-for="(axis,i) in m.axes" :key="i" :filter="axis" :name="m.axes.length>1?String(i+1):''"/></div>
 </div><p v-if="item && !visibleMods.length" class="empty">Нет распознанных строк для фильтрации. Можно выбрать мод вручную.</p>
 </section>
 <section v-if="item"><button class="searchmarket btn" @click="searchMarket">Найти {{item.uid ? item.title : currentBase}} <span v-if="selected.length">· {{selected.length}} мод.</span></button>
 <div v-if="searchRun" :key="searchRun" class="receipt" role="status"><strong>✓ Поиск выполнен · {{hits.length}} лотов</strong><div>{{item.uid ? item.title : currentBase}}</div><div v-for="m in applied" :key="m.label">{{m.label}} · {{m.axes.filter(a=>!a.disabled).map(a=>a.value+'–'+(a.max??'∞')).join(', ')}}</div></div>
 <h2>Предложения <span>{{display.length}}</span><small v-if="JSON.stringify(selected)!==JSON.stringify(applied)">Фильтры изменены · нажми «Найти»</small></h2>
 <div class="marketbar"><select v-model="currency"><option value="">Все валюты</option><option v-for="c in coins" :value="c">{{coinName(c)}}</option></select><small>Продавцов {{countSeller}}</small></div>

 <table class="table-stripped" v-if="display.length"><thead><tr><th class="aw-heading"><div>Цена за шт.</div></th><th>Продавец</th><th>ilvl</th></tr></thead><tbody><tr v-for="(r,i) in display.slice(0,250)" :key="i"><td><template v-for="([c,n],j) in Object.entries(r[4])" :key="c"><span v-if="j"> + </span><b>{{fmt(n/r[7])}}</b> <img v-if="coinIcon(c)" class="coin" :src="coinIcon(c)" alt=""><i v-else class="token" :title="coinName(c)">{{c.slice(0,1).toUpperCase()}}</i>{{coinName(c)}}</template></td><td>{{r[5]}}</td><td>{{r[6]}}</td></tr></tbody></table>
 <p v-if="item && !display.length" class="empty">Лотов по выбранным условиям нет.</p>
 </section></div>
 <footer><span><b>●</b> {{catalog.count.toLocaleString('ru')}} лотов · {{catalog.date?.slice(11,16)||'…'}} UTC<span v-if="catalog.capped"> · лимит выдачи API</span></span><kbd>Esc</kbd></footer>
</main>
</template>
<script>
export default {methods:{windowHide(){window.oath.control('hide')},windowClose(){window.oath.control('close')}}}
</script>
