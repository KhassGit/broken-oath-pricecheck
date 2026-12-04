<script setup>
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import records from './wikiRecords.json';
const encounterBackground =
  "linear-gradient(90deg,#172832 12%,#172832ed 42%,#17283220 100%),url('./wiki-events/warding-circle.png')";
const props = defineProps({ art: { type: Object, default: undefined } });
defineEmits(['browse', 'article', 'simulate']);
const msg = (s) => translate(s, locale.value);
const routes = [
  ['gems', 'Find a skill or support|Подобрать гем или саппорт|查找技能或辅助|스킬 및 보조 찾기'],
  ['bases', 'Compare item bases|Сравнить базы предметов|比较物品基底|아이템 베이스 비교'],
  ['flasks', 'Check flask mods|Посмотреть моды фласки|查看药剂词缀|플라스크 속성 보기'],
  ['forge', 'Try a Forge craft|Попробовать крафт в кузнице|模拟锻造|대장간 제작 시도'],
  ['cube', 'Try a Cube recipe|Проверить рецепт куба|模拟魔方配方|큐브 조합 시도'],
];
const farmRoutes = [
  ['boss-drops', 'Find a boss drop|Найти дроп с босса|查找首领掉落|보스 드롭 찾기'],
  [
    'world',
    'Check the world drop pool|Проверить мировой пул дропа|查看世界掉落池|월드 드롭 목록 보기',
  ],
  [
    'rupture-sigils',
    'Choose a Rupture Sigil|Выбрать сигил для Разлома|选择裂隙印记|균열 인장 고르기',
  ],
  ['tundra', 'Farm gold and experience|Фармить золото и опыт|获取金币与经验|골드와 경험치 획득'],
].map(([id, label]) => ({ entry: records.find((record) => record.id === id), label }));
</script>
<template>
  <div class="field-guide">
    <button
      class="encounter"
      :style="{ backgroundImage: encounterBackground }"
      @click="$emit('browse', 'activities')"
    >
      <span
        ><small>{{ msg('Map activities|Активности на карте|地图活动|지도 활동') }}</small>
        <strong>{{
          msg(
            'What did you find in the Rift?|Что встретилось в Разломе?|在裂隙中发现了什么？|균열에서 무엇을 발견했나요?',
          )
        }}</strong>
        <span>{{
          msg(
            'Identify shrines, veins and encounters by their appearance.|Узнай шрайн, жилу или событие по виду в игре.|通过外观识别神龛、矿脉与遭遇。|생김새로 성소와 광맥, 이벤트를 찾아보세요.',
          )
        }}</span></span
      ><b>→</b>
    </button>
    <div class="columns-home">
      <section>
        <h2>{{ msg('Items & crafting|Предметы и крафт|物品与制作|아이템 및 제작') }}</h2>
        <button
          v-for="[id, label] in routes"
          :key="id"
          class="route"
          @click="['forge', 'cube'].includes(id) ? $emit('simulate', id) : $emit('browse', id)"
        >
          <img :src="props.art[id]" alt="" /><span>{{ msg(label) }}</span
          ><b>›</b>
        </button>
      </section>
      <section class="farm-routes">
        <h2>{{ msg('Drops & farming|Дроп и фарм|掉落与刷取|드롭과 파밍') }}</h2>
        <button
          v-for="{ entry, label } in farmRoutes"
          :key="entry.id"
          class="route"
          @click="$emit('article', entry)"
        >
          <img :src="entry.imageSrc" alt="" /><span>{{ msg(label) }}</span
          ><b>›</b>
        </button>
        <button class="route" @click="$emit('browse', 'loot')">
          <img :src="props.art.loot" alt="" /><span>{{
            msg('Look up drop rates|Посмотреть шансы выпадения|查看掉率|드롭 확률 보기')
          }}</span
          ><b>›</b>
        </button>
      </section>
    </div>
  </div>
</template>
<style scoped>
.field-guide {
  color: #dbe7eb;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
}
.encounter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  min-height: 160px;
  padding: 24px;
  border: 1px solid #40575c;
  border-radius: 8px;
  background-position: right 45%;
  background-size: cover;
  background-color: #172832;
  color: inherit;
}
.encounter > span {
  display: grid;
  gap: 8px;
  max-width: 75%;
}
.encounter small {
  color: #9fe0c9;
}
.encounter strong {
  font-size: clamp(20px, 2.4vw, 32px);
  line-height: 1.12;
  color: #f5d399;
}
.encounter span span {
  color: #bccbd2;
}
.encounter b {
  align-self: flex-end;
}
.columns-home {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 275px), 1fr));
  gap: 26px;
  margin-top: 22px;
}
.field-guide h2 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 10px;
  font-size: 18px;
}
.route {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  background: transparent;
  color: inherit;
  text-align: left;
  border-bottom: 1px solid #30434e;
  padding: 10px 4px;
}
.route img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
.route b {
  margin-left: auto;
  color: #8ab7ad;
}
.route:hover {
  background: #243c45;
}
.farm-routes {
  padding-left: 20px;
  border-left: 1px solid #364955;
}
.field-guide button:focus-visible {
  outline: 2px solid #91dfc6;
}
@media (max-width: 680px) {
  .farm-routes {
    padding: 0;
    border: 0;
  }
}
</style>
