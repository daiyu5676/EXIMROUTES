// Usage: node frames.mjs <baseUrl e.g. http://localhost:3001/storyboard> <outDir> <count> [w=1600] [h=900]
// Screenshots every storyboard beat (#1..#count) via headless Chrome (WebGL via SwiftShader).
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base, outDir, count, w = "1600", h = "900"] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9333 + Math.floor(Math.random() * 500);
const proc = spawn(chrome, [
  "--headless=new", `--remote-debugging-port=${port}`, "--hide-scrollbars",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let tabs;
for (let i = 0; i < 50; i++) {
  try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); }
}
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
await send("Page.enable");
await send("Page.navigate", { url: `${base}#1` });
await sleep(9000);
for (let n = 1; n <= +count; n++) {
  await send("Runtime.evaluate", { expression: `location.hash='${n}', 0` });
  await sleep(2500);
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(outDir, `beat-${String(n).padStart(2, "0")}.png`), Buffer.from(r.result.data, "base64"));
  console.log("beat", n);
}
ws.close(); proc.kill();
process.exit(0);
