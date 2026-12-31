// Slack Keys - direct messages, status and notification pause on Stream Dock keys and knobs.
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const KEY = require('./render'), STRIP = require('./strip')(KEY);
let R = KEY; // image() draws a key or, for a dial, the 200x100 touch strip
const slack = require('./slack');
const secret = require('./secret');
const EMOJI = require('./emoji');

// ---------- log (never the token, names or texts) ----------
const logDir = path.join(__dirname, 'log');
try { fs.mkdirSync(logDir, { recursive: true }); } catch (_) {}
const logFile = path.join(logDir, 'plugin.log');
try { if (fs.statSync(logFile).size > 512 * 1024) fs.unlinkSync(logFile); } catch (_) {}
function log(...a) {
    try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')}\n`); } catch (_) {}
}
process.on('uncaughtException', e => log('uncaught', String(e && e.stack || e)));
process.on('unhandledRejection', e => log('unhandled', String(e && e.stack || e)));

const arg = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
const port = arg('-port') || process.argv[3];
const pluginUUID = arg('-pluginUUID') || process.argv[5];
const registerEvent = arg('-registerEvent') || process.argv[7];

const PREFIX = 'com.diy.chatkeys.';
const DEFAULTS = { dms: { channels: [] }, person: {}, status: { emoji: EMOJI[0][1], text: EMOJI[0][2], clear: EMOJI[0][3], style: 'slack' }, snooze: {}, channel: { count: true }, app: {} };
const HOLD_MS = 500;
const REFRESH_MS = 20000;
const PRESENCE_MS = 60000;
const IMS_MS = 5 * 60000;    // how often the list of chats is read again
const PER_ROUND = 12;        // chats asked per refresh: Slack allows about 50 such calls a minute
const ROOMS_PER_ROUND = 6;
const PICK_MS = 6000;
const LISTS_MS = 10 * 60000;
const STEPS = { long: [30, 60, 120, 240, -1], short: [15, 30, 45, 60] }; // -1: tomorrow at 9:00
const NOTICE = {
    setup: ['Set up Slack', 'Open settings'], loading: ['Connecting', 'to Slack'], auth: ['Check token', 'Open settings'], access: ['No access', 'Open settings'],
    offline: ['No connection', 'Trying again'], busy: ['Slack is busy', 'Trying again'], secret: ['Enter token', 'Open settings'], person: ['Choose person', 'Open settings'], channel: ['Choose channel', 'Open settings'], app: ['Choose app', 'Open settings'],
};

// ---------- state ----------
const contexts = new Map();   // context -> { kind, settings, lastSvg, timer, held, multiDone }
const inspectors = new Map(); // context -> action (open settings windows)
let seen = {};                // channel id -> time: used only when Slack sends no last read mark
const rooms = new Map();      // channel id -> { id, name, n, at, asked }
let noHistory = false;        // the token may not look into channels
let cfg = { token: '', theme: 'light', open: 'app', steps: 'long' }; // token: encrypted by Windows
let token = '';               // plain, only in memory
let link = null;              // { user, team, name } once Slack has accepted the token
let state = 'loading';        // ok | setup | loading | auth | access | offline | busy | secret
let ims = new Map(), imsAt = 0; // chat id -> { id, user, n, at, asked }
const people = new Map();     // user id -> { id, name, photo, img, online, seen, asked }
let mine = null;              // my status: { text, emoji, until }
let dnd = null;               // { snooze, quiet }: end times, 0 = off
let pick = null;              // the pause being chosen: { i, until }
let lists = { people: null, apps: null, channels: null, at: 0, error: '' };
const alerts = {};            // context -> { lines, until }
let loaded = false, era = 0, running = null, again = false, lastRun = 0, waitUntil = 0, needed = '';

const setState = (s) => { if (s !== state) { log('state', s); state = s; } };
const visible = (kind) => [...contexts.values()].filter(c => c.kind === kind);
function cleanConfig(c) {
    c = Object.assign({}, cfg, c);
    return { token: String(c.token || '').slice(0, 8000), theme: c.theme === 'dark' ? 'dark' : 'light', open: c.open === 'web' ? 'web' : 'app', steps: c.steps === 'short' ? 'short' : 'long' };
}
const save = () => send({ event: 'setGlobalSettings', context: pluginUUID, payload: { cfg, seen } });

