// Operation Open Dock capture: iPhone 393x852 @3x. Stills = full-page PNGs. Clips = CDP screencast JPEG frames
// + an ffconcat list with real timings + a taps.json (time, x, y in CSS px) so the edit draws its own tap rings.
// Runs against the local demo copy of the site (smugpara.com is not reachable from the capture machine);
// the only recording-time patch is the marquee text, set to the live wording read on 8 Dec 2026.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const OUT = process.argv[2]; const only = process.argv[3];
const LIVE_MARQUEE = 'NEW X-Ray design available until Wednesday 11:59pm. Create your own custom design tees in minutes.';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const context = async (signedIn) => {
    const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA });
    await ctx.addInitScript((s) => { try { sessionStorage.setItem('sp.intro', '1'); if (s) localStorage.setItem('sp.account', JSON.stringify({ email: 'test@example.com', name: 'Test' })) } catch {} }, signedIn);
    await ctx.route((u) => u.pathname.endsWith('/src/lib/seed.ts'), async (r) => {
      const res = await r.fetch(); let t = await res.text();
      t = t.replace(/announcement: (['"])New drop: Sovereignty\. Ultra heavyweight 400gsm\.\1/, `announcement: "${LIVE_MARQUEE}"`); if (!t.includes(LIVE_MARQUEE)) console.log('MARQUEE PATCH MISS');
      r.fulfill({ response: res, body: t });
    });
    // Hide the pirogue mini-game boat that crosses the screen at random (it would photobomb the takes).
    await ctx.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'div[aria-hidden].pointer-events-none.fixed.inset-0.z-30{display:none!important}'; document.head.appendChild(st) }) });
    return ctx;
  };
  const smooth = (p, y, ms) => p.evaluate(([y, ms]) => new Promise((ok) => { const y0 = scrollY, t0 = performance.now(); const st = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; scrollTo(0, y0 + (y - y0) * e); k < 1 ? requestAnimationFrame(st) : ok(); }; requestAnimationFrame(st); }), [y, ms]);

  const still = async (name, url, signedIn, prep) => {
    if (only && only !== name) return;
    const ctx = await context(signedIn); const p = await ctx.newPage();
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    if (prep) await prep(p);
    await p.screenshot({ path: path.join(OUT, `${name}_full_take1.png`), fullPage: true });
    await p.screenshot({ path: path.join(OUT, `${name}_view_take1.png`) });
    console.log('still', name); await ctx.close();
  };

  // Interaction "clips" are captured as sharp 3x state frames: a frame before each tap (with the tap point in CSS px,
  // matching that frame) and a frame after it. The edit rebuilds the move with tap rings and cuts, frame-exact.
  // (Chrome's screencast only delivers 1x frames for an emulated phone, which is too soft for 1080x1920.)
  const clip = async (name, url, signedIn, prep, script) => {
    if (only && only !== name) return;
    const ctx = await context(signedIn); const p = await ctx.newPage();
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    if (prep) await prep(p);
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const states = [];
    const snap = async (label, tapAt) => {
      const file = `${String(states.length).padStart(2, '0')}_${label}.png`;
      await p.screenshot({ path: path.join(dir, file) });
      states.push({ file, label, tap: tapAt || null, scrollY: await p.evaluate(() => scrollY) });
    };
    const tap = async (loc, label) => {
      await loc.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(250);
      const bx = await loc.boundingBox(); const x = bx.x + bx.width / 2, y = bx.y + bx.height / 2;
      await snap('pre-' + label, { x, y }); await loc.tap(); await p.waitForTimeout(700); await snap('post-' + label);
    };
    await snap('start');
    await script(p, tap, snap);
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(states, null, 1));
    console.log('clip', name, states.length, 'states'); await ctx.close();
  };

  // ---- Stills
  await still('home', '/', false);
  await still('character', '/character', false);
  await still('product', '/shop/sp-essential', false);
  await still('crewneck', '/shop/smugglers-crewneck', false);

  // ---- Clips
  // 1. Character tees: the art, then "Set up online" -> Who's on it? -> Team.
  await clip('character_order_take1', '/character', false, null, async (p, tap, snap) => {
    await p.waitForTimeout(1200);
    await tap(p.getByRole('button', { name: /^back$/i }).first(), 'back'); await p.waitForTimeout(900);
    await tap(p.getByRole('button', { name: /^front$/i }).first(), 'front'); await p.waitForTimeout(700);
    await tap(p.getByRole('button', { name: /Set up online/ }).first(), 'setup'); await p.waitForTimeout(1300);
    await tap(p.getByText('3 to 5 people, one collage').first(), 'team'); await p.waitForTimeout(1200);
    await tap(p.getByText('6+ people, one collage').first(), 'squad'); await p.waitForTimeout(1400);
  });
  // 2. Design studio: blank tee -> add the "Faith Rewards The Brave" script from the Smug Para pack -> cycle the blank colours.
  await clip('design_colours_take1', '/design', true, null, async (p, tap, snap) => {
    const tee = async (label) => { await p.evaluate(() => { const h = [...document.querySelectorAll('h1')].find((x) => /design/i.test(x.textContent)); scrollTo(0, h ? h.getBoundingClientRect().top + scrollY - 70 : 0) }); await p.waitForTimeout(500); await snap(label) };
    await tee('blank');
    const tile = p.locator('img[src*="frtbscript"]').first();
    await tap(tile, 'pack-frtb');
    await p.keyboard.press('Escape').catch(() => {});
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Done$/i.test(x.textContent.trim())); b && b.click() });
    await tee('added');
    for (const name of ['Cream', 'White', 'Charcoal', 'Black']) {
      await p.locator(`button[title="${name}"]`).first().evaluate((b) => b.click()); await p.waitForTimeout(500); await tee('tee-' + name.toLowerCase());
    }
  });
  // 3. Product page: swap to the back photo, pick oversized and size L, glide to delivery / deposit.
  await clip('product_pick_take1', '/shop/sp-essential', false, null, async (p, tap, snap) => {
    await p.waitForTimeout(900);
    const thumbs = p.locator('button:has(img)'); 
    try { await tap(thumbs.nth(1), 'thumb-back'); } catch (e) { console.log('thumb miss'); }
    await p.waitForTimeout(900);
    await smooth(p, 640, 900); await p.waitForTimeout(400); await snap('scrolled');
    await tap(p.getByRole('button', { name: /Oversized tee/ }).first(), 'oversized'); await p.waitForTimeout(800);
    await tap(p.getByRole('button', { name: /^L$/ }).first(), 'size-L'); await p.waitForTimeout(700);
    await smooth(p, 900, 900); await p.waitForTimeout(600); await snap('trust');
  });
  await b.close();
})();
