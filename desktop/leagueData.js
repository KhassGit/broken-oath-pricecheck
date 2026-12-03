export const selectedLeague = window.oath.leagueState().current;
const pending = new Map();
export function leagueFile(url, ttl) {
  const now = Date.now();
  for (const [key, entry] of pending) if (entry.until <= now) pending.delete(key);
  const cached = pending.get(url);
  if (cached && cached.until > now) return cached.request;
  const request = fetch(url, { signal: AbortSignal.timeout(20000) })
    .then((response) => {
      if (!response.ok) throw Error(String(response.status));
      return response.json();
    })
    .catch((error) => {
      pending.delete(url);
      throw error;
    });
  pending.set(url, { request, until: now + ttl });
  return request;
}
export const leagueMeta = () =>
  selectedLeague.private
    ? Promise.resolve(null)
    : leagueFile('https://api.playbrokenoath.com/v1/meta/' + selectedLeague.id + '.json', 3600000);
export function leagueIndex(league = selectedLeague) {
  if (league.private) return Promise.resolve(null);
  const file =
    league.id === 'bt1-sc-trade'
      ? 'ladder.json'
      : 'ladders/' + encodeURIComponent(league.id) + '/ladder.json';
  return leagueFile(
    'https://raw.githubusercontent.com/KhassGit/oath.tools/market-history/' +
      file +
      '?window=' +
      Math.floor(Date.now() / 300000),
    300000,
  );
}
