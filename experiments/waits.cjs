// The same check with three kinds of wait. The page shows its message after 200 to 1,800 ms.
const { chromium } = require('playwright');
const RUNS = 200, AT_ONCE = 20; let s = 7; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
const delays = Array.from({ length: RUNS }, () => 200 + Math.round(rand() * 1600));
const ways = {
  'Sleep 1 second': async p => { await p.waitForTimeout(1000); return p.locator('#msg').isVisible(); },
  'Sleep 2 seconds': async p => { await p.waitForTimeout(2000); return p.locator('#msg').isVisible(); },
  'Wait for the message, up to 5 seconds': p => p.locator('#msg').waitFor({ timeout: 5000 }).then(() => true, () => false),
};
(async () => { const b = await chromium.launch(); console.log(`${RUNS} runs, delays ${Math.min(...delays)} to ${Math.max(...delays)} ms`);
  for (const [name, wait] of Object.entries(ways)) { let pass = 0, ms = 0, i = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { const p = await b.newPage(); while (i < RUNS) { const d = delays[i++]; // A new page load each time. setContent() keeps old timers alive, and a late one spoiled the next run.
      await p.goto('data:text/html,' + encodeURIComponent(`<button onclick="setTimeout(()=>{document.body.insertAdjacentHTML('beforeend','<p id=msg>Saved</p>')},${d})">Save</button>`)); await p.click('button'); const t = Date.now(); const ok = await wait(p); pass += ok; ms += Date.now() - t; } await p.close(); }));
    console.log(`${name}: ${pass} passed, ${RUNS - pass} failed, average wait ${Math.round(ms / RUNS)} ms`); }
  await b.close(); })();
