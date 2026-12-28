import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Bell, Check, ChevronLeft, ChevronRight, Clock, Coffee, Download, History, LayoutGrid, ListChecks, Target, Vibrate,
  Monitor, MonitorOff, NotebookPen, Pause, Pencil, Play, Scan, Settings, Smartphone, Unlink, Waves,
  TrendingDown, TrendingUp, UserRound, X } from 'lucide-react';
import './mobile.css';
import { Globe, PlanetPicker, PlanetStage } from './PlanetPicker';
import { nextPlanet, planetFor, type Planet } from './planets';
import { standalone, useStudyStore, clock, dayAt, type Session, type Data } from './studyStore';

import type { Phone, PhoneView, Space } from './phoneClient';

type Link = { client: Phone; view: PhoneView };
const tabs = { Study: LayoutGrid, Activity: History, Settings };
type Tab = keyof typeof tabs | 'Profile' | 'Devices';
type Panel = 'Study spaces' | 'New space' | 'Change planet' | 'Prepare' | 'Resume note' | 'End focus?' | 'Focus complete' | 'Break complete';
const canVibrate = typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

let audio: AudioContext | undefined;
function prepareAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state !== 'running') void audio.resume().catch(() => {});
}

function chime() {
  if (!audio) return;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  const t = audio.currentTime;
  tone.frequency.setValueAtTime(660, t);
  tone.frequency.setValueAtTime(880, t + .15);
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(.09, t + .02);
  volume.gain.exponentialRampToValueAtTime(.0001, t + .85);
  tone.connect(volume).connect(audio.destination);
  tone.start(t);
  tone.stop(t + .9);
}

function exportHistory(history: Session[]) {
  const rows = history.map(({ start, space, seconds }) => {
    const safeName = (/^\s*[=+@-]/.test(space) ? "'" : '') + space.replaceAll('"', '""');
    return [new Date(start).toISOString(), '"' + safeName + '"', seconds].join(',');
  });
  const csv = ['Start (UTC),Study space,Duration (seconds)', ...rows].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'lunlo-study-history.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const onDay = (session: Session, date: Date) => new Date(session.start).toDateString() === date.toDateString();
const minutesOf = (sessions: Session[]) => Math.floor(sessions.reduce((sum, item) => sum + item.seconds, 0) / 60);

function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={close} onClick={e => { if (e.target === ref.current) close(); }}>
    <div className="sheet-body">
      <div className="between"><h2>{title}</h2><button aria-label="Close" onClick={close}><X size={20}/></button></div>
      {children}
    </div>
  </dialog>;
}

