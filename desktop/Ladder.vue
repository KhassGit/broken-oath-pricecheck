<script setup>
import { useLadderValues, compareGearValues } from './pricecheck/useLadderValues.mjs';
import { leagueMeta, leagueIndex } from './leagueData';
import { gameEntries } from './guides/gameIndex';
import LadderTooltip from './LadderTooltip.vue';
import SlotPrice from './SlotPrice.vue';
import LadderPicks from './LadderPicks.vue';
import { buildFacets, matchesPicks } from './pickRates.mjs';
import CharacterTree from './CharacterTree.vue';
import SearchChoice from './SearchChoice.vue';
import PriceEquivalent from './PriceEquivalent.vue';
import { computed, onMounted, ref, watch } from 'vue';
import art from './ladderArt.json';
import { locale, t } from './locale';
import { coinIcon, coinName, itemIcon } from './marketArt';
const props = defineProps(['catalog', 'worn', 'appraisal', 'historyData', 'link']);
const emit = defineEmits(['clear', 'wiki']);
const index = ref(null),
  hero = ref(null),
  build = ref(null),
  error = ref(false),
  query = ref(''),
  page = ref(0);
const wikiPages = new Map(
  gameEntries.map((entry) => [
    (entry.category === 'bases' ? 'base' : entry.group) + '/' + entry.id,
    entry,
  ]),
);
const wiki = (kind, id) => wikiPages.get(kind + '/' + id);
const root = 'https://clqwoilqnxutwsvdlrth.supabase.co/storage/v1/object/public/public-api/v1/';
const cache = new Map();
const pretty = (id) =>
  String(id || '—')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
