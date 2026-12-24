// Renders public/worlds/*.webp and public/og.jpg from the live scenes.
// Needs Playwright and Python with Pillow. Start `npm run dev` first, then run: node tools/render-stills.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.join(__dirname, '..'), dev = 'http://127.0.0.1:5174', tmp = require('os').tmpdir();
const convert = (from, to, opts) => execFileSync('python3', ['-c', `from PIL import Image; im = Image.open(${JSON.stringify(from)}); ${opts}`, to]);

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const world of ['doorstep', 'cricket', 'ward', 'water', 'call']) {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    await page.goto(`${dev}/tools/stills.html?world=${world}`);
    await page.waitForSelector('body[data-ready]', { state: 'attached' });
    const png = path.join(tmp, `${world}.png`);
    await page.screenshot({ path: png, omitBackground: true });
    convert(png, path.join(root, 'public/worlds', `${world}.webp`), "import sys; im.save(sys.argv[1], 'WEBP', quality=86, method=6)");
    await page.close();
  }
  // Share picture: the opening screen without the menu and buttons
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${dev}/`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '.top, .intro .acts { visibility: hidden }' });
  await page.waitForTimeout(1500);
  const png = path.join(tmp, 'og.png');
  await page.screenshot({ path: png });
  convert(png, path.join(root, 'public/og.jpg'), "import sys; im.convert('RGB').save(sys.argv[1], 'JPEG', quality=86, optimize=True, progressive=True)");
  await browser.close();
})();