function SessionRows({ sessions }: { sessions: Session[] }) {
  return sessions.map(item => <div className="mobile-row" key={item.start}>
    <div><strong>{item.space}</strong><small>{new Date(item.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</small></div>
    <span>{item.seconds < 60 ? item.seconds + ' sec' : Math.floor(item.seconds / 60) + ' min'}</span>
  </div>);
}

function AllActivity({ history, close }: { history: Session[]; close: () => void }) {
  const groups = new Map<string, Session[]>();
  const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  for (const session of [...history].sort((a, b) => b.start - a.start)) {
    const date = dateLabel.format(session.start);
    const group = groups.get(date);
    if (group) group.push(session);
    else groups.set(date, [session]);
  }
  return <Sheet title="All Activity" close={close}>
    <div className="activity-history">
      {!groups.size && <p>No study sessions yet.</p>}
      {Array.from(groups, ([date, sessions]) => <section key={date}>
        <h3>{date}</h3>
        <SessionRows sessions={sessions}/>
      </section>)}
    </div>
  </Sheet>;
}

function WeeklyChange({ seconds, current }: { seconds: number; current: boolean }) {
  const comparison = current ? 'last week' : 'the prior week';
  if (seconds === 0) return <div className="weekly-change">Same as {comparison}</div>;

  const minutes = Math.floor(Math.abs(seconds) / 60);
  const hours = Math.floor(minutes / 60);
  const amount = [hours && hours + 'h', minutes % 60 && minutes % 60 + 'm'].filter(Boolean).join(' ') || '<1m';
  const Trend = seconds > 0 ? TrendingUp : TrendingDown;
  return <div className="weekly-change">
    <span className={'mobile-stat' + (seconds < 0 ? ' decrease' : '')}>
      <Trend size={14} aria-hidden="true"/>{amount} {seconds > 0 ? 'more' : 'less'}
    </span>
    <span>than {comparison}</span>
  </div>;
}

function Activity({ history }: { history: Session[] }) {
  const [week, setWeek] = useState(0);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [showAll, setShowAll] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => dayAt(i - 6 - week * 7));
  const start = +days[0];
  const end = +dayAt(1 - week * 7);
  const previousStart = +dayAt(-13 - week * 7);
  const sessions = history.filter(item => item.start >= start && item.start < end);
  const previous = history.filter(item => item.start >= previousStart && item.start < start);
  const totalSeconds = (items: Session[]) => items.reduce((sum, item) => sum + item.seconds, 0);
  const change = totalSeconds(sessions) - totalSeconds(previous);
  const daily = days.map(date => sessions.filter(item => onDay(item, date)));
  const values = daily.map(items => totalSeconds(items) / 60);
  const peak = Math.max(...values);
  const ceiling = [10, 20, 30, 40, 50, 60, 90, 120, 180, 240, 360, 480, 720].find(limit => limit >= peak)
    ?? Math.ceil(peak / 120) * 120;
  const average = values.reduce((sum, value) => sum + value, 0) / days.length;
  const averagePosition = average / ceiling * 100;
  const scaleLabel = (value: number) => value % 60 === 0 ? value / 60 + 'h' : value + 'm';
  const averageMinutes = Math.round(average);
  const hours = Math.floor(averageMinutes / 60);
  const minutes = averageMinutes % 60;
  const duration = [hours && hours + 'h', minutes && minutes + 'm'].filter(Boolean).join(' ') || (average ? '<1m' : '0m');
  const selected = selectedDay && sessions.filter(item => onDay(item, selectedDay));
  const range = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric',
    year: days[0].getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  }).formatRange(days[0], days[6]);
  const fullDate = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  return <section className="mobile-page activity-page">
    <div className="between activity-heading">
      <h1>Activity</h1>
      <div className="glass week-controls">
        <button aria-label="Previous week" onClick={() => setWeek(week + 1)}><ChevronLeft size={19}/></button>
        <span aria-live="polite">{range}</span>
        <button aria-label="Next week" disabled={!week} onClick={() => setWeek(week - 1)}><ChevronRight size={19}/></button>
      </div>
    </div>
    <div className="activity-report">
      <div className="week-summary" aria-live="polite" aria-atomic="true">
        <div>
          <span>Daily Average</span>
          <div className="week-total">{duration}</div>
        </div>
        <WeeklyChange seconds={change} current={week === 0}/>
      </div>
      <div className="week-chart" role="group" aria-label={`Daily study minutes, average ${Number(average.toFixed(1))} minutes`}>
        <div className="chart-scale" aria-hidden="true">
          <span>{averagePosition <= 88 && scaleLabel(ceiling)}</span>
          <span>{Math.abs(averagePosition - 50) >= 12 && scaleLabel(ceiling / 2)}</span>
          <span>{(!average || averagePosition >= 12) && '0'}</span>
        </div>
        {average > 0 && <div aria-hidden="true" className="chart-average" style={{ bottom: averagePosition + '%' }}>
          <span>avg</span>
        </div>}
        {days.map((day, i) => {
          const label = values[i] < 1 && daily[i].length ? '<1' : String(Math.floor(values[i]));
          return <button key={+day} type="button" aria-haspopup="dialog"
            aria-label={`${fullDate(day)}, ${label === '<1' ? 'less than one minute' : label + (label === '1' ? ' minute' : ' minutes')}, view sessions`}
            aria-current={!week && i === 6 ? 'date' : undefined}
            onClick={() => setSelectedDay(day)}>
            <span className="bar-value">{label}m</span>
            <span className="day-bar" style={{
              height: values[i] ? `max(2px, ${values[i] / ceiling * 100}%)` : 0,
              animationDelay: `${i * 45}ms`,
            }}/>
            <span className="day-label">{day.toLocaleDateString('en-US', { weekday: 'short' })}</span>
          </button>;
        })}
      </div>
      <button className="all-activity" aria-haspopup="dialog" onClick={() => setShowAll(true)}>
        See All Activity <ChevronRight size={19}/>
      </button>
    </div>
    {showAll && <AllActivity history={history} close={() => setShowAll(false)}/>}
    {selectedDay && selected && <Sheet title={fullDate(selectedDay)} close={() => setSelectedDay(null)}>
      {selected.length === 0 && <p>No sessions on this day.</p>}
      <SessionRows sessions={selected}/>
    </Sheet>}
  </section>;
}

