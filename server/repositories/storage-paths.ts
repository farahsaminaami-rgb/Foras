import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export interface StoragePaths {
  opportunitiesFile?: string;
  applicationsFile?: string;
}

/**
 * Locate a JSON data file under the project's `data/` directory.
 * Walks up from the current working directory so the built server
 * (cwd = `.output` under `nuxt preview`) finds the same files as dev
 * (cwd = project root). Falls back to `<cwd>/data/<fileName>` when no
 * existing file is found (writes create the directory as needed).
 */
export function resolveDataFile(fileName: string): string {
  let dir = process.cwd();
  for (;;) {
    const candidate = join(dir, 'data', fileName);
    if (existsSync(candidate)) {
      return candidate;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return resolve(process.cwd(), 'data', fileName);
}
