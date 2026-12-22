import { useCallback, useEffect, useState } from 'react';
import type { Planet, Themes } from './planets';

export type Session = { space: string; start: number; seconds: number };
type Timer = { space: string; start: number; end: number; duration: number; paused?: number; isBreak?: boolean };
const key = 'lunlo-mobile-v1';
const defaults = { breakMinutes: 5, goal: 0, sound: false, vibration: false, themes: {} as Themes };

export function dayAt(offset: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

function initialData() {
  const spaces = ['Chemistry', 'Calculus', 'English'];
  const history: Session[] = [12, 25, 40, 0, 30, 20, 15].flatMap((minutes, i) => {
    const date = dayAt(-i);
    date.setHours(9, 30);
    return minutes ? [{ space: spaces[i % spaces.length], start: Math.min(+date, Date.now() - minutes * 60000), seconds: minutes * 60 }] : [];
  });
  return { ...defaults, spaces, space: spaces[0], notes: {} as Record<string, string>, tasks: {} as Record<string, string>, task: '', duration: 25,
    name: '', phone: 'iPhone', pc: null as string | null, reduced: false, history, timer: null as Timer | null };
}
export type Data = ReturnType<typeof initialData>;
function loadData(): Data {
  const saved = localStorage.getItem(key);
  if (!saved) return initialData();
  const { online, ...data } = JSON.parse(saved);
  return { ...defaults, tasks: {}, phone: 'iPhone', pc: typeof online === 'boolean' ? 'Windows PC' : null, ...data };
}
export const clock = (seconds: number) => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

export function useStudyStore() {
  const [data, setData] = useState(loadData);
  useEffect(() => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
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
    localStorage.setItem(key, JSON.stringify(next));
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
  return { data, patch, finish, saveSpace };
}

function finishTimer(timer: Timer) {
  const data = loadData();
  if (data.timer?.start !== timer.start || data.timer.end !== timer.end || data.timer.paused !== undefined) return;
  const entry = { start: timer.start, space: timer.space, seconds: timer.duration };
  const next = { ...data, timer: null, history: timer.isBreak ? data.history : [entry, ...data.history] };
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}
