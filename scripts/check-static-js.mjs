import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'

const htmlFiles = [
  'public/invitaciones/naza-gaby/index.html',
  ...Array.from({ length: 6 }, (_, index) =>
    `public/templates/boda-template-${index + 1}-${['romantico', 'moderno', 'boho', 'artdeco', 'editorial', 'acuarela'][index]}.html`
  ),
]

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')
  for (const [index, match] of [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].entries()) {
    if (/\bsrc\s*=/.test(match[1])) continue
    new Script(match[2], { filename: `${file}#script-${index + 1}` })
  }
}

for (const file of ['public/scripts/gifts-widget.js', 'public/scripts/invitation-api.js']) {
  new Script(readFileSync(file, 'utf8'), { filename: file })
}

console.log('Static invitation scripts: OK')
