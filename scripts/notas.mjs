// Escribe las notas de una versión, tomadas de CHANGELOG.md: node scripts/notas.mjs 1.0.0
import { readFileSync } from 'node:fs'
const v = process.argv[2]
const seccion = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(/^## /m).find((s) => s.startsWith(v + ' '))
if (!seccion) {
  console.error('CHANGELOG.md no tiene la versión ' + v)
  process.exit(1)
}
console.log(seccion.slice(seccion.indexOf('\n')).trim())
