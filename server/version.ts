import { readFileSync } from 'node:fs';

declare const __APP_VERSION__: string | undefined;

function readPackageVersion(): string {
  try {
    const raw = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    const pkg = JSON.parse(raw) as { version?: unknown };
    if (typeof pkg.version === 'string' && pkg.version.trim().length > 0) {
      return pkg.version.trim();
    }
  } catch {
    // Fallback below if package.json cannot be read from runtime path
  }
  return '0.0.0-dev';
}

export const SERVER_APP_VERSION: string =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim().length > 0
    ? __APP_VERSION__.trim()
    : readPackageVersion();
