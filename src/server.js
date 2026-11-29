import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const defaultDataDir = fileURLToPath(new URL('../.lunlo/', import.meta.url));
const maxJsonBytes = 32 * 1024;
const codeHeader = 'x-lunlo-code';
const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

function lanAddresses() {
  const addresses = Object.values(networkInterfaces()).flat()
    .filter(({ internal, family }) => !internal && family === 'IPv4')
    .map(({ address }) => address);
  return [...new Set(addresses)].sort();
}

function hostWithPort(host, port) {
  return port === 80 ? host : `${host}:${port}`;
}

function checkRequestAddress(request, port, addresses) {
  const [host, extraHost] = request.headersDistinct.host ?? [];
  const [origin, extraOrigin] = request.headersDistinct.origin ?? [];
  const isDesktopHost = [...loopbackHosts].some((name) => host === hostWithPort(name, port));
  const isDesktopConnection = loopbackAddresses.has(request.socket.remoteAddress)
    && loopbackAddresses.has(request.socket.localAddress);
  const isDesktop = isDesktopHost && isDesktopConnection;
  const isLanHost = addresses.some((address) => host === hostWithPort(address, port));

  if (extraHost !== undefined || (!isDesktop && !isLanHost)) {
    throw new HttpError(403, 'Host is not allowed.');
  }
  if (extraOrigin !== undefined || (origin !== undefined && origin !== `http://${host}`)) {
    throw new HttpError(403, 'Origin is not allowed.');
  }
  return isDesktop;
}