async function load(g) {
    if (loaded) return;
    loaded = true;
    cfg = cleanConfig(g.cfg || {});
    if (g.seen && typeof g.seen === 'object') for (const [k, v] of Object.entries(g.seen)) if (isId(k) && v > 0) seen[k] = +v;
    R.theme(cfg.theme);
    const my = era;
    if (cfg.token) {
        let plain = '';
        try { plain = await secret.unprotect(cfg.token); } catch (e) { log('unprotect', String(e)); }
        if (my !== era) return; // the user has saved a new token meanwhile
        token = plain;
        if (!token) { setState('secret'); drawAll(); broadcast(); return; }
    }
    refresh();
}
function reset() { // another token
    era++; link = null; ims = new Map(); imsAt = 0; people.clear(); rooms.clear(); noHistory = false; mine = null; dnd = null; pick = null; waitUntil = 0; needed = '';
    lists = { people: null, apps: null, channels: null, at: 0, error: '' };
}

// ---------- Slack ----------
const asking = new Map(); // two keys may need the same person at once
function know(t, id, my) { // name and photo, read once
    if (people.has(id)) return;
    const key = my + id;
    if (!asking.has(key)) asking.set(key, (async () => {
        const u = Object.assign({ img: '', online: null, asked: 0 }, await slack.user(t, id));
        if (my !== era) return;
        people.set(id, u);
        if (u.photo) slack.photo(u.photo).then(img => { u.img = img; drawAll(); }, () => {});
    })().finally(() => asking.delete(key)));
    return asking.get(key);
}
const chosen = (s) => (Array.isArray(s.channels) ? s.channels : []).filter(c => c && isId(c.id));
function watched() { // channels on keys with the counter on, and those added to a DMs key
    const out = new Map();
    for (const c of contexts.values()) {
        if (c.kind === 'channel' && isId(c.settings.channel) && c.settings.count !== false) out.set(c.settings.channel, c.settings.name);
        if (c.kind === 'dms') for (const x of chosen(c.settings)) out.set(x.id, x.name);
    }
    return [...out].map(([id, name]) => ({ id, name: String(name || '') }));
}
async function refresh(force) {
    if (!loaded || state === 'secret') return;
    if (running) { again = again || !!force; return; }
    if (!token) { setState('setup'); drawAll(); broadcast(); return; }
    if (Date.now() < waitUntil) return;
    const my = era, t = token, now = Date.now();
    lastRun = now;
    running = (async () => {
        if (!link) { const l = await slack.me(t); if (my !== era) return; link = l; }
        const humans = [...new Set(visible('person').map(c => c.settings.user).filter(isId))], persons = [...new Set([...humans, ...visible('app').map(c => botOf(c.settings)).filter(isId)])], jobs = [];
        if (visible('app').some(c => isId(c.settings.app))) readLists();
        const watch = watched(), perRound = watch.length ? Math.max(5, PER_ROUND - watch.length) : PER_ROUND;
        for (const k of [...rooms.keys()]) if (!watch.some(w => w.id === k)) rooms.delete(k);
        for (const w of watch) if (!rooms.has(w.id)) rooms.set(w.id, { id: w.id, name: w.name, n: 0, at: 0, asked: 0 });
        if (!noHistory || force) for (const c of [...rooms.values()].sort((a, b) => a.asked - b.asked).slice(0, ROOMS_PER_ROUND)) jobs.push(async () => {
            const mark = await slack.lastRead(t, c.id);
            if (my !== era) return;
            if (!mark && !seen[c.id]) { seen[c.id] = Date.now() / 1000; save(); if (!c.told) { c.told = true; log('no last read mark for channels'); } }
            let v;
            try { v = await slack.fresh(t, c.id, Math.max(mark, seen[c.id] || 0), link.user); }
            catch (e) { if (e.code !== 'access' || my !== era) throw e; if (!noHistory) log('slack', e.message); noHistory = true; c.n = 0; return; } // the other keys work without it
            if (my === era) { noHistory = false; Object.assign(c, v, { asked: Date.now() }); }
        });
        if (visible('dms').length || persons.length) {
            if (!imsAt || now - imsAt > IMS_MS) {
                const list = await slack.ims(t);
                if (my !== era) return;
                ims = new Map(list.map(c => [c.id, Object.assign({ n: 0, at: 0, asked: 0 }, ims.get(c.id), c)])); imsAt = now;
            }
            // first the people on keys and the unread chats, then the ones not asked for the longest time
            const all = [...ims.values()], first = (c) => persons.includes(c.user) ? 2 : c.n > 0 ? 1 : 0;
            const wanted = (visible('dms').length ? all : all.filter(c => persons.includes(c.user))).sort((a, b) => first(b) - first(a) || a.asked - b.asked);
            const lead = wanted.filter(first).slice(0, perRound - 3), rest = wanted.filter(c => !lead.includes(c)).sort((a, b) => a.asked - b.asked);
            for (const c of [...lead, ...rest].slice(0, perRound)) jobs.push(async () => {
                const v = await slack.im(t, c.id);
                if (my !== era) return;
                if (v.n === null && !c.told) { c.told = true; log('no unread counter from Slack'); }
                c.n = v.n || 0; c.at = v.at; c.asked = Date.now();
                if (c.n) await know(t, c.user, my);
            });
        }
        for (const id of persons) jobs.push(async () => {
            await know(t, id, my);
            const u = people.get(id);
            if (u && humans.includes(id) && (force || now - u.asked >= PRESENCE_MS - 1000)) { const on = await slack.online(t, id); u.online = on; u.asked = now; }
        });
        if (visible('status').length) jobs.push(async () => { const s = await slack.status(t); if (my === era && !busy.status) mine = s; });
        if (visible('snooze').length) jobs.push(async () => { const d = await slack.dnd(t); if (my === era && !busy.snooze) dnd = d; });
        const failed = (await Promise.allSettled(jobs.map(f => f()))).filter(r => r.status === 'rejected').map(r => r.reason);
        // one chat or person that Slack refuses must not stop the rest
        for (const e of failed) if (e.code === 'refused') log('slack', e.message);
        const bad = failed.find(e => e.code !== 'refused');
        if (bad) throw bad;
        if (my === era) { needed = ''; setState('ok'); }
    })().catch(e => {
        if (my !== era) return;
        const code = e.code === 'refused' ? 'access' : NOTICE[e.code] ? e.code : 'offline';
        log('slack', code, e.code ? e.message : String(e.stack || e));
        needed = (/needs (\S+)/.exec(e.message) || [])[1] || '';
        if (code === 'busy') waitUntil = Date.now() + e.retry * 1000;
        if (code === 'auth') link = null;
        setState(code);
    });
    await running;
    running = null;
    drawAll(); broadcast();
    if (my !== era || again) { again = false; refresh(true); }
}
setInterval(() => { if (contexts.size && Date.now() - lastRun >= REFRESH_MS) refresh(); }, 1000);
let soonTimer = null;
const refreshSoon = (ms = 150) => { clearTimeout(soonTimer); soonTimer = setTimeout(() => refresh(true), ms); }; // a page brings several keys at once

