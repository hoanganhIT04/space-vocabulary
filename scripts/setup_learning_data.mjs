import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { lstat, mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import yauzl from 'yauzl';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MANIFEST = 'data/releases/data-v1.0.0.json';
const mb = bytes => (bytes / 1e6).toFixed(1);
const json = async file => {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
};

async function atomicJson(file, value) {
  await writeFile(`${file}.tmp`, `${JSON.stringify(value)}\n`);
  await rename(`${file}.tmp`, file);
}

async function fileSize(file) {
  try { const info = await stat(file); return info.isFile() ? info.size : -1; }
  catch (error) { if (error.code === 'ENOENT') return -1; throw error; }
}

export async function checksum(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function validateManifest(manifest) {
  if (manifest?.version !== 1 || !Array.isArray(manifest.packs) || !manifest.packs.length) {
    throw new Error('Invalid learning-data release manifest.');
  }
  const names = new Set();
  for (const pack of manifest.packs) {
    if (!/^learning-data-\d{3}\.zip$/.test(pack.file) || names.has(pack.file)
      || !Number.isSafeInteger(pack.bytes) || pack.bytes <= 0
      || !Number.isSafeInteger(pack.files) || pack.files <= 0
      || !/^[a-f0-9]{64}$/.test(pack.sha256) || new URL(pack.url).protocol !== 'https:') {
      throw new Error('Invalid learning-data package metadata.');
    }
    names.add(pack.file);
  }
}

export async function downloadPack(pack, directory, {
  log = console.log, fetchImpl = fetch, retryDelayMs = 2000, idleTimeoutMs = 60000,
} = {}) {
  const target = path.join(directory, pack.file);
  const partial = `${target}.part`;
  if (await fileSize(target) === pack.bytes && await checksum(target) === pack.sha256) {
    log(`[data] Verified cached ${pack.file}.`);
    return target;
  }
  await mkdir(directory, { recursive: true });
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    let timer;
    const heartbeat = () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(new Error('Download timed out without receiving data.')), idleTimeoutMs);
      timer.unref();
    };
    try {
      let offset = await fileSize(partial);
      if (offset > pack.bytes) { await rm(partial); offset = 0; }
      offset = Math.max(offset, 0);
      if (offset < pack.bytes) {
        log(`[data] ${offset ? 'Resuming' : 'Downloading'} ${pack.file}: ${mb(offset)}/${mb(pack.bytes)} MB (attempt ${attempt}/3).`);
        heartbeat();
        const response = await fetchImpl(pack.url, {
          headers: { ...(offset ? { Range: `bytes=${offset}-` } : {}), 'Accept-Encoding': 'identity' },
          signal: controller.signal,
        });
        if (![200, 206].includes(response.status) || !response.body) {
          await response.body?.cancel();
          throw new Error(`HTTP ${response.status} downloading ${pack.file}.`);
        }
        if (response.status === 206 && response.headers.get('content-range') !== `bytes ${offset}-${pack.bytes - 1}/${pack.bytes}`) {
          await response.body.cancel();
          throw new Error(`Invalid resume response for ${pack.file}.`);
        }
        if (response.status === 200) offset = 0; // Server may ignore Range; restart safely.
        let received = offset;
        let lastLog = Date.now();
        const progress = new Transform({
          transform(chunk, encoding, callback) {
            heartbeat();
            received += chunk.length;
            if (received > pack.bytes) return callback(new Error(`Unexpected download size for ${pack.file}.`));
            if (Date.now() - lastLog >= 10000) {
              log(`[data] ${pack.file}: ${mb(received)}/${mb(pack.bytes)} MB (${Math.floor(received / pack.bytes * 100)}%).`);
              lastLog = Date.now();
            }
            callback(null, chunk);
          },
        });
        await pipeline(Readable.fromWeb(response.body), progress, createWriteStream(partial, { flags: offset ? 'a' : 'w' }));
      }
      clearTimeout(timer);
      if (await fileSize(partial) !== pack.bytes || await checksum(partial) !== pack.sha256) {
        await rm(partial, { force: true });
        throw new Error(`Size or SHA256 mismatch for ${pack.file}; rejected the download.`);
      }
      await rename(partial, target);
      log(`[data] SHA256 verified: ${pack.file}.`);
      return target;
    } catch (error) {
      controller.abort();
      if (attempt === 3 || ['ENOSPC', 'EACCES', 'EPERM'].includes(error.code)) throw error;
      log(`[data] ${error.message} Retrying; completed downloads are preserved.`);
      await delay(retryDelayMs * attempt);
    } finally { clearTimeout(timer); }
  }
}

function safeRelative(name) {
  const relative = name.replace(/\/$/, '');
  if (!/^public\/(content|media)\//.test(relative) || /[\\:\0]/.test(relative)
    || relative.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error(`Unsafe package path: ${name}`);
  }
  return relative;
}

async function ensureDirectory(root, relative, checked) {
  let current = root;
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    if (checked.has(current)) continue;
    await mkdir(current, { recursive: true });
    const info = await lstat(current);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error(`Unsafe installation directory: ${current}`);
    checked.add(current);
  }
}

