import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

// Her stamp, as in components/site/stamp.tsx, with room around it so a phone can cut the corners.
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&display=block">
<style>
  body { margin: 0; width: 100vw; height: 100vh; display: grid; place-content: center; background: #4a2c1d; }
  svg { width: 78vw; color: #e7c46a; }
  text { font: 700 19px 'Aref Ruqaa'; fill: currentColor; text-anchor: middle; }
</style></head><body>
<svg viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 7.07"/>
  <circle cx="50" cy="50" r="39" fill="#2b1b14" stroke="currentColor" stroke-width="1.2"/>
  <text x="50" y="47">صُنّاع</text><text x="50" y="68">السعادة</text>
</svg></body></html>`;

async function main() {
  await mkdir('public/icons', { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/icons/icon-${size}.png` });
    await page.close();
  }
  await browser.close();
}

main();
