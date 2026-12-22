// Writes a content hash into the ?v= of every local CSS and JS tag in index.html, so a changed file is never served
// from an old browser cache. Runs at the end of `npm run build`; after a CSS or JS edit alone: npm run stamp
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const page = new URL('../index.html', import.meta.url)
const html = readFileSync(page, 'utf8')
const stamped = html.replace(/((?:src|href)="((?:css|js)\/[^"?]+)\?v=)[^"]*/g, (_, start, file) => {
  // Same hash whichever line endings git checked out.
  const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  return start + createHash('sha256').update(text).digest('hex').slice(0, 8)
})
if (stamped !== html) writeFileSync(page, stamped)
