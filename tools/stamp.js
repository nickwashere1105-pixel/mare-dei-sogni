// node tools/stamp.js: run it before every release. It writes a stamp after the name of each file loaded by the pages (x.js?v=abc), so a browser never mixes old files with new ones
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), files = fs.readdirSync(R).filter((f) => /\.(js|css)$/.test(f)).sort(), h = require('crypto').createHash('sha1'); for (const f of files) h.update(fs.readFileSync(path.join(R, f)));
const v = h.digest('hex').slice(0, 8); for (const f of ['game.html', 'index.html']) { const p = path.join(R, f), s = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, s.replace(/((?:src|href)="(?!https?:|vendor\/)[\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${v}"`)); } console.log('stamp', v);
