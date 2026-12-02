import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
for (const vw of [320, 360, 390]) {
  const p = await b.newPage();
  await p.setViewport({ width: vw, height: 900, isMobile: true, hasTouch: true });
  await p.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
  await sleep(1800);
  const base = await p.evaluate(() => {
    const vw = innerWidth;
    const nav = document.querySelector('.tw2-nav');
    const issues = [...nav.querySelectorAll('*')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > vw + 1 || r.left < -1);
    }).length;
    const taps = [...document.querySelectorAll('.tw2 button, .tw2 a[href]')]
      .map((el) => { const r = el.getBoundingClientRect(); return { c: el.className.toString().slice(0, 28), h: Math.round(r.height), w: Math.round(r.width) }; })
      .filter((t) => t.h > 0 && (t.h < 40 || t.w < 40));
    return { over: document.documentElement.scrollWidth - vw, navIssues: issues, taps: taps.slice(0, 5) };
  });
  // open the menu sheet
  const menu = await p.$('.tw2-nav .tw2-pill button:last-child');
  if (menu) await menu.click();
  await sleep(500);
  const sheet = await p.evaluate(() => ({
    over: document.documentElement.scrollWidth - innerWidth,
    cta: !!document.querySelector('.tw2-nav-cta'),
    sheetLinks: document.querySelectorAll('a[href^="#"]').length,
  }));
  console.log(vw, JSON.stringify(base), JSON.stringify(sheet));
  await p.close();
}
await b.close();