let listing = false;
const appOf = (s) => lists.apps && lists.apps.find(u => u.app === s.app) || null; // null: not installed here, or not known yet
const botOf = (s) => lists.apps ? (appOf(s) || {}).id || '' : s.user || '';
async function readLists(force) { // people and channels for the settings window
    if (listing || !token || !link || !force && lists.people && Date.now() - lists.at < LISTS_MS) return;
    listing = true;
    const my = era, t = token;
    try {
        const [m, c] = await Promise.all([slack.members(t), slack.channels(t)]), byName = (a, b) => a.name.localeCompare(b.name);
        if (my === era) lists = { people: m.people.filter(u => u.id !== link.user).sort(byName), apps: m.apps.sort(byName), channels: c.sort(byName), at: Date.now(), error: '' };
    } catch (e) { log('lists', e.code || '', String(e.message)); if (my === era) lists.error = e.code === 'busy' ? 'Slack asked to wait. Open the settings again in a minute' : 'Slack did not send the list'; }
    finally { listing = false; }
    broadcast(); drawAll();
    if (visible('app').some(c => botOf(c.settings) && !people.has(botOf(c.settings)))) refreshSoon();
}

// ---------- status ----------
const busy = { status: false, snooze: false };
const statusOf = (s) => ({ emoji: ':' + s.emoji + ':', text: String(s.text || '').trim().slice(0, 100) });
function isOn(s) { const w = statusOf(s); return !!mine && mine.emoji === w.emoji && mine.text === w.text && !(mine.until && mine.until <= Date.now()); }
function endOf(clear) {
    if (!clear) return 0;
    if (clear > 0) return Date.now() + clear * 60000;
    const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - 1000;
}
async function change(kind, context, work) { // one change at a time; a refresh that started earlier must not undo it on the key
    if (busy[kind] || !link || !token) return;
    busy[kind] = true;
    const my = era;
    try { await work(token, my); }
    catch (e) {
        log(kind, e.code || String(e), e.code ? e.message : '');
        if (my === era) alerts[context] = { lines: e.code === 'auth' || e.code === 'access' ? ['No access', 'Check token'] : e.code === 'refused' ? ['Slack refused', 'Try again'] : ['No connection', 'Try again'], until: Date.now() + 3500 };
    } finally { busy[kind] = false; drawAll(); }
}
const toggleStatus = (context, s) => change('status', context, async (t, my) => {
    const next = isOn(s) ? { text: '', emoji: '', until: 0 } : Object.assign(statusOf(s), { until: endOf(+s.clear || 0) });
    await slack.setStatus(t, next);
    if (my === era) mine = next;
});

