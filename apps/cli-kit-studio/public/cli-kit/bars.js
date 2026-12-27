#!/usr/bin/env node
// Twenty-four loading states made only of typed characters.
// Watch them:  node bars.js
// Watch one:   node bars.js hearts
// Use one:     const { bar } = require('./bars.js'); process.stdout.write('\r' + bar('hearts', done / total))
//
// Every bar is a function (p, w, f, h) that returns pieces of text: [text, 1] is bright, [text, 0] is dim, [text, 'red'] is red.
// p = 0 to 1, w = width in characters, f = a tick that goes up 30 times a second, h = 0 to 1 after it reaches 100%.
(function (root) {
  const rep = (s, n) => s.repeat(Math.max(0, n));
  const cut = (s, w) => s.slice(0, w);
  // the same input always gives the same number from 0 to 1, so nothing flickers
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  const BARS = {
    // eighths of a block, so it never jumps a whole character
    smooth(p, w) { const n = Math.round(p * w * 8), full = n >> 3, part = n & 7; return [[rep('█', full) + (part ? ' ▏▎▍▌▋▊▉'[part] : ''), 1], [rep('·', w - full - (part ? 1 : 0)), 0]]; },
    // a soft front edge
    fade(p, w) { const x = p * (w + 3); let s = '', n = 0; for (let i = 0; i < w; i++) { const d = x - i; if (d >= 4 || p >= 1) s += '█'; else if (d >= 3) s += '▓'; else if (d >= 2) s += '▒'; else if (d >= 1) s += '░'; else break; n++; } return [[s, 1], [rep('·', w - n), 0]]; },
    // fills from the bottom, and settles as it gets there
    water(p, w, f) { let s = ''; const a = 1.7 * Math.min(1, p * 5) * Math.min(1, (1 - p) * 4); for (let i = 0; i < w; i++) { const v = p * 7 + 1 + a * Math.sin(i * .62 - f * Math.PI * 2 / 40) + a * .5 * Math.sin(i * .29 + f * Math.PI * 2 / 60); s += '▁▂▃▄▅▆▇█'[Math.max(0, Math.min(7, Math.round(v) - 1))]; } return [[s, 1]]; },
    // bricks slide in from the right and stack up
    bricks(p, w) { const n = Math.floor(w / 2), q = p * n, k = Math.min(n, Math.floor(q)), r = q - k, from = 2 * n - 2, at = Math.round(from + (2 * k - from) * Math.min(1, r * 1.25) ** 2); return [[cut(rep('█▌', k) + (k < n ? rep(' ', at - 2 * k) + '█▌' : ''), w).padEnd(w), 1]]; },
    // eats its way across and gets longer
    snake(p, w, f) { const x = Math.min(w - 1, Math.floor(p * w)); let s = ''; for (let i = 0; i < x; i++) s += (i + Math.floor(f / 9)) % 2 ? '~' : '-'; let food = ''; for (let i = x + 1; i < w; i++) food += i % 3 === 2 ? '•' : ' '; return [[s + '@', 1], [food, 0]]; },
    // one more carriage every few percent
    train(p, w, f) { const x = Math.round(p * w), t = rep(Math.floor(f / 9) % 2 ? '[oo]-' : '[••]-', 12) + '[##>'; return [[t.slice(t.length - x), 1], [rep('─', w - x), 0]]; },
    // each one knocks over the next
    domino(p, w) { const x = Math.floor(p * (w + 2)), d = Math.max(0, x - 2), l = Math.min(w, x) - d; return [[rep('▁', d) + rep('/', l), 1], [rep('|', w - d - l), 0]]; },
    // teeth meet behind the slider
    zip(p, w) { const x = Math.floor(p * w); return [[rep('╪', x) + (x < w ? '◆' : ''), 1], [rep(':', w - x - 1), 0]]; },
    // cuts the grass
    mow(p, w, f) { const m = '\\o=o', x = Math.floor(p * w), body = m.slice(Math.max(0, 4 - x)), n = x - body.length; return [[rep('.', Math.max(0, n - 1)) + (n > 0 ? (p < 1 && (f >> 2) % 2 ? "'" : '.') : '') + (p >= 1 ? '....' : body), 1], [rep('"', w - x), 0]]; },
    // a string of lights that twinkles once they're all on
    lights(p, w, f, h) { const out = [], n = Math.floor(w / 2), on = Math.floor(p * n + 1e-9); for (let i = 0; i < n; i++) { out.push(['─', 0]); const tw = h > 0 && (i + (f >> 2)) % 3 === 0; out.push(i < on ? [tw ? '○' : '●', 1] : ['○', 0]); } if (w % 2) out.push([' ', 0]); return out; },
    // burns down to the end
    fuse(p, w, f, h) { if (p >= 1) { const m = h < .18 ? '*' : h < .34 ? '* *' : h < .5 ? '*  ·  *' : '*  · boom ·  *', a = Math.floor((w - m.length) / 2); return [[rep(' ', a) + m + rep(' ', w - a - m.length), 1]]; } const x = Math.floor(p * (w - 1)); return [[rep(' ', x), 1], ['*+x+'[(f >> 1) % 4], 1], [rep('─', w - x - 2), 0], ['●', 1]]; },
    // types what every progress bar means
    almost(p, w, f) { const m = 'i said i was almost there.', x = Math.round(p * w), s = m.padEnd(w).slice(0, x); return x < w ? [[s + '█', 1], [rep('·', w - x - 1), 0]] : [[s, 1]]; },

    // set two
    // eats the dots
    pacman(p, w, f) { const x = Math.min(w - 1, Math.floor(p * w)); let r = ''; for (let i = x + 1; i < w; i++) r += i % 3 === 1 ? '•' : ' '; return p >= 1 ? [[rep('-', w - 1), 0], ['C', 1]] : [[rep('-', x), 0], [(f >> 2) % 2 ? 'C' : 'c', 1], [r, 1]]; },
    // the one everybody knows
    classic(p, w) { const x = Math.round(p * (w - 2)); return [['[' + rep('#', x), 1], [rep('-', w - 2 - x), 0], [']', 1]]; },
    // the ball gets less and less room
    pong(p, w, f) { const x = Math.floor(p * (w - 1)), room = w - 1 - x; if (room < 1) return [[rep('█', w - 1) + '|', 1]]; const span = Math.max(1, room - 1), q = (f * .55) % (2 * span), b = Math.min(room - 1, Math.round(q < span ? q : 2 * span - q)); return [[rep('█', x) + rep(' ', b) + 'o' + rep(' ', room - 1 - b) + '|', 1]]; },
    // noise turns into words
    decode(p, w, f) { const m = cut('worth every second of it..'.padEnd(w, '.'), w), x = Math.floor(p * w); let b = ''; for (let i = x; i < w; i++) b += '#%&$?!/<>*+='[Math.floor(hash(i, f >> 1) * 12)]; return [[cut(m, x), 1], [b, 0]]; },
    // swims across
    fish(p, w, f) { const m = (f >> 3) % 2 ? '><(((º>' : '>-(((º>', x = Math.round(p * w), body = m.slice(Math.max(0, 7 - x)), n = x - body.length; let a = '', b = ''; for (let i = 0; i < w; i++) { const ch = (i + (f >> 2)) % 6 < 3 ? '~' : '-'; if (i < n) a += ch; else if (i >= x) b += ch; } return [[a, 0], [body, 1], [b, 0]]; },
    // lives in a video game
    hearts(p, w) { const all = Math.floor(w / 2), n = Math.floor(p * all + 1e-6); return [[rep('♥ ', n), 1], [rep('♡ ', all - n) + rep(' ', w % 2), 0]]; },
    // prints, then gets scanned
    barcode(p, w, f, h) { const x = Math.floor(p * w), at = h > .1 && h < .75 ? Math.floor((h - .1) / .65 * w) : -1, code = '▌▏█▌▎▌▏██▌▏▎█▌▌▏█▎▌██▏▌▎█▌'; return Array.from({ length: w }, (_, i) => i === at ? ['│', 'red'] : i < x ? [code[i % 26], 1] : ['·', 0]); },
    // the cell that is charging blinks
    battery(p, w, f) { const cells = Math.floor((w - 2) / 3), n = Math.floor(p * cells + 1e-6), a = [['[', 1]]; for (let i = 0; i < cells; i++) { const on = i < n || (i === n && (f >> 3) % 2); a.push([on ? '██' : '░░', on ? 1 : 0]); if (i < cells - 1) a.push([' ', 0]); } return [...a, [']▪', 1], [rep(' ', w - cells * 3 - 2), 0]]; },
    // dances until it is done
    disco(p, w, f) { const x = Math.round(p * w); let a = ''; for (let i = 0; i < x; i++) { const v = (Math.sin(f * Math.PI * 2 / 20 + i * 1.9) + Math.sin(f * Math.PI * 2 / 30 + i * .8) + 2) / 4; a += '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(v * 8))]; } return [[a, 1], [rep('▁', w - x), 0]]; },
    // a strike every time
    bowling(p, w, f, h) { const lane = w - 5; if (p >= 1) { const pins = h < .15 ? '\\/i\\/' : h < .3 ? '_\\_/_' : '_____', a = Math.floor((w - 9) / 2); return h < .45 ? [[rep('_', lane), 0], [pins, 1]] : [[rep('_', a), 0], [' strike! ', 1], [rep('_', w - 9 - a), 0]]; } const x = Math.min(lane - 1, Math.floor(p * lane)); return [[rep('_', x), 0], ['●', 1], [rep('_', lane - x - 1), 0], ['iiiii', 1]]; },
    // kernels pop in no particular order
    popcorn(p, w) { const n = Math.floor(p * w + 1e-6), order = [...Array(w).keys()].sort((a, b) => hash(a, 4) - hash(b, 4)); return order.map((_, i) => { const r = order.indexOf(i); return r >= n ? ['.', 0] : [p < 1 && r === n - 1 ? '*' : hash(i, 9) > .5 ? 'O' : 'o', 1]; }); },
    // louder and louder
    volume(p, w) { const x = Math.round(p * w); let s = ''; for (let i = 0; i < w; i++) s += '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(i / w * 8))]; return [[s.slice(0, x), 1], [s.slice(x), 0]]; },
  };

  // one bar as a string, ready to print
  const bar = (name, p, w = 26, f = Math.floor(Date.now() / 1000 * 30), h = 0) => BARS[name](Math.max(0, Math.min(1, p)), w, f, h).map(([s, on]) => (!s ? '' : on === 'red' ? `\x1b[31m${s}\x1b[39m` : on ? s : `\x1b[2m${s}\x1b[22m`)).join('');

  // the timing used in the videos: seconds for one run, and how far along it is at the start
  const RUN = { smooth: [12, .50], fade: [4, .30], water: [12, .44], bricks: [12, .36], snake: [6, .52], train: [6, .60], domino: [4, .42], zip: [6, .30], mow: [6, .24], lights: [12, .62], fuse: [12, .46], almost: [12, .56],
    pacman: [12, .42], classic: [12, .30], pong: [12, .36], decode: [6, .40], fish: [12, .52], hearts: [6, .48], barcode: [6, .42], battery: [6, .56], disco: [12, .60], bowling: [4, .34], popcorn: [6, .30], volume: [4, .50] };
  const at = (name, t) => { const [secs, off] = RUN[name], u = (t / secs + off) % 1; return { p: Math.min(1, u / .86), h: Math.max(0, (u - .86) / .14) }; };

  // loops over items and draws a bar while it goes:  for await (const x of track(items, 'hearts')) ...
  async function* track(items, name = 'classic', width = 26) {
    const list = Array.isArray(items) ? items : [...items], out = process.stderr;
    if (!BARS[name]) throw new Error(`No loading state called "${name}". Try one of these: ${Object.keys(BARS).join(', ')}`);
    if (!out.isTTY) { yield* list; return; }
    const show = n => { const p = list.length ? n / list.length : 1; out.write(`\r\x1b[2K${bar(name, p, width)} ${(Math.floor(p * 100 + 1e-9) + '%').padStart(4)}`); };
    const quit = () => { out.write('\n\x1b[?25h'); process.removeListener('SIGINT', quit); if (!process.listenerCount('SIGINT')) process.kill(process.pid, 'SIGINT'); };
    let n = 0; if (!process.listenerCount('SIGINT')) process.on('SIGINT', quit); out.write('\x1b[?25l'); show(0);
    try { for (const x of list) { yield x; show(++n); } } finally { process.removeListener('SIGINT', quit); out.write('\n\x1b[?25h'); }
  }

  root.BARS = BARS; root.BAR_RUN = RUN; root.barAt = at;
  if (typeof module !== 'undefined') {
    module.exports = { BARS, bar, track };
    if (require.main === module) {
      const all = Object.keys(BARS), pick = process.argv[2], out = process.stdout;
      if (pick && !BARS[pick]) { console.log(`No bar called "${pick}". Try one of these:\n${all.join(', ')}`); process.exit(1); }
      const row = (n, t) => { const { p, h } = at(n, t); return `${n.padEnd(8)} ${bar(n, p, 26, Math.floor(t * 30), h)} ${(Math.floor(p * 100 + 1e-9) + '%').padStart(4)}`; };
      // all 24 side by side or in one tall column if they fit, otherwise twelve at a time
      const page = t => {
        if (pick) return [row(pick, t)];
        if ((out.columns || 80) >= 85) return all.slice(0, 12).map((n, i) => row(n, t) + '    ' + row(all[i + 12], t));
        if ((out.rows || 24) >= 27) return all.map(n => row(n, t));
        const from = Math.floor(t / 12) % 2 * 12; return all.slice(from, from + 12).map(n => row(n, t));
      };
      if (!out.isTTY) { console.log(all.map(n => row(n, 0)).join('\n')); process.exit(0); }
      const t0 = Date.now(); let up = 0;
      const show = () => { const lines = page((Date.now() - t0) / 1000); out.write((up ? `\x1b[${up}A\r` : '\n') + lines.map(l => l + '\x1b[K\n').join('') + '\x1b[J'); up = lines.length; };
      out.write('\x1b[?25l'); show(); const id = setInterval(show, 1000 / 30);
      const stop = () => { clearInterval(id); show(); out.write('\x1b[?25h'); process.exit(0); };
      process.on('SIGINT', stop); process.on('SIGTERM', stop);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
