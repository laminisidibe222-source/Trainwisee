import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-software-rasterizer'] });
const p = await b.newPage();
await p.setViewport({ width: 320, height: 800, isMobile: true, hasTouch: true });
await p.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
await sleep(1500);
console.log(JSON.stringify(await p.evaluate(() => {
  const vw = innerWidth;
  return [...document.querySelector('.tw2-nav').querySelectorAll('*')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && (r.right > vw + 1 || r.left < -1);
  }).map((el) => ({ tag: el.tagName, cls: el.className.toString().slice(0, 30), l: Math.round(el.getBoundingClientRect().left), r: Math.round(el.getBoundingClientRect().right) }));
}), null, 1));
await b.close();
