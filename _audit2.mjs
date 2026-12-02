import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
for (const vw of [320, 390, 768]) {
  const p = await b.newPage();
  await p.setViewport({ width: vw, height: 900, isMobile: vw < 700, hasTouch: vw < 700 });
  await p.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
  await sleep(2000);
  const r = await p.evaluate(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left) };
    };
    const all = (sel) => [...document.querySelectorAll(sel)].map((el) => Math.round(el.getBoundingClientRect().width));
    return {
      doc: document.documentElement.scrollWidth,
      nav: pick('.tw2-nav'),
      pill: pick('.tw2-pill'),
      navCta: pick('.tw2-nav .tw2-btn'),
      title: pick('.tw2-title h1'),
      scene: pick('.tw2-scene'),
      welcome: pick('.tw2-welcome'),
      cards: all('.tw2-hero-card'),
      arrows: all('.tw2-arrow'),
      feat: all('.tw2-features .tw2-card').slice(0, 3),
      price: all('.tw2-price'),
      foot: pick('.tw2-footer'),
      h2: all('.tw2-h2').slice(0, 3),
    };
  });
  console.log(vw, JSON.stringify(r));
  await p.close();
}
await b.close();
