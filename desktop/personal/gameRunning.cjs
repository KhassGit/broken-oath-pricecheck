const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const run = promisify(execFile);

async function probeBrokenOath(signal, execute = run) {
  if (process.platform !== 'win32' || !process.env.SystemRoot) return 'unknown';
  const powerShell = path.join(
    process.env.SystemRoot,
    'System32/WindowsPowerShell/v1.0/powershell.exe',
  );
  // Also recognize the launcher, and read no command line, paths or window contents.
  const script =
    "$ErrorActionPreference='Stop'; if (Get-Process | Where-Object ProcessName -in @('BrokenOath','BrokenOath-Win64-Shipping') | Select-Object -First 1) { 'game-running' } else { 'game-closed' }";
  try {
    const { stdout } = await execute(
      powerShell,
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { windowsHide: true, timeout: 950, signal, encoding: 'utf8', maxBuffer: 8 * 1024 },
    );
    if (stdout.trim() === 'game-closed') return 'closed';
    if (stdout.trim() === 'game-running') return 'running';
  } catch {
    // Failure, timeout and unknown output deliberately never mean "closed".
  }
  return 'unknown';
}

module.exports = { probeBrokenOath };