type SettingsProps = { data: Data; patch: (changes: Partial<Data>) => void };

function Devices({ data, patch, back, link }: SettingsProps & { back: () => void; link?: Link }) {
  const [device, setDevice] = useState<'phone' | 'pc' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const close = () => { setDevice(null); setConfirming(false); };
  const name = device && data[device];
  return <section className="mobile-page devices-page">
    <div className="device-heading">
      <button aria-label="Back" onClick={back}><ChevronLeft size={26}/></button>
      <h1>Devices</h1>
    </div>
    {(['phone', 'pc'] as const).map(id => data[id] && (
      <button className="mobile-row setting-row" key={id} onClick={() => setDevice(id)} aria-haspopup="dialog">
        {id === 'phone' ? <Smartphone/> : <Monitor/>}
        <span><strong>{data[id]}</strong><small>{id === 'phone' ? 'This device' : link ? link.view.offline ? 'Unavailable' : 'Connected' : 'Saved PC'}</small></span>
        <ChevronRight size={18}/>
      </button>
    ))}
    {!data.pc && <p className="no-pc" role="status">No PC linked.{standalone && ' For shared focus, open Settings on Windows, choose Connect phone and use the address shown there. This standalone timer stays separate.'}</p>}
    {device && name && <Sheet key={String(confirming)} title={confirming ? 'Disconnect device?' : name} close={close}>
      {confirming ? <>
        <p>This removes {name} from your saved devices here. Your study history and notes will stay on this phone.</p>
        <button className="glass wide" onClick={() => setConfirming(false)}>Cancel</button>
        <button className="wide disconnect" onClick={() => { patch({ pc: null }); close(); }}>Disconnect device</button>
      </> : <>
        <form onSubmit={event => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get('deviceName')).trim();
          if (value) { patch({ [device]: value }); close(); }
        }}>
          <label>Device name<input required pattern=".*\S.*" name="deviceName" maxLength={36} defaultValue={name}/></label>
          <button className="wide icy">Save changes</button>
        </form>
        {device === 'pc' && link && <p>To revoke access, open Settings on Windows and choose Disconnect.</p>}
        {device === 'pc' && !link && <button className="wide disconnect" onClick={() => setConfirming(true)}>
          <Unlink size={17}/>Disconnect device
        </button>}
      </>}
    </Sheet>}
  </section>;
}

const minuteOptions = {
  duration: { title: 'Focus duration', icon: Clock, min: 15, max: 120 },
  breakMinutes: { title: 'Break duration', icon: Coffee, min: 1, max: 60 },
  goal: { title: 'Daily goal', icon: Target, min: 1, max: 1440 },
};
type MinuteOption = keyof typeof minuteOptions;

