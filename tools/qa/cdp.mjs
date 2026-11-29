// Minimal CDP driver: headless Chrome on the real GPU, real rAF, screenshots at exact viewports.
// usage: node cdp.mjs <url> <steps.json> <outdir>
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';

const [url, stepsFile, out] = process.argv.slice(2);
const steps = JSON.parse(readFileSync(stepsFile, 'utf8'));
mkdirSync(out, { recursive: true });
const PORT = 9333 + Math.floor(Math.random() * 200);
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--use-angle=metal', '--enable-gpu-rasterization',
  '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=${out}/.profile`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const logs = [];
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch {}
    await sleep(200);
  }
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === 'Runtime.consoleAPICalled') logs.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (d.method === 'Runtime.exceptionThrown') logs.push(`exception: ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`);
    if (d.method === 'Log.entryAdded') logs.push(`${d.params.entry.level}: ${d.params.entry.text} ${d.params.entry.url ?? ''}`);
  });
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description;
};

try {
  await connect();
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  const results = [];
  for (const s of steps) {
    if (s.viewport) {
      const [w, h] = s.viewport;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
      if (s.reduced !== undefined) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: s.reduced ? 'reduce' : 'no-preference' }] });
      if (s.js === false) await send('Emulation.setScriptExecutionDisabled', { value: true });
    }
    if (s.goto) { await send('Page.navigate', { url: url + (s.goto === true ? '' : s.goto) }); await sleep(s.wait ?? 4500); }
    if (s.key) {
      // Real key events, so focus order and :focus-visible behave as they do for a keyboard user.
      for (let i = 0; i < (s.repeat ?? 1); i++) {
        const k = { key: s.key, code: s.key, windowsVirtualKeyCode: s.key === 'Tab' ? 9 : s.key === 'Enter' ? 13 : 0 };
        await send('Input.dispatchKeyEvent', { type: 'keyDown', ...k, modifiers: s.shift ? 8 : 0 });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', ...k, modifiers: s.shift ? 8 : 0 });
        if (s.each) results.push({ step: `${s.name ?? 'key'}#${i + 1}`, value: await evaluate(s.each) });
        await sleep(s.gap ?? 120);
      }
    }
    if (s.eval) results.push({ step: s.name ?? s.eval.slice(0, 40), value: await evaluate(s.eval) });
    if (s.sleep) await sleep(s.sleep);
    if (s.shot) {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      writeFileSync(`${out}/${s.shot}.jpg`, Buffer.from(r.result.data, 'base64'));
    }
  }
  writeFileSync(`${out}/results.json`, JSON.stringify({ results, logs }, null, 2));
  console.log(JSON.stringify({ results, logs }, null, 2));
} finally {
  chrome.kill();
}
