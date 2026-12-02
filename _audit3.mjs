import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'],
});
for (const vw of [320, 360, 390, 414, 768, 1024, 1440]) {
  const p = await b.newPage();
  await p.setViewport({ width: vw, height: 900, isMobile: vw < 700, hasTouch: vw < 700 });
  await p.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
  await sleep(2000);
  const r = await p.evaluate(() => {
    const vw = innerWidth;
    const nav = document.querySelector('.tw2-nav');
    const navIssues = [...nav.querySelectorAll('*')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > vw + 1 || r.left < -1);
    }).map((el) => el.className.toString().slice(0, 40)).slice(0, 5);
    const cards = [...document.querySelectorAll('.tw2-hero-card')].map((c) => Math.round(c.getBoundingClientRect().width));
    const small = [...document.querySelectorAll('.tw2 button, .tw2 a[href]')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height < 40;
    }).length;
    return {
      over: document.documentElement.scrollWidth - vw,
      navH: Math.round(nav.getBoundingClientRect().height),
      navIssues,
      cards,
      sceneH: Math.round(document.querySelector('.tw2-scene').getBoundingClientRect().height),
      smallTaps: small,
      titlePx: getComputedStyle(document.querySelector('.tw2-title h1')).fontSize,
      welcomeW: Math.round(document.querySelector('.tw2-welcome').getBoundingClientRect().width),
    };
  });
  console.log(vw, JSON.stringify(r));
  await p.close();
}
await b.close();
