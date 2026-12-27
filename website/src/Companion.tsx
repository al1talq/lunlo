import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '../../apps/desktop/phone/phone.css';
import { Mobile } from './Mobile';
import { createPhone } from './phoneClient';
import { PlanetStage } from './PlanetPicker';

const client = createPhone();
document.addEventListener('visibilitychange', client.refresh);
window.setInterval(client.refresh, 1000);
client.refresh();

function Companion() {
  const view = useSyncExternalStore(client.subscribe, client.read);
  if (view.snapshot) return <Mobile link={{ client, view }}/>;
  return <main className="lunlo-mobile" data-planet="Moon">
    <PlanetStage className="mobile-world" planet="Moon"/>
    <header className="mobile-head"><span>lunlo.</span></header>
    <section className="mobile-page sheet-body pairing">
      <h1>Connect to your PC</h1>
      {view.error && <p role="alert">{view.error}</p>}
      {view.paired ? view.offline ? <button className="wide icy" onClick={() => client.sync()}>Retry connection</button>
        : <p role="status">Connecting…</p> :
        <form id="pair" onSubmit={event => {
          event.preventDefault();
          void client.sync(undefined, String(new FormData(event.currentTarget).get('code')));
        }}>
          <label>Enter the code from Lunlo settings on Windows
            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required
              disabled={view.locked} maxLength={8} pattern="[0-9]{8}" placeholder="00000000"/>
          </label>
          <button disabled={view.disabled} className="icy wide">Connect</button>
        </form>}
    </section>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Companion/>);
