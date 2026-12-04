<script setup>
import CraftKeywords from './CraftKeywords.vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { coinIcon, coinName } from '../marketArt.js';
defineProps({ guide: { type: Object, default: undefined } });
defineEmits(['read']);
const msg = (s) => translate(s, locale.value);
</script>
<template>
  <article class="reference">
    <header>
      <img :src="guide.imageSrc" alt="" />
      <h1>{{ guide.title }}</h1>
    </header>
    <p>
      <CraftKeywords :text="msg(guide.outcome)" :current="guide" @read="$emit('read', $event)" />
    </p>
    <template v-if="guide.category === 'forge'"
      ><div class="forge-facts">
        <section>
          <h3>{{ msg('Materials|Материалы|材料|재료') }}</h3>
          <div class="cost">
            <span v-for="[id, n] in guide.costs.filter((c) => c[1] > 0)" :key="id"
              ><img :src="coinIcon(id)" alt="" />{{ n }} {{ coinName(id) }}</span
            >
          </div>
          <p v-if="guide.potential">
            Forge Potential · {{ [...new Set(guide.potential)].join('–') }}
          </p>
        </section>
        <section>
          <h3>{{ msg('Unlock|Как открыть|解锁|잠금 해제') }}</h3>
          <p>
            {{
              guide.unlock === 'Known when the Forge opens'
                ? msg(
                    'Known when the Forge opens|Доступен с открытия кузницы|开启熔炉时解锁|대장간 개방 시 해금',
                  )
                : guide.unlock
            }}
          </p>
          <p v-if="guide.v2rl || guide.secret">
            Crafting v2 ·
            {{
              guide.secret
                ? msg('Secret recipe|Секретный рецепт|隐藏配方|비밀 레시피')
                : 'RL ' + guide.v2rl
            }}
          </p>
          <p v-if="guide.v2cost">
            Crafting v2 · {{ guide.v2cost[1] }} {{ coinName(guide.v2cost[0]) }}
            <template v-if="guide.v2cost[3]"
              >+ {{ guide.v2cost[3] }} {{ coinName(guide.v2cost[2]) }}</template
            >
          </p>
        </section>
      </div></template
    >
    <template v-else-if="guide.related.length"
      ><h3>{{ msg('Forge recipes|Рецепты кузницы|熔炉配方|대장간 레시피') }}</h3>
      <button v-for="r in guide.related" :key="r.id" @click="$emit('read', r)">
        {{ r.name }} ›
      </button></template
    >
  </article>
</template>
<style scoped>
.reference {
  padding: 24px;
  max-width: 760px;
}
.reference header,
.cost,
.cost span {
  display: flex;
  align-items: center;
  gap: 8px;
}
.reference header img {
  width: 44px;
  height: 44px;
  object-fit: contain;
}
.cost img {
  width: 22px;
  height: 22px;
}
.cost {
  gap: 20px;
  flex-wrap: wrap;
}
.reference button {
  background: #223646;
  color: #c5e7db;
  border: 1px solid #47606a;
  border-radius: 4px;
  padding: 7px 10px;
  margin: 3px;
}
.reference h3 {
  margin-top: 18px;
}
.reference h1 {
  color: #eacf96;
}
.forge-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 10px;
}
.forge-facts section {
  padding: 14px;
  border: 1px solid #3b505c;
  border-radius: 6px;
  background: #20313b;
}
.forge-facts h3 {
  margin: 0 0 10px;
  color: #b6dfcf;
}
.cost span {
  padding: 4px 8px;
  border-radius: 5px;
  background: #15242e;
}
</style>
