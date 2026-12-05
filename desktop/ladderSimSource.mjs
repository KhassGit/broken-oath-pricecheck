export function withSimSource(provenance, shared, live) {
  const row = { ...shared, ...live };
  const script = provenance?.script;
  const data = provenance?.game_data;
  const revision = /^https:\/\/builder\.lilshrimper\.dev\/app\.js\?v=(\d+)$/.exec(script?.url)?.[1];
  const hash = /^[a-f0-9]{64}$/i;
  const fromShared = shared?.sim_dps != null && !Object.hasOwn(live ?? {}, 'sim_dps');
  return {
    ...row,
    simSource:
      fromShared &&
      revision &&
      hash.test(script?.sha256) &&
      hash.test(data?.sha256) &&
      Number.isSafeInteger(data?.apiBuild) &&
      data.apiBuild > 0
        ? { revision, patch: data.apiBuild }
        : null,
  };
}
