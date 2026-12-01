<script setup>
import { computed } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { lootGuides } from './lootGuides';
const encounterBackground =
  "linear-gradient(90deg,#172832 12%,#172832ed 42%,#17283220 100%),url('./wiki-events/warding-circle.png')";
const props = defineProps(['art']);
defineEmits(['browse', 'article', 'simulate']);
const msg = (s) => translate(s, locale.value);
const routes = [
  ['gems', 'Find a skill or support|Подобрать гем или саппорт|查找技能或辅助|스킬 및 보조 찾기'],
  ['bases', 'Compare item bases|Сравнить базы предметов|比较物品基底|아이템 베이스 비교'],
  ['flasks', 'Check flask mods|Посмотреть моды фласки|查看药剂词缀|플라스크 속성 보기'],
  ['forge', 'Try a Forge craft|Попробовать крафт в кузнице|模拟锻造|대장간 제작 시도'],
  ['cube', 'Try a Cube recipe|Проверить рецепт куба|模拟魔方配方|큐브 조합 시도'],
];
const rates = lootGuides.find((g) => g.id === 'catacomb-rates');
const number = computed(() => new Intl.NumberFormat(locale.value));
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
          class="route"
          v-for="[id, label] in routes"
          :key="id"
          @click="['forge', 'cube'].includes(id) ? $emit('simulate', id) : $emit('browse', id)"
        >
          <img :src="props.art[id]" alt="" /><span>{{ msg(label) }}</span
          ><b>›</b>
        </button>
      </section>
      <section class="depth">
        <h2>
          <img :src="props.art.loot" alt="" />{{
            msg('Catacombs depth|Глубина катакомб|墓穴深度|지하묘지 깊이')
          }}
        </h2>
        <p>
          {{
            msg(
              'Item quantity bonus by map column|Бонус к количеству предметов по колонкам карты|各地图列的物品数量加成|지도 열별 아이템 수량 보너스',
            )
          }}
        </p>
        <div class="plot">
          <div v-for="row in rates.rows" :key="row[0]">
            <strong>+{{ number.format(parseInt(row[1])) }}%</strong
            ><i :style="{ height: 2 + parseInt(row[1]) * 2 + 'px' }"></i><small>{{ row[0] }}</small>
          </div>
        </div>
        <button class="read" @click="$emit('article', rates)">
          {{
            msg(
              'See rewards and drop chances|Награды и шансы выпадения|查看奖励与掉率|보상 및 드롭 확률',
            )
          }}
          →
        </button>
      </section>
    </div>
  </div>
</template>
<style scoped>
.field-guide {
  color: #dbe7eb;
  max-width: 980px;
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
.encounter small,
.read {
  color: #9fe0c9;
}
.encounter strong {
  font-size: clamp(20px, 2.4vw, 32px);
  line-height: 1.12;
  color: #f5d399;
}
.encounter span span,
.depth p {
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
.route img,
.depth h2 img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
.route b {
  margin-left: auto;
  color: #8ab7ad;
}
.route:hover,
.read:hover {
  background: #243c45;
}
.depth {
  padding-left: 20px;
  border-left: 1px solid #364955;
}
.depth p {
  font-size: 13px;
  margin: 0;
}
.plot {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  margin: 16px 0;
}
.plot div {
  flex: 1;
  display: grid;
  justify-items: center;
  gap: 4px;
}
.plot i {
  width: 75%;
  background: linear-gradient(#94d9c2, #437d73);
  border-radius: 3px 3px 0 0;
}
.plot small {
  color: #acbdc7;
}
.read {
  padding: 7px 0;
  background: transparent;
}
.field-guide button:focus-visible {
  outline: 2px solid #91dfc6;
}
@media (max-width: 680px) {
  .depth {
    padding: 0;
    border: 0;
  }
}
</style>
