<script setup>
import { computed, ref, watch, nextTick } from 'vue';
import { locale, t } from './locale';
import { categories, groups, findGuides, translate } from './guides/catalog.mjs';
import {
  database,
  forgeLabs,
  cubeWorkshops,
  sessionRecipes,
  materialRecipes,
  currenciesFor,
  recordFor,
  cubeRecords,
} from './guides/craftingDatabase.js';
import ForgeReference from './guides/ForgeReference.vue';
import GuideArticle from './guides/GuideArticle.vue';
import CraftKeywords from './guides/CraftKeywords.vue';
import MaterialSession from './guides/MaterialSession.vue';
import CraftSession from './guides/CraftSession.vue';
import IdolSimulator from './guides/IdolSimulator.vue';
import SigilSession from './guides/SigilSession.vue';
import PracticeCube from './guides/PracticeCube.vue';
const props = defineProps({ initialGuide: Object });
const mode = ref('database');
const modes = {
  database: 'Database|База знаний|资料库|데이터베이스',
  forge: 'Forge simulator|Симулятор кузницы|熔炉模拟器|대장간 시뮬레이터',
  cube: 'Cube simulator|Симулятор куба|魔方模拟器|큐브 시뮬레이터',
};
const guides = computed(() =>
  mode.value === 'database' ? database : mode.value === 'forge' ? forgeLabs : cubeWorkshops,
);
const sections = computed(() =>
  Object.entries(categories).filter(([id]) => guides.value.some((g) => g.category === id)),
);
const category = ref(''),
  group = ref(''),
  query = ref(''),
  article = ref(props.initialGuide ? recordFor(props.initialGuide) : null);
const searchInput = ref(null),
  content = ref(null);
const msg = (text) => translate(text, locale.value);
const results = computed(() => findGuides(guides.value, category.value, group.value, query.value));
const all = computed(() => modes[mode.value]);
const search =
  'Search by task, recipe or material|Поиск по задаче, рецепту или материалу|搜索任务、配方或材料|목표, 레시피 또는 재료 검색';
