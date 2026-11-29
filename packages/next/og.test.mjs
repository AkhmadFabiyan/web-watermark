import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { withOg, readSite, GET, OG_PATH } from './og.js';

test('withOg adds an image only when the site has none', () => {
  assert.deepEqual(withOg({ title: 'A' }), {
    title: 'A',
    openGraph: { images: [{ url: OG_PATH, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image' },
  });
  const own = { openGraph: { images: ['/mine.png'] } };
  assert.equal(withOg(own), own);
  assert.equal(withOg({ twitter: { images: ['/t.png'] } }).openGraph, undefined);
  assert.equal(withOg({ twitter: { card: 'summary' } }).twitter.card, 'summary');
});

const page = `<html><head><title>Toko Kopi &amp; Co</title>
<meta content="Kopi lokal sangrai harian." name="description"><meta name="theme-color" content="#7c2d12">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/logo.png"></head></html>`;

test('readSite reads name, description, theme color and logo from the page', () => {
  assert.deepEqual(readSite(page, 'https://kopi.test'), { name: 'Toko Kopi & Co', desc: 'Kopi lokal sangrai harian.', color: '#7c2d12', logo: 'https://kopi.test/logo.png' });
  assert.deepEqual(readSite('<meta property="og:site_name" content="Brand"><meta name="theme-color" content="red">', 'https://x.test'), { name: 'Brand', desc: '', color: '#0f172a', logo: null });
  assert.equal(readSite('', 'https://x.test').name, 'x.test');
});

test('GET renders a 1200x630 PNG from the live homepage', async () => {
  const logo = process.env.OG_LOGO ? readFileSync(process.env.OG_LOGO) : null;
  const server = createServer((req, res) => {
    if (req.url === '/logo.png' && logo) return res.writeHead(200, { 'content-type': 'image/png' }).end(logo);
    if (req.url === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(page);
    res.writeHead(404).end();
  }).listen(0);
  try {
    const res = await GET(new Request(`http://127.0.0.1:${server.address().port}${OG_PATH}`));
    const png = Buffer.from(await res.arrayBuffer());
    assert.equal(res.headers.get('content-type'), 'image/png');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]); // IHDR width/height
    if (process.env.OG_OUT) writeFileSync(`${process.env.OG_OUT}/og-next.png`, png);
  } finally {
    server.close();
  }
});
