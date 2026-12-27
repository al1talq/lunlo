import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { get as httpGet } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { createLunloServer } from '../src/server.js';

const initialTime = new Date(2025, 0, 15, 12);
const workspaceInput = {
  name: 'Chemistry',
  task: 'Review chapter six',
  links: [
    { label: 'Textbook', url: 'https://example.com/chemistry/chapter-6' },
    { label: 'Exercises', url: 'https://example.org/chemistry/exercises' },
  ],
};

async function createFixture(t) {
  const dataDir = await mkdtemp(join(tmpdir(), 'lunlo-mvp-'));
  let currentTime = initialTime;
  let server;

  async function start() {
    server = await createLunloServer({ dataDir, now: () => new Date(currentTime) });
    const listening = once(server, 'listening');
    server.listen(0, '127.0.0.1');
    await listening;
  }

  async function stop() {
    if (server?.listening) await promisify(server.close).call(server);
  }

  t.after(async () => {
    try {
      await stop();
    } finally {
      await rm(dataDir, { recursive: true, force: true, maxRetries: 3 });
    }
  });

  async function request(path, { body, code, origin, status } = {}) {
    const method = body === undefined ? 'GET' : 'POST';
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (code !== undefined) headers['X-Lunlo-Code'] = code;
    if (origin !== undefined) headers.Origin = origin;

    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    });
    const message = `${method} ${path} returned ${response.status}`;
    if (status === undefined) {
      assert.ok(response.ok, message);
      return response.json();
    }

    assert.equal(response.status, status, message);
    const error = await response.json();
    assert.equal(typeof error.error, 'string', `${method} ${path} error message`);
    assert.ok(error.error.length > 0, `${method} ${path} error message is empty`);
  }

  await start();
  return {
    request,
    async pairingStatusWithHost(host) {
      const request = httpGet({
        hostname: '127.0.0.1',
        port: server.address().port,
        path: '/api/pairing',
        headers: { Host: host },
        signal: AbortSignal.timeout(5_000),
      });
      const [response] = await once(request, 'response');
      response.resume();
      await once(response, 'end');
      return response.statusCode;
    },
    setTime(time) { currentTime = time; },
    async restart() {
      await stop();
      await start();
    },
  };
}

test('desktop creates and edits a workspace while preserving its note', async (t) => {
  const { request } = await createFixture(t);
  const created = await request('/api/workspaces', { body: workspaceInput });
  assert.equal(created.workspaces.length, 1);
  const [workspace] = created.workspaces;
  assert.equal(typeof workspace.id, 'string');
  assert.ok(workspace.id.length > 0);
  assert.deepEqual(workspace, { id: workspace.id, ...workspaceInput, note: '' });

  const note = 'Resume at exercise four';
  const saved = await request('/api/note', { body: { workspaceId: workspace.id, note } });
  assert.equal(saved.workspaces[0].note, note);

  const edited = {
    id: workspace.id,
    name: 'General Chemistry',
    task: 'Solve practice problems',
    links: [workspaceInput.links[1], workspaceInput.links[0]],
  };
  const updated = await request('/api/workspaces', { body: edited });
  assert.deepEqual(updated.workspaces, [{ ...edited, note }]);

  const { code } = await request('/api/pairing');
  const cleared = await request('/api/note', {
    code,
    body: { workspaceId: workspace.id, note: '' },
  });
  assert.deepEqual(cleared.workspaces, [{ ...edited, note: '' }]);
});

test('pairing selects the phone role on loopback and protects role-specific actions', async (t) => {
  const { request, pairingStatusWithHost } = await createFixture(t);
  const pairing = await request('/api/pairing');
  assert.match(pairing.code, /^[0-9A-F]{16}$/);
  assert.deepEqual(pairing.urls, []);

  const desktop = await request('/api/state');
  assert.deepEqual(desktop, {
    role: 'desktop',
    serverNow: initialTime.toISOString(),
    workspaces: [],
    preparation: null,
    focus: null,
  });
  const phone = await request('/api/state', { code: pairing.code.toLowerCase() });
  assert.deepEqual(phone, { ...desktop, role: 'phone' });

  await request('/api/state', { code: `${pairing.code}-invalid`, status: 401 });
  await request('/api/pairing', { code: pairing.code, status: 403 });
  await request('/api/pairing', { origin: 'https://example.com', status: 403 });
  assert.equal(await pairingStatusWithHost('lunlo.invalid'), 403);
  await request('/api/workspaces', { code: pairing.code, body: workspaceInput, status: 403 });

  const { workspaces: [workspace] } = await request('/api/workspaces', { body: workspaceInput });
  await request('/api/prepare', { body: { workspaceId: workspace.id }, status: 403 });
  const state = await request('/api/state');
  assert.deepEqual(state.workspaces, [workspace]);
  assert.equal(state.preparation, null);
});

