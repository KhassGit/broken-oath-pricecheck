export const lootGuides = [
  {
    id: 'catacomb-destinations',
    category: 'mechanics',
    relatedGuide: 'catacomb-rates',
    group: 'catacombs',
    recipe: 'Ancient Catacombs',
    title: 'Ancient Catacombs|Древние катакомбы|远古墓穴|고대 지하묘지',
    imageSrc: './mechanics/catacombs.webp',
    keys: 'nodes ноды узлы локации маршрут Restless Gloomsilver Rivenstone Gold Idols Runes Weapons Armour Jewellery Jewels Resources Dust Hoard Red Core',
    headings: [
      'How to enter|Как попасть|如何进入|입장 방법',
      'Reading the map|Как читать карту|地图说明|지도 읽기',
      'Special nodes|Особые узлы|特殊节点|특수 노드',
    ],
    paragraphs: [
      'Find the dwarven gate on a Rupture map. Spend Dust to travel deeper for runes, Dust and experience.|Найди дворфийские врата на карте Разлома. Поездки вглубь стоят пыли и приносят руны, пыль и опыт.|在裂隙地图找到矮人之门，消耗粉尘深入以获取符文、粉尘和经验。|균열 지도에서 드워프 관문을 찾으세요. 가루를 써서 더 깊이 들어가 룬, 가루, 경험치를 얻습니다.',
      'The icon identifies the boss reward. Base counts below come from the chart data. Hover a destination for its final count, including the depth bonus every 25 columns and the ×1.5 Restless modifier.|Значок определяет награду босса. В таблице базовые количества. Наведи курсор на узел перед поездкой: карточка учитывает бонус каждые 25 колонок и множитель Restless ×1,5.|图标表示首领奖励。下表为基础数量。悬停查看每25列深度加成与 Restless ×1.5 后的实际数量。|아이콘은 보스 보상입니다. 표는 기본 수량이며 목적지에 마우스를 올리면 25열마다의 보너스와 Restless ×1.5를 반영한 수량을 볼 수 있습니다.',
      'Red and Core show one reward. The Core icon enters the base pool at column 10. The Entrance is the starting position.|Red и Core показывают по одной награде. Core входит в базовый пул с колонки 10. The Entrance — стартовая позиция.|Red 与 Core 各显示一份奖励。Core 从第10列进入基础池。The Entrance 是起点。|Red와 Core는 보상 하나를 표시합니다. Core는 10열부터 기본 풀에 등장합니다. The Entrance는 출발점입니다.',
    ],
    headers: ['Node|Узел|节点|노드', 'Boss reward|Награда босса|首领奖励|보스 보상'],
    rows: [
      [
        'Gold',
        '≈6× ordinary boss gold|≈6× золота обычного босса Разлома|约6倍裂隙首领金币|일반 균열 보스 골드의 약 6배',
      ],
      ['Idols', '4–5'],
      ['Runes', '9–12'],
      ['Weapons', '3'],
      ['Armour', '3'],
      ['Jewellery', '2 rings or amulets|2 кольца или амулета|2件戒指或护符|반지 또는 목걸이 2개'],
      [
        'Jewels',
        'Jewel tier follows node level|Тир самоцветов зависит от уровня узла|珠宝阶级随节点等级|노드 레벨에 따라 보석 등급 결정',
      ],
      [
        'Resources',
        '10–12 Guardian forge rolls|10–12 бросков кузнечных материалов Стража|10–12次锻造材料判定|수호자 단조 재료 판정 10–12회',
      ],
      [
        'Dust Hoard',
        'First clear returns a multiple of entry Dust; repeat returns the fee|Первое прохождение возвращает пыль с множителем, повтор — стоимость входа|首通返还多倍门票粉尘，重刷返还入场费|첫 클리어 시 입장 가루의 배수, 반복 시 입장 비용 반환',
      ],
      ['Red', '1 Catacombs red|1 красный предмет катакомб|1件墓穴红装|지하묘지 붉은 아이템 1개'],
      [
        'Core',
        '1 Core Sigil on first clear|1 Core Sigil за первое прохождение|首通1枚核心印记|첫 클리어 시 Core Sigil 1개',
      ],
    ],
  },
  {
    id: 'catacomb-rates',
    relatedGuide: 'catacomb-destinations',
    category: 'loot',
    group: 'catacombs',
    recipe: 'Rivenstone · Gloomsilver',
    title:
      'Depth and repeat rewards|Глубина и повторные прохождения|深度与重复奖励|깊이와 반복 보상',
    imageSrc: './currency/rivenstone.png',
    keys: 'дроп рейты скейлинг ривены сильвер серебро RL drop rates scaling rerun guardian deep hall warden abyss rarity',
    headings: [
      'Rivenstone chance|Шанс Rivenstone|裂石概率|리븐스톤 확률',
      'Caches and bosses|Тайники и боссы|宝箱与首领|상자와 보스',
    ],
    paragraphs: [
      'A fresh eligible Catacombs reward rolls Rivenstone from RL 120. At RL 120 / 160 / 200+ its chance is 1.4 / 1.75 / 2.1%. On a cleared node only 8% of repeat payouts reach the rare-material roll: at RL 200+ the combined chance is 0.168% (about 1 in 595).|Для подходящей награды нового узла шанс Rivenstone на RL 120 / 160 / 200+ равен 1,4 / 1,75 / 2,1%. На уже пройденном узле только 8% повторных выплат доходят до броска редких материалов. На RL 200+ итог — 0,168% (примерно 1 из 595).|新节点符合条件的奖励在 RL 120 / 160 / 200+ 掉落 Rivenstone 的概率为 1.4 / 1.75 / 2.1%。重刷只有8%进入稀有材料判定，RL 200+ 合计0.168%。|새 노드의 해당 보상은 RL 120 / 160 / 200+에서 Rivenstone 확률이 1.4 / 1.75 / 2.1%입니다. 재방문 시 8%만 희귀 재료 판정을 거쳐 RL 200+ 합산 확률은 0.168%입니다.',
      'Depth Cache silver on repeats rolls at 8% of its first-clear chance. Resources has one silver roll on first clear. Deep Hall occurs every 10 columns. From RL 100 the base chase-red chance is 3% for a Guardian and 12% for a Deep Hall Warden, before level and depth modifiers.|При повторе шанс серебра из Depth Cache составляет 8% от шанса первого прохождения. У Resources один бросок серебра при первом прохождении. Deep Hall встречается каждые 10 колонок. С RL 100 базовый шанс редкого красного предмета — 3% у Guardian и 12% у Deep Hall Warden, до поправок уровня и глубины.|重刷宝箱的白银概率为首通的8%。Resources 首通有一次白银判定。每10列出现 Deep Hall。RL 100 起，守卫和深厅典狱长的基础追逐红装概率分别为3%和12%。|재방문 상자의 은화 확률은 첫 클리어의 8%입니다. Resources 첫 클리어는 은화 판정 1회입니다. Deep Hall은 10열마다 등장합니다. RL 100부터 수호자와 심층 감시자의 기본 희귀 붉은 장비 확률은 각각 3%, 12%입니다.',
    ],
    headers: [
      'Column|Колонка|列|열',
      'Quantity|Количество|数量|수량',
      'Rarity|Редкость|稀有度|희귀도',
      'Cache silver|Серебро тайника|宝箱白银|상자 은화',
      'Chase ×',
      'Red rolls per mod|Бросков на мод красного|红装每词缀判定|붉은 옵션당 판정',
    ],
    rows: [
      ['0–4', '+0%', '+0%', '1–2', '1', '1'],
      ['5–24', '+8%', '+10%', '2–3', '1.1', '2'],
      ['25–49', '+15%', '+20%', '3–5', '1.2', '3'],
      ['50+', '+22%', '+30%', '4–6', '1.35', '4'],
    ],
  },
];
