'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createStore } = require('../apps/desktop/native/store.cjs');

async function fixture(t) {
  const dir = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'lunlo-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const launches = [];
  const store = (choose = async () => null, launch = async (...args) => launches.push(args)) =>
    createStore({ dir, choose, launch });
  return { dir, store, launches };
}

test('independent UI state survives restart and concurrent writes in call order', async t => {
  const { store, dir } = await fixture(t);
  const db = store();
  assert.equal(await db.load(), null);
  const state = { notes: ['biology', false, null, 23], nested: {} };
  assert.deepEqual(await Promise.all([db.save(0), db.save('old'), db.save(state)]), [true, true, true]);
  for (const invalid of [undefined, 1n, NaN, { x: undefined }, new Date(), new Map(), 'x'.repeat(8388609)]) {
    await assert.rejects(db.save(invalid));
  }
  assert.deepEqual(await store().load(), state);
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
  await fs.writeFile(path.join(dir, 'state.json'), '{');
  await assert.rejects(db.load(), /Could not read/);
});

test('no side effects without a durable claim or a valid registry entry', async t => {
  const { store, dir, launches } = await fixture(t);
  const db = store();
  const { id } = await db.register('https://example.org');
  const ledger = path.join(dir, 'operations');
  await fs.writeFile(ledger, 'unavailable');
  assert.equal((await db.open(id, randomUUID())).status, 'failed');
  await fs.unlink(ledger);
  await fs.writeFile(path.join(dir, 'resources', id + '.json'),
    JSON.stringify({ kind: 'url', target: 'file:///example' }));
  assert.equal((await db.open(id, randomUUID())).status, 'failed');
  assert.deepEqual(launches, []);
});

test('registry is separate from UI data and rejects unsafe links and invalid IDs', async t => {
  const { store, launches } = await fixture(t);
  const db = store();
  for (const value of [null, {}, ['https://example.org'], 'http://a', 'file:///a', 'javascript:x',
    'https://user:pw@example.org', 'https://@example.org', 'https:///x', 'https://a\\b', 'https://a\nb']) {
    await assert.rejects(db.register(value), /HTTPS/);
  }
  const id = randomUUID();
  await db.save({ [id]: { kind: 'url', target: 'https://example.org/' } });
  assert.equal((await db.open(id, randomUUID())).status, 'failed');
  const link = await db.register('HTTPS://Example.org/course?q=private');
  assert.deepEqual(link, { id: link.id, kind: 'url', label: 'example.org' });
  for (const bad of ['../state', [link.id], '', null, {}, '__proto__']) {
    await assert.rejects(db.forget(bad));
    assert.equal((await db.open(link.id, bad)).status, 'failed');
    assert.equal((await db.open(bad, randomUUID())).status, 'failed');
  }
  assert.deepEqual(launches, []);
  assert.equal((await store().open(link.id, randomUUID())).status, 'opened');
  assert.deepEqual(launches, [['url', 'https://example.org/course?q=private']]);
  assert.equal(await db.forget(link.id), true);
  assert.equal(await db.forget(link.id), true);
  assert.equal((await db.open(link.id, randomUUID())).status, 'failed');
  assert.equal(launches.length, 1);
});

test('picker permits only supported regular files and matching app type', async t => {
  const { store, dir, launches } = await fixture(t);
  assert.equal(await store().pick('file'), null);
  await assert.rejects(store().pick('url'));
  for (const name of ['app.exe', 'file.lnk', 'cmd.bat', 'note.pdf.ps1', 'site.url', 'course.PDF']) {
    const target = path.join(dir, name);
    await fs.writeFile(target, 'fixture');
    const db = store(async () => target);
    const kind = name === 'app.exe' ? 'app' : 'file';
    await assert.rejects(db.pick(kind === 'app' ? 'file' : 'app'));
    if (!['app.exe', 'course.PDF'].includes(name)) {
      await assert.rejects(db.pick('file'));
      continue;
    }
    const item = await db.pick(kind);
    assert.deepEqual(item, { id: item.id, label: name, kind });
    assert.equal((await store().open(item.id, randomUUID())).status, 'opened');
    assert.deepEqual(launches.at(-1), [kind, target]);
    if (kind === 'app') await fs.appendFile(target, 'changed');
    else await fs.unlink(target);
    assert.equal((await db.open(item.id, randomUUID())).status, 'failed');
  }
  const folder = path.join(dir, 'folder.pdf');
  await fs.mkdir(folder);
  for (const target of [folder, 'relative.txt', '\\\\server\\share\\a.pdf', dir + ':stream.pdf']) {
    await assert.rejects(store(async () => target).pick('file'));
  }
  assert.equal(launches.length, 2);
});

test('one exclusive claim across stores, replay after restart, deliberate retry', async t => {
  const { store, launches } = await fixture(t);
  const { id } = await store().register('https://example.org');
  const op = randomUUID();
  const results = await Promise.all(Array.from({ length: 12 }, () => store().open(id, op)));
  assert.equal(results.filter(r => r.status === 'opened').length, 1);
  assert.ok(results.every(r => ['opened', 'unknown', 'skipped'].includes(r.status)));
  assert.equal((await store().open(id, op.toUpperCase())).status, 'skipped');
  assert.equal(launches.length, 1);
  assert.equal((await store().open(id, randomUUID())).status, 'opened');
  assert.equal(launches.length, 2);
});

test('process exit inside launch leaves an unknown claim on restart', async t => {
  const { dir, store, launches } = await fixture(t);
  const { id } = await store().register('https://example.org');
  const op = randomUUID();
  const child = spawnSync(process.execPath, ['-e', [
    'const {createStore} = require(process.argv[1]);',
    'createStore({dir:process.argv[2], choose() {}, launch(){process.exit(42)}})',
    '.open(process.argv[3],process.argv[4]);'
  ].join(''), require.resolve('../apps/desktop/native/store.cjs'), dir, id, op], { timeout: 5000 });
  assert.equal(child.status, 42, String(child.stderr));
  assert.equal((await store().open(id, op)).status, 'unknown');
  assert.deepEqual(launches, []);
});

test('launch errors stay private and failed operations are not repeated', async t => {
  const { store, launches } = await fixture(t);
  const db = store(undefined, async () => { throw Error('private path'); });
  const { id } = await db.register('https://example.org');
  const op = randomUUID();
  const result = await db.open(id, op);
  assert.equal(result.status, 'failed');
  assert.doesNotMatch(result.message, /private/);
  assert.equal((await store().open(id, op)).status, 'skipped');
  assert.deepEqual(launches, []);
});

test('picker rejects redirected parent directories and accepts Windows case variants', async t => {
  const { store, dir } = await fixture(t);
  const real = path.join(dir, 'Materials');
  const alias = path.join(dir, 'Other');
  await fs.mkdir(real);
  await fs.writeFile(path.join(real, 'Notes.pdf'), 'fixture');
  await fs.symlink(real, alias, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(store(async () => path.join(alias, 'Notes.pdf')).pick('file'));
  if (process.platform === 'win32') {
    const item = await store(async () => path.join(dir, 'materials', 'Notes.pdf')).pick('file');
    assert.equal(item.kind, 'file');
  }
});
