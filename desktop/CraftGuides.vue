<script setup>
import { ref } from 'vue';
import { locale, t } from './locale';
const active = ref(0);
const topics = [
  [
    'Restring',
    'i_idol_pebble',
    'Reroll all mods|Сменить все моды|重掷所有词缀|모든 옵션 변경',
    'Place a magic idol and any one jewel in the Cube.|Положи синий идол и один любой самоцвет в куб.|放入魔法神像和一颗任意珠宝。|마법 우상과 아무 주얼 하나를 넣으세요.',
    'All old mods are replaced. The base and item level stay.|Все старые моды заменятся. База и уровень предмета сохранятся.|替换所有旧词缀，保留基底和物品等级。|기존 옵션이 모두 바뀌며 베이스와 아이템 레벨은 유지됩니다.',
  ],
  [
    'Family Infusing',
    'i_idol_pebble',
    'Add a mod by family|Добавить мод нужного семейства|添加指定系列词缀|계열을 골라 옵션 추가',
    'Use a magic idol with exactly one line. Add two Rough jewels of the same family.|Возьми синий идол с одним модом. Добавь два Rough-самоцвета одного семейства.|放入只有一条词缀的魔法神像和两颗同系列 Rough 珠宝。|옵션 하나인 마법 우상에 같은 계열 Rough 주얼 두 개를 넣으세요.',
    'Keep your first mod and add one compatible family mod. If the preview says no line fits, change family.|Первый мод сохранится. Второй выбирается из совместимых модов семейства. Если куб пишет «No line … fits», смени семейство.|保留原词缀并添加一条兼容的系列词缀。提示不兼容时更换系列。|기존 옵션은 유지됩니다. 추가 가능한 옵션이 없다는 메시지가 뜨면 주얼 계열을 바꾸세요.',
  ],
  [
    'Awakening',
    'i_idol_ancestor',
    'Upgrade magic to rare|Повысить редкость до жёлтой|魔法升级为稀有|마법을 희귀로 승급',
    'Place your magic idol and two jewels of Cut grade or finer in the Cube.|Положи синий идол и два самоцвета качества Cut или выше.|放入魔法神像和两颗 Cut 或更高品质的珠宝。|마법 우상과 Cut 등급 이상 주얼 두 개를 넣으세요.',
    'The idol becomes rare and keeps its existing lines, base and item level. New lines are random. Ordinary equipment rerolls its mods with this recipe.|Идол станет жёлтым, сохранит старые моды, базу и ilvl и получит случайные новые моды. У обычной экипировки этот рецепт заменяет старые моды.|神像变为稀有，保留词缀、基底和物品等级，并添加随机词缀。普通装备会重掷原词缀。|우상은 기존 옵션과 베이스, 레벨을 유지하고 무작위 옵션을 얻습니다. 일반 장비는 기존 옵션이 바뀝니다.',
  ],
  [
    'Idol Tempering',
    'i_idol_ingot',
    'Reroll tiers and values|Перекрутить тиры и значения|重掷阶级与数值|등급과 수치 재설정',
    'Place a magic or rare idol and one T3 or T4 rune in the Cube.|Положи синий или жёлтый идол и одну руну T3 или T4.|放入魔法或稀有神像及一枚 T3 或 T4 符文。|마법 또는 희귀 우상과 T3 또는 T4 룬 하나를 넣으세요.',
    'Every mod keeps its type. All tiers and rolls can improve or get worse within the item level limits.|Сами моды останутся. Тиры и значения перекрутятся у всех строк и могут стать хуже. Доступные тиры зависят от ilvl.|保留词缀类型，所有阶级和数值都可能变差，受物品等级限制。|옵션 종류는 유지됩니다. 모든 등급과 수치는 아이템 레벨 범위에서 오르거나 내릴 수 있습니다.',
  ],
  [
    'Idol Binding',
    'i_idol_ancestor',
    'Transfer a donor mod|Перенести мод с донора|转移供体词缀|재료 우상의 옵션 이전',
    'Place the idol you want to keep FIRST. Add a magic or rare donor of the same size. Both idols must be magic or rare.|Первым положи идол, который оставляешь. Вторым — донора того же размера. Оба должны быть синими или жёлтыми.|先放要保留的神像，再放同尺寸供体。两者均须为魔法或稀有。|보관할 우상을 먼저 넣고 같은 크기의 재료 우상을 넣으세요. 둘 다 마법 또는 희귀여야 합니다.',
    'The best compatible donor line transfers with its tier and roll. +1 lines cannot transfer. The donor is consumed. Each result line costs 1 Gloomsilver plus 5,000 gold per item level.|Переносится лучший совместимый мод донора вместе с тиром и значением. Строка +1 не переносится. Донор расходуется. За каждую строку результата платишь 1 Gloomsilver и 5 000 золота × ilvl.|转移供体最佳兼容词缀并保留阶级数值。+1 无法转移。消耗供体，结果每条词缀花费 1 Gloomsilver 和 5000 金币 × 物品等级。|재료의 최상위 호환 옵션이 등급과 수치를 유지해 이전됩니다. +1은 제외됩니다. 재료는 소모되며 결과 옵션당 1 Gloomsilver와 아이템 레벨 × 5000 골드를 냅니다.',
  ],
  [
    'Idol Filling',
    'i_idol_chisel',
    'Fill an empty affix|Заполнить свободный аффикс|填充空词缀|빈 옵션 추가',
    'Use a rare idol with room, one T3 or T4 rune and two Cut or better jewels. Have 4 Core Embers in your Forge store.|Возьми жёлтый идол со свободным аффиксом, одну руну T3 или T4 и два самоцвета Cut или выше. В запасе Forge нужны 4 Core Ember.|放入有空位的稀有神像、一枚 T3 或 T4 符文和两颗 Cut 或以上珠宝。锻造库存需有 4 Core Ember。|빈 자리가 있는 희귀 우상, T3 또는 T4 룬 하나, Cut 이상 주얼 두 개와 대장간 재고의 Core Ember 네 개가 필요합니다.',
    'All existing mods stay. One random line is added, up to three prefixes and three suffixes. Cannot add a +1 line.|Все старые моды сохраняются. Добавится один случайный мод в пределах трёх префиксов и трёх суффиксов. Строка +1 здесь не выпадает.|保留旧词缀并随机添加一条，上限三前缀三后缀。不会添加 +1。|기존 옵션을 유지하고 무작위 옵션 하나를 얻습니다. 접두와 접미는 각각 최대 세 개이며 +1은 나오지 않습니다.',
  ],
];
function msg(s) {
  return s.split('|')[{ en: 0, ru: 1, zh: 2, ko: 3 }[locale.value]];
}
</script>
<template>
  <aside class="guide-nav">
    <h2>{{ t('Гайды по крафту') }}</h2>
    <button
      v-for="(topic, i) in topics"
      :key="topic[0]"
      :aria-pressed="active === i"
      @click="active = i"
    >
      {{ msg(topic[2]) }}
    </button>
  </aside>
  <article :key="active" class="guide-page">
    <header>
      <img :src="'./market-art/' + topics[active][1] + '.webp'" alt="" />
      <div>
        <small>{{
          msg('Oathstone Cube · Idols|Oathstone Cube · Идолы|誓石魔方 · 神像|서약석 큐브 · 우상')
        }}</small>
        <h1>{{ msg(topics[active][2]) }}</h1>
      </div>
    </header>
    <ol>
      <li>{{ msg(topics[active][3]) }}</li>
      <li>
        {{
          msg(
            'Check the recipe name in the preview|Проверь название рецепта в предпросмотре|核对预览中的配方名称|미리보기에서 레시피 이름을 확인하세요',
          )
        }}
        <strong>{{ topics[active][0] }}</strong>. {{ msg(topics[active][4]) }}
      </li>
      <li>
        {{
          msg(
            'If the preview matches, press Transmute.|Если предпросмотр совпал, нажми Transmute.|确认预览后点击 Transmute。|미리보기가 맞으면 Transmute를 누르세요.',
          )
        }}
      </li>
    </ol>
    <figure v-if="active === 1">
      <img src="/cube-infusing.png" alt="Family Infusing" />
      <figcaption>
        {{
          msg(
            'Example of an incompatible jewel family in the Cube preview.|Пример несовместимого семейства самоцветов в предпросмотре куба.|魔方预览中的珠宝系列不兼容示例。|큐브 미리보기의 호환되지 않는 주얼 계열 예시.',
          )
        }}
      </figcaption>
    </figure>
  </article>
