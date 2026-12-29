// Arma ui/index.html con la plantilla, el tema, los textos en inglés y los datos de los ítems, y copia el visor de skins
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const lee = (f) => readFileSync(new URL('../pagina/' + f, import.meta.url), 'utf8')
const textos = {}
for (const linea of lee('textos-en.txt').split(/\r?\n/)) {
  if (!linea) continue
  const i = linea.indexOf('|')
  if (i < 1 || i === linea.length - 1) throw new Error('Línea sin traducción en textos-en.txt: ' + linea)
  textos[linea.slice(0, i)] = linea.slice(i + 1)
}
const datos = lee('datos.json').trim()
JSON.parse(datos)

let html = lee('plantilla.html')
for (const [marca, valor] of [
  ['/*DIC*/{}', JSON.stringify(textos).replaceAll('<', '\\u003c')],
  ['/*DATOS*/', datos],
  ['/*ARBOLES*/{}', JSON.stringify(JSON.parse(lee('arboles.json'))).replaceAll('<', '\\u003c')],
  ['/*MINIONS*/[]', JSON.stringify(JSON.parse(lee('minions.json'))).replaceAll('<', '\\u003c')],
  ['/*VALORES*/{}', JSON.stringify(JSON.parse(lee('mascotas.json'))).replaceAll('<', '\\u003c')],
  ['/*TEMA*/', lee('tema.css')],
]) {
  if (html.split(marca).length !== 2) throw new Error('La plantilla debe tener una sola vez ' + marca)
  html = html.replace(marca, () => valor)
}
const salida = new URL('../ui/', import.meta.url)
mkdirSync(salida, { recursive: true })
writeFileSync(new URL('index.html', salida), html)
cpSync(new URL('../pagina/img/', import.meta.url), new URL('img/', salida), { recursive: true })
// Fuentes, con sus licencias
const fuentes = { monocraft: 'Monocraft', 'jacquard-24': 'Jacquard 24', vt323: 'VT323' }
const fuente = (f) => new URL('../node_modules/@fontsource/' + f, import.meta.url)
mkdirSync(new URL('fuentes/', salida), { recursive: true })
for (const f in fuentes) cpSync(fuente(`${f}/files/${f}-latin-400-normal.woff2`), new URL(`fuentes/${f}.woff2`, salida))
writeFileSync(new URL('fuentes/LICENCIAS.txt', salida), Object.entries(fuentes).map(([f, n]) => `${n}\n\n${readFileSync(fuente(f + '/LICENSE'), 'utf8').trim()}`).join('\n\n---\n\n') + '\n')
// El visor va aparte: la página lo carga solo al abrir un perfil. Lleva sus licencias, y la de three.js, que viene dentro
const modulo = (f) => readFileSync(new URL('../node_modules/' + f, import.meta.url), 'utf8')
const licencias = ['skinview3d', 'three'].map((m) => `${m}\n\n${modulo(m + '/LICENSE').trim()}`).join('\n\n')
writeFileSync(new URL('skinview3d.js', salida), `/*!\n${licencias}\n*/\n${modulo('skinview3d/bundles/skinview3d.bundle.js')}`)
console.log(`ui/index.html, ${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB`)
