import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-software-rasterizer'] });
const p = await b.newPage();
await p.setViewport({ width: 320, height: 800, isMobile: true, hasTouch: true });
await p.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
await sleep(1500);
console.log(JSON.stringify(await p.evaluate(() => {
  const nav = document.querySelector('.tw2-nav');
  const kids = [...nav.children].map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, cls: el.className.toString().slice(0, 26), x: Math.round(r.left), w: Math.round(r.width), right: Math.round(r.right) }; });
  const pill = nav.querySelector('.tw2-pill');
  const inner = pill ? [...pill.querySelectorAll('button')].map((el) => { const r = el.getBoundingClientRect(); return { cls: el.className.toString().slice(0, 32), w: Math.round(r.width), x: Math.round(r.left) }; }) : [];
  return { vw: innerWidth, kids, inner };
}), null, 1));
await b.close();
