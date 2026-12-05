// Bound startup checks; an offline or stalled update must never prevent access to the app.
async function updateBeforeOpen({
  check,
  shouldAttempt,
  download,
  restart,
  progress = () => {},
  signal,
  checkMs = 6000,
  idleMs = 35000,
  maxMs = 10 * 60000,
}) {
  const wait = (ms, action) => {
    let timer;
    return {
      promise: new Promise((resolve) => {
        timer = setTimeout(() => {
          action?.();
          resolve(false);
        }, ms);
      }),
      dispose: () => clearTimeout(timer),
    };
  };
  const lookup = wait(checkMs);
  let idle, hard, stop;
  let abort;
  const aborted = new Promise((resolve) => {
    abort = () => {
      resolve(false);
      stop?.();
    };
  });
  signal?.addEventListener('abort', abort, { once: true });
  try {
    if (signal?.aborted) return false;
    const update = await Promise.race([Promise.resolve().then(check), lookup.promise, aborted]);
    if (!update?.isUpdateAvailable || !shouldAttempt(update.updateInfo)) return false;
    lookup.dispose();
    const version = update.updateInfo.version;
    let active = true;
    const timeout = new Promise((resolve) => {
      stop = () => {
        active = false;
        resolve(false);
        try {
          update.cancellationToken?.cancel();
        } catch {
          /* Continue opening. */
        }
      };
    });
    let last = -1;
    const touch = () => {
      clearTimeout(idle);
      idle = setTimeout(stop, idleMs);
    };
    touch();
    hard = setTimeout(stop, maxMs);
    progress({ version });
    const ready = await Promise.race([
      Promise.resolve()
        .then(() =>
          download(update, ({ percent }) => {
            if (!active || !Number.isFinite(percent) || percent <= last) return;
            last = percent;
            touch();
            progress({ version, percent });
          }),
        )
        .then(() => true),
      timeout,
    ]);
    active = false;
    if (!ready || signal?.aborted) return false;
    progress({ version, installing: true });
    return restart(update.updateInfo) === true;
  } catch {
    return false;
  } finally {
    lookup.dispose();
    clearTimeout(idle);
    clearTimeout(hard);
    signal?.removeEventListener('abort', abort);
  }
}

module.exports = { updateBeforeOpen };
