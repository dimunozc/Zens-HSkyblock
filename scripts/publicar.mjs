// Publica una versión: npm run publicar -- parche | menor | mayor | 1.2.3
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const git = (...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8' }).trim()
const lee = (f) => readFileSync(raiz + f, 'utf8')
const termina = (m) => {
  console.error(m)
  process.exit(1)
}

const paquete = JSON.parse(lee('package.json'))
const partes = paquete.version.split('.').map(Number)
const orden = process.argv[2]
const nivel = ['mayor', 'menor', 'parche'].indexOf(orden)
let version = orden
if (nivel >= 0) version = partes.map((n, i) => (i < nivel ? n : i === nivel ? n + 1 : 0)).join('.')
if (!/^\d+\.\d+\.\d+$/.test(version ?? ''))
  termina('Uso: npm run publicar -- parche | menor | mayor | 1.2.3\n  parche: correcciones (1.0.0 a 1.0.1)\n  menor: algo nuevo (1.0.0 a 1.1.0)\n  mayor: un cambio grande (1.0.0 a 2.0.0)')

const etiquetas = git('tag', '--list', 'v*').split('\n').filter(Boolean)
if (etiquetas.includes('v' + version)) termina(`La versión ${version} ya existe.`)
const compara = (a, b) => a.reduce((r, n, i) => r || n - b[i], 0)
const mayorPublicada = etiquetas.map((t) => t.slice(1).split('.').map(Number)).sort(compara).at(-1)
if (mayorPublicada && compara(version.split('.').map(Number), mayorPublicada) < 0) termina(`La versión debe ser mayor que ${mayorPublicada.join('.')}, la última publicada.`)
if (git('status', '--porcelain')) termina('Hay cambios sin guardar. Haz un commit antes de publicar.')
if (!JSON.parse(lee('src-tauri/tauri.conf.json')).plugins.updater.pubkey) termina('Falta configurar las actualizaciones: npm run preparar')

const cambios = lee('CHANGELOG.md')
const notas = cambios.match(/^## Sin publicar\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1].trim()
if (!notas) termina('Escribe en CHANGELOG.md, bajo "Sin publicar", qué cambió en esta versión.')

const hoy = new Date().toLocaleDateString('sv')
writeFileSync(raiz + 'CHANGELOG.md', cambios.replace(/^## Sin publicar\s*\n+/m, () => `## Sin publicar\n\n## ${version} (${hoy})\n\n`))
paquete.version = version
writeFileSync(raiz + 'package.json', JSON.stringify(paquete, null, 2) + '\n')
const candado = JSON.parse(lee('package-lock.json'))
candado.version = candado.packages[''].version = version
writeFileSync(raiz + 'package-lock.json', JSON.stringify(candado, null, 2) + '\n')

git('add', 'CHANGELOG.md', 'package.json', 'package-lock.json')
git('commit', '-m', `Versión ${version}`)
git('tag', '-a', 'v' + version, '-m', `Versión ${version}`)
git('push', '--atomic', 'origin', 'HEAD', 'v' + version)
console.log(`Versión ${version} enviada. GitHub la compila y la publica sola; puedes seguirla en la pestaña Actions.`)