function browse(cat = '', sub = '') {
  category.value = cat;
  group.value = sub;
  article.value = null;
}
function stepBack() {
  if (article.value) article.value = null;
  else if (group.value) browse(category.value);
  else if (category.value) browse();
  else if (mode.value !== 'database') switchMode('database');
  else return false;
  return true;
}
defineExpose({ stepBack });
function read(guide) {
  article.value = guide;
  nextTick(() => content.value?.focus());
}
function switchMode(next, entry = null) {
  mode.value = next;
  query.value = '';
  browse();
  if (entry) read(entry);
}
const labEntry = computed(() =>
  article.value?.category === 'forge'
    ? forgeLabs.find((g) => g.id === article.value.id)
    : cubeWorkshops.find((g) => g.recipe === article.value?.recipe),
);
function openRecord(g) {
  switchMode('database', recordFor(g));
}
watch([article, category, group, query], () => {
  if (content.value) content.value.scrollTop = 0;
});
</script>
<template>
  <div class="guide-library">
    <aside class="guide-nav" :aria-label="t('Гайды по крафту')">
      <h2>{{ t('Гайды по крафту') }}</h2>
      <button
        v-for="(label, id) in modes"
        :key="id"
        :aria-pressed="mode === id"
        @click="switchMode(id)"
      >
        {{ msg(label) }}
      </button>
      <hr />
      <button :aria-pressed="!category" @click="browse()">
        {{ msg('All entries|Все записи|全部|모두') }} <small>{{ guides.length }}</small>
      </button>
      <div v-for="[key, label] in sections" :key="key" class="branch">
        <button
          :aria-expanded="category === key"
          :aria-pressed="category === key && !group"
          @click="browse(key)"
        >
          {{ msg(label) }} <small>{{ guides.filter((g) => g.category === key).length }}</small>
        </button>
        <div v-if="category === key" class="subnav">
          <button
            v-for="sub in new Set(guides.filter((g) => g.category === key).map((g) => g.group))"
            :key="sub"
            :aria-pressed="group === sub"
            @click="browse(key, sub)"
          >
            {{ msg(groups[sub]) }}
          </button>
        </div>
      </div>
    </aside>
    <section class="guide-content" ref="content" tabindex="-1">
      <label class="library-search"
        ><span aria-hidden="true">⌕</span
        ><input
          ref="searchInput"
          type="search"
          v-model="query"
          @input="article = null"
          :aria-label="msg(search)"
          :placeholder="msg(search)"
      /></label>
      <nav :aria-label="msg('Breadcrumb|Путь|路径|경로')" class="crumbs">
        <button @click="browse()">{{ msg(all) }}</button><template v-if="article || category"
          ><span>›</span
          ><button @click="browse(article?.category || category)">
            {{ msg(categories[article?.category || category]) }}
          </button></template
        ><template v-if="article || group"
          ><span>›</span
          ><button @click="browse(article?.category || category, article?.group || group)">
            {{ msg(groups[article?.group || group]) }}
          </button></template
        ><template v-if="article"
          ><span>›</span><span aria-current="page">{{ article.recipe }}</span></template
        >
      </nav>
      <template v-if="article"
        ><button class="back" @click="article = null">
          ← {{ msg('Results|К списку|返回列表|목록으로') }}</button
        ><button v-if="mode !== 'database'" class="back" @click="openRecord(article)">
          {{ msg('Database entry|Карточка в базе|资料|데이터베이스 항목') }} ›
        </button>
        <CraftSession v-if="mode === 'forge'" :guide="article" :recipes="sessionRecipes" />
        <template v-else-if="mode === 'cube'"
          ><SigilSession
            v-if="['SigilBind', 'OathBind'].includes(article.op)"
            :guide="article" /><MaterialSession
            v-if="materialRecipes.some((r) => r.recipe === article.recipe)"
            :guide="materialRecipes.find((r) => r.recipe === article.recipe)"
            :recipes="materialRecipes" /><CraftSession
            v-if="sessionRecipes.some((r) => r.category === 'cube' && r.recipe === article.recipe)"
            :guide="
              sessionRecipes.find((r) => r.category === 'cube' && r.recipe === article.recipe)
            "
            :recipes="sessionRecipes" /><IdolSimulator
            v-if="article.recipe === 'Restring'" /><PracticeCube
            v-if="article.category !== 'cube'"
            :key="article.recipe"
            :guide="article"
        /></template>
        <template v-else>
          <button
            v-if="labEntry"
            class="back"
            @click="switchMode(article.category === 'forge' ? 'forge' : 'cube', labEntry)"
          >
            {{ msg(modes[article.category === 'forge' ? 'forge' : 'cube']) }} ›
          </button>
          <ForgeReference v-if="article.imageSrc" :guide="article" @read="openRecord" />
          <article v-else class="record">
            <h1>{{ msg(article.title) }}</h1>
            <p>{{ article.family }} · {{ article.recipe }}</p>
            <h3>{{ msg('Ingredients|Ингредиенты|材料|재료') }}</h3>
            <p>
              <CraftKeywords :text="article.ingredients" :current="article" @read="openRecord" />
            </p>
            <h3>{{ msg('Result|Результат|结果|결과') }}</h3>
            <p><CraftKeywords :text="article.outcome" :current="article" @read="openRecord" /></p>
            <p v-if="article.keeps">
              {{ msg('Keeps|Сохраняется|保留|유지') }} ·
              <CraftKeywords :text="article.keeps" :current="article" @read="openRecord" />
            </p>
            <p v-if="article.uses">
              {{ msg('Consumes|Расходуется|消耗|소모') }} ·
              <CraftKeywords :text="article.uses" :current="article" @read="openRecord" />
            </p>
            <GuideArticle v-if="article.lab" :guide="article.lab" reference-only />
          </article>
          <nav class="crumbs" v-if="article.category !== 'currency'">
            <button v-for="c in currenciesFor(article)" :key="c.id" @click="openRecord(c)">
              {{ c.title }} ›
            </button>
          </nav>
          <nav class="crumbs" v-else>
            <button
              v-for="r in cubeRecords.filter((r) =>
                currenciesFor(r).some((c) => c.id === article.id),
              )"
              :key="r.id"
              @click="openRecord(r)"
            >
              {{ r.recipe }} ›
            </button>
          </nav>
        </template></template
      >
      <template v-else
        ><h1>
          {{ msg(groups[group] || categories[category] || all) }}
          <small>{{ results.length }}</small>
        </h1>
        <div class="cards">
          <button
            class="guide-card"
            v-for="g in results"
            :key="g.category + g.recipe"
            @click="read(g)"
          >
            <img :src="g.imageSrc || './market-art/' + g.icon + '.webp'" alt="" /><span
              ><small>{{ msg(categories[g.category]) }} · {{ msg(groups[g.group]) }}</small
              ><strong>{{ msg(g.title) }}</strong
              ><span>{{ g.recipe }}</span></span
            ><b aria-hidden="true">›</b>
          </button>
        </div>
        <div v-if="!results.length" class="empty-result">
          {{
            msg('No matching guides|Подходящих гайдов нет|没有匹配指南|일치하는 가이드가 없습니다')
          }}
          <button
            @click="
              query = '';
              browse();
              searchInput.focus();
            "
          >
            {{ t('Сбросить фильтры') }}
          </button>
        </div></template
      >
    </section>
  </div>
