import http from "node:http"; import fs from "node:fs"; import { execFileSync, spawn } from "node:child_process";
const H = `<title>improbe</title><textarea autofocus style="width:90%;height:300px;font-size:40px"></textarea><script>const t=document.querySelector("textarea");t.focus();for(const n of["compositionstart","compositionupdate","compositionend","keydown","keyup"])t.addEventListener(n,e=>fetch("/log",{method:"POST",body:JSON.stringify([n,e.data,e.key,e.keyCode,e.isComposing,t.value])}))</script>`;
let L = []; http.createServer((q, r) => { if (q.method === "POST") { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { L.push(b); r.end(); }); } else { r.setHeader("content-type", "text/html; charset=utf-8"); r.end(H); } }).listen(8000, "127.0.0.1");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ime = (...a) => { try { console.log(execFileSync("python", ["proof/ime.py", ...a], { encoding: "utf8" }).trim()); } catch (e) { console.log("ERR", e.message); } };
for (const [n, p] of [["chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"], ["edge", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"]]) {
  const c = spawn(p, ["--no-first-run", "--no-default-browser-check", "--user-data-dir=" + process.env.RUNNER_TEMP + "/p-" + n, "--window-position=0,0", "--window-size=1000,700", "http://127.0.0.1:8000/"], { stdio: "ignore" });
  await sleep(15000); ime("front", "improbe"); ime("info");
  for (const [m, pre] of [["as-is", []], ["after hangul key", ["hangul"]]]) { L = []; ime("keys", ...pre, "d", "k", "s", "s", "u", "d", "return"); await sleep(1500); console.log("==", n, m); console.log(L.join("\n")); }
  execFileSync("powershell", ["-c", `Add-Type -A System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save("proof/${n}.png")`], { stdio: "inherit" });
  execFileSync("taskkill", ["/F", "/T", "/PID", String(c.pid)], { stdio: "ignore" }); await sleep(2000);
}
process.exit(0);
