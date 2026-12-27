export type Space = { id: number; revision: string; name: string; task: string; minutes: number };
type Prep = {
  id: string; spaceId: number; task: string; minutes: number; deadline: number | null; completedAt?: number;
  status: 'queued' | 'ready' | 'partial' | 'failed' | 'focus' | 'complete';
};
export type Snapshot = { version: 1; spaces: Space[]; preparation: Prep | null };
type Action = { type: 'start' | 'end' | 'cancel'; id: string } |
  { type: 'prepare'; spaceId: number; revision: string; task: string; minutes: number; replaceId: string | null };

export function createPhone(env = window) {
  let token: string | null = null;
  try { token = env.sessionStorage.getItem('lunlo'); } catch { /* Page-only pairing */ }
  let snapshot: Snapshot | null = null;
  let pending: { id: string; status: string; until: number } | null = null;
  let busy = false, polling = false, offline = false, locked = false, temporary = false;
  let queued: Action | undefined;
  let error = '';
  let offset: number | null = null;
  const elapsed = () => env.performance.now();
  const now = () => offset === null ? Date.now() : elapsed() + offset;
  const listeners = new Set<() => void>();
  const read = () => ({
    snapshot, paired: !!token, offline, locked, temporary, error, waiting: !!pending,
    disabled: !!pending || !!queued || (busy && !polling) || offline || locked, now: now()
  });
  let view = read();
  function update() {
    view = read();
    listeners.forEach(fn => fn());
  }
  async function request(path: string, body?: object) {
    const response = await env.fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(body && { 'Content-Type': 'application/json' }) },
      body: JSON.stringify(body), cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(7000)
    });
    if (!response.ok) throw response.status;
    const time = Number(response.headers.get('X-Lunlo-Time'));
    if (path !== '/pair') offset = Number.isSafeInteger(time) && time > 0 ? time - elapsed() : null;
    return response.json();
  }
  // Serialize taps with refreshes. Never repeat a write after a lost response.
  async function sync(action?: Action, code?: string): Promise<void> {
    if (action && (offline || pending)) return;
    if (polling && action && !queued) {
      queued = action;
      update();
      return;
    }
    if (locked || busy || (!token && !code)) return;
    busy = true;
    polling = !action && !code;
    let canSubmit = false;
    if (!polling) update();
    try {
      if (code) {
        token = (await request('/pair', { code })).token;
        if (!token) throw Error();
        try { env.sessionStorage.setItem('lunlo', token); } catch { temporary = true; }
      }
      const next: Snapshot = action ? await request('/action', { version: 1, ...action }) : await request('/state');
      if (next.version !== 1) throw Error();
      const prep = next.preparation;
      canSubmit = JSON.stringify(snapshot?.preparation) === JSON.stringify(prep);
      const changed = JSON.stringify(next) !== JSON.stringify(snapshot);
      if (changed || offline || action) error = '';
      offline = false;
      if (action?.type === 'start' || action?.type === 'end') {
        pending = { id: action.id, status: snapshot!.preparation!.status, until: elapsed() + 10000 };
      }
      if (pending && (prep?.id !== pending.id || prep.status !== pending.status)) pending = null;
      if (pending && elapsed() >= pending.until) {
        pending = null;
        error = 'Windows hasn’t confirmed the timer change. Check your PC.';
      }
      if (changed) snapshot = next;
    } catch (status) {
      if (code && status === 429) {
        locked = true;
        error = 'Five incorrect codes. In PC Settings, choose Disconnect, then Connect phone. Open the new address and enter the new code.';
      } else if (status === 401) {
        try { env.sessionStorage.removeItem('lunlo'); } catch { /* Page-only pairing */ }
        token = snapshot = pending = null;
        temporary = offline = false;
        error = code ? 'Check the code. If already used, reconnect from PC settings.' : 'Connection expired. Get a new code in PC settings.';
      } else if (status === 409) {
        error = 'The PC declined this change. Review the session on your PC.';
      } else {
        offline = !!token;
        error = token ? 'Connection lost. Check your PC before trying again.' : 'Couldn’t connect. Check the address and code on your PC.';
      }
    } finally {
      busy = polling = false;
    }
    const tap = queued;
    queued = undefined;
    if (tap && token && !offline) {
      if (canSubmit && (tap.type !== 'prepare' || snapshot?.spaces.some(s => s.id === tap.spaceId && s.revision === tap.revision))) return sync(tap);
      error = 'The session changed. Review it before trying again.';
    }
    update();
  }
  return {
    sync, read: () => view,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    refresh() { update(); if (!env.document.hidden && token) void sync(); }
  };
}
export type Phone = ReturnType<typeof createPhone>;
export type PhoneView = ReturnType<Phone['read']>;
