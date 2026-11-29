import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Watermark } from './index.js';
import { extractToken, verifyToken } from '../../cli/watermark.mjs';

const pub = readFileSync(new URL('../../public.pem', import.meta.url), 'utf8');

test('zero-config output carries a valid default token and console line', () => {
  const html = renderToStaticMarkup(h(Watermark));
  assert.equal(verifyToken(extractToken(html), pub)?.author, 'Akhmad Fabiyan A.M.M');
  assert.match(html, /<script>console\.log\("%cBuilt by Akhmad Fabiyan A\.M\.M \(akhmadfabiyan\.com\)"/);
});

test('author cannot break out of the script; console can be turned off', () => {
  const html = renderToStaticMarkup(h(Watermark, { author: 'x</script><b>', nonce: 'n' }));
  assert.equal(html.split('</script>').length, 2);
  assert.match(html, /<script nonce="n">/);
  assert.doesNotMatch(renderToStaticMarkup(h(Watermark, { console: false })), /<script/);
});
