// Usage: node scroll-frames.mjs <url> <outDir> <vh,vh,...> [w=1600] [h=900]
// Screenshots the story at given scroll positions (dev hook window.__scrollTo), headless Chrome + SwiftShader.
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url, outDir, list, w = "1600", h = "900"] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9333 + Math.floor(Math.random() * 500);
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, "--hide-scrollbars", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs;
for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
await send("Page.enable");
await send("Runtime.enable");
const errs = new Set();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Runtime.exceptionThrown") errs.add("EXC " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split("\n")[0]);
  if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) errs.add(m.params.type + " " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
});
await send("Page.navigate", { url });
await sleep(+(process.env.WAIT ?? 14000));
for (const s of list.split(",")) {
  await send("Runtime.evaluate", { expression: `window.__scrollTo(${s}), 0` });
  await sleep(3500);
  if (process.env.PRE) await send("Runtime.evaluate", { expression: process.env.PRE }); // e.g. debug outlines before the capture
  const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
  writeFileSync(join(outDir, `s${String(s).padStart(4, "0")}.jpg`), Buffer.from(r.result.data, "base64"));
  console.log("s", s);
}
if (process.env.EVAL) console.log("EVAL", (await send("Runtime.evaluate", { expression: process.env.EVAL, returnByValue: true })).result.result.value);
errs.forEach((e) => console.log(e));
ws.close(); proc.kill(); process.exit(0);
