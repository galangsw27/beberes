// Mengubah public/logo*.svg menjadi PNG untuk layar utama HP. Pakai: node tools/ikon.mjs
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const PUB = new URL('../public/', import.meta.url), b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage();
for (const [asal, nama, s] of [['logo', 'ikon-192', 192], ['logo', 'ikon-512', 512], ['logo-aman', 'ikon-aman-512', 512], ['logo-aman', 'ikon-apple', 180]]) {
  await p.setViewport({ width: s, height: s }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>` + fs.readFileSync(new URL(asal + '.svg', PUB), 'utf8'));
  await p.screenshot({ path: new URL(nama + '.png', PUB).pathname });
}
await b.close();
