const feeds = new Map();
const root = 'https://raw.githubusercontent.com/KhassGit/oath.tools/market-history/';
async function read(name) {
  const response = await fetch(root + name, {
    cache: 'no-cache',
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 404) return {};
  if (!response.ok) throw Error(response.status);
  return response.json();
}
export function historyPeriod(sortedDates, days, now, archived) {
  const end = archived ? Date.parse(sortedDates.at(-1)) : now;
  return sortedDates.filter((date) => {
    const age = end - Date.parse(date);
    return age >= 0 && age < days * 86400000;
  });
}
export function medianChange(points, median, quoteTime, periodEnd, days) {
  if (!Number.isFinite(median) || !Number.isFinite(quoteTime) || !Number.isFinite(periodEnd))
    return null;
  const start = periodEnd - days * 86400000;
  if (quoteTime <= start || quoteTime > periodEnd) return null;
  const baseline = points?.find(([day, value]) => {
    const time = Math.round(day * 86400000);
    return time > start && time < quoteTime && Number.isFinite(value);
  });
  return baseline && baseline[1] > 0 ? 100 * (median / baseline[1] - 1) : null;
}
export function loadHistory() {
  const { marketLeague: league } = window.oath.leagueState();
  if (!league || !/^[a-z0-9]+-(sc|hc)-trade$/.test(league.id)) return Promise.resolve({});
  const prefix = league.id === 'bt1-sc-trade' ? '' : 'leagues/' + league.id + '/';
  const cached = feeds.get(prefix);
  if (cached && Date.now() < cached.expires) return cached.request;
  const request = Promise.allSettled([
    read(prefix + 'history.json'),
    read(prefix + 'recent-hours.json'),
  ])
    .then((results) => {
      const snapshots = {};
      const sources = results.filter((result) => result.status === 'fulfilled');
      for (const day of sources.flatMap((source) => Object.values(source.value ?? {}))) {
        if (!day?.directQuotes || !Array.isArray(day.rows)) continue;
        const time = new Date(day.time ?? NaN);
        if (!Number.isFinite(time.getTime())) continue;
        const date = time.toISOString();
        const rows = day.rows.filter(
          (row) =>
            Array.isArray(row) &&
            typeof row[0] === 'string' &&
            typeof row[4] === 'string' &&
            (Number.isFinite(row[5]) || Number.isFinite(row[6])),
        );
        snapshots[date] = { ...day, time: date, rows };
      }
      const failure = results.find((result) => result.status === 'rejected');
      if (failure && !Object.keys(snapshots).length) throw failure.reason;
      return snapshots;
    })
    .catch((error) => {
      if (feeds.get(prefix)?.request === request) feeds.delete(prefix);
      throw error;
    });
  feeds.set(prefix, { request, expires: Date.now() + 300000 });
  return request;
}
