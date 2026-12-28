import { Check } from 'lucide-react';
import { planets, type Planet } from './planets';
import './planets.css';

declare global { interface Window { lunloArtwork?: Record<string, string> } }

export function Globe({ planet }: { planet: Planet }) {
  return <span className="globe" data-globe={planet} aria-hidden="true">
    <img src={window.lunloArtwork?.[planet] ?? (planet === 'Moon' ? '/moon-smooth.png' : '/planets/' + planet.toLowerCase() + '.webp')} alt="" draggable={false}/>
  </span>;
}

// Keep each planet on the same track so a rapid reversal starts where it left off.
export function PlanetStage({ planet, className }: { planet: Planet; className: string }) {
  const index = planets.indexOf(planet);
  return <div aria-hidden="true" className={'planet-stage ' + className}>
    {planets.map((name, i) => <div key={name} className="planet-slide" data-position={Math.sign(i - index)}>
      <Globe planet={name}/>
    </div>)}
  </div>;
}

export function PlanetPicker({ value, onChange }: { value: Planet; onChange: (planet: Planet) => void }) {
  return <fieldset className="planet-picker">
    <legend>Planet theme</legend>
    <PlanetStage planet={value} className="planet-preview"/>
    <div className="planet-options">{planets.map(planet => <label key={planet} data-planet={planet}>
      <input type="radio" name="planet" value={planet} checked={value === planet} onChange={() => onChange(planet)}/>
      <Globe planet={planet}/>{planet}
      {value === planet && <Check size={14} aria-hidden="true"/>}
    </label>)}</div>
  </fieldset>;
}
