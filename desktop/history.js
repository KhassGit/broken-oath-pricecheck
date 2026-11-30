let cached,
  expires = 0,
  pending;
export function loadHistory() {
  if (cached && Date.now() < expires) return Promise.resolve(cached);
  if (!pending)
    pending = fetch(
      'https://raw.githubusercontent.com/KhassGit/broken-oath-pricecheck/market-history/history.json',
      { cache: 'no-cache', signal: AbortSignal.timeout(20000) },
    )
      .then(async (response) => {
        if (!response.ok) throw Error(response.status);
        const days = await response.json();
        cached = Object.fromEntries(Object.entries(days).filter(([, day]) => day.directQuotes));
        expires = Date.now() + 300000;
        return cached;
      })
      .finally(() => (pending = null));
  return pending;
}
