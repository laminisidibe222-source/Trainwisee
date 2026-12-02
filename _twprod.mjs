import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
  defaultViewport: { width: 1440, height: 1000 },
});
const p = await b.newPage();
const errs = [], bad = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 140)));
p.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + r.url().slice(-45)));
await p.goto('https://trainwisee.vercel.app/', { waitUntil: 'domcontentloaded' });
await sleep(6500);
const info = await p.evaluate(() => ({
  title: document.title,
  h1: document.querySelector('.tw2-title h1')?.innerText.replace(/\n/g, ' | '),
  canvas: !!document.querySelector('canvas'),
  cards: document.querySelectorAll('.tw2-hero-card').length,
  torn: !!document.querySelector('.tw2-paper'),
  sections: document.querySelectorAll('.tw2-section').length,
  overflow: document.documentElement.scrollWidth - innerWidth,
  images: [...document.images].filter((i) => i.complete && i.naturalWidth > 0).length + '/' + document.images.length,
}));
console.log('PROD', JSON.stringify(info));
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(1500);
console.log('FOOTER', JSON.stringify(await p.evaluate(() => ({
  footer: !!document.querySelector('.tw2-footer'),
  final: !!document.querySelector('.tw2-final'),
}))));
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto('https://trainwisee.vercel.app/', { waitUntil: 'domcontentloaded' });
await sleep(5000);
console.log('MOBILE', JSON.stringify(await p.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - innerWidth,
  canvasH: Math.round(document.querySelector('.tw2-scene')?.getBoundingClientRect().height || 0),
  navPill: !!document.querySelector('.tw2-pill'),
}))));
await p.screenshot({ path: '_final-mobile.png' });
console.log('BAD', JSON.stringify(bad.slice(0, 3)));
console.log('ERRORS', JSON.stringify(errs.slice(0, 3)));
await b.close();
