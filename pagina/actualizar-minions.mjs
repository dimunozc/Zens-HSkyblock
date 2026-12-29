// Regenera pagina/minions.json: drops por acción y tiempos de cada minion, desde la wiki de SkyBlock, y las formas compactadas, desde datos.json
//   node pagina/actualizar-minions.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const D = JSON.parse(readFileSync(new URL('datos.json', import.meta.url), 'utf8'))
const plano = (s) => s.replace(/§./g, '')
const wiki = async (p) => {
  const u = new URL('https://hypixelskyblock.minecraft.wiki/api.php')
  u.search = new URLSearchParams({ action: 'parse', page: p, prop: 'wikitext', format: 'json', redirects: 1 })
  const r = await fetch(u, { signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(p + ': ' + r.status)
  return (await r.json()).parse?.wikitext['*'] || ''
}
const ids = new Map()
for (const i of D.items) if (!/_NPC$|_MONSTER$|;|_GENERATOR_|SKIN/.test(i[0])) { const n = plano(i[1]); if (!ids.has(n) || i[7]) ids.set(n, i[0]) }
// Nombres de la wiki que en los datos se llaman distinto
const OTRO = { Cactus: 'CACTUS', 'Raw Cod': 'RAW_FISH', 'Raw Salmon': 'RAW_FISH-1', 'Tropical Fish': 'RAW_FISH-2', Pufferfish: 'RAW_FISH-3', Mithril: 'MITHRIL_ORE', 'Lapis Lazuli': 'INK_SACK-4', 'Cocoa Beans': 'INK_SACK-3', 'Ink Sac': 'INK_SACK', 'Acacia Log': 'LOG_2', 'Dark Oak Log': 'LOG_2-1', 'Oak Log': 'LOG', 'Spruce Log': 'LOG-1', 'Birch Log': 'LOG-2', 'Jungle Log': 'LOG-3', 'Red Sand': 'SAND-1', Mycelium: 'MYCEL', 'White Wool': 'WOOL', Snowball: 'SNOW_BALL', 'Redstone Dust': 'REDSTONE', 'Nether Wart': 'NETHER_STALK', 'Raw Porkchop': 'PORK', Sunflower: 'DOUBLE_PLANT', 'Raw Mutton': 'MUTTON', 'Raw Rabbit': 'RABBIT', "Rabbit's Foot": 'RABBIT_FOOT', 'Raw Beef': 'RAW_BEEF', 'Melon Slice': 'MELON', 'Carrot': 'CARROT_ITEM', 'Potato': 'POTATO_ITEM', 'Gunpowder': 'SULPHUR', 'Nether Quartz': 'QUARTZ', 'Lily Pad': 'WATER_LILY', 'End Stone': 'ENDER_STONE' }
const hay = new Set(D.items.map((i) => i[0]))
const idDe = (n) => (OTRO[n] && hay.has(OTRO[n]) ? OTRO[n] : ids.get(n))
// Formas compactadas: recetas que usan un solo material y lo devuelven encantado o comprimido
const de = {}
for (const r of D.recipes) if (r.t === 'crafting' && r.i.length === 1 && r.o[0][1] >= 1 && r.i[0][1] / r.o[0][1] > 1 && !/_GENERATOR_/.test(r.o[0][0])) (de[r.i[0][0]] ??= []).push([r.o[0][0], r.i[0][1] / r.o[0][1]])

const fam = new Map()
for (const i of D.items) { const m = i[0].match(/^(.+)_GENERATOR_(\d+)$/); if (m) { const f = fam.get(m[1]) || { n: plano(i[1]).replace(/ [IVX]+$/, ''), t: {} }; f.t[+m[2]] = plano(i[2]); fam.set(m[1], f) } }
const MOB = new Set('Blaze, Cave Spider, Chicken, Cod, Copper, Cow, Creeper, Enderman, Ghast, Magma Cube, Pig, Pufferfish, Rabbit, Revenant, Salmon, Sheep, Skeleton, Slime, Spider, Squid, Sven, Tarantula, Tropical Fish, Vampire, Voidling, Zombie'.split(', ').map((n) => n + ' Minion'))
const lista = [...fam], sale = [], faltan = new Set()
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let e; (e = lista.pop()); ) {
    const [k, f] = e
    if (k === 'INFERNO') continue // depende de su propio combustible: va explicado aparte
    const w = await wiki(f.n)
    const d = [...w.matchAll(/\{\{Minion Average Harvest\|([^|}]+)\|([\d.]+)/g)].map((m) => [m[1], +m[2]])
    const s = Object.keys(f.t).map(Number).map((t) => +(f.t[t].match(/Time Between Actions: ([\d.]+)s/) || [])[1])
    if (!d.length || s.some(Number.isNaN)) { console.log('Sin datos:', f.n, d.length, s.join()); continue }
    const comp = [...w.matchAll(/\{\{Minion Drops Row\|([^|}]+)\|condition=[^}]*Compactor/g)].map((m) => idDe(m[1])).filter(Boolean)
    sale.push({ k, n: f.n, s, d: d.map(([n, q]) => { const i = idDe(n); if (!i) faltan.add(n); return [i || n, q] }), ...(MOB.has(f.n) && { mob: 1 }), ...(k === 'GRAVEL' && { pala: 1 }), ...(/^(IRON|GOLD)$/.test(k) && { funde: 1 }), comp })
  }
}))
// Solo se guardan las formas que ese minion puede compactar, con cuántas unidades base lleva cada una
for (const m of sale) {
  m.f = {}
  for (const [i] of m.d) {
    const l = [], ve = (x, q) => { for (const [o, n] of de[x] || []) if (m.comp.includes(o) && !l.some((y) => y[0] === o)) { l.push([o, q * n]); ve(o, q * n) } }
    ve(i, 1); if (l.length) m.f[i] = l
  }
  delete m.comp
}
sale.sort((a, b) => a.k.localeCompare(b.k))
writeFileSync(new URL('minions.json', import.meta.url), JSON.stringify(sale) + '\n')
console.log(sale.length, 'minions; ítems sin ID:', [...faltan].join(', ') || 'ninguno')
console.log('Sin forma compactada:', sale.flatMap((m) => m.d.filter(([i]) => !m.f[i]).map(([i]) => m.k + ':' + i)).join(' ') || 'ninguno')
