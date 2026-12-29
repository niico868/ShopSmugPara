const { chromium } = require('playwright');
const OUT='/tmp/explore'; require('fs').mkdirSync(OUT,{recursive:true});
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { sessionStorage.setItem('sp.intro','1') });
  const p = await ctx.newPage(); let n=0; const shot=async(t)=>{await p.waitForTimeout(900); await p.screenshot({path:`${OUT}/${String(n++).padStart(2,'0')}-${t}.png`})};
  await p.goto('http://127.0.0.1:5173/character',{waitUntil:'networkidle'}); await shot('top');
  await p.getByRole('button',{name:/Set up online/}).first().tap(); await shot('setup');
  await p.evaluate(()=>scrollBy(0,500)); await shot('setup2');
  await p.evaluate(()=>scrollBy(0,600)); await shot('setup3');
  await p.evaluate(()=>scrollBy(0,600)); await shot('setup4');
  await p.goto('http://127.0.0.1:5173/shop/sp-essential',{waitUntil:'networkidle'}); await shot('prod');
  await p.evaluate(()=>scrollBy(0,500)); await shot('prod2');
  await p.evaluate(()=>scrollBy(0,500)); await shot('prod3');
  await p.goto('http://127.0.0.1:5173/track',{waitUntil:'networkidle'});
  await b.close();
})();
