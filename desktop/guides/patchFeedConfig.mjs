// Optional compile-time config. Set BOTH inputs only after the static publisher is verified.
// The HTTPS origin must match exactly and the renderer CSP must independently allow it.
export const patchFeedConfig = Object.freeze({ origin: null, url: null });
