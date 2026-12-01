<script setup>
import { shallowRef, nextTick, onMounted } from 'vue';
import { t } from '../locale';
import { itemIcon } from '../marketArt';
import AffixBadge from '../AffixBadge.vue';
const payload = shallowRef(null);
window.oath.listen(async (data) => {
  if (data.kind !== 'lot-preview') return;
  payload.value = data;
  await nextTick();
  window.oath.previewHeight(data.serial, document.querySelector('aside').scrollHeight + 2);
});
onMounted(() => window.oath.lotReady());
</script>
<template>
  <aside
    v-if="payload"
    class="listing-card oath-item-tip"
    role="tooltip"
    :data-rarity="payload.rarity?.toLowerCase()"
  >
    <header>
      <img :src="itemIcon(payload.base, payload.uid) || './tray.png'" alt="" />
      <div>
        <strong>{{
          payload.card.title || payload.uniqueName || payload.baseName || payload.base
        }}</strong><small
          >{{ t(payload.rarity) }} · {{ payload.baseName || payload.base }} · ilvl
          {{ payload.card.level
          }}<span v-if="payload.primal" class="primal-label">Primal</span></small
        >
      </div>
    </header>
    <div v-for="line in payload.implicits" class="lot-implicit">
      <AffixBadge kind="Implicit" /> {{ line }}
    </div>
    <div v-for="(mod, n) in payload.card.mods" :key="n" class="lot-affix">
      <span>{{ mod.text }}</span><span
        ><AffixBadge v-for="origin in mod.origins" :key="origin" :kind="origin" /><AffixBadge
          :kind="mod.kind" /></span
      ><b>{{ mod.rank }}</b>
    </div>
    <div v-if="payload.card.sockets > 0" class="lot-implicit">
      {{ t('Гнёзда для рун') }} · {{ payload.card.sockets }}
    </div>
    <div v-if="!payload.card.mods.length && !payload.implicits.length" class="lot-implicit">
      {{ t('В лоте нет модификаторов') }}
    </div>
    <footer>{{ t('Продавец') }} · {{ payload.card.seller }}</footer>
  </aside>
</template>
<style scoped src="./ListingResults.css"></style>
<style scoped>
.listing-card {
  position: relative;
  inset: auto;
  width: 100%;
  margin: 0;
  max-height: 100vh;
  box-shadow: none;
}
.listing-card header img {
  width: 48px;
  height: 48px;
  object-fit: contain;
}
</style>