function Preferences({ data, patch, openDevices, profile = false, today }: SettingsProps & { openDevices: () => void; profile?: boolean; today: number }) {
  const [editing, setEditing] = useState<'name' | MinuteOption | null>(null);
  const initials = data.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const devices = (
    <button className="mobile-row setting-row" onClick={openDevices}>
      <Monitor size={20}/><span>Devices</span>{!profile && <small>{data.pc ? 2 : 1} saved</small>}<ChevronRight size={18}/>
    </button>
  );
  function minuteRow(option: MinuteOption) {
    const { icon: Icon, title } = minuteOptions[option];
    const value = option === 'goal' ? (data.goal ? today + ' / ' + data.goal + ' min' : 'Off') : data[option] + ' min';
    return <button className="mobile-row setting-row" onClick={() => setEditing(option)} aria-haspopup="dialog">
      <Icon size={20}/><span>{title}</span><small>{value}</small><ChevronRight size={18}/>
    </button>;
  }
  const motion = (
    <button className="mobile-row setting-row" role="switch" aria-checked={data.reduced} onClick={() => patch({ reduced: !data.reduced })}>
      <Waves size={20}/><span>Reduce motion</span><i className="motion-switch"/>
    </button>
  );
  return <section className={profile ? 'mobile-page' : 'mobile-page settings-page'}>
    <h1>{profile ? 'Profile' : 'Settings'}</h1>
    {profile ? <>
      <button className="profile-identity" onClick={() => setEditing('name')} aria-haspopup="dialog">
        <span className="glass profile-avatar">{initials || <UserRound size={28}/>}</span>
        <span>{data.name || 'Add your name'}</span><Pencil size={17}/>
      </button>
      {minuteRow('duration')}
      {motion}
      {devices}
    </> : <>
      <div className="glass settings-group">{devices}</div>
      <div className="glass settings-group">
        {minuteRow('duration')}
        {minuteRow('breakMinutes')}
        {minuteRow('goal')}
      </div>
      <div className="glass settings-group">
        {window.AudioContext && <button className="mobile-row setting-row" role="switch" aria-checked={data.sound} onClick={() => {
          if (!data.sound) { prepareAudio(); chime(); }
          patch({ sound: !data.sound });
        }}>
          <Bell size={20}/><span>Timer sound</span><i className="motion-switch"/>
        </button>}
        {canVibrate && <button className="mobile-row setting-row" role="switch" aria-checked={data.vibration} onClick={() => {
          if (!data.vibration) navigator.vibrate(60);
          patch({ vibration: !data.vibration });
        }}>
          <Vibrate size={20}/><span>Vibrate on finish</span><i className="motion-switch"/>
        </button>}
        {motion}
      </div>
      <div className="glass settings-group">
        <button className="mobile-row setting-row" onClick={() => exportHistory(data.history)}>
          <Download size={20}/><span>Export study history</span><small>CSV</small>
        </button>
      </div>
    </>}
    {editing && <Sheet title={editing === 'name' ? 'Edit profile' : minuteOptions[editing].title} close={() => setEditing(null)}>
      {editing === 'goal' && <p>{today} min studied today. Set a target for each day.</p>}
      {editing === 'breakMinutes' && <p>After a focus session, you can start a break. Breaks don’t count as study time.</p>}
      <form onSubmit={event => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get('value')).trim();
        patch(editing === 'name' ? { name: value } : { [editing]: Number(value) });
        setEditing(null);
      }}>
        {editing === 'name'
          ? <label>Display name<input name="value" autoComplete="name" maxLength={36} defaultValue={data.name} placeholder="Your name"/></label>
          : <label>Minutes<input type="number" inputMode="numeric" name="value" required min={minuteOptions[editing].min} max={minuteOptions[editing].max} defaultValue={data[editing] || 60}/></label>}
        <button className="icy wide">Save changes</button>
        {editing === 'goal' && data.goal > 0 && <button type="button" className="wide" onClick={() => { patch({ goal: 0 }); setEditing(null); }}>Turn off goal</button>}
      </form>
    </Sheet>}
  </section>;
}

