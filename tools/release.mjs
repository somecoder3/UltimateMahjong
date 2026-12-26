// npm run release 1.0.1 → setzt die Version überall, damit installierte Apps das Update bekommen.
import fs from 'node:fs'; const v = process.argv[2]; if (!/^\d+\.\d+\.\d+$/.test(v || '')) throw Error('Version angeben, z. B. 1.0.1');
const sub = (f, r, t) => fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(r, t));
sub('sw.js', /umj-[\d.]+/, 'umj-' + v); sub('js/app.js', /VERSION = '[\d.]+'/, `VERSION = '${v}'`); sub('package.json', /"version": "[\d.]+"/, `"version": "${v}"`); console.log('Version', v);
