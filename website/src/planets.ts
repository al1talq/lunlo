export const planets = ['Moon', 'Earth', 'Saturn', 'Mars', 'Neptune', 'Jupiter'] as const;
export type Planet = typeof planets[number];
export type Themes = Record<string, Planet>;

const starter = new Map<string, Planet>([['Chemistry', 'Moon'], ['Calculus', 'Saturn'], ['English', 'Earth']]);

export function planetFor(themes: Themes, space: string): Planet {
  return Object.hasOwn(themes, space) && planets.includes(themes[space])
    ? themes[space] : starter.get(space) ?? 'Moon';
}

export function nextPlanet(themes: Themes, spaces: string[]) {
  const used = new Set(spaces.map(name => planetFor(themes, name)));
  return planets.find(name => !used.has(name)) ?? 'Moon';
}
