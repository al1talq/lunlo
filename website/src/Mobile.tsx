import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Clock, History, LayoutGrid, ListChecks,
  Monitor, MonitorOff, NotebookPen, Pause, Pencil, Play, Scan, Smartphone, Unlink, Waves,
  TrendingDown, TrendingUp, UserRound, X } from 'lucide-react';
import './mobile.css';

const tabs = { Study: LayoutGrid, Activity: History, Devices: Monitor };
type Tab = keyof typeof tabs | 'Profile';
type Panel = 'Study spaces' | 'Prepare' | 'Resume note' | 'End focus?' | 'Focus complete';
type Session = { space: string; start: number; seconds: number };
type Timer = { space: string; start: number; end: number; duration: number; paused?: number };
const key = 'lunlo-mobile-v1';

function dayAt(offset: number) {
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
  return { spaces, space: spaces[0], notes: {} as Record<string, string>, task: '', duration: 25,
    name: '', phone: 'iPhone', pc: null as string | null, reduced: false, history, timer: null as Timer | null };
}
type Data = ReturnType<typeof initialData>;
function loadData(): Data {
  const saved = localStorage.getItem(key);
  if (!saved) return initialData();
  const { online, ...data } = JSON.parse(saved);
  return { phone: 'iPhone', pc: typeof online === 'boolean' ? 'Windows PC' : null, ...data };
}
const clock = (seconds: number) => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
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

function Devices({ data, patch }: SettingsProps) {
  const [device, setDevice] = useState<'phone' | 'pc' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const close = () => { setDevice(null); setConfirming(false); };
  const name = device && data[device];
  return <section className="mobile-page devices-page">
    <h1>Devices</h1>
    {(['phone', 'pc'] as const).map(id => data[id] && (
      <button className="mobile-row setting-row" key={id} onClick={() => setDevice(id)} aria-haspopup="dialog">
        {id === 'phone' ? <Smartphone/> : <Monitor/>}
        <span><strong>{data[id]}</strong><small>{id === 'phone' ? 'This device' : 'Saved PC'}</small></span>
        <ChevronRight size={18}/>
      </button>
    ))}
    {!data.pc && <p className="no-pc" role="status">No PC linked.</p>}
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
        {device === 'pc' && <button className="wide disconnect" onClick={() => setConfirming(true)}>
          <Unlink size={17}/>Disconnect device
        </button>}
      </>}
    </Sheet>}
  </section>;
}

function Profile({ data, patch, openDevices }: SettingsProps & { openDevices: () => void }) {
  const [editing, setEditing] = useState<'name' | 'duration' | null>(null);
  const initials = data.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return <section className="mobile-page">
    <h1>Profile</h1>
    <button className="profile-identity" onClick={() => setEditing('name')} aria-haspopup="dialog">
      <span className="glass profile-avatar">{initials || <UserRound size={28}/>}</span>
      <span>{data.name || 'Add your name'}</span><Pencil size={17}/>
    </button>
    <button className="mobile-row setting-row" onClick={() => setEditing('duration')} aria-haspopup="dialog">
      <Clock size={20}/><span>Focus duration</span><small>{data.duration} min</small><ChevronRight size={18}/>
    </button>
    <button className="mobile-row setting-row" role="switch" aria-checked={data.reduced} onClick={() => patch({ reduced: !data.reduced })}>
      <Waves size={20}/><span>Reduce motion</span><i className="motion-switch"/>
    </button>
    <button className="mobile-row setting-row" onClick={openDevices}>
      <Monitor size={20}/><span>Devices</span><ChevronRight size={18}/>
    </button>
    {editing && <Sheet title={editing === 'name' ? 'Edit profile' : 'Focus duration'} close={() => setEditing(null)}>
      <form onSubmit={event => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get('value')).trim();
        patch(editing === 'name' ? { name: value } : { duration: Number(value) });
        setEditing(null);
      }}>
        {editing === 'name'
          ? <label>Display name<input name="value" autoComplete="name" maxLength={36} defaultValue={data.name} placeholder="Your name"/></label>
          : <label>Minutes<input type="number" name="value" required min={15} max={120} defaultValue={data.duration}/></label>}
        <button className="icy wide">Save changes</button>
      </form>
    </Sheet>}
  </section>;
}

