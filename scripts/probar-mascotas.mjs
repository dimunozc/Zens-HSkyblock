// Comprueba que la ficha de cada mascota salga con sus números y sin marcadores como {STRENGTH} o {0}
//   node scripts/probar-mascotas.mjs
import { existsSync, readFileSync } from 'node:fs'
const u = (f) => new URL('../pagina/' + f, import.meta.url), lee = (f) => readFileSync(u(f), 'utf8')
const cod = lee('plantilla.html').split('/*MASCOTAS*/')[1]?.split('/*FIN MASCOTAS*/')[0]
if (!cod || !existsSync(u('mascotas.json'))) { console.error('La ficha no rellena los valores de las mascotas'); process.exit(1) }
const RAR = lee('plantilla.html').match(/RAR=(\[[^\]]*\])/)[1]
const { nivs, conNivel, lorePet } = new Function('PN', 'RAR', 'lang', cod + ';return{nivs,conNivel,lorePet}')(JSON.parse(lee('mascotas.json')), new Function('return' + RAR)(), 'en')
const items = JSON.parse(lee('datos.json')).items.map((a) => ({ id: a[0], lore: a[2], r: a[3] })), fallas = []
const de = (id, l) => conNivel(items.find((i) => i.id === id), l)
const con = items.filter((i) => /\{\w+\}/.test(i.lore))
for (const i of con) for (const l of nivs(i) || [0]) { const t = conNivel(i, l); if (/\{\w+\}|NaN|undefined|\+-/.test(t)) fallas.push(`${i.id} nivel ${l}: ${t.match(/.*(\{\w+\}|NaN|undefined|\+-).*/)[0]}`) }
const espera = (id, l, ...x) => { const t = de(id, l).replace(/§./g, ''); for (const y of x) if (!t.includes(y)) fallas.push(`${id} nivel ${l}: falta "${y}"`) }
espera('LION;4', 100, 'Strength: +50', 'Ferocity: +5', 'Speed: +25', '100% more effective', 'Deal +150%')
espera('LION;4', 1, 'Strength: +0.5', 'Speed: +0.25')
espera('GOLDEN_DRAGON;4', 101, 'Strength: +25')
espera('GOLDEN_DRAGON;4', 200, 'Strength: +50')
const gd = items.find((i) => i.id === 'GOLDEN_DRAGON;4')
if (lorePet(gd, 60) !== null) fallas.push('Golden Dragon no debe dar stats antes del nivel 101')
if (!lorePet(gd, 101).join().includes('+25')) fallas.push('Golden Dragon en 101 debe dar +25')
if (fallas.length) { console.error(fallas.join('\n')); process.exit(1) }
console.log(`Mascotas: ${con.length} fichas con todos sus valores`)