export function Mobile({ link }: { link?: Link }) {
  const { data, patch, finish, saveSpace, record, reset } = useStudyStore();
  const snap = link?.view.snapshot;
  const prep = snap?.preparation;
  const [choice, setChoice] = useState<Space | null>(null);
  const current = snap?.spaces.find(item => item.id === prep?.spaceId) ?? snap?.spaces.find(item => item.id === choice?.id) ?? snap?.spaces[0];
  const [tab, setTab] = useState<Tab>('Study');
  const [deviceOrigin, setDeviceOrigin] = useState<Tab>('Settings');
  function openDevices() {
    setDeviceOrigin(tab);
    setTab('Devices');
  }
  const [panel, setPanel] = useState<Panel | null>(null);
  const [now, setNow] = useState(Date.now);
  const { timer, pc, duration, notes, history, sound, vibration, goal } = data;
  const space = current?.name ?? data.space;
  const [draft, setDraft] = useState<Planet>('Moon');
  const [editingSpace, setEditingSpace] = useState(space);
  const [problem, setProblem] = useState('');
  const planet = panel === 'New space' || panel === 'Change planet' ? draft : planetFor(data.themes, space);
  const close = () => setPanel(null);
  const active = prep?.status === 'focus';
  const ready = prep && ['ready', 'partial', 'failed'].includes(prep.status);
  const sharedSeconds = active && prep.deadline && link ? Math.max(0, Math.ceil((prep.deadline - link.view.now) / 1000)) : null;
  const remaining = sharedSeconds ?? (prep && prep.status !== 'complete' ? prep.minutes * 60 : timer ? timer.paused ?? Math.max(0, Math.ceil((timer.end - now) / 1000)) : prep?.status === 'complete' ? 0 : duration * 60);
  const today = minutesOf(history.filter(item => onDay(item, new Date(now))));
  useEffect(() => {
    document.title = 'Lunlo · ' + tab;
    document.querySelector('.mobile-content')?.scrollTo(0, 0);
  }, [tab]);
  useEffect(() => {
    function tick() {
      const time = Date.now();
      setNow(time);
      if (timer && timer.paused === undefined && timer.end <= time) {
        if (!finish(timer)) return;
        setPanel(timer.isBreak ? 'Break complete' : 'Focus complete');
        if (sound) chime();
        if (vibration && canVibrate) navigator.vibrate([100, 80, 100]);
      }
    }
    const interval = window.setInterval(tick, timer ? 250 : 15000);
    window.addEventListener('focus', tick);
    return () => { clearInterval(interval); window.removeEventListener('focus', tick); };
  }, [timer, sound, vibration, finish]);

  useEffect(() => {
    if (prep?.status !== 'complete' || !prep.deadline || !prep.completedAt) return;
    const start = prep.deadline - prep.minutes * 60000;
    const seconds = Math.max(0, Math.floor((prep.completedAt - start) / 1000));
    if (record({ preparationId: prep.id, space, start, seconds })) {
      if (sound) chime();
      if (vibration && canVibrate) navigator.vibrate([100, 80, 100]);
    }
  }, [prep, record, sound, space, vibration]);

  function startTimer(isBreak: boolean) {
    const start = Date.now();
    const seconds = (isBreak ? data.breakMinutes : duration) * 60;
    setNow(start);
    patch({ timer: { space: space || 'Focus', start, end: start + seconds * 1000, duration: seconds, isBreak } });
    if (sound) prepareAudio();
  }

  function toggleFocus() {
    const time = Date.now();
    setNow(time);
    if (!timer) {
      startTimer(false);
    } else if (timer.paused !== undefined) {
      patch({ timer: { ...timer, end: time + timer.paused * 1000, paused: undefined } });
    } else {
      patch({ timer: { ...timer, paused: Math.max(0, Math.ceil((timer.end - time) / 1000)) } });
    }
  }

  function selectSpace(item?: Space) {
    if (!item) return setPanel('Study spaces');
    setChoice(item);
    setPanel('Prepare');
  }
  function prepareLocal() {
    if (data.spaces.length) return setPanel('Prepare');
    setProblem('');
    setDraft('Moon');
    setPanel('New space');
  }
  const sharedIds = [
    'spaces', active ? 'end' : prep?.status === 'queued' ? 'cancel' : 'openPrepare',
    ready ? 'start' : undefined, undefined
  ];
  const sharedDisabled = [
    false,
    link?.view.disabled || !!ready || prep?.status === 'complete' || (active && !remaining),
    link?.view.disabled || active || prep?.status === 'queued',
    !current
  ];
  const connectedActions = [
    { label: 'Study spaces', Icon: LayoutGrid, action: () => setPanel('Study spaces') },
    { label: prep?.status === 'queued' ? 'Cancel' : active ? 'End focus' : 'Prepare', Icon: ListChecks,
      action: () => {
        if (active) setPanel('End focus?');
        else if (prep?.status === 'queued') void link?.client.sync({ type: 'cancel', id: prep.id });
        else selectSpace(current);
      } },
    { label: prep?.status === 'complete' ? 'Break' : active ? 'Focusing' : 'Focus', Icon: Scan, action: () => {
      if (ready && prep) {
        if (sound) prepareAudio();
        void link?.client.sync({ type: 'start', id: prep.id });
      } else if (prep?.status === 'complete') startTimer(true);
      else if (!prep) startTimer(false);
    } },
    { label: 'Resume note', Icon: NotebookPen, action: () => setPanel('Resume note') },
  ];
  const actions = link && !timer ? connectedActions : [
    { label: 'Study spaces', Icon: LayoutGrid, action: () => setPanel('Study spaces') },
    { label: timer?.isBreak ? 'End break' : timer ? 'End focus' : 'Prepare', Icon: ListChecks, action: () => timer?.isBreak ? patch({ timer: null }) : timer ? setPanel('End focus?') : prepareLocal() },
    { label: timer ? timer.paused !== undefined ? 'Resume' : 'Pause' : 'Focus', Icon: timer ? timer.paused !== undefined ? Play : Pause : Scan, action: toggleFocus },
    { label: 'Resume note', Icon: NotebookPen, action: () => setPanel('Resume note') },
  ];
  return <main data-planet={planet} className={'lunlo-mobile' + (data.reduced ? ' reduce' : '')} onPointerDown={event => {
    const target = (event.target as Element).closest('button');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--touch-x', event.clientX - rect.left + 'px');
    target.style.setProperty('--touch-y', event.clientY - rect.top + 'px');
  }}>
    <PlanetStage className="mobile-world" planet={planet}/>
    <header className="between mobile-head"><span>lunlo.</span>{(tab === 'Study' || tab === 'Activity') && <button onClick={openDevices}>
      {pc ? <Monitor size={16}/> : <MonitorOff size={16}/>} {link ? link.view.offline ? 'PC unavailable' : 'PC connected' : pc ? 'PC saved' : 'No PC linked'}
    </button>}</header>
    {standalone && <small className="temporary-warning" role="status">Storage unavailable. Changes will last only until you close this page.</small>}
    {link?.view.temporary && <small id="storageWarning">Keep this page open. Refreshing requires a new PC code.</small>}
    {link?.view.error && <p role="alert" id="error">{link.view.error}</p>}
    {link?.view.offline && <button id="retry" className="glass" onClick={() => link.client.sync()}>Retry connection</button>}
    <div className="mobile-content">
      {tab === 'Study' && <section className="study-screen">
        <div className="mobile-timer">
          <h1>{active ? space : timer?.isBreak ? (timer.paused !== undefined ? 'Break paused' : 'Break timer') : timer ? timer.paused !== undefined ? 'Focus paused' : timer.space : 'Focus timer'}</h1>
          <div id={active ? "timer" : undefined} role="timer">{clock(remaining)}</div>
          <div className="mobile-stat"><TrendingUp size={14}/>{today} {today === 1 ? 'minute' : 'minutes'} studied</div>
          {link && timer && !timer.isBreak && <p className="current-task" role="status">Phone only</p>}
          {link?.view.waiting && <p role="status">Waiting for PC…</p>}
          {prep && !timer && <div className="current-task">
            <p>{prep.task}</p>
            <strong role="status">{({
              queued: 'Choose Ready on your PC', ready: 'Ready · Tap Focus', partial: 'Some materials opened. Check your PC.',
              failed: 'Materials failed to open. Check your PC.', focus: remaining ? 'Timer only · No blocking' : 'Checking the end time with your PC…',
              complete: 'Focus complete'
            })[prep.status]}</strong>
            {prep.status === 'complete' && <p>Finish on Windows to prepare another space.</p>}
          </div>}
          {!link && data.task && <p className="current-task">{space} · {data.task}</p>}
        </div>
        <div className="study-actions">{actions.map(({ label, Icon, action }, i) =>
          <button key={i}
            id={link && !timer ? sharedIds[i] : undefined}
            disabled={!!link && !timer && sharedDisabled[i]}
            className={'glass tile' + (i === 2 ? ' icy' : '')} onClick={action}>
            <Icon size={i === 0 ? 24 : 20}/><span>{i === 0 ? <>Study<br/>spaces</> : label}</span><ArrowUpRight size={16}/>
          </button>)}</div>
      </section>}
      {tab === 'Activity' && <Activity history={history}/>}
      {tab === 'Devices' && <Devices link={link} data={data} patch={patch} back={() => setTab(deviceOrigin)}/>}
      {tab === 'Settings' && standalone && timer && <p role="status">End the current timer before clearing data.</p>}
      {(tab === 'Settings' || tab === 'Profile') && <Preferences key={tab} profile={tab === 'Profile'} today={today} data={data} patch={patch} openDevices={openDevices}/>}
      {standalone && tab === 'Settings' && <div className="local-privacy">
        <p>Spaces, activity and notes stay in this browser. Export history before clearing data.</p>
        <button className="glass wide" disabled={!!timer} onClick={() => {
          if (confirm('Permanently clear your spaces, notes, activity, profile and preferences in this browser?')) {
            reset(); setTab('Study');
          }
        }}>Clear local data</button>
      </div>}
    </div>
    <footer className="mobile-dock">
      <nav className="glass" aria-label="Main tabs">{(Object.keys(tabs) as (keyof typeof tabs)[]).map(name => {
        const Icon = tabs[name];
        const active = (tab === 'Devices' ? 'Settings' : tab) === name;
        return <button key={name} aria-current={active ? 'page' : undefined} className={active ? 'icy' : ''} onClick={() => setTab(name)}><Icon size={18}/>{name}</button>;
      })}</nav>
      <button className={'glass profile-btn' + (tab === 'Profile' ? ' icy' : '')} aria-current={tab === 'Profile' ? 'page' : undefined} aria-label="Profile" onClick={() => setTab('Profile')}><UserRound size={21}/></button>
    </footer>
    {panel && <Sheet key={panel} title={panel} close={close}>
      {panel === 'Study spaces' && snap && <>
        {snap.spaces.map(item => <div key={item.id} className="mobile-row space-choice">
          <button disabled={!!timer || (!!prep && prep.status !== 'queued')} onClick={() => selectSpace(item)}>
            <Globe planet={planetFor(data.themes, item.name)}/>{item.name}{current?.id === item.id && <Check size={18}/>}
          </button>
          <button aria-label={'Change planet for ' + item.name} onClick={() => {
            setEditingSpace(item.name); setDraft(planetFor(data.themes, item.name)); setProblem(''); setPanel('Change planet');
          }}><Pencil size={17}/></button>
        </div>)}
        <p>{prep && prep.status !== 'queued' ? 'Finish the session on Windows before preparing another space.' : 'Create and edit spaces on your PC.'}</p>
      </>}
      {panel === 'Study spaces' && !snap && <>
        {data.spaces.map(name => <div className="mobile-row space-choice" key={name}>
          <button disabled={!!timer && name !== space} onClick={() => { if (name !== space) patch({ space: name }); setPanel(timer ? 'Resume note' : 'Prepare'); }}>
            <Globe planet={planetFor(data.themes, name)}/>{name}{name === space && <Check size={18}/>}
          </button>
          <button aria-label={'Change planet for ' + name} onClick={() => {
            setEditingSpace(name); setDraft(planetFor(data.themes, name)); setProblem(''); setPanel('Change planet');
          }}><Pencil size={17}/></button>
        </div>)}
        {timer ? <p>End this session to change spaces.</p> : <button className="wide icy new-space" onClick={() => {
          setDraft(nextPlanet(data.themes, data.spaces)); setProblem(''); setPanel('New space');
        }}>New space</button>}
      </>}
      {(panel === 'New space' || panel === 'Change planet') && <form onSubmit={e => {
        e.preventDefault();
        const create = panel === 'New space';
        const name = create ? String(new FormData(e.currentTarget).get('space')).trim() : editingSpace;
        const error = saveSpace(name, draft, create);
        if (error) return setProblem(error);
        setPanel(create ? 'Prepare' : 'Study spaces');
      }}>
        {panel === 'New space' ? <label>Class name<input name="space" required maxLength={32} placeholder="e.g. Physics"/></label> : <strong>{editingSpace}</strong>}
        <PlanetPicker value={draft} onChange={setDraft}/>
        {problem && <p role="alert">{problem}</p>}
        <button className="icy wide">{panel === 'New space' ? 'Add space' : 'Save changes'}</button>
      </form>}
      {panel === 'Prepare' && link && choice && <ConnectedDraft link={link} choice={choice} close={close} select={setChoice}/>}
      {panel === 'Prepare' && !link && <form onSubmit={e => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        patch({ space: String(fields.get('space')), task: String(fields.get('task')).trim(), duration: Number(fields.get('duration')) });
        close();
      }}>
        <label>Study space<select name="space" defaultValue={space} onChange={event => {
          const selected = event.currentTarget.value;
          const input = event.currentTarget.form?.elements.namedItem('task');
          if (input instanceof HTMLInputElement) input.value = selected === space ? data.task : Object.hasOwn(data.tasks, selected) ? data.tasks[selected] : '';
        }}>{data.spaces.map(name => <option key={name}>{name}</option>)}</select></label>
        <label>First task<input name="task" maxLength={70} defaultValue={data.task} placeholder="Review chapter six"/></label>
        <label>Minutes<input type="number" name="duration" required min={15} max={120} defaultValue={duration}/></label>
        <small>Prepare sets up your local timer. Tap Focus when you’re ready to start.</small>
        <button className="icy wide">Prepare session</button>
      </form>}
      {panel === 'Resume note' && <form onSubmit={e => {
        e.preventDefault();
        patch({ notes: { ...notes, [space]: String(new FormData(e.currentTarget).get('note')).trim() } });
        close();
      }}><label>{space}<textarea name="note" rows={5} maxLength={500} defaultValue={notes[space]} placeholder="Where should you pick up next time?"/></label><button className="icy wide">Save note</button></form>}
      {panel === 'End focus?' && link && !timer && <>
        <p>End this focus session early on your PC?</p>
        <button className="icy wide" disabled={!active || link.view.disabled} onClick={() => {
          if (active) void link.client.sync({ type: 'end', id: prep.id });
          close();
        }}>End session</button>
        <button className="wide" onClick={close}>Keep studying</button>
      </>}
      {panel === 'End focus?' && timer && <>
        <p>Save your time in Activity and reset the timer?</p>
        <button className="icy wide" onClick={() => {
          const seconds = timer.duration - remaining;
          const entry = { start: timer.start, space: timer.space, seconds };
          patch({ timer: null, history: seconds > 0 ? [entry, ...history] : history });
          close();
        }}>End session</button><button className="wide" onClick={close}>Keep studying</button>
      </>}
      {panel === 'Focus complete' && <>
        <p>Your session is saved in Activity.</p>
        {goal > 0 && <p>{today >= goal ? 'Daily goal reached' : 'Daily goal'} · {today} / {goal} min</p>}
        <button className="icy wide" onClick={() => { startTimer(true); setTab('Study'); close(); }}>Start {data.breakMinutes} min break</button>
        <button className="wide" onClick={() => setPanel('Resume note')}>Write a resume note</button>
      </>}
      {panel === 'Break complete' && <button className="icy wide" onClick={close}>Done</button>}
    </Sheet>}
  </main>;
}

