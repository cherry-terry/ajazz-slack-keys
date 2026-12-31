// The Slack Web API calls this plugin needs. Only setStatus, snooze and endSnooze change anything.
'use strict';
const API = 'https://slack.com/api/';

class SlackError extends Error { constructor(code, message, retry) { super(message || code); this.code = code; this.retry = retry || 0; } }
const AUTH = new Set(['invalid_auth', 'not_authed', 'token_revoked', 'token_expired', 'account_inactive', 'user_removed_from_team', 'team_access_not_granted']);
const ACCESS = new Set(['missing_scope', 'no_permission', 'not_allowed_token_type', 'access_denied', 'org_login_required', 'ekm_access_denied']);

async function call(token, method, args) {
    let r, data;
    try {
        r = await fetch(API + method, {
            method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(args || {}),
        });
    } catch (e) { throw new SlackError('offline', String(e && (e.cause && e.cause.code || e.name) || e)); }
    if (r.status === 429) throw new SlackError('busy', method, Math.min(3600, +r.headers.get('retry-after') || 30));
    if (r.status >= 500) throw new SlackError('offline', method + ' HTTP ' + r.status);
    try { data = await r.json(); } catch (_) { throw new SlackError('offline', method + ' HTTP ' + r.status); }
    if (data.ok) return data;
    const e = String(data.error || 'unknown');
    if (e === 'ratelimited') throw new SlackError('busy', method, 30);
    throw new SlackError(AUTH.has(e) ? 'auth' : ACCESS.has(e) ? 'access' : 'refused', method + ' ' + e + (data.needed ? ' needs ' + data.needed : ''));
}
async function pages(token, method, args, field, max) {
    const out = [];
    let cursor = '';
    do {
        const d = await call(token, method, Object.assign({ limit: 200 }, args, cursor && { cursor }));
        out.push(...(d[field] || []));
        cursor = d.response_metadata && d.response_metadata.next_cursor || '';
    } while (cursor && out.length < max);
    return out;
}
const unescape = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const person = (u) => {
    const p = u.profile || {};
    return { id: u.id, name: unescape(p.display_name || p.real_name || u.real_name || u.name || u.id), photo: p.image_192 || p.image_72 || '', app: u.is_bot && p.api_app_id || '' };
};

exports.me = async (t) => { const d = await call(t, 'auth.test'); return { user: d.user_id, team: d.team_id, name: d.team || '' }; };
exports.ims = async (t) => (await pages(t, 'conversations.list', { types: 'im', exclude_archived: true }, 'channels', 1000)).filter(c => c.id && c.user && !c.is_user_deleted).map(c => ({ id: c.id, user: c.user }));
exports.im = async (t, id) => {
    const c = (await call(t, 'conversations.info', { channel: id })).channel || {};
    const n = c.unread_count_display === undefined ? c.unread_count : c.unread_count_display;
    return { n: Number.isFinite(n) ? n : null, at: Number(c.latest && c.latest.ts) || 0 }; // null: Slack sent no counter
};
// New messages of other people in a channel. Slack has no counter for channels, so they are counted after the last read mark
// (or after `since`, if Slack sends no mark). Texts are not kept.
exports.lastRead = async (t, id) => Number(((await call(t, 'conversations.info', { channel: id })).channel || {}).last_read) || 0;
exports.fresh = async (t, id, since, me) => {
    const list = ((await call(t, 'conversations.history', { channel: id, oldest: since.toFixed(6), limit: 100 })).messages || []).filter(m => Number(m.ts) > since);
    const own = Math.max(0, ...list.filter(m => m.user === me).map(m => Number(m.ts))); // I wrote there: everything before that is read
    const other = list.filter(m => m.user !== me && Number(m.ts) > own && !/^(channel|group)_/.test(m.subtype || ''));
    return { n: other.length, at: Math.max(0, ...other.map(m => Number(m.ts))) };
};
exports.user = async (t, id) => person((await call(t, 'users.info', { user: id })).user || { id });
exports.online = async (t, id) => (await call(t, 'users.getPresence', { user: id })).presence === 'active';
exports.members = async (t) => { // people, and the apps installed in the workspace
    const all = (await pages(t, 'users.list', {}, 'members', 3000)).filter(u => !u.deleted);
    return { people: all.filter(u => !u.is_bot || u.id === 'USLACKBOT').map(person), apps: all.filter(u => u.is_bot).map(person).filter(u => u.app) };
};
exports.channels = async (t) => (await pages(t, 'users.conversations', { types: 'public_channel,private_channel', exclude_archived: true }, 'channels', 2000)).map(c => ({ id: c.id, name: unescape(c.name), closed: !!c.is_private }));
exports.status = async (t) => { const p = (await call(t, 'users.profile.get')).profile || {}; return { text: unescape(p.status_text), emoji: p.status_emoji || '', until: (p.status_expiration || 0) * 1000 }; };
exports.setStatus = (t, s) => call(t, 'users.profile.set', { profile: JSON.stringify({ status_text: s.text, status_emoji: s.emoji, status_expiration: Math.floor(s.until / 1000) }) });
exports.dnd = async (t) => {
    const d = await call(t, 'dnd.info'), now = Date.now(), from = (d.next_dnd_start_ts || 0) * 1000, to = (d.next_dnd_end_ts || 0) * 1000;
    return { snooze: d.snooze_enabled ? (d.snooze_endtime || 0) * 1000 : 0, quiet: d.dnd_enabled && from <= now && now < to ? to : 0 };
};
exports.snooze = async (t, min) => ((await call(t, 'dnd.setSnooze', { num_minutes: min })).snooze_endtime || 0) * 1000;
exports.endSnooze = (t) => call(t, 'dnd.endSnooze');

// Photos are public files on another host: the token is not sent there.
exports.photo = async (url) => {
    if (!/^https:\/\//i.test(url)) return '';
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return '';
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length > 300 * 1024) return '';
    const type = b.readUInt32BE(0) === 0x89504e47 ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : '';
    return type && `data:image/${type};base64,` + b.toString('base64');
};
