import { launch } from '/Users/filemonlauwers/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js';
import { mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const screenshotDir = join(__dirname, 'temporary screenshots');
const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';

async function getNextName() {
  let n = 1;
  while (true) {
    const name = label ? `screenshot-${n}-${label}.png` : `screenshot-${n}.png`;
    if (!existsSync(join(screenshotDir, name))) return name;
    n++;
  }
}

async function run() {
  await mkdir(screenshotDir, { recursive: true });
  const name = await getNextName();
  const outPath = join(screenshotDir, name);

  const browser = await launch({
    executablePath: '/Users/filemonlauwers/.cache/puppeteer/chrome/mac_arm-146.0.7680.66/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });

  // Force all animated elements into their revealed state
  await page.evaluate(() => {
    // Add in-view class to all animated elements immediately
    document.querySelectorAll('[data-animate], [data-animate-stagger]').forEach(el => {
      el.classList.add('in-view');
    });

    // Force the stats to show final values
    document.querySelectorAll('.stat-number').forEach(el => {
      const target = parseInt(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      const prefix = el.dataset.prefix || '';
      let formatted;
      if (target >= 1000000) {
        formatted = (target / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
      } else if (target >= 1000) {
        formatted = (target / 1000).toFixed(0) + 'K';
      } else {
        formatted = target.toLocaleString();
      }
      el.textContent = prefix + formatted + suffix;
    });

    // Navbar scrolled state
    document.getElementById('navbar').classList.add('scrolled');
  });

  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: outPath, fullPage: true });
  await browser.close();

  console.log(`Screenshot saved: ${outPath}`);
}

run().catch(err => { console.error(err); process.exit(1); });
