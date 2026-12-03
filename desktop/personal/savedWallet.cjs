const fs = require('node:fs/promises');
const path = require('node:path');
// Gold has its own audited wallet and is not a WalletMats pickup.
const materials = require('./currencies.json').filter((id) => id !== 'gold');
const header = Buffer.concat(
  ['WalletMats', 'MapProperty', 'NameProperty', 'IntProperty'].flatMap((name, i) => {
    const length = Buffer.alloc(4);
    length.writeInt32LE(name.length + 1);
    const fields = [length, Buffer.from(name + '\0')];
    if (i) {
      const children = Buffer.alloc(4);
      children.writeInt32LE(i === 1 ? 2 : 0);
      fields.push(children);
    }
    return fields;
  }),
);

// Read only the typed wallet map, never similarly named inventory item strings.
function readBalances(data) {
  const pos = data.indexOf(header);
  if (pos < 0) return null;
  let p = pos + header.length;
  if (p + 13 > data.length) return null;
  const size = data.readInt32LE(p);
  p += 5;
  const end = p + size;
  if (size < 8 || end > data.length || data.readInt32LE(p) !== 0) return null;
  const count = data.readInt32LE(p + 4);
  p += 8;
  if (count < 0 || count > 100000) return null;
  const out = Object.fromEntries(materials.map((id) => [id, 0]));
  for (let i = 0; i < count; i++) {
    if (p + 4 > end) return null;
    const len = data.readInt32LE(p);
    p += 4;
    if (len <= 0 || p + len + 4 > end || data[p + len - 1] !== 0) return null;
    const id = data.toString('utf8', p, p + len - 1);
    p += len;
    if (Object.hasOwn(out, id)) out[id] = data.readInt32LE(p);
    p += 4;
  }
  return p === end ? out : null;
}
// Game log timestamps encode the local wall clock as UTC.
function gameClock(stamp) {
  return stamp - new Date(stamp).getTimezoneOffset() * 60000;
}

async function checkSavedWallet(dir, session, credit) {
  if (!session?.stashFile || session.farm?.open == null || session.mapOffset !== session.offset)
    return false;
  const file = path.join(dir, session.stashFile + '.sav');
  let balances, stamp;
  try {
    const stat = await fs.stat(file);
    stamp = stat.mtimeMs;
    const saved = session.savedWallet;
    if (
      saved?.stamp === stamp &&
      saved.file === file &&
      saved.open === session.farm.open &&
      materials.every(
        (id) => Number.isFinite(saved.balances?.[id]) && Number.isFinite(saved.direct?.[id]),
      )
    )
      return false;
    balances = readBalances(await fs.readFile(file));
  } catch {
    return false;
  }
  if (!balances) return false;
  const previous = session.savedWallet;
  const direct = {};
  for (const id of Object.keys(balances)) {
    const farm = session.farm,
      seen = farm.coins[id]?.gain || 0;
    if (
      previous?.file === file &&
      previous.open === farm.open &&
      Number.isFinite(previous.balances?.[id]) &&
      Number.isFinite(previous.direct?.[id])
    ) {
      const delta = balances[id] - previous.balances[id];
      const add = delta - (seen - previous.direct[id]);
      const pending = farm.coop?.[id];
      const pulse = farm.pickupPulses?.[id];
      const firstPickup =
        pulse?.open === farm.open &&
        pulse.at > gameClock(previous.stamp) &&
        pulse.at <= gameClock(stamp);
      // The pulse confirms one pickup, but never states the stack size.
      const offered = pending && add <= pending.offered - pending.picked;
      if (add > 0 && (offered || (firstPickup && add === 1))) {
        const at = firstPickup && add === 1 ? pulse.at : session.end;
        credit(farm, at, id, add);
        require('./mapFarm.cjs').trace(farm, at, id, add, 'save');
        if (offered) pending.picked += add;
        const hud = session.hudFarm,
          interval = hud?.coop?.[id];
        const hudOffer = interval && add <= interval.offered - interval.picked;
        if (
          hud?.open != null &&
          (hudOffer || (firstPickup && hud.pickupPulses?.[id]?.at === pulse.at))
        ) {
          credit(hud, at, id, add);
          if (hudOffer) interval.picked += add;
        }
      }
    }
    direct[id] = farm.coins[id]?.gain || 0;
  }
  session.savedWallet = { file, stamp, balances, open: session.farm.open, direct };
  return true;
}
module.exports = { readBalances, checkSavedWallet };