// ---------- pause ----------
const steps = () => STEPS[cfg.steps];
const minutes = (v) => { if (v > 0) return v; const d = new Date(); return Math.max(1, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 9) - d) / 60000)); };
const paused = () => { const now = Date.now(); return dnd && Math.max(dnd.snooze > now ? dnd.snooze : 0, dnd.quiet > now ? dnd.quiet : 0) || 0; };
function choose(n) {
    if (!link || busy.snooze) return;
    const l = steps().length;
    pick = { i: pick ? (((pick.i + n) % l) + l) % l : n > 0 ? 0 : l - 1, until: Date.now() + PICK_MS };
}
function pressSnooze(context) {
    if (pick) {
        const min = minutes(steps()[pick.i]);
        pick = null;
        change('snooze', context, async (t, my) => { const end = await slack.snooze(t, min); if (my === era) dnd = Object.assign({ quiet: 0 }, dnd, { snooze: end || Date.now() + min * 60000 }); });
    } else if (dnd && dnd.snooze > Date.now()) change('snooze', context, async (t, my) => { await slack.endSnooze(t); if (my === era) dnd = Object.assign({}, dnd, { snooze: 0 }); });
    else choose(1);
}

setInterval(() => { // only a changed picture is sent
    const now = Date.now();
    if (pick && now > pick.until) pick = null;
    for (const k of Object.keys(alerts)) if (now > alerts[k].until) delete alerts[k];
    drawAll();
}, 250);

// ---------- opening Slack ----------
const isId = (s) => /^[A-Z0-9]{2,30}$/.test(s || '');
let hasApp = null; // is there a program for slack:// links on this PC
function findApp() {
    if (hasApp === null) hasApp = new Promise(done => {
        const p = spawn('reg.exe', ['query', 'HKCR\\slack\\shell\\open\\command'], { windowsHide: true, stdio: 'ignore' });
        p.on('error', () => done(false)); p.on('close', c => { if (c) hasApp = null; done(c === 0); }); // asked again next time: it may get installed
    });
    return hasApp;
}
async function openApp(s) { // the chat of the app; if it is not in this workspace yet, its page with the Add button
    if (!link || !isId(s.app)) return;
    if (!appOf(s) && Date.now() - lists.at > 15000) await readLists(true); // it may have been added a minute ago
    if (lists.apps && !appOf(s)) return send({ event: 'openUrl', payload: { url: `https://slack.com/app_redirect?app=${s.app}&team=${link.team}` } });
    openSlack({ app: s.app });
}
async function openSlack(what) { // what: { channel } | { user } | { app } | {}
    if (!link || !isId(link.team)) return;
    if (what.channel && rooms.has(what.channel)) { // opened means read
        if (seen[what.channel]) { seen[what.channel] = Date.now() / 1000; save(); }
        rooms.get(what.channel).n = 0;
    }
    const t = link.team, id = isId(what.channel) ? what.channel : '', user = isId(what.user) ? what.user : '', app = isId(what.app) ? what.app : '';
    if (cfg.open === 'app' && await findApp()) {
        const url = app ? `slack://app?team=${t}&id=${app}&tab=messages` : id ? `slack://channel?team=${t}&id=${id}` : user ? `slack://user?team=${t}&id=${user}` : `slack://open?team=${t}`;
        spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true, stdio: 'ignore' }).on('error', e => log('open', String(e)));
    } else send({ event: 'openUrl', payload: { url: app ? `https://slack.com/app_redirect?app=${app}&team=${t}` : `https://app.slack.com/client/${t}` + (id || user ? '/' + (id || user) : '') } });
    refreshSoon(4000); // the chat is read by then
}