const fmt = (n) => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }).format(n);
async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw Error(response.status);
  return response.json();
}
const bodySlots = [
  'MainHand',
  'Helm',
  'OffHand',
  'Chest',
  'Ring1',
  'Gloves',
  'Ring2',
  'Amulet',
  'Boots',
  'Belt',
];
const indexedGear = computed(() => (build.value?.items || []).map((item, i) => ({ item, i })));
const equipped = (slot) => indexedGear.value.filter((x) => x.item.slot === slot);
const extraGear = computed(() => indexedGear.value.filter((x) => !bodySlots.includes(x.item.slot)));
function inspectSlot(i) {
  const row = document.getElementById('gear-slot-' + i);
  if (row) {
    row.open = true;
    row.scrollIntoView({ block: 'nearest' });
    row.querySelector('summary')?.focus({ preventScroll: true });
  }
}
async function load() {
  error.value = false;
  try {
    index.value = await leagueIndex();
  } catch {
    error.value = true;
  }
}
function price() {
  if (build.value && hero.value)
    window.oath.appraise({
      hero: hero.value.hero,
      items: JSON.parse(JSON.stringify(build.value.items)),
    });
}
async function loadBuild(h) {
  if (!/^builds\/bt1-sc-trade\/[\w-]+\/[a-f0-9]+\.json$/i.test(h.build))
    throw Error('profile path');
  if (!cache.has(h.build))
    cache.set(
      h.build,
      json(root + h.build).catch((error) => {
        cache.delete(h.build);
        throw error;
      }),
    );
  return cache.get(h.build);
}
async function open(h) {
  hero.value = h;
  build.value = null;
  error.value = false;
  try {
    const result = await loadBuild(h);
    if (hero.value?.hero !== h.hero) return;
    measured.value = result.measured;
    build.value = result.build;
    price();
  } catch {
    if (hero.value?.hero === h.hero) error.value = true;
  }
}
async function openBuilder() {
  const b = build.value,
    h = hero.value;
  const plan = {
    classId: h.class,
    level: h.level,
    name: h.class + ' #' + h.rank,
    league: 'bt1-sc-trade',
    rupture: h.rupture_level,
    mainSkill: b.main_skill || h.main_skill,
    passives: b.passive_nodes.filter((id) => !id.startsWith('start_')),
    bonusPoints: b.bonus_passive_points,
    gemLevels: b.gem_levels,
    gems: [
      ...new Set([...Object.keys(b.gem_levels), ...b.skills.map((s) => s.skill), ...b.hotbar]),
    ],
    hotbar: b.hotbar,
    dragonNodes: b.ascendancy?.nodes || [],
    dragonAspect: b.ascendancy?.aspect || '',
    sockets: b.skills.map((s) => ({
      skill: s.skill,
      supports: s.supports,
      conduit: s.conduit_link || '',
    })),
    items: b.items.map((i) => ({
      ...i,
      unique: i.unique || 'None',
      level: i.item_level,
      affixes: i.affixes.map((a) => ({ ...a, v: a.value, v2: a.value2 || 0 })),
    })),
  };
  const compressed = new Blob([JSON.stringify(plan)])
    .stream()
    .pipeThrough(new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
  const encoded = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  window.oath.builder('BOP1.' + encoded);
}
const meta = ref(null),
  cls = ref(''),
  skill = ref(''),
  gem = ref(''),
  gear = ref(''),
  keyFilter = ref(''),
  order = ref('rank');
const aspect = ref('');

const measured = ref(null);
const heroes = computed(() => index.value?.heroes || []);
const label = (id) => art.names[id] || pretty(id);
const wornName = (id) =>
  props.catalog.uniques?.[id]?.[0] || props.catalog.bases?.[id] || pretty(id);
const options = (fn) =>
  computed(() =>
    [...new Set(heroes.value.flatMap(fn).filter(Boolean))].sort((a, b) =>
      label(a).localeCompare(label(b)),
    ),
  );
const skills = options((h) => [h.main_skill]);
const gems = options((h) => h.gems || [h.main_skill, ...(h.main_supports || [])]);
const gearNames = computed(() =>
  [
    ...new Set(heroes.value.flatMap((h) => [...(h.worn || []), ...(h.bases || [])]).map(wornName)),
  ].sort(),
);
const pickRules = ref(
  ['skill', 'support']
    .filter((kind) => props.link?.[kind])
    .map((kind) => ({ kind, id: props.link[kind], exclude: false })),
);
function reset() {
  pickRules.value = [];
  query.value = '';
  aspect.value = '';
  cls.value = '';
  skill.value = '';
  gem.value = '';
  gear.value = '';
  keyFilter.value = '';
  sortBy('rank', false);
  if (props.worn) emit('clear');
}
const ascending = ref(true);
const columns = computed(() => [
  ['rank', '#'],
  ['hero', t('Персонаж')],
  ['rupture_level', 'RL'],
  ['main_skill', t('Основной навык')],
  ['guardian_dps_median', 'Guardian DPS'],
  ['sim_dps', 'Sim DPS'],
  ['gear_value', t('Стоимость снаряжения')],
]);
function sortBy(field, toggle = true) {
  ascending.value =
    toggle && order.value === field
      ? !ascending.value
      : ['rank', 'hero', 'main_skill'].includes(field);
  order.value = field;
  page.value = 0;
}
function compareHeroes(a, b) {
  const field = order.value;
  if (field === 'gear_value') return compareGearValues(a, b, gearValues.value, ascending.value);
  if (a[field] == null || b[field] == null)
    return Number(a[field] == null) - Number(b[field] == null) || a.rank - b.rank;
  const display = (h) =>
    field === 'hero' ? [h.class, h.ascendancy, h.level].join(' ') : label(h.main_skill);
  const diff = ['hero', 'main_skill'].includes(field)
    ? display(a).localeCompare(display(b), locale.value, { numeric: true })
    : a[field] - b[field];
  return (ascending.value ? diff : -diff) || a.rank - b.rank;
}
const skillRows = computed(() =>
  (build.value?.skills || [])
    .filter((s) => s.skill && s.skill !== 'hidden')
    .sort(
      (a, b) =>
        Number(b.skill === hero.value?.main_skill) - Number(a.skill === hero.value?.main_skill) ||
        (b.supports?.filter((x) => x && x !== 'hidden' && x !== 'None').length || 0) -
          (a.supports?.filter((x) => x && x !== 'hidden' && x !== 'None').length || 0),
    ),
);
const shortDps = (n) =>
  new Intl.NumberFormat(locale.value, { notation: 'compact', maximumFractionDigits: 2 }).format(n);
const baseHeroes = computed(() =>
  heroes.value.filter(
    (h) =>
      (!aspect.value || h.class + '/' + h.ascendancy === aspect.value) &&
      (!cls.value || h.class === cls.value) &&
      (!skill.value || h.main_skill === skill.value) &&
      (!gem.value || (h.gems || [h.main_skill, ...(h.main_supports || [])]).includes(gem.value)) &&
      (!keyFilter.value || h.keys?.includes(keyFilter.value)) &&
      (!props.worn || h.worn?.includes(props.worn)) &&
      (!gear.value ||
        [...(h.worn || []), ...(h.bases || [])].some((id) =>
          wornName(id).toLowerCase().includes(gear.value.trim().toLowerCase()),
        )) &&
      [h.hero, h.class, h.ascendancy, label(h.main_skill), h.rank]
        .join(' ')
        .toLowerCase()
        .includes(query.value.trim().toLowerCase()),
  ),
);
const facetIndex = computed(() => new Map(heroes.value.map((h) => [h.hero, buildFacets(h)])));
const filteredHeroes = computed(() =>
  pickRules.value.length
    ? baseHeroes.value.filter((h) => {
        const f = facetIndex.value.get(h.hero);
        return f && matchesPicks(f, pickRules.value);
      })
    : baseHeroes.value,
);
const cohort = computed(() =>
  filteredHeroes.value.map((h) => facetIndex.value.get(h.hero)).filter(Boolean),
);
const pickLabel = (kind, id) => (['item', 'unique'].includes(kind) ? wornName(id) : label(id));
const gearTip = ref(null);
function gearPreview(e, item, i) {
  const mods = (item.affixes || []).map((a, j) => {
    const type = props.catalog.modTypes?.[a.id];
    const tag = [
      a.oath ? 'Oath' : '',
      a.crafted ? 'Crafted' : '',
      a.id.startsWith('unique:') ? 'Unique' : type,
    ].filter(Boolean);
    if (a.id.startsWith('riven95_')) tag.push('T0');
    else if (!a.id.startsWith('unique:') && Number.isInteger(a.tier) && a.tier >= 0)
      tag.push('T' + (a.tier + 1));
    return [estimates.value?.[i]?.mods?.[j] || pretty(a.id) + ' · ' + a.value, ...tag].join(' · ');
  });
  gearTip.value.show(e.currentTarget, {
    title: name(item),
    kind: [item.rarity, item.slot, 'ilvl ' + item.item_level].join(' · '),
    unique: !!item.unique,
    imageSrc: itemIcon(item.base, item.unique || ''),
    imp: [...(props.catalog.implicits?.[item.base] || []).map((s) => 'Implicit · ' + s), ...mods],
  });
}
function pickPreview(kind, id) {
  if (kind === 'skill' || kind === 'support')
    return wiki(kind === 'skill' ? 'active' : 'support', id);
  const unique = props.catalog.uniques?.[id];
  const base = wiki('base', unique?.[1] || id);
  if (!unique) return base;
  return {
    ...base,
    title: unique[0],
    kind: 'Unique · ' + (base?.title || wornName(unique[1])),
    imageSrc: itemIcon(unique[1], id),
    imp: [
      ...(base?.imp || []),
      ...(props.catalog.uniqueMods?.[id] || []).map((line) => line.replace(/\{[a-z0-9]+\}/gi, '#')),
    ],
    unique: true,
  };
}
watch(pickRules, () => (page.value = 0));
const list = computed(() => [...filteredHeroes.value].sort(compareHeroes));
const visibleHeroes = computed(() => list.value.slice(page.value * 50, (page.value + 1) * 50));
const gearValues = useLadderValues(
  heroes,
  computed(() => (order.value === 'gear_value' ? filteredHeroes.value : visibleHeroes.value)),
  () => props.historyData,
  () => props.catalog.exchange,
  loadBuild,
);
watch([cls, skill, gem, gear, keyFilter, order, aspect], () => (page.value = 0));
function icon(kind, id) {
  const sheet = art[kind],
    i = kind === 'class' ? sheet.order.indexOf(id) : sheet.idx[id];
  if (i == null || i < 0) return null;
  const cols = sheet.cols || sheet.order.length,
    rows = sheet.rows || 1;
  return {
    backgroundImage: 'url(./ladder-art/' + kind + '.webp)',
    backgroundSize: cols * 100 + '% ' + rows * 100 + '%',
    backgroundPosition:
      (100 * (i % cols)) / Math.max(1, cols - 1) +
      '% ' +
      (100 * Math.floor(i / cols)) / Math.max(1, rows - 1) +
      '%',
  };
}
const groups = computed(() => {
  const m = meta.value;
  if (!m) return [];
  return [
    ['Классы', m.classes, 'class'],
    ['Основные навыки', m.main_skills, 'skill'],
    ['Уники', m.uniques, 'unique'],
    ['Глубина по навыку', m.main_skills.slice(0, 5), 'depth'],
    ['Ключевые пассивы', m.keystones, 'key'],
  ];
});
function applyMeta(type, r) {
  if (type === 'class') cls.value = r.id;
  else if (type === 'unique') gear.value = wornName(r.id);
  else if (type === 'key') keyFilter.value = r.id;
  else {
    skill.value = r.skill;
    if (type === 'depth') order.value = 'rupture_level';
  }
}
const historical = computed(() => {
  const found = new Map(),
    cutoff = new Date();
  cutoff.setUTCHours(0, 0, 0, 0);
  cutoff.setUTCDate(cutoff.getUTCDate() - 29);
  for (const day of Object.keys(props.historyData || {})
    .sort()
    .reverse()) {
    if (Date.parse(day) < cutoff.getTime()) continue;
    for (const [, uid, rarity, , coin, median, , count] of props.historyData[day].rows) {
      if (uid && rarity === 'Unique' && coin === 'gloomsilver' && median > 0 && !found.has(uid))
        found.set(uid, { approx: median, approxN: count, historyDay: day });
    }
  }
  return found;
});
const estimates = computed(() => {
  if (!hero.value || props.appraisal?.hero !== hero.value.hero) return [];
  return props.appraisal.items.map((estimate, i) => {
    const old = historical.value.get(build.value?.items[i]?.unique?.toLowerCase());
    return estimate.price == null && old ? { ...estimate, ...old } : estimate;
  });
});
const priced = computed(() => estimates.value.filter((x) => x.price != null));
const total = computed(() => priced.value.reduce((sum, x) => sum + x.price, 0));
const approximated = computed(() =>
  estimates.value.filter((x) => x.price == null && x.approx != null),
);
const combined = computed(() => approximated.value.reduce((sum, x) => sum + x.approx, total.value));
const name = (item) =>
  props.catalog.uniques[item.unique]?.[0] || props.catalog.bases[item.base] || pretty(item.base);
watch(
  () => props.worn,
  () => {
    hero.value = null;
    build.value = null;
    page.value = 0;
    query.value = '';
  },
);
watch(query, () => (page.value = 0));
watch(() => props.catalog.date, price);
onMounted(() => {
  load();
  leagueMeta()
    .then((value) => (meta.value = value))
    .catch(() => {});
});
function stepBack() {
  if (!hero.value) return false;
  hero.value = null;
  build.value = null;
  return true;
}
defineExpose({ stepBack });
</script>
<template>
  <article class="ladder">
    <template v-if="!hero"
      ><h1>{{ t('Ладдер') }} <small>SC Trade</small></h1>
      <p v-if="meta">
        {{ locale === 'ru' ? 'Мета' : 'Meta' }} ·
        {{ meta.generated_at?.slice(0, 16).replace('T', ' ') }} UTC
      </p>
      <p v-if="index">
        {{ index.time.slice(0, 16).replace('T', ' ') }} UTC · {{ t('Профили') }}
        {{ index.covered }} / {{ index.heroes.length }}
      </p>
      <button v-if="worn" @click="$emit('clear')">
        {{ t('Кто носит') }} · {{ catalog.uniques[worn]?.[0] || pretty(worn) }} ×
      </button>
      <details class="lad-meta" v-if="groups.length">
        <summary>{{ t('Мета') }} · {{ meta.window_days }} {{ t('дн.') }}</summary>
        <div class="metrics">
          <section v-for="[heading, rows, type] in groups">
            <h3>{{ t(heading) }}</h3>
            <button
              v-for="r in rows.slice(0, 8)"
              @click="applyMeta(type, r)"
              :title="type === 'unique' ? wornName(r.id) : label(r.skill || r.id)"
            >
              <i
                v-if="type === 'class' || r.skill"
                :style="icon(type === 'class' ? 'class' : 'gem', r.skill || r.id)"
              ></i
              ><img
                v-if="type === 'unique' && itemIcon('', r.id)"
                :src="itemIcon('', r.id)"
                alt=""
              /><span>{{ type === 'unique' ? wornName(r.id) : label(r.skill || r.id) }}</span
              ><b>{{ type === 'depth' ? 'RL ' + r.best_rupture_level : r.share + '%' }}</b>
            </button>
          </section>
        </div>
      </details>
      <details v-if="meta" class="meta-extra">
        <summary>
          {{
            locale === 'ru'
              ? 'Специализации, пассивы и уровни Разлома'
              : 'Ascendancies, notables and Rupture levels'
          }}
        </summary>
        <div class="metrics meta-grid">
          <section
            v-for="[heading, rows] in [
              ['Ascendancy', meta.ascendancies],
              ['Notables', meta.notables],
            ]"
          >
            <h3>{{ heading }}</h3>
            <template v-for="r in rows?.filter((x) => x.id !== 'hidden').slice(0, 10)" :key="r.id"
              ><button
                v-if="heading === 'Ascendancy'"
                :aria-pressed="aspect === r.id"
                @click="
                  aspect = aspect === r.id ? '' : r.id;
                  cls = '';
                "
              >
                <i :style="icon('class', r.id.split('/')[0])"></i><span>{{ label(r.id) }}</span
                ><b>{{ r.share }}%</b>
              </button>
              <div v-else>{{ label(r.id) }} · {{ r.share }}%</div></template
            >
          </section>
          <section>
            <h3>Rupture Level</h3>
            <div v-for="(n, lo) in meta.rupture_level_bands">
              RL {{ lo }}–{{ Number(lo) + 24 }} · {{ fmt(n) }}
            </div>
          </section>
        </div>
      </details>
      <div class="class-tabs">
        <button :aria-pressed="!cls" @click="cls = ''">{{ t('Все классы') }}</button><button
          v-for="c in art.class.order"
          :aria-pressed="cls === c"
          @click="cls = c"
        >
          <i :style="icon('class', c)"></i>{{ c }}
        </button>
      </div>
      <div class="lad-filters">
        <input v-model="query" :placeholder="t('Класс, навык или ID героя')" /><SearchChoice
          v-model="skill"
          :options="[
            { value: '', label: t('Основные навыки') },
            ...skills.map((id) => ({ value: id, label: label(id) })),
          ]"
        /><SearchChoice
          v-model="gem"
          :options="[
            { value: '', label: t('Любой камень') },
            ...gems.map((id) => ({ value: id, label: label(id) })),
          ]"
        /><input v-model="gear" list="lad-gear" :placeholder="t('Предмет или база')" /><datalist
          id="lad-gear"
        >
          <option v-for="n in gearNames" :value="n" /></datalist
        ><SearchChoice
          :model-value="order"
          @update:model-value="sortBy($event, false)"
          :options="[
            { value: 'rank', label: t('Ранг') },
            { value: 'hero', label: t('Персонаж') },
            { value: 'main_skill', label: t('Основной навык') },
            { value: 'rupture_level', label: 'Rupture' },
            { value: 'sim_dps', label: 'Sim DPS' },
            { value: 'gear_value', label: t('Стоимость снаряжения') },
            { value: 'guardian_dps_median', label: 'Guardian DPS' },
            { value: 'level', label: t('Уровень') },
          ]"
        /><button @click="reset">{{ t('Сбросить фильтры') }}</button
        ><button v-if="aspect" @click="aspect = ''">{{ label(aspect) }} ×</button
        ><button v-if="keyFilter" @click="keyFilter = ''">{{ label(keyFilter) }} ×</button>
      </div>
      <div class="build-browser">
        <LadderPicks
          v-if="index"
          :profiles="cohort"
          :rules="pickRules"
          :label-for="pickLabel"
          :preview-for="pickPreview"
          @change="pickRules = $event"
        />
        <section class="build-results">
          <p>{{ t('Персонажи') }} · {{ list.length }}</p>
          <p v-if="index && !list.length && !error" class="nohits">
            {{ t('Нет совпадений') }}
            <button v-if="query" @click="query = ''">{{ t('Сбросить фильтры') }}</button>
          </p>
          <table v-if="list.length">
            <thead>
              <tr>
                <th
                  v-for="[field, title] in columns"
                  :key="field"
                  :aria-sort="order === field ? (ascending ? 'ascending' : 'descending') : 'none'"
                >
                  <button class="sim-sort" @click="sortBy(field)">
                    {{ title }} {{ order === field ? (ascending ? '↑' : '↓') : '↕' }}
                    <img
                      v-if="field === 'gear_value'"
                      class="value-coin"
                      :src="coinIcon('rivenstone')"
                      alt="Rivenstone"
                    />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="h in visibleHeroes" :key="h.hero">
                <td>{{ h.rank }}</td>
                <td>
                  <button :disabled="!h.has_build" @click="open(h)">
                    <i class="sprite" :style="icon('class', h.class)"></i>{{ h.class }} ·
                    {{ h.ascendancy }} · {{ h.level }}
                  </button>
                </td>
                <td>{{ h.rupture_level }}</td>
                <td>
                  <i
                    v-if="icon('gem', h.main_skill)"
                    class="sprite"
                    :style="icon('gem', h.main_skill)"
                  ></i
                  >{{ label(h.main_skill) }}
                </td>
                <td>{{ h.guardian_dps_median ? fmt(h.guardian_dps_median) : '—' }}</td>
                <td
                  class="sim-cell"
                  :title="h.sim_dps != null ? fmt(h.sim_dps) + ' · ' + label(h.sim_skill) : ''"
                >
                  {{ h.sim_dps != null ? shortDps(h.sim_dps) : '—'
                  }}<small v-if="h.sim_skill && h.sim_skill !== h.main_skill">{{
                    label(h.sim_skill)
                  }}</small>
                </td>
                <td class="gear-estimate">
                  <template v-if="gearValues[h.hero]?.count"
                    >≈ {{ fmt(gearValues[h.hero].value)
                    }}<small :title="t('Оценено предметов')"
                      >{{ gearValues[h.hero].count }} / {{ gearValues[h.hero].total }}</small
                    ></template
                  ><template v-else>—</template>
                </td>
              </tr>
            </tbody>
          </table>
          <nav v-if="list.length > 50">
            <button :disabled="!page" @click="page--">‹</button>{{ page + 1 }} /
            {{ Math.ceil(list.length / 50)
            }}<button :disabled="(page + 1) * 50 >= list.length" @click="page++">›</button>
          </nav>
        </section>
      </div> </template
    ><template v-else
      ><button
        @click="
          hero = null;
          build = null;
          error = false;
        "
      >
        ‹ {{ t('Персонажи') }}
      </button>
      <header class="character-head">
        <i :style="icon('class', hero.class)"></i>
        <div>
          <small>SC Trade · #{{ hero.rank }}</small>
          <h1>
            {{ hero.class }} <span v-if="hero.ascendancy">· {{ hero.ascendancy }}</span>
          </h1>
          <span>{{ t('Уровень') }} {{ hero.level }} · RL {{ hero.rupture_level }}</span>
        </div>
        <div class="headline-stats">
          <span
            >Guardian DPS
            <b>{{
              hero.guardian_dps_median != null ? shortDps(hero.guardian_dps_median) : '—'
            }}</b></span
          ><span
            >Sim DPS <b>{{ hero.sim_dps != null ? shortDps(hero.sim_dps) : '—' }}</b></span
          >
        </div>
      </header>
      <section v-if="build && measured" class="battle-stats">
        <strong
          >{{ locale === 'ru' ? 'Бои со Стражем' : 'Guardian fights' }} · {{ measured.window_days }}
          {{ locale === 'ru' ? 'дн.' : 'days' }}</strong
        ><small>
          · {{ measured.at?.slice(0, 16).replace('T', ' ') }} {{ measured.at?.slice(19) }}</small
        >
        <p v-if="measured.guardian_kills === 0 && measured.guardian_losses === 0">
          {{ locale === 'ru' ? 'За период нет боёв' : 'No fights in this period' }}
        </p>
        <p v-else>
          {{ locale === 'ru' ? 'Победы' : 'Wins' }} {{ measured.guardian_kills ?? '—' }} ·
          {{ locale === 'ru' ? 'Поражения' : 'Losses' }} {{ measured.guardian_losses ?? '—' }} ·
          {{ locale === 'ru' ? 'Медиана убийства' : 'Median kill' }}
          {{ measured.guardian_kill_seconds_median ?? '—' }} s
        </p>
      </section>

      <template v-if="build"
        ><button class="openbuilder" @click="openBuilder">{{ t('Открыть в билдере') }} ↗</button>
        <div class="valuations">
          <section
            v-for="card in [
              { key: 'strict', title: 'По точным совпадениям', sum: total, count: priced.length },
              {
                key: 'estimate',
                title: 'С учётом аналогов',
                sum: combined,
                count: priced.length + approximated.length,
              },
            ]"
            :key="card.key"
            class="valuation"
            :class="card.key"
          >
            <header>{{ t(card.title) }}</header>
            <div class="valuation-price">
              <b
                ><small v-if="card.key === 'estimate' && card.count">≈</small
                >{{ card.count ? fmt(card.sum) : '—' }}
                <img :src="coinIcon('gloomsilver')" alt="Gloomsilver" title="Gloomsilver" /></b
              ><span v-if="card.count && catalog.exchange?.rivenstone?.rate"
                >{{ fmt(card.sum / catalog.exchange.rivenstone.rate) }}
                <img :src="coinIcon('rivenstone')" alt="Rivenstone" title="Rivenstone"
              /></span>
            </div>
            <div class="coverage">
              <span>{{ t('Оценено') }}</span><strong
                >{{ card.count }} / {{ build.items.length }}</strong
              ><progress
                :value="card.count"
                :max="build.items.length || 1"
                :aria-label="t('Оценено')"
              />
            </div>
          </section>
        </div>
        <h2>{{ t('Экипировка') }}</h2>
        <div class="loadout">
          <div class="paperdoll">
            <div
              v-for="slot in bodySlots"
              :key="slot"
              class="gear-cell"
              :style="{ gridArea: slot }"
              :data-rarity="equipped(slot)[0]?.item.rarity?.toLowerCase()"
            >
              <small>{{ pretty(slot) }}</small><button
                v-for="{ item, i } in equipped(slot)"
                :key="i"
                @click="
                  gearTip.close();
                  inspectSlot(i);
                "
                @mouseenter="gearPreview($event, item, i)"
                @focus="gearPreview($event, item, i)"
                @mouseleave="gearTip.close()"
                @blur="gearTip.close()"
              >
                <img
                  v-if="itemIcon(item.base, item.unique || '')"
                  :src="itemIcon(item.base, item.unique || '')"
                  alt=""
                /><span>{{ name(item) }}</span
                ><SlotPrice :estimate="estimates[i]" :rate="catalog.exchange?.rivenstone?.rate" />
              </button>
              <span v-if="!equipped(slot).length">—</span>
            </div>
          </div>
          <aside class="accessories">
            <h3>{{ t('Персонаж') }}</h3>
            <dl class="profile-numbers">
              <dt>{{ t('Уровень') }}</dt>
              <dd>{{ hero.level }}</dd>
              <dt>Rupture</dt>
              <dd>{{ hero.rupture_level }}</dd>
              <dt>Guardian DPS</dt>
              <dd>
                {{ hero.guardian_dps_median == null ? '—' : shortDps(hero.guardian_dps_median) }}
              </dd>
              <dt>Sim DPS</dt>
              <dd>{{ hero.sim_dps == null ? '—' : shortDps(hero.sim_dps) }}</dd>
            </dl>
            <h3>
              {{ locale === 'ru' ? 'Идолы, руны и другие слоты' : 'Idols, runes & other slots' }}
            </h3>
            <button
              v-for="{ item, i } in extraGear"
              :key="i"
              @click="
                gearTip.close();
                inspectSlot(i);
              "
              @mouseenter="gearPreview($event, item, i)"
              @focus="gearPreview($event, item, i)"
              @mouseleave="gearTip.close()"
              @blur="gearTip.close()"
            >
              <img :src="itemIcon(item.base, item.unique || '') || './tray.png'" alt="" />{{
                name(item)
              }}<SlotPrice :estimate="estimates[i]" :rate="catalog.exchange?.rivenstone?.rate" />
            </button>
          </aside>
        </div>
        <details v-for="(item, i) in build.items" :id="'gear-slot-' + i" :key="hero.hero + i">
          <summary>
            <img
              v-if="itemIcon(item.base, item.unique || '')"
              :src="itemIcon(item.base, item.unique || '')"
              alt=""
            /><span
              >{{ name(item) }} <small>{{ item.slot }} · ilvl {{ item.item_level }}</small></span
            ><strong class="gearprice" v-if="estimates[i]?.price != null"
              >{{ fmt(estimates[i].price) }}
              <img :src="coinIcon('gloomsilver')" alt="Gloomsilver" title="Gloomsilver" />
              <PriceEquivalent
                :book="catalog.exchange"
                :prices="{ gloomsilver: estimates[i].price }" /></strong
            ><strong v-else-if="estimates[i]?.approx != null" class="gearprice"
              >≈ {{ fmt(estimates[i].approx) }}
              <img
                :title="coinName('gloomsilver')"
                :src="coinIcon('gloomsilver')"
                alt="Gloomsilver" />
              <PriceEquivalent
                :book="catalog.exchange"
                :prices="{ gloomsilver: estimates[i].approx }" /></strong
            ><strong v-else>—</strong
            ><small v-if="estimates[i]?.approx != null"
              ><template v-if="estimates[i].historyDay"
                >{{ t('Из истории') }} · {{ estimates[i].historyDay }}</template
              ><template v-else>{{
                t(estimates[i].baseOnly ? 'Только база' : 'По аналогам')
              }}</template>
              · {{ estimates[i].approxN }}</small
            ><small v-else>{{ t('Лотов') }} · {{ estimates[i]?.n ?? '…' }}</small>
          </summary>
          <button
            v-if="wiki('base', item.base)"
            class="wiki-link"
            @click="emit('wiki', wiki('base', item.base))"
          >
            {{ wiki('base', item.base).title }} · Wiki ↗
          </button>
          <div class="affix-panel">
            <p v-for="line in catalog.implicits?.[item.base]" class="implicit">{{ line }}</p>
            <p v-for="(a, j) in item.affixes">
              {{ estimates[i]?.mods[j] || pretty(a.id) + ' · ' + a.value }}
            </p>
          </div>
          <details class="comparables" v-if="estimates[i]">
            <summary>
              {{ t('Похожие лоты') }} · {{ estimates[i].offers.length }} /
              {{ estimates[i].available }}
            </summary>
            <p v-if="!estimates[i].available">{{ t('Нет лотов той же базы и редкости') }}</p>
            <details v-for="o in estimates[i].offers" :key="o.id">
              <summary>
                <span
                  >{{ o.title }} <small>{{ o.seller }}</small></span
                ><small
                  >{{ t(o.strict ? 'Входит в оценку' : 'Сравнение') }} · {{ o.matches.length }}/{{
                    item.affixes.length
                  }}</small
                ><b class="gearprice" v-for="([c, n], j) in Object.entries(o.prices)"
                  >{{ j ? '+ ' : '' }}{{ fmt(n) }}
                  <img
                    v-if="coinIcon(c)"
                    :src="coinIcon(c)"
                    :alt="coinName(c)"
                    :title="coinName(c)"
                  /><template v-else>{{ coinName(c) }}</template></b
                ><PriceEquivalent :book="catalog.exchange" :prices="o.prices" />
              </summary>
              <p v-if="!o.matches.length">{{ t('Совпадает только база и редкость') }}</p>
              <p v-for="m in o.matches" :key="m.index">
                <span>{{ estimates[i].mods[m.index] }}</span> → <b>{{ m.text }}</b>
              </p>
            </details>
          </details>
        </details>
        <h2>
          {{ t('Навыки') }} <small>{{ skillRows.length }}</small>
        </h2>
        <div class="skill-grid">
          <section
            v-for="s in skillRows"
            :key="s.skill"
            class="skill-card"
            :class="{ primary: s.skill === hero.main_skill }"
          >
            <small v-if="s.skill === hero.main_skill" class="main-label">{{
              locale === 'ru' ? 'Основное умение' : 'Main skill'
            }}</small>
            <div class="skill-heading">
              <i v-if="icon('gem', s.skill)" :style="icon('gem', s.skill)"></i
              ><button
                v-if="wiki('active', s.skill)"
                class="wiki-link"
                @click="emit('wiki', wiki('active', s.skill))"
              >
                {{ label(s.skill) }} ↗</button
              ><b v-else>{{ label(s.skill) }}</b
              ><small v-if="build.gem_levels?.[s.skill]"
                >{{ t('Уровень') }} {{ build.gem_levels[s.skill] }}</small
              >
            </div>
            <div class="supports">
              <span
                v-for="(id, j) in (s.supports || []).filter(
                  (x) => x && x !== 'hidden' && x !== 'None',
                )"
                :key="j"
                ><img
                  :title="label(id)"
                  v-if="itemIcon('support_' + id)"
                  :src="itemIcon('support_' + id)"
                  alt=""
                /><button
                  v-if="wiki('support', id)"
                  class="wiki-link"
                  @click="emit('wiki', wiki('support', id))"
                >
                  {{ label(id) }} ↗</button
                ><template v-else>{{ label(id) }}</template></span
              >
            </div>
            <div
              class="conduit"
              v-if="s.conduit_link && !['hidden', 'None'].includes(s.conduit_link)"
            >
              <span>{{ t('Вызывает') }}</span><i
                v-if="icon('gem', s.conduit_link)"
                :style="icon('gem', s.conduit_link)"
              ></i
              ><button
                v-if="wiki('active', s.conduit_link)"
                class="wiki-link"
                @click="emit('wiki', wiki('active', s.conduit_link))"
              >
                {{ label(s.conduit_link) }} ↗</button
              ><template v-else>{{ label(s.conduit_link) }}</template>
            </div>
          </section>
        </div>
        <CharacterTree
          :hero-class="hero.class"
          :icon="icon"
          :build="build"
          :key="hero.hero"
        /> </template
    ></template>
    <p v-if="error">
      {{ t('Не удалось загрузить историю') }}
      <button @click="hero ? open(hero) : load()">{{ t('Повторить') }}</button>
    </p>
    <p v-else-if="!index || (hero && !build)">{{ t('Загрузка…') }}</p>
    <LadderTooltip ref="gearTip" />
  </article>
