// native macOS input sources + CGEvent key presses; page helpers only set up and read state
import { execFileSync } from "node:child_process"; import fs from "node:fs";
const [label, base] = process.argv.slice(2); const app = process.env.APP; const dir = import.meta.dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ime = (...a) => execFileSync(dir + "/ime", a, { encoding: "utf8", timeout: 30000 }).trim();
const page = async (op, arg) => (await fetch(base + "/__push", { method: "POST", body: JSON.stringify({ op, arg }) })).json();
const front = () => { try { execFileSync("open", ["-a", app], { timeout: 15000 }); } catch (e) { console.log("activate", e.message); } };
const KO = "com.apple.inputmethod.Korean.2SetKorean", JA = "com.apple.inputmethod.Kotoeri.RomajiTyping.Japanese", ZH = "com.apple.inputmethod.SCIM.ITABC", EN = "com.apple.keylayout.ABC";
const select = async (id) => { for (let i = 0; i < 8; i++) { ime("select", id); await sleep(500); if (ime("current") === id) return; } throw new Error("input source " + id); };
const ready = async (path) => { const old = (await page("state"))?.run; await page("goto", path); for (let i = 0; i < 180; i++) { await sleep(1000); const s = await page("state").catch(() => null); if (s?.ready && s.run !== old) break; if (i === 179) throw new Error("not ready " + path); } await sleep(6000); };
const results = []; const only = process.env.ONLY;
async function run(name, src, keys, want, { sel = "textarea", keep } = {}) {
  await page("focus", sel); await select(src); await page("focus", sel); await sleep(500); let a = await page("state");
  if (!a.hasFocus) { front(); await sleep(1500); await page("focus", sel); a = await page("state"); }
  ime("keys", ...keys); await sleep(2500); const b = await page("state"); const sent = b.sent.slice(a.sent.length); const ok = !!want(sent, b);
  results.push({ label, name, ok, before: a.value, sent, value: b.value, queue: b.queue });
  console.log(ok ? "PASS" : "FAIL", label, "|", name, "| sent", JSON.stringify(sent), "| box", JSON.stringify(b.value), b.queue.length ? "| queue " + JSON.stringify(b.queue) : "", a.value ? "| had " + JSON.stringify(a.value) : "", a.hasFocus ? "" : "| NO FOCUS");
  if (!keep) { await select(EN); await page("focus", sel); ime("keys", "cmd+a", "delete"); await sleep(500); }
}
const HELLO = [..."dkssudgktpdy"], OK = [..."dz"], once = (t, m = "chat.send") => (s) => s.length === 1 && s[0][0] === m && s[0][1] === t;
front(); await sleep(3000); await ready("/chat");
await run("chat 안녕하세요 + Enter", KO, [...HELLO, "return"], once("안녕하세요"));
await run("chat ㅇㅋ + Enter", KO, [...OK, "return"], once("ㅇㅋ"));
await run("chat 안녕 + Shift+Enter", KO, [..."dkssud", "shift+return"], (s, b) => !s.length && b.value === "안녕\n");
await run("chat Japanese: convert, confirm Enter", JA, [..."nihongo", "space", "return"], (s, b) => !s.length && /日本語/.test(b.value), { keep: true });
await run("chat Japanese: second Enter", JA, ["return"], (s) => s.length === 1 && /日本語/.test(s[0][1]));
await run("chat Chinese: raw-commit Enter", ZH, [..."nihao", "return"], (s, b) => !s.length && /ni ?hao/.test(b.value));
await ready("/new"); await run("new session 안녕하세요 + Enter", KO, [...HELLO, "return"], once("안녕하세요", "sessions.create"), { keep: true });
await ready("/new"); await run("new session ㅇㅋ + Enter", KO, [...OK, "return"], once("ㅇㅋ", "sessions.create"), { keep: true });
console.log("pref", await page("pref", "modifier-enter")); await ready("/chat");
await run("Cmd+Enter preference: 안녕 + Enter", KO, [..."dkssud", "return"], (s, b) => !s.length && b.value === "안녕\n");
await run("Cmd+Enter preference: 안녕 + Cmd+Enter", KO, [..."dkssud", "cmd+return"], once("안녕"));
await page("pref", "enter"); await ready("/chat"); await page("offline"); await sleep(2500); await select(EN); await page("focus", "textarea"); ime("keys", ..."draft", "return"); await sleep(2000);
const Q = ".chat-queue__edit-input"; console.log("queued", JSON.stringify((await page("state")).queue));
for (const [n, ks, t] of [["안녕하세요", HELLO, "안녕하세요"], ["ㅇㅋ", OK, "ㅇㅋ"]]) {
  await page("openqueue"); await sleep(1500); await select(EN); if (!(await page("focus", Q))) { console.log("FAIL", label, "queue editor did not open"); break; } ime("keys", "cmd+a", "delete"); await sleep(500);
  await run(`queued edit ${n} + Enter`, KO, [...ks, "return"], (s, b) => !s.length && b.queue.length === 1 && b.queue[0].includes(t) && !b.queue[0].startsWith("[editing]"), { sel: Q, keep: true });
}
fs.writeFileSync(`${dir}/out/${label}.json`, JSON.stringify(results, null, 1)); process.exit(0);
