// Key faces 144x144, white and black.
// Text is drawn as Lato outlines; icons and people are our own drawings, emoji are Noto (OFL) or come from the system, no Slack logo.
// No rgba(), filters, clipPath or patterns (Stream Dock does not draw them).
(function (g) {
  const F = typeof module !== 'undefined' ? require('./font.js') : g.FONT;
  const THEME = {
    light: { card: '#FFFFFF', line: '#DDDDDD', text: '#1D1C1D', sub: '#616061', on: '#4A154B', onInk: '#FFFFFF', onSub: '#DCC9DD', badge: '#CD2553', go: '#007A5A', link: '#1264A3', online: '#007A5A', warn: '#ECB22E' },
    dark: { card: '#1A1D21', line: '#3A3D42', text: '#F2F2F3', sub: '#ABABAD', on: '#6B2A70', onInk: '#FFFFFF', onSub: '#E6D3E8', badge: '#D92B5C', go: '#007A5A', link: '#36A6DE', online: '#2BAC76', warn: '#ECB22E' }
  };
  let C = THEME.light;
  const n1 = (v) => +v.toFixed(2);
  function width(s, size, f = 'txt') { let w = 0; for (const c of String(s)) w += (F[f][c] || [300])[0]; return w * size / 1000; }
  function text(s, x, y, size, fill, f = 'txt', anchor = 0) {
    let cx = 0, out = ''; const k = size / 1000; x -= width(s, size, f) * anchor;
    for (const c of String(s)) { const q = F[f][c]; if (!q) { cx += 300; continue; } if (q[1]) out += `<path transform="translate(${n1(x + cx * k)} ${n1(y)}) scale(${+k.toFixed(4)} ${-k.toFixed(4)})" d="${q[1]}"/>`; cx += q[0]; }
    return `<g fill="${fill}">${out}</g>`;
  }
  const fit = (s, max, size, f) => Math.min(size, size * max / width(s, size, f));
  function cut(s, size, max) { if (width(s, size) <= max) return s; while (s && width(s + '…', size) > max) s = s.slice(0, -1); return s.trimEnd() + '…'; }
  const label = (s, x, y, size, fill, anchor = 0, max = 126, min = 18) => { const z = Math.max(min, fit(s, max, size)); return text(cut(s, z, max), x, y, z, fill, 'txt', anchor); };
  const rect = (x, y, w, h, fill, r = 0) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const put = (s, x, y, size, box = 48) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${+(size / box).toFixed(3)})">${s}</g>`;
  const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const R = 10, corners = `<path d="M0 0H${R}Q0 0 0 ${R}ZM144 0V${R}Q144 0 ${144 - R} 0ZM144 144H${144 - R}Q144 144 144 ${144 - R}ZM0 144V${144 - R}Q0 144 ${R} 144Z" fill="#000000"/>`;
  const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="144" height="144" viewBox="0 0 144 144">${rect(0, 0, 144, 144, bg)}${body}${corners}</svg>`;
  const hm = (m) => m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + m % 60 + 'm' : '');

  // who: { name, img (data URL) or none }. A photo gets round corners by painting over them; without one, the first letter
  const TONES = ['#7C3085', '#1264A3', '#007A5A', '#B5501B', '#A8325A', '#3F5C9A'];
  function avatar(who, x, y, s) {
    const r = s * .22, e = x + s, b = y + s, m = n1;
    if (who.hash) return rect(x, y, s, s, C.link, m(r)) + text('#', x + s / 2, y + s * .76, s * .74, C.card, 'num', .5);
    if (who.img) return `<image x="${m(x)}" y="${m(y)}" width="${s}" height="${s}" href="${who.img}" xlink:href="${who.img}"/><path d="M${m(x - .5)} ${m(y - .5)}H${m(x + r)}Q${m(x)} ${m(y)} ${m(x)} ${m(y + r)}H${m(x - .5)}ZM${m(e + .5)} ${m(y - .5)}V${m(y + r)}H${m(e)}Q${m(e)} ${m(y)} ${m(e - r)} ${m(y)}V${m(y - .5)}ZM${m(e + .5)} ${m(b + .5)}H${m(e - r)}V${m(b)}Q${m(e)} ${m(b)} ${m(e)} ${m(b - r)}H${m(e + .5)}ZM${m(x - .5)} ${m(b + .5)}V${m(b - r)}H${m(x)}Q${m(x)} ${m(b)} ${m(x + r)} ${m(b)}V${m(b + .5)}Z" fill="${C.card}"/>`;
    const ch = ([...String(who.name || '')].find(c => F.txt[c] && c !== ' ') || '?').toUpperCase(), t = TONES[[...String(who.name || '')].reduce((a, c) => a + c.codePointAt(0), 0) % TONES.length];
    return rect(x, y, s, s, t, m(r)) + text(ch, x + s / 2, y + s * .7, s * .56, '#FFFFFF', 'txt', .5);
  }

  // emoji picture: a PNG data URL that the settings window drew with the system emoji font
  const emo = (href, x, y, s) => `<image x="${x}" y="${y}" width="${s}" height="${s}" href="${href}" xlink:href="${href}"/>`;
  const bell = (c, off, bg) => `<path d="M24 5C15 5 11 12 11 20C11 29 6 31 6 35H42C42 31 37 29 37 20C37 12 33 5 24 5Z" fill="${c}"/><path d="M18 39H30Q29 45 24 45T18 39Z" fill="${c}"/>` + (off ? line('M7 5L41 43', bg, 9) + line('M7 5L41 43', c, 4) : '');
  const lock = (c) => line('M15 22V15C15 9 19 6 24 6S33 9 33 15V22', c, 5) + rect(9, 21, 30, 23, c, 5);
  const badge = (n, right, y, h) => { const s = n > 99 ? '99+' : String(n), z = h * .68, w = Math.max(h, width(s, z, 'num') + h * .55); return rect(right - w - 4, y - 4, w + 8, h + 8, C.card, h / 2 + 4) + rect(right - w, y, w, h, C.badge, h / 2) + text(s, right - w / 2, y + h * .745, z, '#FFFFFF', 'num', .5); };

  function dms(o) { // o: title, n, from [{ name, img } or { hash }], newest first
    const title = text(o.title || 'DMs', 10, 32, 24, C.text);
    if (!o.n) return svg(C.card, title + line('M47 73L65 91L99 53', C.online, 11) + text('All read', 72, 129, 21, C.sub, 'txt', .5));
    const s = o.n > 99 ? '99+' : String(o.n), z = fit(s, 104, 58, 'num'), w = Math.max(64, width(s, z, 'num') + 30), f = o.from.slice(0, 3), a = 32, gap = 7, x0 = 72 - (f.length * a + (f.length - 1) * gap) / 2;
    return svg(C.card, title + rect(72 - w / 2, 41, w, 57, C.badge, 18) + text(s, 72, 69.5 + z * .36, z, '#FFFFFF', 'num', .5) + f.map((w, i) => avatar(w, x0 + i * (a + gap), 105, a)).join(''));
  }
  function person(o) { // o: name, img, n, online (null = not known)
    const pres = o.online == null ? '' : dot(108, 88, 14, C.card) + (o.online ? dot(108, 88, 9.5, C.online) : dot(108, 88, 9.5, C.sub) + dot(108, 88, 5, C.card));
    return svg(C.card, avatar(o, 27, 12, 84) + pres + (o.n ? badge(o.n, 137, 7, 40) : '') + label(width(o.name, 20) > 126 ? o.name.split(' ')[0] : o.name, 72, 129, 24, o.n ? C.text : C.sub, .5)); // a long name shows the first name only
  }
  function app(o) { // o: name, img, n
    const i = o.name.lastIndexOf(' '), two = width(o.name, 20) > 126 && i > 0, s = two ? 58 : 70, mine = o.n ? badge(o.n, 137, 7, 40) : '', pic = avatar(o, 72 - s / 2, two ? 14 : 18, s) + mine;
    return svg(C.card, pic + (two ? label(o.name.slice(0, i), 72, 99, 22, C.text, .5) + label(o.name.slice(i + 1), 72, 126, 22, C.text, .5) : label(o.name, 72, 126, 23, C.text, .5)));
  }
  function status(o) { // o: img, name, on, left (minutes, 0 = until cleared)
    if (!o.on || !o.left) { // off, or on until cleared: one picture and the name, two lines if it is long
      const bg = o.on ? C.on : C.card, ink = o.on ? C.onInk : C.text, i = o.name.lastIndexOf(' ');
      if (width(o.name, 20) <= 126 || i < 0) return svg(bg, emo(o.img, 39, 18, 66) + label(o.name, 72, 125, 22, ink, .5));
      return svg(bg, emo(o.img, 45, 13, 54) + label(o.name.slice(0, i), 72, 100, 22, ink, .5) + label(o.name.slice(i + 1), 72, 126, 22, ink, .5));
    }
    const v = hm(o.left);
    return svg(C.on, emo(o.img, 10, 9, 38) + text('Status', 57, 35, 21, C.onSub) + text(v, 72, 93, fit(v, 124, 46, 'num'), C.onInk, 'num', .5) + label(o.name, 72, 128, 22, C.onInk, .5));
  }
  function snooze(o) { // o: state on|pick|off, min, until, tomorrow
    if (o.state === 'on') return svg(C.card, put(bell(C.text), 39, 16, 66) + text('Alerts on', 72, 125, 22, C.text, 'txt', .5));
    if (o.state === 'pick') { const v = o.tomorrow ? '9:00' : hm(o.min); return svg(C.card, text(o.tomorrow ? 'Pause until' : 'Pause for', 10, 31, 22, C.sub) + text(v, 72, 82, fit(v, 124, 48, 'num'), C.text, 'num', .5) + rect(10, 98, 124, 36, C.go, 8) + text('Pause', 72, 123.5, 22, '#FFFFFF', 'txt', .5)); }
    const v = hm(o.min);
    return svg(C.on, put(bell(C.onInk, true, C.on), 10, 8, 36) + text('Paused', 55, 35, 21, C.onSub) + text(v, 72, 93, fit(v, 124, 46, 'num'), C.onInk, 'num', .5) + label('until ' + o.until, 72, 128, 22, C.onInk, .5));
  }
  function channel(o) { // o: name, closed, n
    const x = 72, mark = o.closed ? put(lock(C.link), x - 31, 15, 62) : text('#', x, 80, 92, C.link, 'num', .5), p = o.name.split('-'), mine = o.n ? (o.n > 9 ? badge(o.n, 139, 5, 31) : badge(o.n, 137, 7, 40)) : '';
    if (width(o.name, 20) <= 126 || p.length < 2) return svg(C.card, mark + mine + label(o.name, 72, 122, 24, C.text, .5));
    // long names break at a hyphen
    let a = p.shift(); while (p.length > 1 && width(a + '-' + p[0], 21) <= 122) a += '-' + p.shift();
    return svg(C.card, put(mark, x * .3, 0, 100.8, 144) + mine + label(a + '-', 72, 104, 21, C.text, .5) + label(p.join('-'), 72, 129, 21, C.text, .5));
  }
  const notice = (a, b) => svg(C.card, `<path d="M72 20L101 70H43Z" fill="${C.warn}" stroke="${C.warn}" stroke-width="7" stroke-linejoin="round"/>` + rect(68.5, 35, 7, 20, '#1D1C1D', 3) + rect(68.5, 60, 7, 7, '#1D1C1D', 3.5) + label(a, 72, 103, 21, C.text, .5) + label(b, 72, 128, 19, C.link, .5));
  // small mark in the corner: old data, Slack did not answer
  const stale = (s) => s.replace(corners, dot(130, 14, 9, C.card) + dot(130, 14, 6, C.warn) + corners);
  const X = { internals: { rect, text, label, fit, put, bell, hm, width, colors: () => C }, dms, app, person, status, snooze, channel, notice, stale, hm, theme(n) { C = THEME[n]; } };
  if (typeof module !== 'undefined') module.exports = X; else g.SLK = X;
})(this);