</template>
<style scoped>
.wiki-link {
  background: transparent;
  border: 0;
  color: #a6e2cb;
  text-align: left;
  padding: 2px;
  cursor: pointer;
}
.wiki-link:hover,
.wiki-link:focus-visible {
  text-decoration: underline;
}
.character-head {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  background: #20313b;
  border: 1px solid #39515c;
  padding: 16px;
  border-radius: 8px;
}
.character-head i {
  width: 48px;
  height: 48px;
}
.character-head h1 {
  margin: 2px 0;
}
.headline-stats {
  margin-left: auto;
  display: flex;
  gap: 16px;
}
.headline-stats b {
  display: block;
  color: #a6e2cb;
}
.equipment-slots {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 12px;
}
.equipment-slots button {
  display: grid;
  justify-items: center;
  gap: 4px;
  min-width: 62px;
  background: #202e39;
}
.equipment-slots img {
  width: 34px;
  height: 34px;
  object-fit: contain;
}
.main-label {
  color: #97dec3;
}
.skill-grid {
  align-items: start;
}
.supports {
  display: grid !important;
  grid-template-columns: 1fr;
}
.supports span {
  background: transparent !important;
}
.value-coin {
  width: 15px;
  height: 15px;
  vertical-align: middle;
}
.gear-estimate small {
  display: block;
  color: #9daab9;
  font-size: 11px;
}
.ladder {
  grid-column: 1/-1;
  overflow: auto;
  padding: 20px 28px;
  background: #19242e;
  color: #e1eaf2;
}
.ladder h1 {
  font-size: 25px;
}
.ladder h2 {
  margin: 18px 0 7px;
  font-size: 17px;
}
.ladder small,
.ladder p {
  color: #adbdcc;
}
.ladder p {
  margin: 6px 0;
}
.ladder input,
.ladder button {
  border-radius: 5px;
  background: #283949;
  padding: 5px 10px;
  color: #cbe4eb;
}
.ladder input {
  margin: 8px;
  width: 230px;
}
.ladder table {
  width: 100%;
  border-collapse: collapse;
}
.ladder td,
.ladder th {
  padding: 6px 10px;
  border-bottom: 1px solid #364552;
  text-align: left;
}
.ladder tbody tr:nth-child(odd),
.ladder details {
  background: #222f3a;
}
.ladder nav,
.total,
summary {
  display: flex;
  align-items: center;
  gap: 12px;
}
.ladder nav {
  justify-content: center;
  padding: 10px;
}
.total {
  background: #253d43;
  padding: 14px;
  border-radius: 7px;
}
.total img {
  width: 18px;
  vertical-align: middle;
}
.ladder details {
  border-bottom: 1px solid #364552;
  padding: 6px 12px;
}
.ladder summary {
  cursor: pointer;
  min-height: 32px;
}
.ladder summary img {
  width: 27px;
  height: 27px;
  object-fit: contain;
}
.ladder summary span {
  flex: 1;
}
.ladder summary small {
  margin-left: 8px;
}
.ladder .implicit {
  color: #97c3ea;
}
.total b {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.openbuilder {
  margin: 4px 0 12px;
}
.ladder .total {
  flex-wrap: wrap;
  row-gap: 4px;
}
.ladder .total b,
.ladder .gearprice {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  white-space: nowrap;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}
.ladder .gearprice img,
.ladder .total b img {
  display: inline-block;
  width: 18px;
  height: 18px;
  object-fit: contain;
  flex: none;
}
@media (max-width: 760px) {
  .ladder {
    padding: 12px;
  }
  .ladder th,
  .ladder td {
    padding: 4px;
  }
  .ladder summary {
    flex-wrap: wrap;
  }
  .ladder summary span {
    min-width: 110px;
  }
}
.ladder button:focus-visible {
  outline: 2px solid #76cbb7;
}
.ladder button:disabled {
  opacity: 0.5;
}
.comparables {
  margin: 12px 0;
  padding: 10px;
  background: #192630;
  border-radius: 6px;
}
.comparables h3 {
  color: #bef0d9;
}
.comparables p b {
  color: #d5e9e1;
}
.meta-extra,
.battle-stats {
  padding: 10px 14px;
  border: 1px solid #354956;
  border-radius: 6px;
  margin: 10px 0;
  background: #1b2b36;
}
.meta-extra summary {
  cursor: pointer;
}
.meta-grid {
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  margin-top: 8px;
}
.metrics button[aria-pressed='true'] {
  background: #32534e;
}
</style>

<style scoped>
.ladder .lad-meta {
  margin: 12px 0;
  border: 1px solid #354955;
  border-radius: 8px;
  background: #202d38;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
  gap: 12px;
  padding: 8px 0;
}
.metrics h3 {
  font-size: 12px;
  color: #afd6ca;
  margin: 0 0 6px;
}
.metrics button {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 4px;
  padding: 4px;
  background: transparent;
  text-align: left;
}
.metrics button span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.metrics button b {
  color: #e9cc92;
  font-size: 11px;
}
.metrics img,
.metrics i,
.sprite,
.class-tabs i {
  display: inline-block;
  width: 20px;
  height: 20px;
  flex: none;
  vertical-align: middle;
  margin-right: 4px;
}
.class-tabs,
.lad-filters {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  margin: 8px 0;
}
.class-tabs [aria-pressed='true'] {
  background: #36594f;
  color: #dbffef;
}
.lad-filters input,
.lad-filters select {
  margin: 0;
  width: 150px;
  color: #dbe8f0;
  background: #23333f;
  border: 1px solid #415260;
  border-radius: 5px;
  padding: 6px;
}
.metrics button:hover {
  background: #334750;
}
</style>

<style scoped>
.valuations {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(235px, 100%), 1fr));
  gap: 10px;
  max-width: 850px;
  margin: 14px 0 18px;
}
.valuation {
  --tone: #97c7da;
  padding: 12px 16px;
  background: #202c37;
  border: 1px solid #364857;
  border-radius: 8px;
}
.valuation.estimate {
  --tone: #9ed7bb;
  background: #20332f;
  border-color: #38594c;
}
.valuation header {
  color: var(--tone);
  font-size: 13px;
  font-weight: 600;
}
.valuation-price {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 12px;
  margin: 5px 0 9px;
  font-variant-numeric: tabular-nums;
}
.valuation-price b,
.valuation-price span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}
.valuation-price b {
  font-size: 24px;
  line-height: 1.2;
  color: #f2f4f7;
}
.valuation-price b small {
  font-size: 15px;
  color: var(--tone);
}
.valuation-price span {
  color: #e0c993;
  font-size: 14px;
}
.valuation-price img {
  width: 19px;
  height: 19px;
  object-fit: contain;
}
.coverage {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #b2c0cb;
  font-size: 11px;
}
.coverage strong {
  font-variant-numeric: tabular-nums;
}
.coverage progress {
  margin-left: auto;
  border: 0;
  width: 34%;
  height: 4px;
  border-radius: 3px;
  overflow: hidden;
}
.coverage progress::-webkit-progress-bar {
  background: #131d23;
}
.coverage progress::-webkit-progress-value {
  background: var(--tone);
}
</style>

