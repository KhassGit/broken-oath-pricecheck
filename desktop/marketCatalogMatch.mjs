const normalizeMatch = (value) =>
  String(value ?? '')
    .normalize('NFC')
    .trim()
    .toLowerCase();

export function exactNoOfferMatch(row, query, itemName) {
  const match = normalizeMatch(query);
  return (
    !!match &&
    row[7] === 0 &&
    row[5] == null &&
    row[6] == null &&
    (match === normalizeMatch(itemName) || match === normalizeMatch(row[1] || row[0]))
  );
}

export function offerAbsence(quoteTime, capped) {
  if (!Number.isFinite(quoteTime) || quoteTime <= 0) return 'unavailable';
  return capped ? 'sample' : 'snapshot';
}
