<script setup>
import { computed } from 'vue';
import { locale } from '../locale';
import { translate } from './catalog.mjs';
import { matchesPatchQuery } from './patchChangeExplorer.mjs';

const props = defineProps({
  data: { type: Object, required: true },
  query: { type: String, default: '' },
});
const msg = (line) => translate(line, locale.value);
const label = (source) =>
  msg('Patch|Патч|补丁|패치') +
  ' ' +
  source.patch +
  (source.hotfix ? ' · ' + msg('Hotfix|Хотфикс|热修复|핫픽스') + ' ' + source.hotfix : '');
const stamp = (source) => source.updated.slice(0, 19).replace('T', ' ') + ' UTC';
const visible = computed(() =>
  props.data.changes.filter((row) =>
    matchesPatchQuery(
      props.query,
      row.name,
      row.kind,
      ...(row.changes?.flatMap(({ field, before, after }) => [field, before, after]) ?? []),
    ),
  ),
);
</script>
<template>
  <section class="skill-data">
    <h2>{{ msg('Skill table values|Значения из таблицы навыков|技能表数值|스킬 표 수치') }}</h2>
    <p v-if="data.before" class="skill-data-range">
      <span
        >{{ label(data.before) }}
        <time :datetime="data.before.updated">{{ stamp(data.before) }}</time></span
      >
      <span aria-hidden="true">→</span>
      <span
        >{{ label(data.after) }}
        <time :datetime="data.after.updated">{{ stamp(data.after) }}</time></span
      >
    </p>
    <p v-else>
      {{ label(data.after) }} ·
      {{
        msg(
          'Previous version was not captured.|Предыдущая версия не сохранена.|未保存前一版本。|이전 버전은 저장되지 않았습니다.',
        )
      }}
    </p>
    <p v-if="data.scope === 'observed-range'">
      {{
        msg(
          'Changes across the observed range; not attributable to a single update.|Изменения за весь наблюдаемый интервал, а не за один патч.|为观测区间内的变化，不能归因于单次更新。|관측 구간 전체의 변화이며 단일 업데이트의 영향이 아닙니다.',
        )
      }}
    </p>
    <p>
      {{
        msg(
          'Source: Broken Oath public API. Table values, not measured DPS.|Источник: публичный API Broken Oath. Значения из таблиц, не измеренный DPS.|来源：Broken Oath 公共 API。表格数值，不是实测 DPS。|출처: Broken Oath 공개 API. 표 수치이며 실측 DPS가 아닙니다.',
        )
      }}
    </p>
    <ul v-if="visible.length">
      <li v-for="row in visible" :key="row.id">
        <strong>{{ row.name }}</strong>
        <span v-if="row.kind === 'added'"> · {{ msg('Added|Добавлено|新增|추가') }}</span>
        <span v-else-if="row.kind === 'removed'"> · {{ msg('Removed|Удалено|移除|제거') }}</span>
        <ul v-else>
          <li v-for="value in row.changes" :key="value.field">
            {{ value.field }}: <del>{{ value.before }}</del> → <strong>{{ value.after }}</strong>
          </li>
        </ul>
      </li>
    </ul>
    <p v-else-if="data.status === 'compared'">
      {{
        msg(
          'No matching numerical changes.|Подходящих числовых изменений нет.|没有匹配的数值变更。|일치하는 수치 변화가 없습니다.',
        )
      }}
    </p>
  </section>
</template>
<style scoped>
.skill-data {
  background: #142532;
  border: 1px solid #344d5d;
  border-radius: 6px;
  padding: 14px;
}
.skill-data-range {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-weight: 600;
}
.skill-data-range time {
  display: block;
  font-weight: normal;
}
</style>
