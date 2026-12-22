// native macOS input sources + CGEvent key presses; page helpers only set up and read state
import { execFileSync } from "node:child_process"; import fs from "node:fs";
const [label, base] = process.argv.slice(2); const app = process.env.APP; const dir = import.meta.dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ime = (...a) => execFileSync(dir + "/ime", a, { encoding: "utf8", timeout: 30000 }).trim();
const page = async (op, arg) => (await fetch(base + "/__push", { method: "POST", body: JSON.stringify({ op, arg }) })).json();
const front = () => { try { execFileSync("open", ["-a", app], { timeout: 15000 }); } catch (e) { console.log("activate", e.message); } };
const KO = "com.apple.inputmethod.Korean.2SetKorean", JA = "com.apple.inputmethod.Kotoeri.RomajiTyping.Japanese", ZH = "com.apple.inputmethod.SCIM.ITABC", EN = "com.apple.keylayout.ABC";
const select = async (id) => { for (let i = 0; i < 8; i++) { ime("select", id); await sleep(500); if (ime("current") === id) return; } throw new Error("input source " + id); };
const st = async () => { for (let i = 0; i < 15; i++) { const s = await page("state").catch(() => null); if (s && !s.err) return s; await sleep(1500); } throw new Error("page not responding"); };
const ready = async (path) => { for (let t = 0; t < 3; t++) { const old = (await page("state").catch(() => null))?.run; if (old) await page("goto", path); else execFileSync("open", ["-a", app, base + path]);
  for (let i = 0; i < 90; i++) { await sleep(1000); const s = await page("state").catch(() => null); if (s?.ready && s.run !== old) { await sleep(8000); const z = await st(); if (z.run === s.run) return; } } console.log("reload", path); } throw new Error("not ready " + path); };
const wantCal = { [KO]: (s) => s.value === "ㅁ", [JA]: (s) => s.value === "あ", [ZH]: (s) => s.value === "a" && s.composing, [EN]: (s) => s.value === "a" && !s.composing };
// type one letter to confirm the input source is live in the browser, then clear it
async function arm(src, sel) {
  for (let i = 0; i < 14; i++) {
    await select(EN); await page("selectall", sel); ime("keys", "delete"); await sleep(700);
    await page("focus", sel); await select(src); await page("focus", sel); await sleep(700);
    if (!(await st()).hasFocus) { front(); await sleep(2000); await page("focus", sel); }
    ime("keys", "a"); await sleep(1500); const s = await st(); const ok = wantCal[src](s);
    if (src === JA || src === ZH) { ime("keys", "escape"); await sleep(300); ime("keys", "escape"); await sleep(300); }
    ime("keys", "cmd+a", "delete"); await sleep(1200); const c = await st();
    if (ok && c.value === "" && !c.composing) return;
    execFileSync("open", ["-a", "Finder"]); await sleep(1200); front(); await sleep(2000);
  }
  throw new Error("could not arm " + src);
}
const results = []; let shot = 0;
async function run(name, src, keys, want, { sel = "textarea", keep, negative } = {}) {
  try {
    if (!keep) await arm(src, sel); const a = await st(); ime("keys", ...keys); let b;
    if (negative) { await sleep(7000); b = await st(); } else for (let i = 0; i < 16; i++) { await sleep(1000); b = await st(); if (want(b.sent.slice(a.sent.length), b)) { await sleep(3000); b = await st(); break; } }
    const sent = b.path !== a.path && b.run !== a.run ? b.sent : b.sent.slice(a.sent.length); const ok = !!want(sent, b);
    results.push({ label, name, ok, sent, value: b.value, queue: b.queue });
    console.log(ok ? "PASS" : "FAIL", label, "|", name, "| sent", JSON.stringify(sent), "| box", JSON.stringify(b.value), b.queue.length ? "| queue " + JSON.stringify(b.queue) : "");
  } catch (e) { results.push({ label, name, error: e.message }); console.log("ERROR", label, "|", name, "|", e.message); }
  try { execFileSync("screencapture", ["-x", `${dir}/out/${label}-${String(++shot).padStart(2, "0")}.png`]); } catch {}
}
const HELLO = [..."dkssudgktpdy"], OK = [..."dz"], once = (t, m = "chat.send") => (s) => s.length === 1 && s[0][0] === m && s[0][1] === t;
front(); await sleep(3000); await ready("/chat");
if (process.env.WARM) for (let i = 0; i < 14; i++) { // Safari switches between plain insertion and composition events per process
  try { await arm(KO, "textarea"); await page("pref", "modifier-enter"); if (i % 4 === 0) await ready("/chat"); await arm(KO, "textarea"); ime("keys", ..."dkssud", "return"); await sleep(1500); await arm(KO, "textarea"); ime("keys", ..."dkssud"); await sleep(1200); const c = (await st()).composing; ime("keys", "cmd+return"); await sleep(2500); console.log("warm", i, "composition events:", c); if (c) break; } catch (e) { console.log("warm", i, e.message); } }
