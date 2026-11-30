// Drop real artwork at src/assets/tutorial/ (sticky-note.svg first); it is picked up here by file name.
const files = import.meta.glob('/src/assets/tutorial/*.{svg,png,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

const byName = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!, url]))

/** URL of a tutorial asset by file name, or undefined when it has not been added. The .svg falls back to a .png of the same name. */
export const tutorialAsset = (name: string): string | undefined =>
  byName[name] ?? byName[name.replace(/\.svg$/, '.png')] ?? byName[name.replace(/\.svg$/, '.jpg')]
