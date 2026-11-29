const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function loadConsentBulk() {
  const { transformWithEsbuild } = await import('vite');
  const source = fs.readFileSync(path.resolve(__dirname, '../../lib/consent-bulk.ts'), 'utf8');
  const compiled = await transformWithEsbuild(source, 'consent-bulk.ts', { loader: 'ts', format: 'cjs' });
  const module = { exports: {} };
  vm.runInNewContext(compiled.code, { module, exports: module.exports }, { filename: 'consent-bulk.ts' });
  return module.exports;
}

module.exports = { loadConsentBulk };
