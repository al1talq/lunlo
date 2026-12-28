'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const uuid = value => typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const documents = new Set('.pdf .txt .md .docx .pptx .xlsx .csv .png .jpg .jpeg .webp .epub'.split(' '));

function https(value) {
  try {
    if (typeof value === 'string' && value.length <= 8192 &&
        /^https:\/\/[^/?#@]+(?:[/?#]|$)/i.test(value) && !/[\s\\\x00-\x1f\x7f]/.test(value)) {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 8192) return url;
    }
  } catch { /* URL errors can include the private input. */ }
  throw new Error('Enter an HTTPS link without sign-in details.');
}

async function inspect(kind, target) {
  if (typeof target !== 'string' || !path.isAbsolute(target) || path.normalize(target) !== target ||
      /[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(target)) throw new Error();
  if (process.platform === 'win32') {
    // No UNC, device paths, alternate data streams or Electron virtual archives.
    if (!/^[a-z]:\\/i.test(target) || target.slice(3).split('\\').some(part =>
      /[:*?"<>|]|[. ]$|\.asar$/i.test(part) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))) throw new Error();
  }
  const ext = path.extname(target).toLowerCase();
  if (!(kind === 'file' && documents.has(ext) || kind === 'app' && ext === '.exe')) throw new Error();
  const stat = await fs.lstat(target, { bigint: true });
  if (!stat.isFile()) throw new Error();
  const resolved = await fs.realpath(target);
  // Windows can report a different drive or directory case for the same path.
  // Keep rejecting redirected paths, including junctions and directory symlinks.
  if (resolved !== target && (process.platform !== 'win32' || resolved.toLowerCase() !== target.toLowerCase())) {
    throw new Error();
  }
  // Documents can change as students edit them. Require approval again after an app update.
  if (kind === 'app') return [stat.dev, stat.ino, stat.size, stat.mtimeNs].join('-');
  return null;
}

async function atomicWrite(file, json) {
  const temp = file + '.' + randomUUID() + '.tmp';
  const handle = await fs.open(temp, 'wx', 0o600);
  try {
    try {
      await handle.writeFile(json);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(temp, file);
  } catch (error) {
    await fs.unlink(temp).catch(() => {});
    throw error;
  }
}

function encode(state) {
  try {
    const json = JSON.stringify(state, function validate(key, value) {
      if (this[key] !== value) throw new Error();
      if (value === null || ['string', 'boolean'].includes(typeof value) || Number.isFinite(value) ||
          Array.isArray(value) || (typeof value === 'object' &&
          [Object.prototype, null].includes(Object.getPrototypeOf(value)))) return value;
      throw new Error();
    });
    if (Buffer.byteLength(json) <= 8 * 1024 * 1024) return json;
  } catch { /* Do not expose state in serialization errors. */ }
  throw new Error('Workspace data is invalid or exceeds 8 MiB.');
}

const unknown = { status: 'unknown', message: 'Launch unconfirmed. Check before trying again.' };
const skipped = { status: 'skipped', message: 'Already processed.' };
const failed = message => ({ status: 'failed', message });

function createStore({ dir, choose, launch }) {
  if (!path.isAbsolute(dir) || typeof choose !== 'function' || typeof launch !== 'function') {
    throw new TypeError('Invalid store configuration.');
  }
  const stateFile = path.join(dir, 'state.json');
  const resource = id => path.join(dir, 'resources', id.toLowerCase() + '.json');
  let pending = Promise.resolve();

  async function registerTarget(kind, target, label, stamp = null) {
    const id = randomUUID();
    const file = resource(id);
    try {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await atomicWrite(file, JSON.stringify({ kind, target, stamp }));
      return { id, kind, label };
    } catch {
      throw new Error('Could not save this material.');
    }
  }

  return {
    async load() {
      await pending;
      try {
        return JSON.parse(await fs.readFile(stateFile, 'utf8'));
      } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw new Error('Could not read saved workspaces.');
      }
    },

    async save(state) {
      const json = encode(state);
      const write = pending.then(async () => {
        await fs.mkdir(dir, { recursive: true });
        await atomicWrite(stateFile, json);
        return true;
      });
      pending = write.catch(() => {});
      try { return await write; }
      catch { throw new Error('Could not save workspaces.'); }
    },

    async pick(kind) {
      if (kind !== 'file' && kind !== 'app') throw new Error('Choose a document or application.');
      let target, stamp;
      try {
        target = await choose(kind);
        if (target === null) return null;
        stamp = await inspect(kind, target);
      } catch {
        throw new Error(kind === 'app' ? 'Choose a local .exe application.' : 'Choose a supported local document.');
      }
      return registerTarget(kind, target, path.basename(target), stamp);
    },

    async register(value) {
      const url = https(value);
      return registerTarget('url', url.href, url.host);
    },

    async forget(id) {
      if (!uuid(id)) throw new Error('Invalid material ID.');
      try { await fs.unlink(resource(id)); }
      catch (error) {
        if (error.code !== 'ENOENT') throw new Error('Could not remove this material.');
      }
      return true;
    },

    async open(id, operationId) {
      if (!uuid(id) || !uuid(operationId)) return failed('Invalid launch request.');
      const entry = path.join(dir, 'operations', operationId.toLowerCase());
      // Exclusive creation arbitrates across instances. Empty or unreadable claims
      // survive a crash as unknown. Never discard a claim, even after forgetting.
      try {
        await fs.mkdir(path.dirname(entry), { recursive: true });
      } catch {
        return failed('Could not access launch records.');
      }
      try {
        const claim = await fs.open(entry, 'wx', 0o600);
        try { await claim.sync(); } finally { await claim.close(); }
      } catch (error) {
        if (error.code !== 'EEXIST') return failed('Could not record launch request.');
        const prior = await fs.readFile(entry, 'utf8').catch(() => '');
        return { ...(prior === 'opened' || prior === 'failed' ? skipped : unknown) };
      }

      let result;
      try {
        const { kind, target, stamp } = JSON.parse(await fs.readFile(resource(id), 'utf8'));
        if (kind === 'url') {
          if (https(target).href !== target) throw new Error();
        } else if (await inspect(kind, target) !== stamp) throw new Error();
        try {
          await launch(kind, target);
          result = { status: 'opened', message: 'Launch requested.' };
        } catch {
          result = failed('Windows could not open this material.');
        }
      } catch {
        result = failed('Material unavailable or changed. Add it again.');
      }
      try {
        await atomicWrite(entry, result.status);
        return result;
      } catch {
        return { ...unknown };
      }
    }
  };
}

module.exports = { createStore };
