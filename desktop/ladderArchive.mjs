export function isArchivedLeague(league, now = Date.now()) {
  return Boolean(league.archived || Date.parse(league.end) <= now);
}

// A reset public feed may publish a newer timestamp with zero heroes.
export function useArchivedLadder(league, snapshot, live, now = Date.now()) {
  return Boolean(
    isArchivedLeague(league, now) && snapshot?.heroes?.length && !live?.heroes?.length,
  );
}
