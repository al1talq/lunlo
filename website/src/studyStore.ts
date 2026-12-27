import { useCallback, useEffect, useState } from 'react';
import type { Planet, Themes } from './planets';

export type Session = { preparationId?: string; space: string; start: number; seconds: number };
type Timer = { space: string; start: number; end: number; duration: number; paused?: number; isBreak?: boolean };
const connected = document.documentElement.hasAttribute('data-companion');
const key = connected ? 'lunlo-companion-v1' : 'lunlo-mobile-v1';
let memory: string | null = null;
function read() {
  try { return localStorage.getItem(key) ?? memory; } catch { return memory; }
}
function write(value: string) {
  memory = value;
  try { localStorage.setItem(key, value); } catch { /* Keep the page usable without browser storage. */ }
}
const defaults = { breakMinutes: 5, goal: 0, sound: false, vibration: false, themes: {} as Themes };

export function dayAt(offset: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

function initialData() {
  const spaces = connected ? [] : ['Chemistry', 'Calculus', 'English'];
  const history: Session[] = connected ? [] : [12, 25, 40, 0, 30, 20, 15].flatMap((minutes, i) => {
    const date = dayAt(-i);
    date.setHours(9, 30);
    return minutes ? [{ space: spaces[i % spaces.length], start: Math.min(+date, Date.now() - minutes * 60000), seconds: minutes * 60 }] : [];
  });
  return { ...defaults, spaces, space: spaces[0] ?? '', notes: {} as Record<string, string>, tasks: {} as Record<string, string>, task: '', duration: 25,
    name: '', phone: connected && !/iPhone/.test(navigator.userAgent) ? 'This phone' : 'iPhone', pc: (connected ? 'Windows PC' : null) as string | null, reduced: false, history, timer: null as Timer | null };
}
export type Data = ReturnType<typeof initialData>;
function loadData(): Data {
  const saved = read();
  if (!saved) return initialData();
  const { online, ...data } = JSON.parse(saved);
  return { ...defaults, tasks: {}, phone: 'iPhone', pc: typeof online === 'boolean' ? 'Windows PC' : null, ...data };
}
export const clock = (seconds: number) => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

export function useStudyStore() {
  const [data, setData] = useState(loadData);
  useEffect(() => {
    if (!read()) write(JSON.stringify(data));
    function refresh(event: StorageEvent) {
      if (event.key === key) setData(loadData());
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [data]);

  function patch(changes: Partial<Data>, theme?: { name: string; planet: Planet }) {
    const current = loadData();
    const next = { ...current, ...changes };
    if (theme) next.themes = { ...current.themes, [theme.name]: theme.planet };
    if (next.space !== current.space) {
      next.tasks = { ...current.tasks, [current.space]: current.task };
      next.task = changes.task ?? (Object.hasOwn(next.tasks, next.space) ? next.tasks[next.space] : '');
    }
    write(JSON.stringify(next));
    setData(next);
  }
  const finish = useCallback((timer: Timer) => {
    const next = finishTimer(timer);
    if (!next) return false;
    setData(next);
    return true;
  }, []);
  function saveSpace(name: string, planet: Planet, create: boolean) {
    const current = loadData();
    if (create && current.timer) return 'End the current session first.';
    if (create && current.spaces.some(s => s.toLowerCase() === name.toLowerCase())) return 'A space with that name already exists.';
    if (!name) return 'Enter a class name.';
    patch(create ? { spaces: [...current.spaces, name], space: name } : {}, { name, planet });
    return '';
  }
  const record = useCallback((entry: Session) => {
    const current = loadData();
    if (current.history.some(item => item.preparationId === entry.preparationId)) return false;
    const next = { ...current, history: [entry, ...current.history] };
    write(JSON.stringify(next));
    setData(next);
    return true;
  }, []);
  return { data, patch, finish, saveSpace, record };
}

function finishTimer(timer: Timer) {
  const data = loadData();
  if (data.timer?.start !== timer.start || data.timer.end !== timer.end || data.timer.paused !== undefined) return;
  const entry = { start: timer.start, space: timer.space, seconds: timer.duration };
  const next = { ...data, timer: null, history: timer.isBreak ? data.history : [entry, ...data.history] };
  write(JSON.stringify(next));
  return next;
}
