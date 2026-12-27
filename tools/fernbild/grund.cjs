// Gemeinsames Gerüst der Bildprüfer: Browser starten, Spielstand wählen, ins Spiel gehen (Ansicht am Bildschirm).
exports.launchArgs = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
exports.setup = async (page, errs) => { page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); }); };
exports.desk = async (page) => {
  await page.waitForFunction(() => document.getElementById('pgName') && ['pgName', 'pgSlot', 'pgMain'].some(i => !document.getElementById(i).hidden), null, { timeout: 240000 });
  if (await page.$eval('#pgName', e => !e.hidden)) { await page.fill('#pname', 'Tester'); await page.click('#namego'); }
  if (await page.$eval('#pgSlot', e => !e.hidden)) await page.click('#slot1');
  await page.click('#desk');
};
