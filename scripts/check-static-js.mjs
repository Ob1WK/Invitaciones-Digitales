import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'

// Única invitación estática que queda publicada: se revisa que sus scripts sigan siendo válidos.
const htmlFiles = ['public/invitaciones/naza-gaby/index.html']

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')
  for (const [index, match] of [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].entries()) {
    if (/\bsrc\s*=/.test(match[1])) continue
    new Script(match[2], { filename: `${file}#script-${index + 1}` })
  }
}

new Script(readFileSync('public/scripts/invitation-api.js', 'utf8'), { filename: 'public/scripts/invitation-api.js' })

console.log('Static invitation scripts: OK')
