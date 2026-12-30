/**
 * Production build script for the authoritative Node.js + Socket.io server (Hito 7A).
 * Bundles `/server/index.ts` together with `/src/engine` into `/dist-server/index.mjs`
 * ready to execute on Render/Koyeb via `npm run start:server`.
 */
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

await build({
  entryPoints: [path.join(ROOT, 'server', 'index.ts')],
  outfile: path.join(ROOT, 'dist-server', 'index.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  sourcemap: true,
  logLevel: 'info',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
});
