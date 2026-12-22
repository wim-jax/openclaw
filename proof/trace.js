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
  for (const type of ["keyup", "blur", "focus"]) window.addEventListener(type, (e) => { if (e.target?.tagName === "TEXTAREA") log({ ev: type, ts: +e.timeStamp.toFixed(1), key: e.key, value: val(e) }); }, true);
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
  // page-side helpers for the driver: setup and read-back only, never typing or sending
  const vis = (sel) => [...document.querySelectorAll(sel)].find((e) => e.offsetParent);
  let composing = false; addEventListener("compositionstart", () => (composing = true), true); addEventListener("compositionend", () => (composing = false), true);
  const ops = {
    state: async () => { const g = window.openclawControlUiE2eGateway, a = document.activeElement;
      return { run, composing, path: location.pathname, hasFocus: document.hasFocus(), ready: (g?.socketCount?.() ?? 0) > 0 && !!vis("textarea"), active: a?.tagName, value: a?.value ?? null,
        sent: g ? (await g.findRequests()).filter((r) => /^(chat\.send|sessions\.create)$/.test(r.method)).map((r) => [r.method, r.params?.message]) : [],
        queue: [...document.querySelectorAll(".chat-queue__item")].map((x) => x.querySelector("textarea") ? "[editing] " + x.querySelector("textarea").value : x.querySelector(".chat-queue__text")?.textContent?.trim() ?? x.textContent.trim().slice(0, 60)) }; },
    focus: (sel) => { vis(sel)?.focus(); return !!vis(sel); },
    selectall: (sel) => { const t = vis(sel); t?.focus(); t?.select(); return !!t; },
    goto: (u) => { setTimeout(() => location.assign(u), 50); return 1; },
    offline: async () => { const g = window.openclawControlUiE2eGateway; await g.setOnline(false); await g.closeLatest(); return 1; },
    openqueue: () => { const t = document.querySelector(".chat-queue__item"); for (const [k, d] of [["click", 1], ["click", 2], ["dblclick", 2]]) t?.dispatchEvent(new MouseEvent(k, { bubbles: true, cancelable: true, detail: d })); return !!t; },
    pref: (v) => { const ks = Object.keys(localStorage).filter((k) => k.startsWith("openclaw.control.settings.v1")); for (const k of ks) localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), chatSendShortcut: v })); return ks.length; },
  };
  (async () => { for (;;) { try { const c = await (await nfetch("/__cmd", { signal: AbortSignal.timeout(4000) })).json(); if (c.id) { let v; try { v = await Promise.race([ops[c.op](c.arg), new Promise((_, j) => setTimeout(() => j(new Error("op timeout")), 8000))]); } catch (e) { v = { err: String(e) }; } await nfetch("/__res", { method: "POST", body: JSON.stringify({ id: c.id, v }), signal: AbortSignal.timeout(4000) }); } } catch {} await new Promise((r) => setTimeout(r, 120)); } })();
})();
