// Recon: viewport + full-page stills of each public route at iPhone size.
const { chromium } = require('playwright');
const OUT = process.argv[2];
const routes = [['home','/'],['shop','/shop'],['character','/character'],['product-legends','/shop/legends-never-die'],['product-essential','/shop/smugglers-essential'],['track','/track'],['signin','/signin'],['design','/design'],['faq','/faq']];
(async () => {
  const b = await chromium.launch();
  for (const [name, path] of routes) {
    const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('sp.intro', '1'); localStorage.setItem('sp.account', JSON.stringify({email:'test@example.com',name:'Test'})) } catch {} });
    const p = await ctx.newPage();
    await p.goto((process.env.BASE||'https://smugpara.com') + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/${name}.png` });
    await p.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true });
    console.log(name, p.url(), await p.evaluate(() => document.body.scrollHeight));
    await ctx.close();
  }
  await b.close();
})();
