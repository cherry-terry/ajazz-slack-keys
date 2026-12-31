// The settings window talks to Ulanzi Studio through this stand-in for the Stream Dock WebSocket.
class UlanziSocket {
  constructor() {
    const q = new URLSearchParams(location.search), me = { uuid: q.get('uuid') || '', key: q.get('key') || '', actionid: q.get('actionid') || '' };
    this.me = me;
    this.ws = new WebSocket(`ws://${q.get('address') || '127.0.0.1'}:${q.get('port') || 3906}`);
    this.ws.onopen = () => { this.ws.send(JSON.stringify({ code: 0, cmd: 'connected', ...me })); this.onopen(); };
    this.ws.onmessage = e => {
      const d = JSON.parse(e.data);
      if (!d || (d.code !== undefined && d.cmdType !== 'REQUEST')) return;
      const saved = d.cmd === 'didReceiveSettings' ? d.settings : /^(add|paramfromapp|paramfromplugin)$/.test(d.cmd) ? d.param : null;
      if (saved && Object.keys(saved).length) this.tell('didReceiveSettings', { settings: saved });
      if (d.cmd === 'sendToPropertyInspector') this.tell(d.cmd, d.payload);
    };
  }
  get readyState() { return this.ws.readyState; }
  tell(event, payload) { this.onmessage({ data: JSON.stringify({ event, payload }) }); }
  send(text) {
    const m = JSON.parse(text), out = (cmd, o) => this.ws.send(JSON.stringify({ cmd, ...this.me, ...o }));
    if (m.event === 'sendToPlugin') out('sendToPlugin', { payload: m.payload });
    if (m.event === 'setSettings') out('paramfromplugin', { param: m.payload });
    if (m.event === 'openUrl') out('openurl', { url: m.payload.url, local: false, param: null });
  }
}
