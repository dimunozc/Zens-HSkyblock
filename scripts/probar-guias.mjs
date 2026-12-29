// Comprueba las rutas de Heart of the Mountain y Heart of the Forest, los ítems de los minions y las traducciones de la sección Guías
//   node scripts/probar-guias.mjs
import { readFileSync } from 'node:fs'
const lee = (f) => readFileSync(new URL('../pagina/' + f, import.meta.url), 'utf8')
const P = lee('plantilla.html'), AR = JSON.parse(lee('arboles.json')), MI = JSON.parse(lee('minions.json'))
const ids = new Set(JSON.parse(lee('datos.json')).items.map((i) => i[0]))
const GU = new Function(P.split('/*GUIAS*/')[1].split('/*FIN*/')[0] + ';return GU')()
const TM = new Function(P.match(/const TM=\[[\s\S]*?\]\];/)[0] + ';return TM')()
const fallas = []
for (const [a, g] of Object.entries(GU)) {
  const L = new Map(AR[a].map((p) => [p.id, p])), core = AR[a].find((p) => p.core)
  if (g.b.length !== g.tk.length) fallas.push(`${a}: faltan niveles`)
  g.b.forEach((b, i) => {
    const n = i + 1, q = b.p.split(' '), hay = g.tk[i] + g.ct.filter((x) => x <= (b.k || 0)).length, F = (t) => fallas.push(`${a} ${n}: ${t}`)
    if (q.length !== hay) F(`usa ${q.length} tokens de ${hay}`)
    if (new Set(q.map((x) => x.split(':')[0])).size !== q.length) F('perk repetido')
    const ya = []
    let conCore = false
    for (const x of q) {
      const [id, l] = x.split(':'), p = L.get(id)
      if (!p) { F('no existe ' + id); continue }
      const junto = (c) => Math.abs(c.x - p.x) + Math.abs(c.t - p.t) === 1
      if (p.t > n) F(`${id} es de tier ${p.t}`)
      if (!(+l >= 1 && +l <= p.m)) F(`${id} no llega a ${l}`)
      // Center of the Forest sirve de paso; en Heart of the Mountain no se cuenta con ello
      if (ya.length && !ya.some(junto) && !(a === 'hotf' && conCore && junto(core))) F(`${id} no toca un perk ya abierto`)
      ya.push(p)
      if (b.k && ya.some((c) => Math.abs(c.x - core.x) + Math.abs(c.t - core.t) === 1)) conCore = true
      if (!g.w[id]) F('falta el motivo de ' + id)
    }
  })
  for (const i of g.no) if (!L.has(i)) fallas.push(`${a}: no existe ${i}`)
  for (const i of g.ico) if (!ids.has(i)) fallas.push('icono ' + i)
}
for (const m of MI) for (const i of [m.k + '_GENERATOR_11', ...m.d.map((x) => x[0]), ...Object.values(m.f).flat().map((x) => x[0])]) if (!ids.has(i)) fallas.push('minion ' + i)
for (const t of TM) for (const i of [...t[1], ...t[2]]) if (!ids.has(i)) fallas.push('setup ' + i)
const dic = new Set(lee('textos-en.txt').split(/\r?\n/).map((l) => l.split('|')[0]))
const js = P.slice(P.indexOf('// ---------- Guías'), P.indexOf('// Precio de venta a NPC:'))
const textos = [...[...js.matchAll(/[^\w]T\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")), ...Object.values(GU).flatMap((g) => [...g.cr, ...g.b.map((b) => b.d), ...Object.values(g.w)]), ...TM.flatMap((t) => [t[0], t[3]]), 'Guías']
for (const t of new Set(textos)) if (!dic.has(t)) fallas.push('sin traducción: ' + t)
if (fallas.length) { console.error(fallas.join('\n')); process.exit(1) }
console.log('Guías: rutas, ítems y traducciones correctos')