// ---------- settings ----------
async function connectWith(typed) {
    typed = String(typed || '').trim();
    if (!typed) return token ? (reset(), setState('loading'), drawAll(), broadcast(), refresh(true)) : reply('Paste the token first');
    if (/^xoxb-/.test(typed)) return reply('This is the Bot token. Copy the User OAuth Token, it starts with xoxp-');
    if (!/^xoxp-[\w-]+$/.test(typed)) return reply('Wrong key. Copy the User OAuth Token, it starts with xoxp-');
    let blob;
    try { blob = await secret.protect(typed); } catch (e) { log('protect', String(e)); return reply('Windows could not encrypt the token'); }
    reset();
    cfg = cleanConfig({ token: blob });
    token = typed;
    setState('loading');
    save(); drawAll(); broadcast();
    refresh(true);
}
function setOptions(p) {
    cfg = cleanConfig(Object.fromEntries(['theme', 'open', 'steps'].filter(k => p[k] !== undefined).map(k => [k, p[k]])));
    R.theme(cfg.theme); pick = null;
    save(); drawAll(); broadcast();
}

// ---------- Stream Dock ----------
const sd = new WebSocket('ws://127.0.0.1:' + port);
const send = (o) => { if (sd.readyState === WebSocket.OPEN) sd.send(JSON.stringify(o)); };
sd.on('open', () => {
    send({ event: registerEvent, uuid: pluginUUID });
    send({ event: 'getGlobalSettings', context: pluginUUID });
    setTimeout(() => load({}), 3000); // no answer when nothing is saved yet
    log('registered');
});
sd.on('close', () => process.exit(0));
sd.on('error', e => log('sd error', String(e)));
sd.on('message', raw => {
    let m; try { m = JSON.parse(raw.toString()); } catch (_) { return; }
    const { event, action, context, payload } = m;
    const kind = action && action.startsWith(PREFIX) ? action.slice(PREFIX.length) : null;
    switch (event) {
        case 'didReceiveGlobalSettings': load((payload && payload.settings) || {}); break;
        case 'willAppear':
            if (!DEFAULTS[kind]) return;
            contexts.set(context, { kind, knob: !!(payload && payload.controller === 'Encoder'), settings: Object.assign({}, DEFAULTS[kind], payload && payload.settings), lastSvg: null });
            draw(context, true);
            if (needsData(kind)) refreshSoon();
            break;
        case 'willDisappear': { const c = contexts.get(context); if (c) clearTimeout(c.timer); contexts.delete(context); break; }
        case 'didReceiveSettings': setSettings(context, payload && payload.settings); break;
        case 'propertyInspectorDidAppear': inspect(context, action); break;
        case 'propertyInspectorDidDisappear': inspectors.delete(context); break;
        case 'sendToPlugin':
            if (!payload) return;
            if (payload.type === 'hello') inspect(context, action);
            else if (payload.type === 'settings') setSettings(context, payload.settings);
            else if (payload.type === 'connect') { loaded = true; connectWith(payload.token); }
            else if (payload.type === 'options') setOptions(payload);
            break;
        case 'keyDown': pressDown(context, payload || {}); break;
        case 'keyUp': pressUp(context, payload || {}); break;
        case 'dialDown': pressDown(context, {}); break;
        case 'dialUp': pressUp(context, {}); break;
        case 'dialPress': (payload && payload.pressed === false ? pressUp : pressDown)(context, {}); break; // older SDKs
        case 'touchTap': // the touch strip works like pressing the dial
            pressDown(context, {});
            if (payload && payload.hold) setTimeout(() => pressUp(context, {}), HOLD_MS + 60); else pressUp(context, {});
            break;
        case 'dialRotate': { const c = contexts.get(context), n = Math.trunc((payload && payload.ticks) || 0); if (c && c.kind === 'snooze' && n) { choose(n); drawAll(); } break; }
    }
});
const needsData = (kind) => Date.now() - lastRun >= REFRESH_MS || kind === 'dms' && !imsAt || kind === 'person' || kind === 'app' || kind === 'channel' || kind === 'dms' && watched().length > 0 || kind === 'status' && !mine || kind === 'snooze' && !dnd;
function setSettings(context, s) {
    const c = contexts.get(context);
    if (!c || !s) return;
    const before = c.settings.user + watched().map(w => w.id).join();
    c.settings = Object.assign({}, DEFAULTS[c.kind], s);
    draw(context, true);
    if (c.settings.user + watched().map(w => w.id).join() !== before) refreshSoon();
}

