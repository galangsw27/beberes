// Membuka hasil build di Chrome tanpa layar, untuk uji dan tangkapan gambar.
import puppeteer from 'puppeteer-core'; import http from 'node:http'; import fs from 'node:fs';
export async function buka({ w = 1280, h = 720, touch = false, dpr = 1 } = {}) {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(new URL('../dist/index.html', import.meta.url))); }).listen(0); const port = srv.address().port;
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 600000 });
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }); const log = [];
  p.on('console', m => ['error', 'warn'].includes(m.type()) && log.push(m.text())); p.on('pageerror', e => log.push('PAGEERROR ' + e.message));
  await p.goto(`http://localhost:${port}/#uji`); await p.waitForFunction(() => window.beberes?.screen && document.querySelector('.layar.on'), { timeout: 240000 }).catch(e => log.push(String(e)));
  await p.evaluate(() => { if (window.beberes) beberes.drv.manual = true; });
  return { p, log, tutup: async () => { await b.close(); srv.close(); } };
}
