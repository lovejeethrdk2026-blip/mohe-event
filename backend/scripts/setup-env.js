// Creates backend/.env with a random JWT secret and admin password.
// Leaves an existing .env untouched.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const envUrl = new URL('../.env', import.meta.url)
const exampleUrl = new URL('../.env.example', import.meta.url)

if (existsSync(envUrl)) {
  console.log('.env already exists; nothing changed.')
  process.exit(0)
}

const password = randomBytes(9).toString('base64url')
const secret = randomBytes(48).toString('hex')

const text = readFileSync(exampleUrl, 'utf8')
  .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${password}`)
  .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`)

writeFileSync(envUrl, text)
console.log('Created backend/.env with a random admin password and JWT secret.')
console.log('Open backend/.env to see or change ADMIN_PASSWORD.')
