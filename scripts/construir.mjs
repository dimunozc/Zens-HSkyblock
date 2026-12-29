// Arma ui/index.html con la plantilla, los textos en inglés y los datos de los ítems
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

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
]) {
  if (html.split(marca).length !== 2) throw new Error('La plantilla debe tener una sola vez ' + marca)
  html = html.replace(marca, () => valor)
}
const salida = new URL('../ui/', import.meta.url)
mkdirSync(salida, { recursive: true })
writeFileSync(new URL('index.html', salida), html)
console.log(`ui/index.html, ${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB`)