function ConnectedDraft({ link, choice, close, select }: {
  link: Link; choice: Space; close: () => void; select: (item: Space) => void;
}) {
  const snap = link.view.snapshot!;
  const [original] = useState(snap.preparation);
  const valid = snap.spaces.some(item => item.id === choice.id && item.revision === choice.revision)
    && original?.id === snap.preparation?.id && original?.status === snap.preparation?.status;
  if (!valid) return <p id="error" role="alert">Your space or session changed on the PC. Close this sheet and review it before preparing again.</p>;
  return <form id="draft" onSubmit={event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const task = String(fields.get('task')).trim();
    if (!task || (original && !confirm('Replace the queued task “' + original.task + '”?'))) return;
    void link.client.sync({ type: 'prepare', spaceId: choice.id, revision: choice.revision,
      task, minutes: Number(fields.get('duration')), replaceId: original?.id ?? null });
    close();
  }}>
    <label>Study space<select value={choice.id} onChange={e => select(snap.spaces.find(s => s.id === Number(e.target.value))!)}>
      {snap.spaces.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select></label>
    <label>First task<input id="task" name="task" key={choice.id} required pattern=".*\S.*" maxLength={92} defaultValue={choice.task}/></label>
    <label>Minutes<input id="minutes" type="number" name="duration" key={choice.id} required min={15} max={120} defaultValue={choice.minutes}/></label>
    <small>Choose Ready on Windows to open your course materials. Focus starts separately.</small>
    <button id="prepare" className="icy wide" disabled={link.view.disabled}>{original ? 'Replace preparation' : 'Prepare session'}</button>
  </form>;
}
