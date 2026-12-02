import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
  defaultViewport: { width: 1440, height: 1000 },
});
const p = await b.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160)));
await p.goto('http://localhost:5220/', { waitUntil: 'domcontentloaded' });
await sleep(5500);
console.log('HERO', JSON.stringify(await p.evaluate(() => ({
  h1: document.querySelector('.tw2-title h1')?.innerText.replace(/\n/g, ' | '),
  cards: document.querySelectorAll('.tw2-hero-card').length,
  overflow: document.documentElement.scrollWidth - innerWidth,
  paperEdge: getComputedStyle(document.querySelector('.tw2-paper'), '::before').backgroundImage.slice(0, 40),
}))));
await p.screenshot({ path: '_t-top.png' });
await sleep(600);
await p.screenshot({ path: '_t2.png', clip: { x: 0, y: 300, width: 1440, height: 700 } });
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto('http://localhost:5220/', { waitUntil: 'domcontentloaded' });
await sleep(4200);
console.log('MOBILE', JSON.stringify(await p.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - innerWidth,
  cardW: Math.round(document.querySelector('.tw2-hero-card')?.getBoundingClientRect().width || 0),
  sceneH: Math.round(document.querySelector('.tw2-scene')?.getBoundingClientRect().height || 0),
}))));
await p.screenshot({ path: '_t3.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 3)));
await b.close();
