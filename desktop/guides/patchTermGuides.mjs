// Evidence: Patch 102 in-game Guide; Rifts/biomes.json, variants[fire_gnome].SubThemes.
export const patchTermGuides = [
  {
    id: 'cogfall-yards',
    category: 'mechanics',
    group: 'ruptures',
    title: 'The Cogfall Yards|The Cogfall Yards|The Cogfall Yards|The Cogfall Yards',
    aliases: ['Cogfall Yards'],
    keys: 'Gnome Realms Robo Sigil Patch 102 Rupture Great Cog',
    imageSrc: './mechanics/gnomes.webp',
    headings: [
      'What it is|Что это|区域介绍|어떤 곳인가요',
      'What you can encounter|Кого можно встретить|可能遇到的敌人|등장하는 적',
      'Access and rewards|Вход и награды|进入与奖励|입장과 보상',
    ],
    paragraphs: [
      'An industrial scrapyard added to The Gnome Realms in Patch 102. It is a Rupture map variant, not a separate campaign zone. Look for cranes, rails and the fallen Great Cog.|Промышленная свалка в Gnome Realms, добавленная в Patch 102. Это вариант карты разлома, а не отдельная зона кампании. Ориентиры: краны, рельсы и упавшая большая шестерня Great Cog.|补丁 102 为侏儒王国新增的工业废料场，是裂隙地图变体，而非独立战役区域。地标有起重机、铁轨和倒下的 Great Cog。|패치 102에 Gnome Realms에 추가된 산업 폐기장입니다. 독립 캠페인 지역이 아닌 균열 지도 변형입니다. 크레인, 철로, 쓰러진 Great Cog가 특징입니다.',
      'The map table lists machine packs including steam wardens, rivet gunners, iron bruisers and mechanical golems. That describes the configured pool, not a guaranteed pack on every run.|В таблице карты указаны механические противники: паровые стражи, клепальщики, железные громилы и механические големы. Это список возможных групп, а не гарантия их появления в каждом заходе.|地图表列有蒸汽守卫、铆钉枪手、钢铁斗士和机械魔像。这是配置中的怪物池，不保证每场出现。|지도 데이터에는 증기 수호자, 리벳 사수, 철제 난투꾼, 기계 골렘이 포함됩니다. 설정상의 적 목록이며 매번 등장하는 것은 아닙니다.',
      'A Robo Sigil opens the parent Gnome Realms area. A Cogfall-specific unlock, spawn chance or unique drop was not verified. Do not treat region-wide loot as exclusive to this map.|Robo Sigil открывает родительский регион Gnome Realms. Отдельное условие доступа, шанс появления и эксклюзивный дроп Cogfall не подтверждены. Добыча всего региона не считается эксклюзивом этой карты.|Robo Sigil 可开启所属的侏儒王国。Cogfall 专属解锁、出现概率和独有掉落均未验证；区域掉落不等于本图独有。|Robo Sigil은 상위 지역 Gnome Realms를 엽니다. Cogfall 전용 해금, 등장 확률 또는 고유 드롭은 미확인입니다. 지역 전리품이 이 지도만의 전리품인 것은 아닙니다.',
    ],
    related: ['gnomes'],
  },
  {
    id: 'riven-atlas',
    category: 'mechanics',
    group: 'ruptures',
    title: 'Riven Atlas|Атлас Ривен|裂隙地图集|Riven Atlas',
    aliases: ['Riven Atlas unlock', 'открытие атласа'],
    keys: 'Patch 102 Hotfix 1 RL 79 Rupture Map',
    imageSrc: './mechanics/world.webp',
    headings: [
      'What it does|Зачем нужен|用途|용도',
      'How to open it|Как открыть|解锁方式|해금 방법',
    ],
    paragraphs: [
      'The Atlas is the passive tree for your Riven maps. Spend Atlas points through the Atlas button on a Riven map card; different branches support different farming goals.|Атлас — дерево пассивок для карт Ривен. Очки тратятся через кнопку Atlas на карточке карты; ветки рассчитаны на разные цели фарма.|地图集是 Riven 地图的被动树。在 Riven 地图卡片的地图集按钮中分配点数，不同分支适合不同刷图目标。|Atlas는 Riven 지도용 패시브 트리입니다. Riven 지도 카드의 Atlas 버튼에서 포인트를 쓰며, 가지마다 다른 파밍 목표에 도움이 됩니다.',
      'In Patch 102 Hotfix 1, clearing Rupture Level 79 unlocks the Atlas. If you already cleared it before the fix, reopen the Rupture Map.|В Patch 102 Hotfix 1 Атлас открывается после прохождения RL 79. Если закрыли его до исправления, снова откройте карту разломов.|补丁 102 热修复 1 中，通关裂隙 79 级解锁地图集。若修复前已通关，重新打开裂隙地图即可。|패치 102 핫픽스 1에서는 균열 79단계를 완료하면 Atlas가 열립니다. 수정 전에 완료했다면 균열 지도를 다시 여세요.',
    ],
    related: ['codex-c30_tw30c_atlas'],
  },
];
