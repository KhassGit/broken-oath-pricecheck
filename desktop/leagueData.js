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
  leagueFile('https://api.playbrokenoath.com/v1/meta/bt1-sc-trade.json', 3600000);
export const leagueIndex = () =>
  leagueFile(
    `https://raw.githubusercontent.com/KhassGit/oath.tools/market-history/ladder.json?window=${Math.floor(Date.now() / 300000)}`,
    300000,
  );
