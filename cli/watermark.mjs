#!/usr/bin/env node
// Developer-side tool. The private key never leaves your machine; client servers only get the signed token.
import { generateKeyPairSync, sign, verify, scryptSync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline';
import { pathToFileURL, fileURLToPath } from 'node:url';

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const unb64 = (s) => Buffer.from(s, 'base64url');
const ENC_PATH = fileURLToPath(new URL('../private-key.enc.json', import.meta.url));
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }; // ~128 MB per guess: slows brute force

/** Encrypts the private key PEM with a passphrase (scrypt + AES-256-GCM). Output is safe to commit. */
export function encryptKey(pem, passphrase) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', scryptSync(passphrase, salt, 32, SCRYPT), iv);
  const data = Buffer.concat([cipher.update(pem, 'utf8'), cipher.final()]);
  const { N, r, p } = SCRYPT;
  return JSON.stringify({ v: 1, kdf: 'scrypt', N, r, p, cipher: 'aes-256-gcm', salt: b64(salt), iv: b64(iv), tag: b64(cipher.getAuthTag()), data: b64(data) }, null, 2);
}

export function decryptKey(json, passphrase) {
  const e = JSON.parse(json);
  const key = scryptSync(passphrase, unb64(e.salt), 32, { N: e.N, r: e.r, p: e.p, maxmem: SCRYPT.maxmem });
  const decipher = createDecipheriv('aes-256-gcm', key, unb64(e.iv));
  decipher.setAuthTag(unb64(e.tag));
  try {
    return Buffer.concat([decipher.update(unb64(e.data)), decipher.final()]).toString('utf8');
  } catch {
    throw new Error('Wrong passphrase');
  }
}

function askHidden(question) {
  process.stdout.write(question);
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  // shortcut: hides typing via readline's internal _writeToOutput; switch to a TTY lib if Node ever removes it.
  rl._writeToOutput = () => {};
  return new Promise((resolve) => rl.question('', (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); }));
}

async function loadPrivateKey(path) {
  const text = readFileSync(path, 'utf8');
  return text.trimStart().startsWith('{') ? decryptKey(text, await askHidden('Passphrase: ')) : text;
}

export function signToken(payload, privateKeyPem) {
  const body = b64(JSON.stringify(payload));
  return `${body}.${b64(sign(null, Buffer.from(body), privateKeyPem))}`;
}

/** Returns the payload if the signature is valid, otherwise null. */
export function verifyToken(token, publicKeyPem) {
  const [body, sig, extra] = String(token).split('.');
  if (!body || !sig || extra !== undefined) return null;
  try {
    if (!verify(null, Buffer.from(body), publicKeyPem, Buffer.from(sig, 'base64url'))) return null;
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

/** Finds the token in a <meta name="dev-signature" content="..."> tag or a "dev-signature: ..." HTML comment. */
export function extractToken(html) {
  return String(html).match(/dev-signature["'\s:]+(?:content=["'])?([\w-]+\.[\w-]+)/i)?.[1] ?? null;
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      dir: { type: 'string', default: 'keys' },
      key: { type: 'string', default: existsSync('keys/private.pem') ? 'keys/private.pem' : ENC_PATH },
      pub: { type: 'string', default: fileURLToPath(new URL('../public.pem', import.meta.url)) }, // shipped with the package so verify works anywhere
      author: { type: 'string' },
      project: { type: 'string' },
      client: { type: 'string' },
    },
  });
  const [cmd, target] = positionals;

  if (cmd === 'keygen') {
    if (existsSync(join(values.dir, 'private.pem'))) throw new Error(`${values.dir}/private.pem already exists, refusing to overwrite`);
    const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    mkdirSync(values.dir, { recursive: true });
    writeFileSync(join(values.dir, 'private.pem'), privateKey, { mode: 0o600 });
    writeFileSync(join(values.dir, 'public.pem'), publicKey);
    console.log(`Keys written to ${values.dir}/. Back up private.pem; never commit or deploy it.`);
  } else if (cmd === 'sign') {
    if (!values.author || !values.project) throw new Error('sign needs --author and --project');
    const payload = { v: 1, author: values.author, project: values.project, client: values.client, issued: new Date().toISOString().slice(0, 10) };
    console.log(signToken(payload, await loadPrivateKey(values.key)));
  } else if (cmd === 'encrypt-key') {
    const pem = readFileSync(values.key, 'utf8');
    const pass = await askHidden('New passphrase (min 12 chars): ');
    if (pass.length < 12) throw new Error('Passphrase too short (min 12 characters)');
    if (pass !== await askHidden('Repeat passphrase: ')) throw new Error('Passphrases do not match');
    const enc = encryptKey(pem, pass);
    if (decryptKey(enc, pass) !== pem) throw new Error('Self-check failed, nothing written');
    writeFileSync(ENC_PATH, enc);
    console.log(`Encrypted key written to ${ENC_PATH}. Safe to commit; useless without your passphrase.`);
  } else if (cmd === 'verify' && target) {
    const token = /^https?:\/\//.test(target) ? extractToken(await (await fetch(target)).text()) : target;
    if (!token) throw new Error('No dev-signature found');
    const payload = verifyToken(token, readFileSync(values.pub, 'utf8'));
    if (!payload) throw new Error('INVALID signature: not signed by this key, or tampered');
    console.log('VALID', JSON.stringify(payload, null, 2));
  } else {
    console.log(`Usage:
  node cli/watermark.mjs keygen [--dir keys]
  node cli/watermark.mjs encrypt-key [--key keys/private.pem]      -> private-key.enc.json (safe to commit)
  node cli/watermark.mjs sign --author "Name" --project "site.com" [--client "PT X"] [--key keys/private.pem | private-key.enc.json]
  node cli/watermark.mjs verify <url|token> [--pub public.pem]`);
    process.exitCode = cmd ? 1 : 0;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