export function Mobile() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState<Tab>('Study');
  const [panel, setPanel] = useState<Panel | null>(null);
  const [now, setNow] = useState(Date.now);
  const { timer, pc, space, duration, notes, history } = data;
  const patch = (changes: Partial<Data>) => setData(prev => ({ ...prev, ...changes }));
  const close = () => setPanel(null);
  const remaining = timer ? timer.paused ?? Math.max(0, Math.ceil((timer.end - now) / 1000)) : duration * 60;
  const today = minutesOf(history.filter(item => onDay(item, new Date(now))));
  useEffect(() => { localStorage.setItem(key, JSON.stringify(data)); }, [data]);
  useEffect(() => {
    document.title = 'Lunlo · ' + tab;
    document.querySelector('.mobile-content')?.scrollTo(0, 0);
  }, [tab]);
  useEffect(() => {
    function tick() {
      const time = Date.now();
      setNow(time);
      if (timer && timer.paused === undefined && timer.end <= time) {
        const session = { start: timer.start, space: timer.space, seconds: timer.duration };
        setData(prev => prev.timer === timer ? { ...prev, history: [session, ...prev.history], timer: null } : prev);
        setPanel('Focus complete');
      }
    }
    const interval = window.setInterval(tick, timer ? 250 : 15000);
    window.addEventListener('focus', tick);
    return () => { clearInterval(interval); window.removeEventListener('focus', tick); };
  }, [timer]);

  function toggleFocus() {
    const time = Date.now();
    setNow(time);
    if (!timer) {
      patch({ timer: { space, start: time, end: time + duration * 60000, duration: duration * 60 } });
    } else if (timer.paused !== undefined) {
      patch({ timer: { ...timer, end: time + timer.paused * 1000, paused: undefined } });
    } else {
      patch({ timer: { ...timer, paused: Math.max(0, Math.ceil((timer.end - time) / 1000)) } });
    }
  }

  const actions = [
    { label: 'Study spaces', Icon: LayoutGrid, action: () => setPanel('Study spaces') },
    { label: timer ? 'End focus' : 'Prepare', Icon: ListChecks, action: () => setPanel(timer ? 'End focus?' : 'Prepare') },
    { label: timer ? timer.paused !== undefined ? 'Resume' : 'Pause' : 'Focus', Icon: timer ? timer.paused !== undefined ? Play : Pause : Scan, action: toggleFocus },
    { label: 'Resume note', Icon: NotebookPen, action: () => setPanel('Resume note') },
  ];
  return <main className={'lunlo-mobile' + (data.reduced ? ' reduce' : '')} onPointerDown={event => {
    const target = (event.target as Element).closest('button');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--touch-x', event.clientX - rect.left + 'px');
    target.style.setProperty('--touch-y', event.clientY - rect.top + 'px');
  }}>
    <header className="between mobile-head"><span>lunlo.</span>{(tab === 'Study' || tab === 'Activity') && <button onClick={() => setTab('Devices')}>
      {pc ? <Monitor size={16}/> : <MonitorOff size={16}/>} {pc ? 'PC saved' : 'No PC linked'}
    </button>}</header>
    <div className="mobile-content">
      {tab === 'Study' && <section className="study-screen">
        <div className="mobile-timer">
          <h1>{timer ? timer.paused !== undefined ? 'Focus paused' : timer.space : 'Focus timer'}</h1>
          <div role="timer">{clock(remaining)}</div>
          <div className="mobile-stat"><TrendingUp size={14}/>{today} {today === 1 ? 'minute' : 'minutes'} studied</div>
          {data.task && <p className="current-task">{space} · {data.task}</p>}
        </div>
        <div className="study-actions">{actions.map(({ label, Icon, action }, i) =>
          <button key={i} className={'glass tile' + (i === 2 ? ' icy' : '')} onClick={action}>
            <Icon size={i === 0 ? 24 : 20}/><span>{i === 0 ? <>Study<br/>spaces</> : label}</span><ArrowUpRight size={16}/>
          </button>)}</div>
      </section>}
      {tab === 'Activity' && <Activity history={history}/>}
      {tab === 'Devices' && <Devices data={data} patch={patch}/>}
      {tab === 'Profile' && <Profile data={data} patch={patch} openDevices={() => setTab('Devices')}/>}
    </div>
    <footer className="mobile-dock">
      <nav className="glass" aria-label="Main tabs">{(Object.keys(tabs) as (keyof typeof tabs)[]).map(name => {
        const Icon = tabs[name];
        return <button key={name} aria-current={tab === name ? 'page' : undefined} className={tab === name ? 'icy' : ''} onClick={() => setTab(name)}><Icon size={18}/>{name}</button>;
      })}</nav>
      <button className={'glass profile-btn' + (tab === 'Profile' ? ' icy' : '')} aria-current={tab === 'Profile' ? 'page' : undefined} aria-label="Profile" onClick={() => setTab('Profile')}><UserRound size={21}/></button>
    </footer>
    {panel && <Sheet key={panel} title={panel} close={close}>
      {panel === 'Study spaces' && <>
        {data.spaces.map(name => <button className="mobile-row" key={name} disabled={!!timer && name !== space} onClick={() => { if (name !== space) patch({ space: name, task: '' }); setPanel(timer ? 'Resume note' : 'Prepare'); }}>
          {name}{name === space ? <Check size={18}/> : <ChevronRight size={18}/>}</button>)}
        {timer ? <p>End this session to change spaces.</p> : <form onSubmit={e => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get('space')).trim();
          if (!name) return;
          patch({ spaces: Array.from(new Set([...data.spaces, name])), space: name, task: '' });
          setPanel('Prepare');
        }}><label>New space<input name="space" required maxLength={32} placeholder="Class name"/></label><button className="icy wide">Add space</button></form>}
      </>}
      {panel === 'Prepare' && <form onSubmit={e => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        patch({ space: String(fields.get('space')), task: String(fields.get('task')).trim(), duration: Number(fields.get('duration')) });
        close();
      }}>
        <label>Study space<select name="space" defaultValue={space}>{data.spaces.map(name => <option key={name}>{name}</option>)}</select></label>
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
      {panel === 'End focus?' && timer && <>
        <p>Save your time in Activity and reset the timer?</p>
        <button className="icy wide" onClick={() => {
          const seconds = timer.duration - remaining;
          const entry = { start: timer.start, space: timer.space, seconds };
          patch({ timer: null, history: seconds > 0 ? [entry, ...history] : history });
          close();
        }}>End session</button><button className="wide" onClick={close}>Keep studying</button>
      </>}
      {panel === 'Focus complete' && <><p>Your session is saved in Activity.</p><button className="icy wide" onClick={() => setPanel('Resume note')}>Write a resume note</button></>}
    </Sheet>}
  </main>;
}