<style scoped>
.sim-cell {
  color: #a9dbc6;
  font-variant-numeric: tabular-nums;
}
.sim-cell small {
  display: block;
  margin: 2px 0 0;
}
.ladder .sim-sort {
  color: #b6e5cf;
  padding: 3px 6px;
}
.skill-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(295px, 100%), 1fr));
  gap: 8px;
  margin: 8px 0 14px;
}
.skill-card {
  border: 1px solid #354854;
  background: #202d37;
  border-radius: 7px;
  padding: 10px 12px;
}
.skill-card.primary {
  border-color: #587e71;
}
.skill-heading,
.conduit,
.supports,
.supports span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.skill-heading b {
  color: #e1edf4;
}
.skill-heading small {
  margin-left: auto;
  color: #b5c8d5;
}
.skill-heading i,
.conduit i {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 4px;
}
.supports {
  flex-wrap: wrap;
  margin-top: 6px;
  gap: 4px;
}
.supports span {
  padding: 2px 6px 2px 3px;
  color: #c6d3df;
  background: #293846;
  border-radius: 4px;
  font-size: 12px;
}
.supports img,
.conduit i {
  width: 18px;
  height: 18px;
  object-fit: contain;
}
.conduit {
  border-top: 1px solid #374855;
  margin-top: 7px;
  padding-top: 6px;
  color: #addfc7;
  font-size: 12px;
}
.conduit span {
  color: #a6b7c5;
}
</style>

