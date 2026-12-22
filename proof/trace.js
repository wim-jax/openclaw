(() => {
  const nfetch = window.fetch.bind(window);
  const run = Math.random().toString(36).slice(2, 8);
  let q = [], seen = 0, gw = null;
  const log = (o) => q.push({ run, t: +performance.now().toFixed(1), ...o });
  const val = (e) => (e.target && "value" in e.target ? e.target.value : undefined);
  const where = (e) => (e.target?.tagName === "TEXTAREA" ? (e.target.className || "").slice(0, 60) : e.target?.tagName);
  log({ ev: "load", ua: navigator.userAgent, path: location.pathname });
  for (const type of ["compositionstart", "compositionupdate", "compositionend"])
    window.addEventListener(type, (e) => log({ ev: type, ts: +e.timeStamp.toFixed(1), data: e.data, value: val(e), el: where(e) }), true);
  window.addEventListener("keydown", (e) => {
    if (e.target?.tagName !== "TEXTAREA") return;
    if (e.key !== "Enter" && e.code !== "Enter" && e.code !== "NumpadEnter") return;
    const r = { ev: "keydown", ts: +e.timeStamp.toFixed(1), key: e.key, code: e.code, keyCode: e.keyCode, isComposing: e.isComposing,
      shift: e.shiftKey, meta: e.metaKey, ctrl: e.ctrlKey, repeat: e.repeat, value: val(e), el: where(e) };
    log(r);
    const el = e.target;
    setTimeout(() => log({ ev: "after-enter", defaultPrevented: e.defaultPrevented, value: el.value, connected: el.isConnected }), 150);
  }, true);
  const text = (p) => p && (p.message ?? p.text ?? p.prompt ?? p.task ?? p.content);
  setInterval(() => {
    const g = window.openclawControlUiE2eGateway;
    if (g?.findRequests) {
      if (g !== gw) { gw = g; seen = 0; }
      Promise.resolve(g.findRequests()).then((all) => {
        for (const r of all.slice(seen)) if (/send|create|queue|steer|edit|update/i.test(r.method) && text(r.params) !== undefined)
          log({ ev: "REQUEST", method: r.method, text: text(r.params) });
        seen = all.length;
      });
    }
    if (q.length) { const b = q; q = []; nfetch("/__ime-log", { method: "POST", body: JSON.stringify(b) }).catch(() => (q = b.concat(q))); }
  }, 300);
})();
