export function passiveWikiEntries(nodes, version) {
  const seen = new Set();
  return [...nodes]
    .sort((a, b) => a.id.localeCompare(b.id))
    .flatMap((node) => {
      const { id, name, kind, region, text, price, mods } = node;
      // Identical repeatable nodes in a region share a reference page. Do not merge
      // different effects, branches, or individual keystones.
      const key =
        kind === 'Keystone' ? id : JSON.stringify([name, kind, region, text, price, mods]);
      if (seen.has(key)) return [];
      seen.add(key);
      const headings = [],
        paragraphs = [];
      if (text) {
        headings.push('Effect|Эффект|效果|효과');
        paragraphs.push(text);
      }
      if (price) {
        headings.push('Trade-off|Ограничение|代价|대가');
        paragraphs.push(price);
      }
      return [
        {
          id: 'passive-' + id,
          category: 'passiveNodes',
          group: kind === 'Keystone' ? 'keystones' : 'treePassives',
          title: name,
          recipe: name,
          keys: region,
          desc: text,
          imageSrc: './currency/oathshard.png',
          headings,
          paragraphs,
          passiveVersion: version,
          passiveRegion: region,
          ...(mods?.length && {
            headers: [
              'Stat ID|ID характеристики|属性 ID|능력치 ID',
              'Mode|Режим|模式|방식',
              'Tags|Теги|标签|태그',
              'Data value|Значение в данных|数据值|데이터 값',
            ],
            rows: mods.map((row) => row.map(String)),
          }),
        },
      ];
    });
}
