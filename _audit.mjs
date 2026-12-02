import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
const paths = process.argv.slice(2);
for (const vw of [320, 360, 390, 414, 768, 1024, 1440]) {
  const p = await b.newPage();
  await p.setViewport({ width: vw, height: 900, isMobile: vw < 700, hasTouch: vw < 700 });
  await p.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
  await sleep(2200);
  const r = await p.evaluate(() => {
    const vw = innerWidth;
    const over = document.documentElement.scrollWidth - vw;
    const bad = [];
    document.querySelectorAll('body *').forEach((el) => {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || s.position === 'fixed') return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.right > vw + 1 || r.left < -1) {
        const tag = el.tagName.toLowerCase() + '.' + [...el.classList].slice(0, 2).join('.');
        if (!bad.find((x) => x.sel === tag)) bad.push({ sel: tag, l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) });
      }
    });
    const small = [];
    document.querySelectorAll('button, a[href]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return;
      if ((r.height < 34 || r.width < 34) && !small.find((x) => x.sel === el.className)) {
        small.push({ sel: (el.tagName + '.' + el.className).slice(0, 50), w: Math.round(r.width), h: Math.round(r.height) });
      }
    });
    return { over, bad: bad.slice(0, 8), small: small.slice(0, 6) };
  });
  console.log(vw, JSON.stringify(r));
  await p.close();
}
await b.close();
