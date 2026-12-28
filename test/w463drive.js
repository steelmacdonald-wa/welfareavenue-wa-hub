/* wave463: the six role lessons open in the Academy reader, chapter by chapter, and reach their knowledge check.
   CAND=<live page> FX=<fixture> SQL=build/data/wa463_role_lessons.sql BOOT=./boot_now node test/w463drive.js [shots dir] */
const fs = require('fs'), path = require('path');
const { launch, fresh } = require(process.env.BOOT || './boot');
const SHOTS = process.argv[2] || null;
const rows = JSON.parse(/\$j\$(\[[\s\S]*?\])\$j\$/.exec(fs.readFileSync(process.env.SQL, 'utf8'))[1]);
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const browser = await launch();
  for (let n = 0; n < rows.length; n++) {
    const r = rows[n], id = 9001 + n, fx = JSON.parse(fs.readFileSync(process.env.FX, 'utf8'));
    fx.trainings.push({ id, category: r.category, title: r.title, description: r.description, source: 'hub', path_group: null, sort: 0, active: true, kind: 'lesson', key: r.key, body: r.body, minutes: r.minutes, xp: r.xp, resource_url: null, ext_id: null, duration_sec: null, created_at: '2026-12-27T00:00:00Z', updated_at: '2026-12-27T00:00:00Z' });
    for (const width of [1366, 390]) {
      const f = await fresh(browser, { as: { email: 'caline.sawaya@welfareavenue.com', name: 'Caline Sawaya', role: 'staff', patch: [] }, hash: '#training/t/' + id, fixture: fx, width, height: width < 700 ? 844 : 1100 });
      await f.page.waitForTimeout(5000);
      await f.ev(() => { document.querySelectorAll('#w462, #w377back').forEach(x => x.remove()); });
      const seen = [];
      for (let c = 0; c <= r.body.chapters.length; c++) {
        if (c) { await f.ev((c) => { const b = document.querySelector('#w122sheet [data-w122ch="' + c + '"]'); if (b) b.click(); }, c); await f.page.waitForTimeout(350); }
        seen.push(await f.ev(() => { const sh = document.querySelector('#w122sheet .sh'); if (!sh) return null; const m = sh.querySelector('.main') || sh; return { title: (sh.querySelector('h2') || {}).textContent || '', len: m.textContent.trim().length, quiz: !!sh.querySelector('.quiz'), blocks: m.querySelectorAll('ul li, .steps .s, .cards .c, .stages .g, .callout, p').length, wide: m.scrollWidth > m.clientWidth + 2 }; }));
        if (SHOTS && n === 0 && c === 1) await f.page.screenshot({ path: path.join(SHOTS, 'w463_' + (width < 700 ? 'phone' : 'desktop') + '.png') });
      }
      const tag = r.key + (width < 700 ? ' (phone)' : '');
      ok(seen[0] && seen[0].title.trim() === r.title, tag + ': opens with its title');
      ok(seen.slice(0, -1).every(s => s && s.len > 200 && s.blocks >= 3 && !s.quiz), tag + ': ' + r.body.chapters.length + ' chapters each show their content');
      ok(seen.slice(0, -1).every(s => s && !s.wide), tag + ': nothing runs off the side');
      const last = seen[seen.length - 1];
      ok(last && last.quiz, tag + ': the last step is the knowledge check');
      ok(!(f.errs || []).length, tag + ': no page errors' + ((f.errs || []).length ? ' ' + f.errs[0] : ''));
      await f.page.close().catch(() => {});
    }
  }
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
})();
