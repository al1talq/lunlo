import { createRoot } from 'react-dom/client';
import '../../apps/desktop/phone/phone.css';
import { Mobile } from './Mobile';
import './standalone.css';

createRoot(document.getElementById('root')!).render(<Mobile/>);
if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.getElementById('offline-warning')!.hidden = false;
  });
}