function getRole(request, isDesktop, code) {
  const [suppliedCode, extraCode] = request.headersDistinct[codeHeader] ?? [];
  if (suppliedCode !== undefined) {
    const candidate = Buffer.from(suppliedCode.toUpperCase(), 'utf8');
    if (extraCode !== undefined || candidate.length !== code.length || !timingSafeEqual(candidate, code)) {
      throw new HttpError(401, 'Invalid pairing code.');
    }
    return 'phone';
  }
  if (isDesktop) return 'desktop';
  throw new HttpError(401, 'Pairing code required.');
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function readJson(request) {
  const type = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
  if (type !== 'application/json') {
    throw new HttpError(415, 'Content-Type must be application/json.');
  }
  if (Number(request.headers['content-length']) > maxJsonBytes) {
    throw new HttpError(413, 'JSON body is too large.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxJsonBytes) throw new HttpError(413, 'JSON body is too large.');
    chunks.push(chunk);
  }

  let body;
  try {
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new HttpError(400, 'Invalid JSON body.');
  }
  if (!isObject(body)) throw new HttpError(400, 'JSON body must be an object.');
  return body;
}

async function writeState(statePath, state) {
  const temporary = `${statePath}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      flush: true,
      mode: 0o600,
    });
    await rename(temporary, statePath);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

async function loadState(statePath) {
  let saved;
  try {
    saved = await readFile(statePath, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const initial = { workspaces: [], preparation: null, focus: null };
    await writeState(statePath, initial);
    return initial;
  }

  let state;
  try {
    state = JSON.parse(saved);
  } catch {
    throw new Error('state.json contains invalid JSON.');
  }
  if (!isObject(state) || !Array.isArray(state.workspaces)
      || (state.preparation !== null && !isObject(state.preparation))
      || (state.focus !== null && !isObject(state.focus))) {
    throw new Error('state.json has an invalid state format.');
  }
  return { workspaces: state.workspaces, preparation: state.preparation, focus: state.focus };
}

function expireState(state, time) {
  let changed = false;
  if (state.preparation?.status === 'queued' && time >= Date.parse(state.preparation.expiresAt)) {
    state.preparation.status = 'expired';
    changed = true;
  }
  if (state.focus?.status === 'active' && time >= Date.parse(state.focus.endsAt)) {
    state.focus.status = 'expired';
    state.focus.endedAt = state.focus.endsAt;
    changed = true;
  }
  return changed;
}

function requiredText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `${field} must be a nonempty string.`);
  }
  return value.trim();
}

function linksFrom(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 5) {
    throw new HttpError(400, 'Supply one to five HTTPS links.');
  }
  return value.map((link) => {
    if (!isObject(link)) throw new HttpError(400, 'Each link must contain a label and URL.');
    const label = requiredText(link.label, 'Link label');
    const url = requiredText(link.url, 'Link URL');
    const authority = /^https:\/\/([^/?#]+)/i.exec(url)?.[1];
    const parsed = URL.parse(url);
    if (!authority || authority.includes('@') || /[\x00-\x1f\x7f\\]/.test(url)
        || parsed?.protocol !== 'https:' || parsed.username || parsed.password) {
      throw new HttpError(400, 'Each link must be an HTTPS URL without credentials.');
    }
    return { label, url };
  });
}

function findWorkspace(state, value, field = 'workspaceId') {
  const id = requiredText(value, field);
  const workspace = state.workspaces.find((entry) => entry.id === id);
  if (!workspace) throw new HttpError(404, 'Workspace not found.');
  return workspace;
}

function saveWorkspace(state, body) {
  const fields = {
    name: requiredText(body.name, 'Name'),
    task: requiredText(body.task, 'Task'),
    links: linksFrom(body.links),
  };
  if (body.id === undefined) {
    state.workspaces.push({ id: randomUUID(), ...fields, note: '' });
  } else {
    Object.assign(findWorkspace(state, body.id, 'id'), fields);
  }
  return true;
}

function prepare(state, body, time) {
  const workspace = findWorkspace(state, body.workspaceId);
  if (state.preparation?.status === 'queued' && state.preparation.workspaceId === workspace.id) {
    return false;
  }
  const midnight = new Date(time);
  midnight.setHours(24, 0, 0, 0);
  state.preparation = {
    id: randomUUID(),
    workspaceId: workspace.id,
    workspace: structuredClone(workspace),
    status: 'queued',
    queuedAt: time.toISOString(),
    expiresAt: midnight.toISOString(),
    readyAt: null,
  };
  return true;
}

function markReady(state, body, time) {
  const id = requiredText(body.preparationId, 'preparationId');
  if (state.preparation?.id !== id) throw new HttpError(404, 'Preparation not found.');
  if (state.preparation.status !== 'queued') throw new HttpError(409, 'Preparation is no longer queued.');
  state.preparation.status = 'ready';
  state.preparation.readyAt = time.toISOString();
  return true;
}

function startFocus(state, body, time) {
  const workspace = findWorkspace(state, body.workspaceId);
  if (!Number.isInteger(body.minutes) || body.minutes < 1 || body.minutes > 120) {
    throw new HttpError(400, 'Minutes must be an integer from 1 to 120.');
  }
  if (state.focus?.status === 'active') throw new HttpError(409, 'A focus session is already active.');
  state.focus = {
    id: randomUUID(),
    workspaceId: workspace.id,
    task: workspace.task,
    status: 'active',
    startedAt: time.toISOString(),
    endsAt: new Date(time.getTime() + body.minutes * 60_000).toISOString(),
    endedAt: null,
  };
  return true;
}

function endFocus(state, body, time) {
  const id = requiredText(body.sessionId, 'sessionId');
  if (state.focus?.id !== id) throw new HttpError(404, 'Focus session not found.');
  if (state.focus.status !== 'active') throw new HttpError(409, 'Focus session is no longer active.');
  state.focus.status = 'ended';
  state.focus.endedAt = time.toISOString();
  return true;
}

function saveNote(state, body) {
  const workspace = findWorkspace(state, body.workspaceId);
  if (typeof body.note !== 'string') throw new HttpError(400, 'Note must be a string.');
  if (workspace.note === body.note) return false;
  workspace.note = body.note;
  return true;
}

const routes = new Map([
  ['/api/pairing', { method: 'GET', role: 'desktop' }],
  ['/api/state', { method: 'GET' }],
  ['/api/workspaces', { method: 'POST', role: 'desktop', change: saveWorkspace }],
  ['/api/prepare', { method: 'POST', role: 'phone', change: prepare }],
  ['/api/ready', { method: 'POST', role: 'desktop', change: markReady }],
  ['/api/focus/start', { method: 'POST', role: 'phone', change: startFocus }],
  ['/api/focus/end', { method: 'POST', role: 'phone', change: endFocus }],
  ['/api/note', { method: 'POST', change: saveNote }],
]);

async function serveAsset(request, response, pathname) {
  const asset = assets.get(pathname);
  if (!asset) throw new HttpError(404, 'Page not found.');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    throw new HttpError(405, 'Method not allowed.');
  }

  const [name, contentType] = asset;
  let content;
  try {
    content = await readFile(new URL(`../public/${name}`, import.meta.url));
  } catch (error) {
    if (error.code === 'ENOENT') throw new HttpError(404, 'Page not found.');
    throw error;
  }
  response.writeHead(200, {
    'Cache-Control': 'no-cache',
    'Content-Type': contentType,
    'Content-Length': content.length,
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(request.method === 'HEAD' ? undefined : content);
}

export async function createLunloServer({
  dataDir = defaultDataDir,
  allowLan = false,
  now = () => new Date(),
} = {}) {
  const directory = resolve(dataDir);
  const statePath = join(directory, 'state.json');
  await mkdir(directory, { recursive: true });
  let state = await loadState(statePath);
  let pending = Promise.resolve();
  const pairingCode = randomBytes(8).toString('hex').toUpperCase();
  const code = Buffer.from(pairingCode);

  function updateState(role, change, body) {
    const result = pending.then(async () => {
      const time = now();
      const next = structuredClone(state);
      const expired = expireState(next, time);
      let changed = false;
      let rejection;
      try {
        changed = change?.(next, body, time);
      } catch (error) {
        if (!(error instanceof HttpError)) throw error;
        // Action handlers finish validation before changing state.
        rejection = error;
      }
      if (expired || changed) {
        await writeState(statePath, next);
        state = next;
      }
      if (rejection) throw rejection;
      return { role, serverNow: time.toISOString(), ...state };
    });
    pending = result.catch(() => {});
    return result;
  }

  async function handleRequest(request, response) {
    const port = server.address()?.port;
    const addresses = allowLan ? lanAddresses() : [];
    const isDesktop = checkRequestAddress(request, port, addresses);
    const pathname = request.url.split('?', 1)[0];
    if (!pathname.startsWith('/') || pathname.startsWith('//')) {
      throw new HttpError(400, 'Invalid request target.');
    }
    if (pathname !== '/api' && !pathname.startsWith('/api/')) {
      await serveAsset(request, response, pathname);
      return;
    }

    const role = getRole(request, isDesktop, code);
    const route = routes.get(pathname);
    if (!route) throw new HttpError(404, 'API endpoint not found.');
    if (request.method !== route.method) {
      response.setHeader('Allow', route.method);
      throw new HttpError(405, 'Method not allowed.');
    }
    if (route.role && role !== route.role) throw new HttpError(403, 'This action is unavailable for this role.');

    if (pathname === '/api/pairing') {
      const urls = addresses.map((address) => `http://${hostWithPort(address, port)}/?view=phone`);
      sendJson(response, 200, { code: pairingCode, urls });
      return;
    }
    const body = route.method === 'POST' ? await readJson(request) : undefined;
    sendJson(response, 200, await updateState(role, route.change, body));
  }

  const server = createServer({ headersTimeout: 10_000, requestTimeout: 15_000 }, (request, response) => {
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");
    handleRequest(request, response).catch((error) => {
      if (response.destroyed) return;
      if (error instanceof HttpError) {
        if (error.status === 413) response.setHeader('Connection', 'close');
        sendJson(response, error.status, { error: error.message });
      } else {
        console.error('Lunlo could not process a request.', error.code ?? error.name);
        sendJson(response, 500, { error: 'The server could not process the request.' });
      }
    });
  });
  return server;
}

async function startCli() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--lan')) throw new Error('Usage: node src/server.js [--lan]');
  const allowLan = args.includes('--lan');
  const configuredPort = process.env.LUNLO_PORT ?? '4173';
  const port = Number(configuredPort);
  if (!/^\d+$/.test(configuredPort) || !Number.isInteger(port) || port > 65_535) {
    throw new Error('LUNLO_PORT must be an integer from 0 to 65535.');
  }
  const server = await createLunloServer({ dataDir: process.env.LUNLO_DATA_DIR, allowLan });
  await new Promise((started, failed) => {
    server.once('error', failed);
    server.listen(port, allowLan ? '0.0.0.0' : '127.0.0.1', started);
  });
  console.log(`Lunlo is listening at http://${hostWithPort('127.0.0.1', server.address().port)}/`);
}

const isMain = import.meta.main ?? (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href);
if (isMain) {
  startCli().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
