const { performance } = require('node:perf_hooks');

// Decide once, before the overlay starts. Anything uncertain leaves the UI alone.
async function installOnSafeStartup({ stage, gameStatus, reserve, install, budgetMs = 1800 }) {
  const started = performance.now();
  const controller = new AbortController();
  const open = () => !controller.signal.aborted && performance.now() - started < budgetMs;
  let timer;
  const expired = new Promise((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(false);
    }, budgetMs);
  });
  const tryInstall = async () => {
    try {
      const candidate = await stage(controller.signal);
      if (!candidate || !open()) return false;
      if ((await gameStatus(controller.signal)) !== 'closed' || !open()) return false;
      // The final launch is synchronous on purpose: no late restart after the UI starts.
      if (!reserve(candidate) || !open()) return false;
      return install(candidate) === true;
    } catch {
      return false;
    }
  };
  try {
    return await Promise.race([tryInstall(), expired]);
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

module.exports = { installOnSafeStartup };
