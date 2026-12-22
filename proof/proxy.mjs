import http from "node:http"; import net from "node:net"; import fs from "node:fs";
const UP = { host: "127.0.0.1", port: +(process.env.UP_PORT||19321) }, PORT = +(process.env.PORT||19331), dir = import.meta.dirname, LOG = process.env.LOG || dir + "/trace.jsonl";
const up = (h) => ({ ...h, host: `127.0.0.1:${UP.port}`, "accept-encoding": "identity", ...(h.origin ? { origin: `http://127.0.0.1:${UP.port}` } : {}) });
const cmds = [], waits = new Map(); let n = 0;
const s = http.createServer((q, r) => {
  if (q.url === "/__ime-trace.js") { r.setHeader("content-type", "text/javascript"); r.setHeader("cache-control", "no-store"); return r.end(fs.readFileSync(dir + "/trace.js")); }
  if (q.url === "/__ime-log" && q.method === "POST") { let b = ""; q.on("data", (d) => { b += d; if (b.length > 1e6) q.destroy(); });
    q.on("end", () => { try { for (const o of JSON.parse(b)) fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), ...o }) + "\n"); r.end("ok"); } catch { r.statusCode = 400; r.end(); } }); return; }
  const body = (f) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => f(JSON.parse(b))); };
  if (q.url === "/__cmd") return r.end(JSON.stringify(cmds.shift() ?? {}));
  if (q.url === "/__res") return body((o) => { waits.get(o.id)?.(o.v); waits.delete(o.id); r.end("{}"); });
  if (q.url === "/__push") return body((o) => { const id = ++n; cmds.push({ id, ...o }); const t = setTimeout(() => { waits.delete(id); const k = cmds.findIndex((c) => c.id === id); if (k >= 0) cmds.splice(k, 1); r.statusCode = 504; r.end("null"); }, 20000); waits.set(id, (v) => { clearTimeout(t); r.end(JSON.stringify(v ?? null)); }); });
  const p = http.request({ ...UP, method: q.method, path: q.url, headers: up(q.headers) }, (u) => {
    if (!/text\/html/.test(u.headers["content-type"] || "")) { r.writeHead(u.statusCode, u.headers); return u.pipe(r); }
    const c = []; u.on("data", (d) => c.push(d)); u.on("end", () => {
      const h = Buffer.concat(c).toString().replace(/<head([^>]*)>/i, '<head$1><script src="/__ime-trace.js"></script>');
      const H = { ...u.headers }; delete H["content-length"]; delete H["transfer-encoding"]; delete H.etag; r.writeHead(u.statusCode, H); r.end(h); });
  });
  p.on("error", () => { r.statusCode = 502; r.end("mock not running"); }); q.pipe(p);
});
s.on("upgrade", (q, sock, head) => { const u = net.connect(UP.port, UP.host, () => {
  u.write(`${q.method} ${q.url} HTTP/1.1\r\n` + Object.entries(up(q.headers)).map(([k, v]) => `${k}: ${v}`).join("\r\n") + "\r\n\r\n"); u.write(head); u.pipe(sock).pipe(u); });
  u.on("error", () => sock.destroy()); sock.on("error", () => u.destroy()); });
s.listen(PORT, "127.0.0.1", () => console.log("proxy on 127.0.0.1:" + PORT));
