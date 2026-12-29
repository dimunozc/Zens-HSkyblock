// Comprueba que los loadouts usen ítems que existen, guías definidas y textos traducidos
//   node scripts/probar-loadouts.mjs
import { readFileSync } from 'node:fs'
const lee = (f) => readFileSync(new URL('../pagina/' + f, import.meta.url), 'utf8')
const P = lee('plantilla.html'), ids = new Set(JSON.parse(lee('datos.json')).items.map((i) => i[0]))
const dic = new Set(lee('textos-en.txt').split(/\r?\n/).map((l) => l.split('|')[0]))
const { F, LO, SL, CI, SUG } = new Function(P.slice(P.indexOf('\nconst A=(p,c)'), P.indexOf('\nconst CL={')) + ';return{F,LO,SL,CI,SUG}')()
// Los nombres del juego se escriben igual en los dos idiomas: solo se exige traducción a lo que lleva palabras en español
const ES = /[áéíóúñ]|\b(a|al|con|de|del|desde|el|en|hasta|la|los|más|o|para|sin|tiers|y)\b/i
const fallas = [], tr = (t, d) => { for (const x of t?.startsWith(SUG) ? [SUG, t.slice(SUG.length)] : [t]) if (x && ES.test(x) && !dic.has(x) && !dic.has(x.trim())) fallas.push(`${d}: sin traducción: ${x}`) }
let n = 0
for (const [g, L] of Object.entries({ ...LO, ...SL, ...Object.fromEntries(Object.entries(CI).map(([k, v]) => ['crimson ' + k, v])) })) {
  for (const f of L.f) if (!F[f]) fallas.push(`${g}: guía ${f}`)
  tr(L.low, g)
  for (const e of ['early', 'mid', 'late']) for (const o of L[e]) {
    n++
    for (const i of [...(o.a || []), ...(o.e || []), ...(o.w || []), ...(o.p || []), ...(o.x || []), ...(o.mej || []).flatMap((m) => m[1])]) if (!ids.has(i)) fallas.push(`${g} ${e}: no existe ${i}`)
    for (const t of [o.t, o.d, o.r, ...(o.mej || []).map((m) => m[0])]) tr(t, `${g} ${e}`)
  }
}
if (fallas.length) { console.error(fallas.join('\n')); process.exit(1) }
console.log(`Loadouts: ${n} sets con ítems, guías y traducciones correctos`)
