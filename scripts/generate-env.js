const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const envPath = path.join(root, '.env');
const outPath = path.join(root, 'src/config/env.generated.ts');

const defaults = {
  API_URL: 'http://localhost:8000',
  PRODUCTION_API_URL: 'https://optimised-edge-device-machine-learning.onrender.com',
};

/** @type {Record<string, string>} */
const vars = {...defaults};

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      continue;
    }
    vars[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
}

const content = `/* eslint-disable */
// Auto-generated from .env — run \`npm run generate-env\` after editing .env

export const API_URL = ${JSON.stringify(vars.API_URL ?? defaults.API_URL)};
export const PRODUCTION_API_URL = ${JSON.stringify(vars.PRODUCTION_API_URL ?? defaults.PRODUCTION_API_URL)};
`;

fs.mkdirSync(path.dirname(outPath), {recursive: true});
fs.writeFileSync(outPath, content);
console.log('Generated src/config/env.generated.ts');