// ---------- presses ----------
function pressDown(context, payload) {
    const c = contexts.get(context);
    if (!c) return;
    if (payload.isInMultiAction) { c.multiDone = true; tap(context, c); return; }
    c.held = false; c.multiDone = false;
    clearTimeout(c.timer);
    c.timer = setTimeout(() => { c.held = true; hold(context); }, HOLD_MS);
}
function pressUp(context, payload) {
    const c = contexts.get(context);
    if (!c) return;
    clearTimeout(c.timer);
    if (c.multiDone) { c.multiDone = false; return; }
    if (payload.isInMultiAction || !c.held) tap(context, c);
}
async function hold(context) { // refresh now; while a pause is being chosen: the next time, for decks without knobs
    if (pick && (contexts.get(context) || {}).kind === 'snooze') { choose(1); drawAll(); return; }
    if (running) await running; else await refresh(true);
    if (contexts.has(context)) send({ event: state === 'ok' ? 'showOk' : 'showAlert', context });
}
function tap(context, c) {
    delete alerts[context];
    if (c.kind === 'status') toggleStatus(context, c.settings);
    else if (c.kind === 'snooze') pressSnooze(context);
    else if (c.kind === 'channel') { if (c.settings.channel) openSlack({ channel: c.settings.channel }); }
    else if (c.kind === 'app') { const w = webLink(c.settings.url); if (w) send({ event: 'openUrl', payload: { url: w } }); else openApp(c.settings); }
    else if (c.kind === 'person') { if (c.settings.user) openSlack({ channel: (chatWith(c.settings.user) || {}).id, user: c.settings.user }); }
    else { const u = unread(c.settings); openSlack(u.length === 1 ? { channel: u[0].id } : {}); } // one writer: straight to that chat
    drawAll();
}

