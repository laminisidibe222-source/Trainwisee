import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
const paths = ['/', '/login', '/signup'];
for (const path of paths) {
  for (const vw of [320, 390, 768, 1440]) {
    const p = await b.newPage();
    await p.setViewport({ width: vw, height: 900, isMobile: vw < 700, hasTouch: vw < 700 });
    await p.goto('http://localhost:3001' + path, { waitUntil: 'domcontentloaded' });
    await sleep(1600);
    const r = await p.evaluate(() => {
      const vw = innerWidth;
      const off = [...document.querySelectorAll('body *')].filter((el) => {
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') return false;
        const r = el.getBoundingClientRect();
        if (r.width === 0) return false;
        if (el.closest('.tw2-scene') || el.tagName === 'CANVAS') return false;
        return r.right > vw + 2 || r.left < -2;
      }).map((el) => (el.tagName + '.' + el.className.toString().slice(0, 30))).slice(0, 5);
      return { over: document.documentElement.scrollWidth - vw, off };
    });
    console.log(path, vw, JSON.stringify(r));
    await p.close();
  }
}
await b.close();