export async function installPack(archive, root, expectedFiles, log = console.log) {
  const zip = await yauzl.openPromise(archive, { autoClose: false, strictFileNames: true, validateEntrySizes: true });
  try {
    const entries = [];
    const names = new Set();
    // Validate every path before writing any content.
    for await (const entry of zip.eachEntry()) {
      const relative = safeRelative(entry.fileName);
      const kind = (entry.externalFileAttributes >>> 16) & 0xf000;
      if (kind === 0xa000 || entry.isEncrypted() || names.has(relative)) throw new Error(`Unsupported package entry: ${relative}`);
      names.add(relative);
      if (!entry.fileName.endsWith('/')) entries.push({ entry, relative });
    }
    if (entries.length !== expectedFiles) throw new Error('Package file count does not match the pinned manifest.');
    const checked = new Set();
    const inventory = [];
    let lastLog = Date.now();
    for (const { entry, relative } of entries) {
      await ensureDirectory(root, path.posix.dirname(relative), checked);
      const target = path.join(root, ...relative.split('/'));
      // Write a new temporary file so an existing symlink cannot redirect extraction.
      const temporary = `${target}.learning-data-${process.pid}.tmp`;
      try {
        const input = await zip.openReadStreamPromise(entry);
        await pipeline(input, createWriteStream(temporary, { flags: 'wx' }));
        await rename(temporary, target);
      } finally { await rm(temporary, { force: true }); }
      inventory.push([relative, entry.uncompressedSize]);
      if (Date.now() - lastLog >= 10000) {
        log(`[data] Extracting ${path.basename(archive)}: ${inventory.length}/${entries.length} files.`);
        lastLog = Date.now();
      }
    }
    return inventory;
  } finally { zip.close(); }
}

async function installed(root, record, pack) {
  if (record?.sha256 !== pack.sha256 || record?.files?.length !== pack.files) return false;
  // Check every installed file, including media; a deleted directory triggers repair.
  for (let index = 0; index < record.files.length; index += 64) {
    const checks = await Promise.all(record.files.slice(index, index + 64).map(async ([name, bytes]) => {
      safeRelative(name);
      return await fileSize(path.join(root, ...name.split('/'))) === bytes;
    }));
    if (checks.includes(false)) return false;
  }
  return true;
}

async function acquireLock(file) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const handle = await open(file, 'wx');
      await handle.writeFile(JSON.stringify({ pid: process.pid }));
      await handle.close();
      return () => rm(file, { force: true });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const lock = await json(file);
      if (Number.isInteger(lock?.pid) && lock.pid > 0) {
        try { process.kill(lock.pid, 0); }
        catch (probe) {
          if (probe.code === 'ESRCH') { await rm(file, { force: true }); continue; }
          throw probe;
        }
      }
      throw new Error('Another data setup is running. Wait for it to finish, then retry.');
    }
  }
  throw new Error('Could not acquire the data setup lock.');
}

export async function setupLearningData({ root = ROOT, manifestPath = MANIFEST, repair = false, log = console.log, ...downloadOptions } = {}) {
  const manifest = await json(path.resolve(root, manifestPath));
  validateManifest(manifest);
  const fingerprint = createHash('sha256').update(JSON.stringify(manifest)).digest('hex');
  const cache = path.join(root, 'data/cache');
  await mkdir(cache, { recursive: true });
  const unlock = await acquireLock(path.join(cache, 'learning-data-setup.lock'));
  try {
    const stateFile = path.join(cache, 'installed-learning-data.json');
    const previous = await json(stateFile);
    const state = previous?.version === 1 && previous.fingerprint === fingerprint ? previous : { version: 1, fingerprint, packs: {} };
    log(`[data] Checking ${manifest.packs.length} learning-data packs (${mb(manifest.packs.reduce((sum, pack) => sum + pack.bytes, 0))} MB compressed).`);
    let changed = false;
    for (const pack of manifest.packs) {
      if (!repair && await installed(root, state.packs[pack.file], pack)) continue;
      const archive = await downloadPack(pack, path.join(root, 'data/packages'), { ...downloadOptions, log });
      log(`[data] Installing ${pack.file} (${pack.files} files)...`);
      const files = await installPack(archive, root, pack.files, log);
      state.packs[pack.file] = { sha256: pack.sha256, files };
      await atomicJson(stateFile, state);
      changed = true;
      log(`[data] Installed ${pack.file}.`);
    }
    log(`[data] All ${manifest.packs.length} packs ready${changed ? '' : ' (already installed; no download needed)'}.`);
  } finally { await unlock(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.slice(2).some(argument => argument !== '--repair')) throw new Error('Usage: npm run data:setup [-- --repair]');
    if (process.env.LINGO_SKIP_DATA === '1') console.log('[data] Setup explicitly skipped (LINGO_SKIP_DATA=1). Run npm run data:setup before playing.');
    else await setupLearningData({ repair: process.argv.includes('--repair') });
  } catch (error) {
    console.error(`[data] Setup failed: ${error.message}\n[data] Run npm run data:setup to retry. Cached downloads and installed packs are kept.`);
    process.exitCode = 1;
  }
}
