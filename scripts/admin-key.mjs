// Make a new admin key and the hash the server stores.
//   npm run admin-key              -> new random key + its ADMIN_KEY_HASH
//   npm run admin-key -- <key>     -> hash a key you chose
// Keep the key yourself (password manager). Only the hash goes on the server.
import { randomBytes, scryptSync } from 'node:crypto';

const key = process.argv[2] || randomBytes(18).toString('base64url');
const salt = randomBytes(16);
const hash = scryptSync(key, salt, 32);
console.log(`ADMIN KEY (keep this, it is not stored anywhere): ${key}`);
console.log(`ADMIN_KEY_HASH=scrypt:${salt.toString('base64')}:${hash.toString('base64')}`);
