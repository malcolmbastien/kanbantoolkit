// The Node entry, as one JavaScript file — plus the backup worker it starts.
//
// The runtime image carries the bundle, not the TypeScript source and not tsx. The packages the
// bundle leaves external (`hono`, `@hono/node-server`, `ws`, and the S3 client and presigner for
// card files) are the ones the server calls at runtime, installed beside it as production
// dependencies; the S3 SDK is CommonJS that `require`s Node built-ins, which an ESM bundle cannot
// do. Node's own built-ins stay external automatically. `dist/server.js` is the entry
// `npm run server` and the image's CMD run; `dist/backup-worker.js` is the worker thread Admin's
// backups run in, beside it so `import.meta.url` resolves it in the installed image.
import { mkdirSync } from 'node:fs'
import { build } from 'esbuild'

mkdirSync('dist', { recursive: true })

const shared = {
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node26',
  external: ['hono', '@hono/node-server', 'ws', '@aws-sdk/client-s3', '@aws-sdk/s3-request-presigner'],
  logLevel: 'info',
}

await Promise.all([
  build({ ...shared, entryPoints: ['server/index.node.ts'], outfile: 'dist/server.js' }),
  build({ ...shared, entryPoints: ['server/backup-worker.ts'], outfile: 'dist/backup-worker.js' }),
])