</template>
<style scoped>
.guide-nav,
.guide-page {
  overflow: auto;
  padding: 18px 12px;
}
.guide-nav {
  background: #16212a;
  border-right: 1px solid #35434d;
}
.guide-nav h2 {
  font-size: 13px;
  color: #aac4c5;
  margin-bottom: 12px;
}
.guide-nav button {
  display: block;
  width: 100%;
  padding: 9px 8px;
  text-align: left;
  border-radius: 5px;
  font-size: 13px;
  color: #ced9df;
}
.guide-nav button[aria-pressed='true'] {
  background: #294048;
  color: #c1f1dc;
}
.guide-page {
  padding: clamp(16px, 3vw, 36px);
  line-height: 1.55;
}
.guide-page header {
  display: flex;
  align-items: center;
  gap: 14px;
}
.guide-page header img {
  width: 48px;
  height: 48px;
  object-fit: contain;
}
.guide-page small,
.guide-page figcaption {
  color: #a5b9c5;
}
.guide-page h1 {
  font-size: 24px;
  color: #efdbac;
}
.guide-page ol {
  list-style: decimal;
  padding-left: 24px;
  max-width: 72ch;
}
.guide-page li {
  margin: 16px 0;
  padding-left: 6px;
}
.guide-page li::marker {
  color: #a7dbc7;
}
.guide-page figure {
  max-width: 880px;
  margin: 22px 0;
}
.guide-page figure img {
  width: 100%;
  border-radius: 6px;
}
</style>
