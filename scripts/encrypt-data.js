#!/usr/bin/env node
/**
 * Encrypts data.js into data.enc.js so the dashboard can stay on a public
 * GitHub Pages repo without exposing applications.
 *
 * Usage:
 *   SITE_PASSPHRASE="..."  node scripts/encrypt-data.js
 *
 * Output: data.enc.js containing window.__ENC = { salt, iv, ct } (base64).
 * Decryption (in app.js) derives a key via PBKDF2-SHA256, then AES-GCM decrypts.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(__dirname, '..', 'data.js');
const OUT = path.resolve(__dirname, '..', 'data.enc.js');

const pass = process.env.SITE_PASSPHRASE;
if (!pass) {
  console.error('SITE_PASSPHRASE env var required');
  process.exit(1);
}

const plaintext = fs.readFileSync(SRC, 'utf8');

const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(pass, salt, 200_000, 32, 'sha256');
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
const tag = cipher.getAuthTag();
const ct = Buffer.concat([enc, tag]); // browser SubtleCrypto expects ct||tag

const payload = {
  v: 1,
  salt: salt.toString('base64'),
  iv: iv.toString('base64'),
  ct: ct.toString('base64'),
  iter: 200_000,
};

fs.writeFileSync(OUT, `// Encrypted dataset — decrypted client-side via password gate.\nwindow.__ENC = ${JSON.stringify(payload)};\n`);
console.log(`Encrypted ${plaintext.length} bytes → ${OUT}`);
