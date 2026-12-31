// Touch strip 200x100 for Snooze: the same calls as render.js.
'use strict';
module.exports = (KEY) => {
    const { rect, text, label, fit, put, bell, hm, width, colors } = KEY.internals;
    const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">${rect(0, 0, 200, 100, bg)}${body}</svg>`;
    const mark = (c) => `<circle cx="188" cy="12" r="9" fill="${c.card}"/><circle cx="188" cy="12" r="6" fill="${c.warn}"/>`;
    const big = (v, fill) => text(v, 74, 76, fit(v, 116, 44, 'num'), fill, 'num');
    return {
        theme: KEY.theme,
        snooze(o) {
            const C = colors();
            if (o.state === 'on') return svg(C.card, put(bell(C.text), 12, 24, 52) + label('Alerts on', 74, 58, 25, C.text, 0, 116));
            if (o.state === 'pick') { const v = o.tomorrow ? '9:00' : hm(o.min); return svg(C.card, put(bell(C.go), 12, 24, 52) + label(o.tomorrow ? 'Pause until' : 'Pause for', 74, 32, 21, C.sub, 0, 116) + big(v, C.text)); }
            return svg(C.on, put(bell(C.onInk, true, C.on), 12, 24, 52) + label('until ' + o.until, 74, 32, 21, C.onInk, 0, 116) + big(hm(o.min), C.onInk));
        },
        notice(a, b) {
            const C = colors();
            return svg(C.card, `<path d="M38 26L62 68H14Z" fill="${C.warn}" stroke="${C.warn}" stroke-width="7" stroke-linejoin="round"/>` + rect(34.8, 38, 6.4, 17, '#1D1C1D', 3) + rect(34.8, 59, 6.4, 6.4, '#1D1C1D', 3.2) + label(a, 78, 46, 21, C.text, 0, 114, 14) + label(b, 78, 71, 17, C.link, 0, 114, 13));
        },
        stale: (s) => s.replace('</svg>', mark(colors()) + '</svg>'),
    };
};