// ---------- drawing ----------
const webLink = (u) => { try { const x = new URL(String(u || '')); return x.protocol === 'https:' ? x.href : ''; } catch (_) { return ''; } };
const chatWith = (user) => [...ims.values()].find(c => c.user === user);
const unread = (s) => [...ims.values(), ...chosen(s).map(c => rooms.get(c.id)).filter(Boolean)].filter(c => c.n > 0).sort((a, b) => b.at - a.at);
const face = (id) => people.get(id) || { name: '' };
const bundled = new Map();
function emojiPicture(s) {
    if (s.style === 'system' && s.img && s.imgOf === s.emoji && /^data:image\/png;base64,[\w+/=]+$/.test(s.img)) return s.img; // drawn by the settings window
    const name = EMOJI.some(e => e[1] === s.emoji) ? s.emoji : EMOJI[0][1];
    if (!bundled.has(name)) bundled.set(name, 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '..', 'static', 'emoji', name + '.png')).toString('base64'));
    return bundled.get(name);
}
const clock = (at) => { const d = new Date(at); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
const left = (at) => Math.max(1, Math.ceil((at - Date.now()) / 60000));
function image(context, c) {
    const s = c.settings, fresh = state === 'ok', old = (svg) => fresh || state === 'loading' ? svg : R.stale(svg), note = (k) => R.notice(...NOTICE[k]), wait = () => note(fresh ? 'loading' : state);
    if (alerts[context]) return R.notice(...alerts[context].lines);
    if (c.kind === 'app' && webLink(s.url)) return R.app({ name: String(s.name || '') || new URL(s.url).hostname, img: '' }); // a web page needs no Slack
    if (['setup', 'auth', 'access', 'secret'].includes(state)) return note(state); // the user has to act: say so instead of old data
    switch (c.kind) {
        case 'channel': {
            if (!s.channel) return note('channel');
            const svg = R.channel({ name: String(s.name || ''), closed: !!s.closed, n: s.count === false ? 0 : (rooms.get(s.channel) || { n: 0 }).n });
            return s.count === false ? svg : old(svg);
        }
        case 'dms': { if (!imsAt) return wait(); const u = unread(s); return old(R.dms({ title: chosen(s).length ? 'Unread' : 'DMs', n: u.reduce((a, x) => a + x.n, 0), from: u.map(x => x.user ? face(x.user) : { hash: true }) })); }
        case 'app': return s.app ? old(R.app({ name: String(s.name || ''), img: (people.get(botOf(s)) || {}).img || '', n: (chatWith(botOf(s)) || { n: 0 }).n })) : note('app');
        case 'person': { if (!s.user) return note('person'); const u = people.get(s.user); if (!u) return wait(); return old(R.person({ name: String(s.label || '').trim() || u.name, img: u.img, online: u.online, n: (chatWith(s.user) || { n: 0 }).n })); }
        case 'status': { if (!mine) return wait(); const on = isOn(s); return old(R.status({ img: emojiPicture(s), name: statusOf(s).text || 'Status', on, left: on && mine.until ? left(mine.until) : 0 })); }
        case 'snooze': {
            if (!dnd) return wait();
            if (pick) { const v = steps()[pick.i]; return R.snooze({ state: 'pick', min: v, tomorrow: v < 0 }); }
            const end = paused();
            return old(R.snooze(end ? { state: 'off', min: left(end), until: clock(end) } : { state: 'on' }));
        }
    }
}
const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
function draw(context, force) {
    const c = contexts.get(context);
    if (!c) return;
    let svg;
    try { R = c.knob ? STRIP : KEY; svg = image(context, c); } catch (e) { log('render', String(e && e.stack || e)); return; } finally { R = KEY; }
    if (!svg || !force && svg === c.lastSvg) return;
    c.lastSvg = svg;
    send(c.knob ? { event: 'setFeedback', context, payload: { strip: uri(svg) } } : { event: 'setImage', context, payload: { target: 0, image: uri(svg) } });
}
function drawAll() { for (const ctx of contexts.keys()) draw(ctx); }

// ---------- settings window ----------
const STATUS = {
    setup: 'Not connected', loading: 'Connecting', auth: 'Slack did not accept the token. Copy it again', access: 'The token has no permission for this',
    offline: 'No connection to Slack, trying again', busy: 'Slack asked to wait, trying again soon', secret: 'Windows cannot read the saved token. Enter it again',
};
function status() {
    if (state !== 'ok') return { ok: false, wait: ['loading', 'offline', 'busy'].includes(state), text: STATUS[state] + (state === 'access' && needed ? ': ' + needed : '') };
    return { ok: true, text: 'Connected' + (link && link.name ? ' to ' + link.name : '') };
}
const NEEDS_LIST = /(person|channel|dms|app)$/;
function inspect(context, action) { inspectors.set(context, action); sendState(context, action); if (NEEDS_LIST.test(action)) readLists(); }
function sendState(context, action, error) {
    const apps = /app$/.test(action), who = /person$/.test(action), where = /(channel|dms)$/.test(action);
    send({ event: 'sendToPropertyInspector', action, context, payload: { type: 'state', cfg: { theme: cfg.theme, open: cfg.open, steps: cfg.steps }, hasToken: !!cfg.token, status: error ? { ok: false, text: error } : status(), error: !!error,
        list: apps && lists.apps ? lists.apps.map(u => [u.app, u.name, u.id]) : who && lists.people ? lists.people.map(u => [u.id, u.name]) : where && lists.channels ? lists.channels.map(c => [c.id, c.name, c.closed]) : null, listError: lists.error, noHistory: noHistory && watched().length > 0 } });
}
function broadcast() {
    for (const [ctx, action] of inspectors) { sendState(ctx, action); if (link && !lists.people && !lists.error && NEEDS_LIST.test(action)) readLists(); }
}
function reply(error) { for (const [ctx, action] of inspectors) sendState(ctx, action, error); }
