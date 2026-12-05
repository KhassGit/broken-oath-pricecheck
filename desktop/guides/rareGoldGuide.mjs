// The installed UI/patch_notes_en.txt and patch_notes_zh.txt document this in Patch 102, Loot.
export const rareGoldGuide = {
  id: 'rare-drops-gold',
  category: 'loot',
  group: 'sources',
  title:
    'Why rare drops turn into gold|Почему редкие предметы превращаются в золото|为何稀有掉落会变成金币|희귀 전리품이 골드로 바뀌는 이유',
  keys: 'RL 150 rare gear loot filter salvage conversion yellow редкие жёлтые фильтр разбор',
  imageSrc: './currency/gold.png',
  headings: [
    'From Rupture Level 150|С уровня разлома 150|裂隙等级 150 起|균열 레벨 150부터',
    'Conversion is not a loot filter|Конверсия и фильтр работают отдельно|转换不同于掉落过滤|변환과 전리품 필터는 별개',
    'Sell or salvage items you picked up|Продажа и разбор поднятых предметов|出售或分解已拾取的物品|주운 아이템의 판매와 분해',
  ],
  paragraphs: [
    'In Patch 102, most rare gear drops turn into gold at Rupture Level 150 and above. Some rares still drop as items. The patch notes do not give a conversion percentage or list exceptions.|В Patch 102 с уровня разлома 150 большинство редких предметов при выпадении превращаются в золото. Часть всё ещё выпадает предметами. Точный процент и исключения в патчноуте не указаны.|Patch 102 中，裂隙等级达到 150 后，大部分稀有装备掉落会变成金币，但仍有部分装备会正常掉落。补丁说明没有给出转换比例或例外。|Patch 102에서는 균열 레벨 150부터 희귀 장비 전리품 대부분이 골드로 바뀌지만, 일부는 여전히 아이템으로 떨어집니다. 패치 노트에는 변환 비율이나 예외가 명시되어 있지 않습니다.',
    'Loot filter rules control which existing drops are shown. If a drop already became gold, changing the filter will not bring back the gear.|Правила фильтра добычи определяют, какие выпавшие предметы видны. Если вместо предмета уже выпало золото, смена фильтра его не вернёт.|掉落过滤规则决定哪些实际掉落可见。已经变成金币的掉落不会因调整过滤器而恢复成装备。|전리품 필터 규칙은 이미 떨어진 전리품이 보이는지를 정합니다. 골드로 바뀐 전리품은 필터를 바꿔도 장비로 돌아오지 않습니다.',
    'Selling and salvaging work on gear already in your bag. Sell it at the Settler Wagon for gold, or salvage it for materials. Neither action is the automatic drop conversion.|Продажа и разбор работают только с экипировкой в сумке. Во Фургоне поселенцев предмет можно продать за золото, а разбор даёт материалы. Это не автоматическая конверсия добычи.|出售和分解只处理背包里已经拾取的装备。可在定居者货车卖成金币，或分解成材料，两者都不是掉落时的自动转换。|판매와 분해는 이미 가방에 있는 장비에 적용됩니다. 정착민 마차에서 골드로 팔거나 재료로 분해할 수 있으며, 둘 다 드롭 시 자동 변환과는 다릅니다.',
  ],
};
