let cached,
  expires = 0,
  pending;
const root = 'https://raw.githubusercontent.com/KhassGit/oath.tools/market-history/';
async function read(name) {
  const response = await fetch(root + name, {
    cache: 'no-cache',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error(response.status);
  return response.json();
}
export function loadHistory() {
  if (window.oath.leagueState().current.id !== 'bt1-sc-trade') return Promise.resolve({});
  if (cached && Date.now() < expires) return Promise.resolve(cached);
  if (!pending)
    pending = Promise.all([read('history.json'), read('recent-hours.json').catch(() => ({}))])
      .then(([days, hours]) => {
        cached = Object.fromEntries(
          [...Object.values(days), ...Object.values(hours)]
            .filter((day) => day.directQuotes)
            .map((day) => [new Date(day.time).toISOString(), day]),
        );
        expires = Date.now() + 300000;
        return cached;
      })
      .finally(() => (pending = null));
  return pending;
}