await page("pref", "enter"); await ready("/chat");
await run("chat 안녕하세요 + Enter", KO, [...HELLO, "return"], once("안녕하세요"));
await run("chat ㅇㅋ + Enter", KO, [...OK, "return"], once("ㅇㅋ"));
await run("chat 안녕 + Shift+Enter", KO, [..."dkssud", "shift+return"], (s, b) => !s.length && b.value === "안녕\n", { negative: true });
await run("chat Japanese: convert, confirm Enter", JA, [..."nihongo", "space", "return"], (s, b) => !s.length && /日本語/.test(b.value), { negative: true });
ime("keys", "return"); await sleep(2500); console.log("Japanese after second Enter", JSON.stringify(await st())); if ((await st()).value) await run("chat Japanese: Enter after the text is committed", JA, ["return"], (s) => s.length === 1 && /日本語/.test(s[0][1]), { keep: true });
await run("chat Chinese: raw-commit Enter", ZH, [..."nihao", "return"], (s, b) => !s.length && /ni ?hao/.test(b.value), { negative: true });
await ready("/new"); await run("new session 안녕하세요 + Enter", KO, [...HELLO, "return"], once("안녕하세요", "sessions.create"));
await ready("/new"); await run("new session ㅇㅋ + Enter", KO, [...OK, "return"], once("ㅇㅋ", "sessions.create"));
console.log("pref", await page("pref", "modifier-enter")); await ready("/chat");
await run("Cmd+Enter preference: 안녕 + Enter", KO, [..."dkssud", "return"], (s, b) => !s.length && b.value === "안녕\n", { negative: true });
await run("Cmd+Enter preference: 안녕 + Cmd+Enter", KO, [..."dkssud", "cmd+return"], once("안녕"));
if (!results.at(-1).ok) await run("Cmd+Enter preference: second Cmd+Enter", KO, ["cmd+return"], once("안녕"), { keep: true });
await page("pref", "enter"); await ready("/chat"); await arm(EN, "textarea"); await page("offline"); await sleep(4000); await page("focus", "textarea"); ime("keys", ..."draft", "return"); await sleep(5000);
for (let i = 0; i < 3 && !(await st()).queue.length; i++) { await arm(EN, "textarea"); ime("keys", ..."draft", "return"); await sleep(6000); }
const Q = ".chat-queue__edit-input"; console.log("queued", JSON.stringify((await st()).queue));
for (const [n, ks, t] of [["안녕하세요", HELLO, "안녕하세요"], ["ㅇㅋ", OK, "ㅇㅋ"]]) {
  await page("openqueue"); await sleep(2500); if (!(await page("focus", Q))) { console.log("FAIL", label, "queue editor did not open"); break; } ime("keys", "cmd+a", "delete"); await sleep(800);
  await run(`queued edit ${n} + Enter`, KO, [...ks, "return"], (s, b) => !s.length && b.queue.length === 1 && b.queue[0].includes(t) && !b.queue[0].startsWith("[editing]"), { sel: Q });
}
fs.writeFileSync(`${dir}/out/${label}.json`, JSON.stringify(results, null, 1)); process.exit(0);
