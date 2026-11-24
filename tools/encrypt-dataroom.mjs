#!/usr/bin/env node
// Cifra la información confidencial de la Sala Privada.
//
// Uso:
//   node tools/encrypt-dataroom.mjs "<clave>"
//   DATAROOM_PASSWORD="<clave>" node tools/encrypt-dataroom.mjs
//
// Lee  private/dataroom-data.json  (NO se publica: está en .gitignore)
// Crea assets/data/dataroom.enc.json  (sí se publica; sin la clave es ilegible)
//
// Cifrado: AES-256-GCM con clave derivada por PBKDF2-SHA256 (600.000 iteraciones).
// El navegador descifra con Web Crypto. Para cambiar la clave basta con volver
// a ejecutar este script con la clave nueva y publicar el archivo resultante.

import { readFile, writeFile } from 'node:fs/promises';
import { webcrypto as crypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const password = process.argv[2] || process.env.DATAROOM_PASSWORD;
if (!password || password.length < 8) {
  console.error('Indique una clave de al menos 8 caracteres.');
  process.exit(1);
}

const ITER = 600000;
const plain = await readFile(path.join(root, 'private/dataroom-data.json'), 'utf8');
JSON.parse(plain); // valida que el JSON esté bien formado

const enc = new TextEncoder();
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
  baseKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt']
);
const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain));

const b64 = (u8) => Buffer.from(u8).toString('base64');
const out = { v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)) };
await writeFile(path.join(root, 'assets/data/dataroom.enc.json'), JSON.stringify(out));
console.log('Listo: assets/data/dataroom.enc.json');
