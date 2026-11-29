import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { signToken, verifyToken, extractToken, encryptKey, decryptKey } from './watermark.mjs';

const pem = { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } };
const mine = generateKeyPairSync('ed25519', pem);
const other = generateKeyPairSync('ed25519', pem);
const payload = { v: 1, author: 'Dev', project: 'client.com', issued: '2026-11-29' };

test('round trip', () => {
  assert.deepEqual(verifyToken(signToken(payload, mine.privateKey), mine.publicKey), payload);
});

test('rejects wrong key, tampering and garbage', () => {
  const token = signToken(payload, mine.privateKey);
  assert.equal(verifyToken(token, other.publicKey), null);
  const forged = Buffer.from(JSON.stringify({ ...payload, author: 'Someone else' })).toString('base64url');
  assert.equal(verifyToken(`${forged}.${token.split('.')[1]}`, mine.publicKey), null);
  assert.equal(verifyToken('nope', mine.publicKey), null);
});

test('extracts from meta tag (Laravel + Next output) and HTML comment', () => {
  assert.equal(extractToken('<meta name="dev-signature" content="abc.def"/>'), 'abc.def');
  assert.equal(extractToken('<!-- Built by Dev · dev-signature: abc-1.d_ef -->'), 'abc-1.d_ef');
  assert.equal(extractToken('<html></html>'), null);
});

test('encrypted key: round trip, still signs, wrong passphrase rejected, no plaintext', () => {
  const enc = encryptKey(mine.privateKey, 'correct horse battery');
  assert.ok(!enc.includes('PRIVATE KEY'));
  const pem = decryptKey(enc, 'correct horse battery');
  assert.deepEqual(verifyToken(signToken(payload, pem), mine.publicKey), payload);
  assert.throws(() => decryptKey(enc, 'wrong passphrase!!'), /Wrong passphrase/);
});