<style scoped>
.loadout {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(190px, 1fr);
  gap: 12px;
  margin: 12px 0 20px;
}
.paperdoll {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-areas: 'MainHand Helm OffHand' 'MainHand Chest OffHand' 'Ring1 Gloves Ring2' 'Amulet Boots Belt';
  gap: 5px;
}
.gear-cell,
.accessories {
  border: 1px solid #364a56;
  border-radius: 6px;
  background: #1b2933;
  padding: 8px;
}
.gear-cell {
  display: grid;
  align-content: center;
  text-align: center;
}
.gear-cell small {
  color: #a6bbc5;
}
.gear-cell button {
  display: grid;
  justify-items: center;
  gap: 3px;
  background: transparent;
  color: #ebce9e;
}
.gear-cell img {
  width: 42px;
  height: 42px;
  object-fit: contain;
}
.gear-cell:is([style*='MainHand'], [style*='OffHand']) img {
  width: 62px;
  height: 72px;
}
.profile-numbers {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  margin: 6px 0 16px;
}
.profile-numbers dd {
  margin: 0;
  color: #a6e2cb;
  text-align: right;
}
.accessories button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  text-align: left;
  background: transparent;
  border-bottom: 1px solid #344650;
  padding: 4px;
}
.accessories img {
  width: 27px;
  height: 27px;
  object-fit: contain;
}
.affix-panel {
  padding: 8px 12px;
  border-left: 2px solid #8aaca7;
  background: #192731;
  margin: 8px 0;
}
.comparables > summary {
  cursor: pointer;
  color: #a7decb;
}
.loadout button:hover {
  background: #29413e;
}
@media (max-width: 720px) {
  .loadout {
    grid-template-columns: 1fr;
  }
}
.build-browser {
  display: grid;
  grid-template-columns: minmax(210px, 24%) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.build-results {
  min-width: 0;
  overflow-x: auto;
}
.build-results > p {
  margin-top: 0;
}
@media (max-width: 780px) {
  .build-browser {
    grid-template-columns: 1fr;
  }
}
.gear-cell[data-rarity='unique'] {
  border-color: #886546;
  background: #302822;
}
.gear-cell[data-rarity='rare'] {
  border-color: #716447;
  background: #2c2a23;
}
.gear-cell[data-rarity='magic'] {
  border-color: #5b6387;
  background: #232939;
}
.build-results {
  border: 1px solid #354752;
  border-radius: 8px;
  background: #182630;
}
.build-results > p {
  padding: 10px 12px;
  margin: 0;
}
.build-results th {
  padding: 0;
  background: #293b47;
}
.build-results .sim-sort {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  height: 100%;
  padding: 10px 6px;
  border-radius: 0;
  background: transparent;
  white-space: nowrap;
  color: #c2d0d5;
}
.build-results th[aria-sort='ascending'],
.build-results th[aria-sort='descending'] {
  box-shadow: inset 0 -2px #87ceba;
  background: #304b50;
}
.build-results th + th {
  border-left: 1px solid #364a55;
}
.build-results td {
  padding: 8px 6px;
}
</style>
