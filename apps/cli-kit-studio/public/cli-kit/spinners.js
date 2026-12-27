#!/usr/bin/env node
// Twenty-three spinners for agents, one per state. The frames live in spinners.json.
// Watch them:  node spinners.js
// Watch one:   node spinners.js searching
// Use one:     const { spin } = require('./spinners.js'); const stop = spin('searching', 'the docs'); stop('Found it');
const spinners = require('./spinners.json');
const out = process.stdout, dim = s => `\x1b[2m${s}\x1b[22m`;

// the frame a spinner shows after ms milliseconds
const frame = (name, ms) => { const { frames, interval } = spinners[name]; return frames[Math.floor(ms / interval) % frames.length]; };

// starts a spinner and gives back a function that stops it
function spin(name, detail = '') {
  if (!spinners[name]) throw new Error(`No spinner called "${name}". Try one of these: ${Object.keys(spinners).join(', ')}`);
  const { verb, interval } = spinners[name], t0 = Date.now();
  if (!out.isTTY) { console.log(`${verb} ${detail}`); return (said = 'Done') => console.log(said); }
  const show = () => out.write(`\r\x1b[2K${frame(name, Date.now() - t0)}  ${verb} ${dim(detail)}`);
  out.write('\x1b[?25l'); show();
  const id = setInterval(show, interval);
  const quit = () => { clearInterval(id); out.write('\n\x1b[?25h'); process.removeListener('SIGINT', quit); if (!process.listenerCount('SIGINT')) process.kill(process.pid, 'SIGINT'); };
  if (!process.listenerCount('SIGINT')) process.on('SIGINT', quit);
  return (said = 'Done', mark = '✔') => { clearInterval(id); process.removeListener('SIGINT', quit); out.write(`\r\x1b[2K${mark}  ${said}\n\x1b[?25h`); };
}

module.exports = { spinners, frame, spin };

if (require.main === module) {
  const all = Object.keys(spinners), pick = process.argv[2];
  if (pick && !spinners[pick]) { console.log(`No spinner called "${pick}". Try one of these:\n${all.join(', ')}`); process.exit(1); }
  const names = pick ? [pick] : all;
  const row = (n, ms) => { const s = spinners[n]; return frame(n, ms) + ' '.repeat(6 - s.frames[0].length) + s.verb.padEnd(18) + dim(n); };
  // everything in one column if it fits, otherwise twelve at a time
  const page = ms => { if (names.length < (out.rows || 24) - 2) return names.map(n => row(n, ms)); const from = Math.floor(ms / 8000) % 2 * 12; return names.slice(from, from + 12).map(n => row(n, ms)); };
  if (!out.isTTY) { console.log(names.map(n => row(n, 0)).join('\n')); process.exit(0); }
  const t0 = Date.now(); let up = 0;
  const show = () => { const lines = page(Date.now() - t0); out.write((up ? `\x1b[${up}A\r` : '\n') + lines.map(l => l + '\x1b[K\n').join('') + '\x1b[J'); up = lines.length; };
  out.write('\x1b[?25l'); show(); const id = setInterval(show, 50);
  const stop = () => { clearInterval(id); show(); out.write('\x1b[?25h'); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
}
