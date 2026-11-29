<script setup>
import {computed,onMounted,ref,watch} from 'vue'
import {locale,t} from './locale'
import {coinIcon,coinName,itemIcon} from './marketArt'
const props=defineProps(['catalog','worn','appraisal','historyData'])
defineEmits(['clear'])
const index=ref(null),hero=ref(null),build=ref(null),error=ref(false),query=ref(''),page=ref(0)
const root='https://clqwoilqnxutwsvdlrth.supabase.co/storage/v1/object/public/public-api/v1/'
const cache=new Map()
const pretty=id=>String(id||'—').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
const fmt=n=>new Intl.NumberFormat(locale.value,{maximumFractionDigits:2}).format(n)
async function json(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)})
 if(!response.ok)throw Error(response.status)
 return response.json()
}
async function load(){
 error.value=false
 try{index.value=await json('https://raw.githubusercontent.com/KhassGit/broken-oath-pricecheck/market-history/ladder.json')}catch{error.value=true}
}
function price(){
 if(build.value&&hero.value)window.oath.appraise({hero:hero.value.hero,items:JSON.parse(JSON.stringify(build.value.items))})
}
async function open(h){
 hero.value=h;build.value=null;error.value=false
 try{
  if(!/^builds\/bt1-sc-trade\/[\w-]+\/[a-f0-9]+\.json$/i.test(h.build))throw Error('profile path')
  const result=cache.get(h.build)||await json(root+h.build)
  cache.set(h.build,result)
  if(hero.value?.hero!==h.hero)return
  build.value=result.build;price()
 }catch{if(hero.value?.hero===h.hero)error.value=true}
}
async function openBuilder(){
 const b=build.value,h=hero.value
 const plan={classId:h.class,level:h.level,name:h.class+' #'+h.rank,league:'bt1-sc-trade',rupture:h.rupture_level,
  mainSkill:b.main_skill||h.main_skill,passives:b.passive_nodes.filter(id=>!id.startsWith('start_')),bonusPoints:b.bonus_passive_points,
  gemLevels:b.gem_levels,gems:[...new Set([...Object.keys(b.gem_levels),...b.skills.map(s=>s.skill),...b.hotbar])],hotbar:b.hotbar,
  dragonNodes:b.ascendancy?.nodes||[],dragonAspect:b.ascendancy?.aspect||'',
  sockets:b.skills.map(s=>({skill:s.skill,supports:s.supports,conduit:s.conduit_link||''})),
  items:b.items.map(i=>({...i,unique:i.unique||'None',level:i.item_level,
   affixes:i.affixes.map(a=>({...a,v:a.value,v2:a.value2||0}))}))}
 const compressed=new Blob([JSON.stringify(plan)]).stream().pipeThrough(new CompressionStream('deflate'))
 const bytes=new Uint8Array(await new Response(compressed).arrayBuffer())
 const encoded=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 window.oath.builder('BOP1.'+encoded)
}
const list=computed(()=>(index.value?.heroes||[]).filter(h=>(!props.worn||h.worn?.includes(props.worn))&&[h.hero,h.class,h.ascendancy,pretty(h.main_skill),h.rank].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
const historical=computed(()=>{
 const found=new Map(),cutoff=new Date();cutoff.setUTCHours(0,0,0,0);cutoff.setUTCDate(cutoff.getUTCDate()-29)
 for(const day of Object.keys(props.historyData||{}).sort().reverse()){
  if(Date.parse(day)<cutoff.getTime())continue
  for(const [,uid,rarity,,coin,median,,count] of props.historyData[day].rows){
   if(uid&&rarity==='Unique'&&coin==='gloomsilver'&&median>0&&!found.has(uid))found.set(uid,{approx:median,approxN:count,historyDay:day})
  }
 }
 return found
})
const estimates=computed(()=>{
 if(!hero.value||props.appraisal?.hero!==hero.value.hero)return []
 return props.appraisal.items.map((estimate,i)=>{
  const old=historical.value.get(build.value?.items[i]?.unique?.toLowerCase())
  return estimate.price==null&&old?{...estimate,...old}:estimate
 })
})
const priced=computed(()=>estimates.value.filter(x=>x.price!=null))
const total=computed(()=>priced.value.reduce((sum,x)=>sum+x.price,0))
const approximated=computed(()=>estimates.value.filter(x=>x.price==null&&x.approx!=null))
const combined=computed(()=>approximated.value.reduce((sum,x)=>sum+x.approx,total.value))
const name=item=>props.catalog.uniques[item.unique]?.[0]||props.catalog.bases[item.base]||pretty(item.base)
watch(()=>props.worn,()=>{hero.value=null;build.value=null;page.value=0;query.value=''})
watch(query,()=>page.value=0)
watch(()=>props.catalog.date,price)
onMounted(load)
</script>
<template><article class="ladder">
<template v-if="!hero"><h1>{{t('Ладдер')}} <small>SC Trade</small></h1>
<p v-if="index">{{index.time.slice(0,16).replace('T',' ')}} UTC · {{t('Профили')}} {{index.covered}} / {{index.heroes.length}}</p>
<button v-if="worn" @click="$emit('clear')">{{t('Кто носит')}} · {{catalog.uniques[worn]?.[0]||pretty(worn)}} ×</button>
<input v-model="query" :placeholder="t('Класс, навык или ID героя')">
<p>{{t('Персонажи')}} · {{list.length}}</p>
<p v-if="index&&!list.length&&!error" class="nohits">{{t('Нет совпадений')}} <button v-if="query" @click="query=''">{{t('Сбросить фильтры')}}</button></p><table v-if="list.length"><thead><tr><th>#</th><th>{{t('Персонаж')}}</th><th>RL</th><th>{{t('Основной навык')}}</th><th>Guardian DPS</th></tr></thead><tbody><tr v-for="h in list.slice(page*50,(page+1)*50)" :key="h.hero"><td>{{h.rank}}</td><td><button :disabled="!h.has_build" @click="open(h)">{{h.class}} · {{h.ascendancy}} · {{h.level}}</button></td><td>{{h.rupture_level}}</td><td>{{pretty(h.main_skill)}}</td><td>{{h.guardian_dps_median?fmt(h.guardian_dps_median):'—'}}</td></tr></tbody></table>
<nav v-if="list.length>50"><button :disabled="!page" @click="page--">‹</button>{{page+1}} / {{Math.ceil(list.length/50)}}<button :disabled="(page+1)*50>=list.length" @click="page++">›</button></nav>
</template><template v-else><button @click="hero=null;build=null;error=false">‹ {{t('Персонажи')}}</button><h1>#{{hero.rank}} {{hero.class}} · {{hero.ascendancy}}</h1><p>RL {{hero.rupture_level}} · {{hero.hero}} · {{pretty(hero.main_skill)}}</p>
<template v-if="build"><button class="openbuilder" @click="openBuilder">{{t('Открыть в билдере')}} ↗</button><div class="total"><strong>{{t('По точным совпадениям')}}</strong><b>{{priced.length?fmt(total):'—'}} <img :src="coinIcon('gloomsilver')" alt="Gloomsilver"> / {{priced.length?fmt(total/60):'—'}} <img :src="coinIcon('rivenstone')" alt="Rivenstone"></b><small>{{t('Оценено')}} {{priced.length}} / {{build.items.length}}</small></div><div class="total"><strong>{{t('С учётом аналогов')}}</strong><b>≈ {{priced.length+approximated.length?fmt(combined):'—'}} <img :src="coinIcon('gloomsilver')" alt="Gloomsilver"> / {{priced.length+approximated.length?fmt(combined/60):'—'}} <img :src="coinIcon('rivenstone')" alt="Rivenstone"></b><small>{{t('Оценено')}} {{priced.length+approximated.length}} / {{build.items.length}}</small></div>
<h2>{{t('Экипировка')}}</h2><details v-for="(item,i) in build.items" :key="hero.hero+i"><summary><img v-if="itemIcon(item.base,item.unique||'')" :src="itemIcon(item.base,item.unique||'')" alt=""><span>{{name(item)}} <small>{{item.slot}} · ilvl {{item.item_level}}</small></span><strong class="gearprice" v-if="estimates[i]?.price!=null">{{fmt(estimates[i].price)}} <img :src="coinIcon('gloomsilver')" alt="Gloomsilver" title="Gloomsilver"></strong><strong v-else-if="estimates[i]?.approx!=null" class="gearprice">≈ {{fmt(estimates[i].approx)}} <img :src="coinIcon('gloomsilver')" alt="Gloomsilver"></strong><strong v-else>—</strong><small v-if="estimates[i]?.approx!=null"><template v-if="estimates[i].historyDay">{{t('Из истории')}} · {{estimates[i].historyDay}}</template><template v-else>{{t(estimates[i].baseOnly?'Только база':'По аналогам')}}</template> · {{estimates[i].approxN}}</small><small v-else>{{t('Лотов')}} · {{estimates[i]?.n??'…'}}</small></summary><p v-for="line in catalog.implicits?.[item.base]" class="implicit">{{line}}</p><p v-for="(a,j) in item.affixes">{{estimates[i]?.mods[j]||pretty(a.id)+' · '+a.value}}</p>
<div class="comparables" v-if="estimates[i]"><h3>{{t('Похожие лоты')}} · {{estimates[i].offers.length}} / {{estimates[i].available}}</h3>
<p v-if="!estimates[i].available">{{t('Нет лотов той же базы и редкости')}}</p>
<details v-for="o in estimates[i].offers" :key="o.id"><summary><span>{{o.title}} <small>{{o.seller}}</small></span><small>{{t(o.strict?'Входит в оценку':'Сравнение')}} · {{o.matches.length}}/{{item.affixes.length}}</small><b class="gearprice" v-for="([c,n],j) in Object.entries(o.prices)">{{j?'+ ':''}}{{fmt(n)}} <img v-if="coinIcon(c)" :src="coinIcon(c)" :alt="coinName(c)" :title="coinName(c)"><template v-else>{{coinName(c)}}</template></b></summary>
<p v-if="!o.matches.length">{{t('Совпадает только база и редкость')}}</p><p v-for="m in o.matches" :key="m.index"><span>{{estimates[i].mods[m.index]}}</span> → <b>{{m.text}}</b></p></details></div></details>
<h2>{{t('Навыки')}}</h2><p v-for="s in build.skills"><b>{{pretty(s.skill)}} {{build.gem_levels?.[s.skill]||''}}</b> · {{s.supports.map(pretty).join(' · ')}} <span v-if="s.conduit_link">→ {{pretty(s.conduit_link)}}</span></p>
<details><summary>{{t('Пассивы')}} · {{build.passive_nodes.length}}</summary><p>{{build.passive_nodes.map(pretty).join(' · ')}}</p><p>{{build.ascendancy?.nodes?.map(pretty).join(' · ')}}</p></details>
</template></template>
<p v-if="error">{{t('Не удалось загрузить историю')}} <button @click="hero?open(hero):load()">{{t('Повторить')}}</button></p><p v-else-if="!index||(hero&&!build)">{{t('Загрузка…')}}</p>
</article></template>
<style scoped>
.ladder{grid-column:1/-1;overflow:auto;padding:20px 28px;background:#19242e;color:#e1eaf2}.ladder h1{font-size:25px}.ladder h2{margin:18px 0 7px;font-size:17px}.ladder small,.ladder p{color:#adbdcc}.ladder p{margin:6px 0}.ladder input,.ladder button{border-radius:5px;background:#283949;padding:5px 10px;color:#cbe4eb}.ladder input{margin:8px;width:230px}.ladder table{width:100%;border-collapse:collapse}.ladder td,.ladder th{padding:6px 10px;border-bottom:1px solid #364552;text-align:left}.ladder tbody tr:nth-child(odd),.ladder details{background:#222f3a}.ladder nav,.total,summary{display:flex;align-items:center;gap:12px}.ladder nav{justify-content:center;padding:10px}.total{background:#253d43;padding:14px;border-radius:7px}.total img{width:18px;vertical-align:middle}.ladder details{border-bottom:1px solid #364552;padding:6px 12px}.ladder summary{cursor:pointer;min-height:32px}.ladder summary img{width:27px;height:27px;object-fit:contain}.ladder summary span{flex:1}.ladder summary small{margin-left:8px}.ladder .implicit{color:#97c3ea}
.total b{display:inline-flex;align-items:center;gap:5px}.openbuilder{margin:4px 0 12px}
.ladder .total{flex-wrap:wrap;row-gap:4px}.ladder .total b,.ladder .gearprice{display:inline-flex;align-items:center;flex-wrap:nowrap;white-space:nowrap;gap:5px;font-variant-numeric:tabular-nums}.ladder .gearprice img,.ladder .total b img{display:inline-block;width:18px;height:18px;object-fit:contain;flex:none}
@media(max-width:760px){.ladder{padding:12px}.ladder th,.ladder td{padding:4px}.ladder summary{flex-wrap:wrap}.ladder summary span{min-width:110px}}.ladder button:focus-visible{outline:2px solid #76cbb7}.ladder button:disabled{opacity:.5}
.comparables{margin:12px 0;padding:10px;background:#192630;border-radius:6px}.comparables h3{color:#bef0d9}.comparables p b{color:#d5e9e1}
</style>
