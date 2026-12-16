import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { downloadPack, installPack, setupLearningData } from '../scripts/setup_learning_data.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const quiet = () => {};

// A tiny stored ZIP fixture keeps these tests offline and independent of Python.
function zipFile(name, content) {
  const filename = Buffer.from(name);
  const body = Buffer.from(content);
  let crc = 0xffffffff;
  for (const byte of body) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  crc = (crc ^ 0xffffffff) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(body.length, 18);
  local.writeUInt32LE(body.length, 22);
  local.writeUInt16LE(filename.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(body.length, 20);
  central.writeUInt32LE(body.length, 24);
  central.writeUInt16LE(filename.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + filename.length, 12);
  end.writeUInt32LE(local.length + filename.length + body.length, 16);
  return Buffer.concat([local, filename, body, central, filename, end]);
}

async function temporary(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lingo-data-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test('five packs resume, retry, verify, install, then work offline and repair missing content from cache', async t => {
  const root = await temporary(t);
  const paths = ['public/content/manifest.json', 'public/content/nested/words.json', 'public/media/audio/test.mp3', 'public/media/video/test.mp4', 'public/content/sources.json'];
  const archives = paths.map((name, index) => zipFile(name, `content ${index}`));
  const manifest = { version: 1, packs: archives.map((bytes, index) => ({
    file: `learning-data-00${index + 1}.zip`, bytes: bytes.length, sha256: sha256(bytes), files: 1,
    url: `https://example.com/pack-${index}`,
  })) };
  await mkdir(path.join(root, 'data/packages'), { recursive: true });
  await writeFile(path.join(root, 'manifest.json'), JSON.stringify(manifest));
  const offset = Math.floor(archives[0].length / 2);
  await writeFile(path.join(root, 'data/packages/learning-data-001.zip.part'), archives[0].subarray(0, offset));
  await writeFile(path.join(root, 'data/packages/learning-data-002.zip'), Buffer.alloc(archives[1].length));
  const requests = [];
  let retry = false;
  const server = createServer((request, response) => {
    const index = Number(request.url.split('-').at(-1));
    requests.push({ index, range: request.headers.range });
    if (index === 1 && !retry) { retry = true; response.writeHead(503); response.end(); return; }
    const bytes = archives[index];
    const start = Number(request.headers.range?.match(/^bytes=(\d+)-$/)?.[1] || 0);
    if (start) response.writeHead(206, { 'Content-Range': `bytes ${start}-${bytes.length - 1}/${bytes.length}` });
    response.end(bytes.subarray(start));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const options = { root, manifestPath: 'manifest.json', log: quiet, retryDelayMs: 1,
    fetchImpl: (url, init) => fetch(`http://127.0.0.1:${server.address().port}${new URL(url).pathname}`, init) };
  await setupLearningData(options);
  assert.equal(requests[0].range, `bytes=${offset}-`);
  assert.equal(requests.filter(request => request.index === 1).length, 2);
  for (const [index, name] of paths.entries()) assert.equal(await readFile(path.join(root, name), 'utf8'), `content ${index}`);
  const state = JSON.parse(await readFile(path.join(root, 'data/cache/installed-learning-data.json')));
  assert.equal(Object.keys(state.packs).length, 5);
  const noNetwork = async () => { throw new Error('Network should not be needed'); };
  await setupLearningData({ ...options, fetchImpl: noNetwork });
  await rm(path.join(root, paths[2]));
  await setupLearningData({ ...options, fetchImpl: noNetwork });
  assert.equal(await readFile(path.join(root, paths[2]), 'utf8'), 'content 2');
  await setupLearningData({ ...options, repair: true, fetchImpl: noNetwork });
});

test('a bad SHA256 never becomes a usable archive or installed content', async t => {
  const root = await temporary(t);
  const bytes = zipFile('public/content/test.json', 'untrusted');
  const pack = { file: 'learning-data-001.zip', bytes: bytes.length, sha256: '0'.repeat(64) };
  await assert.rejects(downloadPack(pack, root, {
    log: quiet, retryDelayMs: 1, fetchImpl: async () => new Response(bytes),
  }), /SHA256 mismatch/);
  await assert.rejects(access(path.join(root, pack.file)), { code: 'ENOENT' });
});

test('a server ignoring Range restarts cleanly instead of appending duplicate bytes', async t => {
  const root = await temporary(t);
  const bytes = zipFile('public/content/test.json', 'correct');
  const pack = { file: 'learning-data-001.zip', bytes: bytes.length, sha256: sha256(bytes) };
  await writeFile(path.join(root, `${pack.file}.part`), bytes.subarray(0, 20));
  await downloadPack(pack, root, { log: quiet, fetchImpl: async () => new Response(bytes) });
  assert.deepEqual(await readFile(path.join(root, pack.file)), bytes);
});

test('unsafe archive paths and wrong file counts cannot overwrite project code', async t => {
  const root = await temporary(t);
  const archive = path.join(root, 'unsafe.zip');
  for (const name of ['package.json', 'public/content/../../package.json', 'public/content/C:escape', 'public/media\\escape']) {
    await writeFile(archive, zipFile(name, 'bad'));
    await assert.rejects(installPack(archive, root, 1, quiet));
  }
  await assert.rejects(access(path.join(root, 'package.json')), { code: 'ENOENT' });
  await writeFile(archive, zipFile('public/content/test.json', 'valid'));
  await assert.rejects(installPack(archive, root, 2, quiet), /file count/);
  await assert.rejects(access(path.join(root, 'public')), { code: 'ENOENT' });
});
