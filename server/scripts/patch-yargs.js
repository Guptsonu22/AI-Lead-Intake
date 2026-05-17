/**
 * scripts/patch-yargs.js
 * Postinstall patch: removes "type": "module" from yargs package.json.
 *
 * WHY: yargs@17.7.2 declares "type": "module" but its ./yargs entry file
 * uses require(), which crashes on Node.js v22+ when loaded as ESM.
 * This patch makes yargs load as CommonJS, fixing the startup crash.
 *
 * This script runs automatically after every `npm install` via postinstall hook.
 */

const fs = require('fs');
const path = require('path');

const yargsPackagePath = path.join(__dirname, '..', 'node_modules', 'yargs', 'package.json');

if (!fs.existsSync(yargsPackagePath)) {
  console.log('ℹ️  yargs not found in node_modules — skipping patch.');
  process.exit(0);
}

try {
  const pkg = JSON.parse(fs.readFileSync(yargsPackagePath, 'utf-8'));

  if (pkg.type === 'module') {
    delete pkg.type;
    fs.writeFileSync(yargsPackagePath, JSON.stringify(pkg, null, 2), 'utf-8');
    console.log('✅ Patched yargs: removed "type": "module" — Node.js v26 compatibility fixed.');
  } else {
    console.log('ℹ️  yargs already patched or does not need patching.');
  }
} catch (err) {
  console.error('⚠️  Could not patch yargs:', err.message);
  // Non-fatal — don't block install
  process.exit(0);
}
