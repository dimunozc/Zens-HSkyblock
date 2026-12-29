// Regenera pagina/arboles.json (Heart of the Mountain y Heart of the Forest) desde NotEnoughUpdates-REPO (licencia MIT):
//   git clone --depth 1 https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO ../neu
//   node pagina/actualizar-arboles.mjs ../neu
import { readFileSync, writeFileSync } from 'node:fs'
const R = process.argv[2]
if (!R) throw new Error('Falta la carpeta de NotEnoughUpdates-REPO')

// Las fórmulas del repo vienen en un Lisp mínimo
const lee = (s) => {
  const t = s.match(/"[^"]*"|[()]|[^\s()]+/g)
  let i = 0
  const uno = () => {
    const a = t[i++]
    if (a !== '(') return a
    const l = []
    while (t[i] !== ')') l.push(uno())
    i++
    return l
  }
  return uno()
}
const F = {
  '+': (...a) => a.reduce((x, y) => x + y), '-': (a, b) => a - b, '*': (...a) => a.reduce((x, y) => x * y), '/': (a, b) => a / b,
  pow: Math.pow, floor: Math.floor, round: Math.round, lt: (a, b) => a < b, '=': (a, b) => a === b, id: (a) => a,
  'round-decimals': (n, p) => Math.round(n * 10 ** p) / 10 ** p, 'list.new': (...a) => a, 'list.at': (l, i) => l[i],
}
const calc = (e, v) => {
  if (Array.isArray(e)) {
    if (e[0] === 'if') return calc(e[1], v) ? calc(e[2], v) : calc(e[3], v)
    if (!F[e[0]]) throw new Error('Función desconocida: ' + e[0])
    return F[e[0]](...e.slice(1).map((x) => calc(x, v)))
  }
  if (e[0] === '"') return e.slice(1, -1)
  if (e in v) return v[e]
  if (isNaN(e)) throw new Error('Variable desconocida: ' + e)
  return +e
}
// El layout de HotF no trae los costos: son las fórmulas de la wiki (Heart of the Forest, Perks List)
const EXP = { sweep: 3, foraging_fortune: 3.05, iron_lungs: 2.9, starlyn_supreme: 2.6, two_for_one: 2.45, forest_fisher: 3.07, strength_boost: 3.1, speed_boost: 3.1, luck_of_the_forest: 3.07, '250_gifts': 3.07, deep_waters: 2.9, efficient_forager: 2.6, collector: 2.9, forest_strength: 3.4, forest_speed: 3.4, hunters_luck: 3.2, galateas_might: 3.2, essence_fortune: 3.2, half_empty: 4.1, half_full: 4.1, ricochet: 5.5 }
// Valores que el repo tiene atrasados. Coinciden la wiki, foragingstats.com y la guía de Nolect (diciembre de 2026)
const AJUSTE = {
  daily_wishes: { lore: ['§7You gain §a{stat}§7 Forest Whispers or §a{stat2}§7 Desert Whispers from the first type of log you cut on Galatea every day.'], stat: '(* level 400)', stat2: '(* level 800)' },
  half_full: { statFortune: '(id level)', statSweep: '(round-decimals (* level 0.4) 1)' },
  half_empty: { statFortune: '(id level)', statSweep: '(round-decimals (* level 0.4) 1)' },
}
const costo = (k, p, l) => {
  if (k === 'timber') return (l + 8) ** 5
  if (EXP[k]) return Math.floor((l + 2) ** EXP[k])
  if (p.cost) return Math.floor(calc(lee(p.cost), { level: l, potm: 1 }))
  if (k === 'daily_wishes') return 200 + (l + 1) * 18
  return null
}
const sale = {}
for (const [k, alto] of [['hotm', 10], ['hotf', 8]]) {
  const { perks } = JSON.parse(readFileSync(`${R}/constants/${k}layout.json`, 'utf8'))[k]
  sale[k] = Object.entries(perks).map(([id, p]) => {
    Object.assign(p, AJUSTE[id])
    const o = { id, n: p.name, x: p.x, t: alto - p.y, m: p.maxLevel }
    if (id.startsWith('c') && /_of_the_(mountain|forest)$/.test(id)) return { ...o, core: 1 }
    o.c = p.powder[0]
    o.l = p.lore.join('\n').trim()
    if (/Ability: /.test(o.l)) o.hab = 1
    const st = Object.keys(p).filter((s) => s.startsWith('stat'))
    // Valor de cada estadística por nivel. Las que dependen del nivel del árbol se muestran por nivel de HotM
    if (st.length) o.s = Object.fromEntries(st.map((s) => [s, /hotm/.test(p[s]) ? '500 x HotM' : Array.from({ length: p.maxLevel }, (_, i) => calc(lee(p[s]), { level: i + 1, potm: 1 }))]))
    if (p.maxLevel > 1) {
      let a = 0
      // Costo acumulado: el nivel 1 se paga con el token
      const q = Array.from({ length: p.maxLevel }, (_, i) => (i ? (a += costo(id, p, i)) : 0))
      if (!q.some(Number.isNaN) && costo(id, p, 1) !== null) o.q = q
    }
    return o
  })
}
writeFileSync(new URL('arboles.json', import.meta.url), JSON.stringify(sale) + '\n')
for (const k in sale) console.log(k, sale[k].length, 'perks; sin costo:', sale[k].filter((p) => p.m > 1 && !p.q).map((p) => p.id).join(', ') || 'ninguno')