</template>
<style scoped>
.guide-library {
  grid-column: 1/-1;
  min-height: 0;
  display: grid;
  grid-template-columns: clamp(155px, 19vw, 230px) minmax(0, 1fr);
  background: #18232c;
}
.guide-nav,
.guide-content {
  overflow: auto;
}
.guide-nav {
  padding: 20px 10px;
  background: #141e27;
  border-right: 1px solid #34424e;
}
.guide-nav h2 {
  font-size: 14px;
  margin: 0 8px 16px;
  color: #afc4d2;
}
.guide-nav button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  text-align: left;
  border-radius: 5px;
}
.guide-nav [aria-pressed='true'],
.guide-nav button:hover,
.guide-card:hover {
  background: #294049;
  color: #b2ead2;
}
.subnav {
  border-left: 1px solid #465765;
  margin: 4px 0 8px 12px;
  padding-left: 5px;
}
.subnav button,
.crumbs,
.back {
  font-size: 12px;
}
.guide-content {
  padding: clamp(14px, 2.5vw, 30px);
  min-width: 0;
}
.library-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #101a22;
  border: 1px solid #485c68;
  border-radius: 6px;
  padding: 7px 10px;
  max-width: 640px;
}
.library-search:focus-within {
  outline: 2px solid #80bfb3;
}
.library-search input {
  background: transparent;
  color: inherit;
  outline: 0;
  width: 100%;
}
.crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 18px 0;
  color: #a5bbc8;
}
.crumbs button,
.back,
.empty-result button {
  color: #a9dece;
}
.guide-content h1 {
  font-size: 23px;
  margin: 10px 0 16px;
}
.guide-content h1 small {
  color: #9bb2bd;
  font-size: 14px;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 9px;
}
.guide-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  text-align: left;
  background: #202e39;
  border: 1px solid #394b57;
  border-radius: 6px;
}
.guide-card img {
  width: 36px;
  height: 36px;
  object-fit: contain;
}
.guide-card span span,
.guide-card small {
  display: block;
  color: #a5bac5;
  font-size: 12px;
}
.guide-card strong {
  display: block;
  margin: 3px 0;
}
.guide-card b {
  margin-left: auto;
}
.guide-library button:focus-visible {
  outline: 2px solid #87cabc;
}
.empty-result button {
  display: block;
  margin-top: 10px;
}
</style>
