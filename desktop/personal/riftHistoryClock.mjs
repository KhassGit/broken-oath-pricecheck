const validInstant = (at) => Number.isSafeInteger(at) && at > 0 && at <= 8640000000000000;
const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };

export function createRiftHistoryClock(locale, adminAnalytics) {
  // Wall fields are stored in a UTC-shaped number, not as a verified instant.
  const source = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC', hourCycle: 'h23' });
  const moscow = adminAnalytics
    ? new Intl.DateTimeFormat(locale, { ...options, timeZone: 'Europe/Moscow', hourCycle: 'h23' })
    : null;
  const verified = (row) => adminAnalytics && validInstant(row?.reportAt);
  const value = (row) => (verified(row) ? row.reportAt : row?.at);
  return {
    verified,
    value,
    format(row) {
      const at = value(row);
      if (!validInstant(at) || !Number.isFinite(new Date(at).getTime())) return '–';
      if (verified(row)) return moscow.format(at);
      const wall = source.format(at);
      if (!adminAnalytics) return wall;
      const hint = locale === 'ru' ? 'часовой пояс не подтверждён' : 'source time zone unverified';
      return wall + ' · ' + hint;
    },
  };
}

export function updateRiftHistoryStamp(row, event) {
  if (
    event.at > row.at ||
    (event.at === row.at && !validInstant(row.reportAt) && validInstant(event.reportAt))
  ) {
    row.at = event.at;
    row.reportAt = event.reportAt;
  }
}