test('queue retries preserve the workspace snapshot and Ready transitions it once', async (t) => {
  const { request, setTime, restart } = await createFixture(t);
  const { code } = await request('/api/pairing');
  const { workspaces: [workspace] } = await request('/api/workspaces', { body: workspaceInput });
  const body = { workspaceId: workspace.id };
  const { preparation } = await request('/api/prepare', { code, body });
  assert.ok(preparation.id);
  assert.equal(preparation.workspaceId, workspace.id);
  assert.deepEqual(preparation.workspace, workspace);
  assert.equal(preparation.status, 'queued');
  assert.equal(preparation.queuedAt, initialTime.toISOString());
  assert.equal(preparation.readyAt, null);

  const readyTime = new Date(2025, 0, 15, 12, 10);
  setTime(readyTime);
  const edit = {
    ...workspaceInput,
    id: workspace.id,
    task: 'Review chapter seven',
    links: [{ label: 'Chapter seven', url: 'https://example.com/chemistry/chapter-7' }],
  };
  await request('/api/workspaces', { body: edit });
  const retry = await request('/api/prepare', { code, body });
  assert.deepEqual(retry.preparation, preparation);
  assert.deepEqual(retry.workspaces, [{ ...edit, note: '' }]);

  const ready = { preparationId: preparation.id };
  await request('/api/ready', { code, body: ready, status: 403 });
  const markedReady = await request('/api/ready', { body: ready });
  const expected = { ...preparation, status: 'ready', readyAt: readyTime.toISOString() };
  assert.deepEqual(markedReady.preparation, expected);
  assert.equal(markedReady.focus, null);

  setTime(new Date(2025, 0, 15, 12, 11));
  await request('/api/ready', { body: ready, status: 409 });
  await restart();
  const restored = await request('/api/state');
  assert.deepEqual(restored.preparation, expected);
  assert.deepEqual(restored.workspaces, [{ ...edit, note: '' }]);
});

test('focus keeps its fixed end over restart and supports early end and expiry', async (t) => {
  const { request, setTime, restart } = await createFixture(t);
  const { code } = await request('/api/pairing');
  const { workspaces: [workspace] } = await request('/api/workspaces', { body: workspaceInput });
  const body = { workspaceId: workspace.id, minutes: 25 };
  const { focus, preparation } = await request('/api/focus/start', { code, body });
  const endsAt = new Date(initialTime.getTime() + 25 * 60_000).toISOString();
  assert.ok(focus.id);
  assert.deepEqual(focus, {
    id: focus.id,
    workspaceId: workspace.id,
    task: workspace.task,
    status: 'active',
    startedAt: initialTime.toISOString(),
    endsAt,
    endedAt: null,
  });
  assert.equal(preparation, null);

  const earlyEnd = new Date(initialTime.getTime() + 5 * 60_000);
  setTime(earlyEnd);
  await request('/api/focus/start', { code, body, status: 409 });
  await restart();

  const restored = await request('/api/state');
  assert.equal(restored.serverNow, earlyEnd.toISOString());
  assert.deepEqual(restored.workspaces, [workspace]);
  assert.deepEqual(restored.focus, focus);

  const { code: currentCode } = await request('/api/pairing');
  const end = { sessionId: focus.id };
  const ended = await request('/api/focus/end', { code: currentCode, body: end });
  assert.deepEqual(ended.focus, { ...focus, status: 'ended', endedAt: earlyEnd.toISOString() });
  await request('/api/focus/end', { code: currentCode, body: end, status: 409 });

  const next = await request('/api/focus/start', {
    code: currentCode,
    body: { workspaceId: workspace.id, minutes: 1 },
  });
  assert.notEqual(next.focus.id, focus.id);
  const nextEnd = new Date(earlyEnd.getTime() + 60_000);
  assert.equal(next.focus.endsAt, nextEnd.toISOString());
  setTime(nextEnd);
  const expired = await request('/api/state');
  assert.equal(expired.focus.id, next.focus.id);
  assert.equal(expired.focus.status, 'expired');
  assert.equal(expired.focus.endsAt, next.focus.endsAt);
});
