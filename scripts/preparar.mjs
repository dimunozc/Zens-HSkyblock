// Se corre una sola vez: crea la clave que firma las actualizaciones y conecta la app con tu repositorio
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const corre = (cmd, args, op = {}) => execFileSync(cmd, args, { cwd: raiz, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...op })
const termina = (m) => {
  console.error('\n' + m)
  process.exit(1)
}

let url = ''
try {
  url = corre('git', ['remote', 'get-url', 'origin']).trim()
} catch {}
const repo = url.match(/github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1]
if (!repo) termina('Primero conecta esta carpeta con tu repositorio de GitHub:\n  git remote add origin https://github.com/TU_USUARIO/buscador-skyblock.git')

const clave = join(homedir(), '.tauri', 'buscador-skyblock.key')
const archivo = join(raiz, 'src-tauri', 'tauri.conf.json')
const conf = JSON.parse(readFileSync(archivo, 'utf8'))
const u = conf.plugins.updater

if (!existsSync(clave)) {
  // Con otra clave, quienes ya instalaron la app dejarían de recibir actualizaciones
  if (u.pubkey) termina(`Este proyecto ya tiene una clave, pero no está en este equipo. Copia tu respaldo a:\n  ${clave}`)
  mkdirSync(dirname(clave), { recursive: true })
  corre(process.execPath, [join(raiz, 'node_modules', '@tauri-apps', 'cli', 'tauri.js'), 'signer', 'generate', '--ci', '-p', '', '-w', clave])
  console.log('Clave creada en ' + clave)
}
const publica = readFileSync(clave + '.pub', 'utf8').trim()
if (u.pubkey && u.pubkey !== publica) termina('La clave de este equipo no es la del proyecto. No cambié nada.')

u.pubkey = publica
u.endpoints = [`https://github.com/${repo}/releases/latest/download/latest.json`]
writeFileSync(archivo, JSON.stringify(conf, null, 2) + '\n')
console.log('Las actualizaciones se buscarán en github.com/' + repo)

try {
  corre('gh', ['secret', 'set', 'TAURI_SIGNING_PRIVATE_KEY', '--repo', repo], { input: readFileSync(clave, 'utf8').trim() })
  console.log('Clave privada guardada en los secretos del repositorio.')
} catch {
  console.log(`
Falta un paso a mano. Entra a https://github.com/${repo}/settings/secrets/actions
y crea un secreto con el nombre TAURI_SIGNING_PRIVATE_KEY.
Como valor pega el contenido completo de este archivo:
  ${clave}`)
}
console.log(`
Guarda una copia de ese archivo en un lugar seguro. Si lo pierdes, no podrás
actualizar a quienes ya instalaron la app. No lo subas al repositorio ni lo compartas.

Ahora guarda el cambio:
  git commit -am "Configura las actualizaciones"
Y publica tu primera versión:
  npm run publicar -- 1.0.0`)
