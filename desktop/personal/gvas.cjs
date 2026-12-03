const recordTag = Buffer.from('Record\0\x0f\0\0\0StructProperty\0', 'latin1');
const fields = new Set([
  'Record',
  'Summary',
  'Name',
  'ClassId',
  'League',
  'Level',
  'MainSkillPin',
  'Items',
  'EquippedSlot',
  'BaseID',
  'UniqueID',
  'Rarity',
  'Affixes',
  'AffixId',
  'Tier',
  'Value',
  'Value2',
  'Quality',
  'BaseGrade95',
  'Runes',
  'PassiveNodeIds',
  'RiftMap',
  'RivenAtlas103',
  'GemLevels',
  'Sockets',
  'SkillId',
  'Supports',
]);

// Decode only character-build properties. Other tagged values can be skipped by size.
function parse(data) {
  if (data.toString('ascii', 0, 4) !== 'GVAS') throw Error('Unknown save format');
  let offset = data.indexOf(recordTag) - 4;
  if (offset < 0) throw Error('Missing character record');
  function number() {
    const n = data.readInt32LE(offset);
    offset += 4;
    return n;
  }
  function string() {
    const n = number();
    const length = n < 0 ? -2 * n : n;
    if (length > data.length - offset) throw Error('Invalid save string');
    const start = offset;
    offset += length;
    return data.toString(
      n < 0 ? 'utf16le' : 'utf8',
      start,
      Math.max(start, offset - (n < 0 ? 2 : 1)),
    );
  }
  function type(depth = 0) {
    const name = string(),
      count = number();
    if (depth > 8 || count < 0 || count > 8) throw Error('Invalid type');
    const children = Array.from({ length: count }, () => type(depth + 1));
    return { name, children };
  }
  function value(t) {
    if (t.name === 'StructProperty') return properties();
    if (t.name === 'IntProperty') return number();
    if (t.name === 'FloatProperty') {
      const result = data.readFloatLE(offset);
      offset += 4;
      return result;
    }
    if (t.name === 'ArrayProperty') {
      const n = number();
      if (n < 0 || n > 10000) throw Error('Invalid build array');
      return Array.from({ length: n }, () => value(t.children[0]));
    }
    if (['EnumProperty', 'StrProperty', 'NameProperty', 'ByteProperty'].includes(t.name))
      return string();
  }
  function properties() {
    const result = {};
    for (;;) {
      const key = string();
      if (!key || key === 'None') return result;
      const t = type(),
        size = number(),
        flags = data.readUInt8(offset++);
      if (flags & 1) offset += 4;
      if (flags & 2) offset += 16;
      if (flags & 4 && data.readUInt8(offset++) & 2) offset += 2;
      const end = offset + size;
      if (size < 0 || end > data.length) throw Error('Invalid property size');
      if (
        key === 'GemLevels' &&
        t.name === 'MapProperty' &&
        t.children[0]?.name === 'StrProperty' &&
        t.children[1]?.name === 'IntProperty'
      ) {
        const removed = number();
        if (removed < 0 || removed > 10000) throw Error('Invalid removed gem count');
        for (let i = 0; i < removed; i++) string();
        const count = number();
        if (count < 0 || count > 10000) throw Error('Invalid gem count');
        const levels = Object.create(null);
        for (let i = 0; i < count; i++) levels[string()] = number();
        if (offset !== end) throw Error('Invalid gem levels size');
        result[key] = levels;
      } else if (fields.has(key)) result[key] = value(t);
      offset = end;
    }
  }
  return { props: properties() };
}
module.exports = { parse };
