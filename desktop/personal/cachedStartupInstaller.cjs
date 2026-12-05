const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const assetName = 'oath.tools-Setup.exe';
const normalVersion = /^\d+\.\d+\.\d+$/;
const encodedSha512 = /^[a-z\d+/]{86}==$/i;
const run = promisify(execFile);

async function prepareCachedInstaller(updater, version, signal) {
  // Electron Updater owns the cache layout. Only its exact Windows asset is eligible.
  const helper = await updater.getOrCreateDownloadHelper();
  const pending = helper.cacheDirForPendingUpdate;
  const installer = path.join(pending, assetName);
  const marker = helper.getUpdateInfoFile();
  signal.throwIfAborted();
  const [pendingStat, markerStat, fileStat] = await Promise.all(
    [pending, marker, installer].map((file) => fs.lstat(file).catch(() => null)),
  );
  if (
    !pendingStat?.isDirectory() ||
    !markerStat?.isFile() ||
    markerStat.size > 4096 ||
    !fileStat?.isFile() ||
    !fileStat.size
  )
    return null;
  const local = JSON.parse(await fs.readFile(marker, { encoding: 'utf8', signal }));
  if (local.fileName !== assetName || !encodedSha512.test(local.sha512)) return null;
  signal.throwIfAborted();

  // Local metadata may be edited. The version and checksum must come from the normal GitHub feed.
  const result = await updater.checkForUpdates();
  signal.throwIfAborted();
  const info = result?.updateInfo;
  const files = info?.files;
  if (
    !result?.isUpdateAvailable ||
    !normalVersion.test(info?.version) ||
    info.version === version ||
    !Array.isArray(files) ||
    files.length !== 1 ||
    info.packages
  )
    return null;
  const [asset] = files;
  if (
    asset.url !== assetName ||
    asset.sha512 !== local.sha512 ||
    asset.size !== fileStat.size ||
    info.path !== assetName ||
    info.sha512 !== asset.sha512
  )
    return null;
  const fileInfo = { info: asset };
  // This method hashes the cached bytes against the trusted asset and never downloads a new one.
  if ((await helper.getValidCachedUpdateFile(fileInfo, updater.logger)) !== installer) return null;
  signal.throwIfAborted();
  if ((await updater.verifySignature(installer)) !== null) return null;
  signal.throwIfAborted();
  await helper.setDownloadedFile(installer, null, info, fileInfo, assetName, false);
  return info;
}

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

module.exports = { prepareCachedInstaller, probeBrokenOath, normalVersion };
