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
export function loadHistory() {
  const { marketLeague: league } = window.oath.leagueState();
  if (!league || !/^[a-z0-9]+-(sc|hc)-trade$/.test(league.id)) return Promise.resolve({});
  const prefix = league.id === 'bt1-sc-trade' ? '' : 'leagues/' + league.id + '/';
  const cached = feeds.get(prefix);
  if (cached && Date.now() < cached.expires) return cached.request;
  const request = Promise.all([
    read(prefix + 'history.json'),
    read(prefix + 'recent-hours.json').catch(() => ({})),
  ])
    .then(([days, hours]) => {
      return Object.fromEntries(
        [...Object.values(days), ...Object.values(hours)]
          .filter((day) => day.directQuotes)
          .map((day) => [new Date(day.time).toISOString(), day]),
      );
    })
    .catch((error) => {
      if (feeds.get(prefix)?.request === request) feeds.delete(prefix);
      throw error;
    });
  feeds.set(prefix, { request, expires: Date.now() + 300000 });
  return request;
}
