// Le pone contraseña a la clave que firma las actualizaciones y la guarda en GitHub: npm run proteger-clave
// La clave es la misma, así que quienes ya instalaron la app siguen recibiendo actualizaciones
import { execFileSync } from 'node:child_process'
import { randomBytes, scryptSync } from 'node:crypto'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const propia = args.indexOf('--clave')
const archivo = propia < 0 ? join(homedir(), '.tauri', 'buscador-skyblock.key') : args[propia + 1]
const termina = (m) => {
  console.error('\n' + m)
  process.exit(1)
}

// Formato de minisign: algoritmos (6 bytes), sal (32), límites de scrypt (16) y la clave cifrada (104)
const lee = (texto) => {
  const lineas = Buffer.from(texto.trim(), 'base64').toString('utf8').split('\n')
  return { comentario: lineas[0], b: Buffer.from(lineas[1] ?? '', 'base64') }
}
const mascara = (b, contra) => {
  if (b.toString('latin1', 2, 4) !== 'Sc') return Buffer.alloc(104)
  const ops = Math.max(32768, Number(b.readBigUInt64LE(38))), mem = Number(b.readBigUInt64LE(46))
  const chico = ops < mem / 32
  const max = chico ? ops / 32 : mem / 1024
  let log = 1
  while (2 ** log <= max / 2) log++
  const N = 2 ** log
  const p = chico ? 1 : Math.floor(Math.min(ops / 4 / N, 0x3fffffff) / 8)
  return scryptSync(contra, b.subarray(6, 38), 104, { N, r: 8, p, maxmem: 2 ** 28 })
}
const mezcla = (a, m) => Buffer.from(a.map((x, i) => x ^ m[i]))
const abre = (b, contra) => mezcla(b.subarray(54, 158), mascara(b, contra))
// Descifrada: número de clave (8), clave secreta (32), clave pública (32) y suma de control (32)
const publicaDe = (d) => Buffer.concat([d.subarray(0, 8), d.subarray(40, 72)])

const lineas = process.stdin.isTTY ? null : createInterface({ input: process.stdin })[Symbol.asyncIterator]()
const pregunta = async (texto) => {
  process.stdout.write(texto)
  if (lineas) return (await lineas.next()).value ?? ''
  return new Promise((listo) => {
    let v = ''
    process.stdin.setRawMode(true).setEncoding('utf8').resume()
    const oye = (t) => {
      for (const c of t) {
        if (c === '\u0003') process.exit(1)
        if (c === '\r' || c === '\n') {
          process.stdin.off('data', oye).setRawMode(false).pause()
          process.stdout.write('\n')
          return listo(v)
        }
        if (c === '\b' || c === '\u007f') v = v.slice(0, -1)
        else if (c >= ' ') v += c
      }
    }
    process.stdin.on('data', oye)
  })
}

let texto
try {
  texto = readFileSync(archivo, 'utf8').trim()
} catch {
  termina('No encontré la clave en ' + archivo)
}
const pub = readFileSync(archivo + '.pub', 'utf8').trim()
if (propia < 0 && pub !== JSON.parse(readFileSync(join(raiz, 'src-tauri', 'tauri.conf.json'), 'utf8')).plugins.updater.pubkey)
  termina('La clave de este equipo no es la del proyecto. No cambié nada.')
const esperada = lee(pub).b.subarray(2)
const { comentario, b } = lee(texto)
if (b.length !== 158) termina('No reconozco el formato de la clave. No cambié nada.')
const sirve = (x, contra) => publicaDe(abre(x, contra)).equals(esperada)

let contra
if (sirve(b, '')) {
  console.log('Elige una contraseña de al menos 12 caracteres y guárdala en tu gestor de contraseñas.\nSi la pierdes, no podrás publicar más actualizaciones. No se ve mientras escribes.\n')
  contra = await pregunta('Contraseña nueva: ')
  if (contra.length < 12) termina('Muy corta. No cambié nada.')
  if ((await pregunta('Repítela: ')) !== contra) termina('No coinciden. No cambié nada.')
  const n = Buffer.from(b)
  n.write('Sc', 2, 'latin1')
  randomBytes(32).copy(n, 6)
  n.writeBigUInt64LE(1048576n, 38)
  n.writeBigUInt64LE(33554432n, 46)
  mezcla(abre(b, ''), mascara(n, contra)).copy(n, 54)
  texto = Buffer.from(`${comentario}\n${n.toString('base64')}\n`).toString('base64')
  if (!sirve(lee(texto).b, contra)) termina('La clave protegida no pasó la comprobación. No cambié nada.')
  writeFileSync(archivo + '.nueva', texto, { mode: 0o600 })
  renameSync(archivo + '.nueva', archivo)
  console.log('\nListo: la clave de este equipo ahora tiene contraseña.')
} else {
  contra = await pregunta('La clave ya tiene contraseña. Escríbela para enviarla a GitHub: ')
  if (!sirve(b, contra)) termina('Contraseña incorrecta. No cambié nada.')
}

if (!args.includes('--sin-github')) {
  try {
    for (const [nombre, input] of [['TAURI_SIGNING_PRIVATE_KEY', texto], ['TAURI_SIGNING_PRIVATE_KEY_PASSWORD', contra]])
      execFileSync('gh', ['secret', 'set', nombre], { cwd: raiz, input, stdio: ['pipe', 'ignore', 'inherit'] })
    console.log('GitHub ya tiene la clave protegida y su contraseña.\nSi guardaste copias de la clave sin contraseña, reemplázalas por este archivo:\n  ' + archivo)
  } catch {
    termina('No pude guardarla en GitHub. Revisa tu conexión, ejecuta "gh auth login" y repite este comando antes de publicar.')
  }
}
process.exit()
