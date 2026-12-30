// Prueba el servidor en el motor de Workers con un Hypixel simulado: no usa la key ni sale a internet
import assert from 'node:assert/strict'
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare'
import { fileURLToPath } from 'node:url'
import { conexion } from './red.js'

const id = (c) => c.repeat(12) + '4' + c.repeat(3) + '8' + c.repeat(15)
const A = id('a'), APP = 'http://tauri.localhost'
const aqui = (f) => fileURLToPath(new URL(f, import.meta.url))
let consultas = 0, estado = 200
const opciones = (key, limite, tope = 100) => ({
  modulesRoot: aqui('.'), modules: ['index.js', 'red.js'].map((f) => ({ type: 'ESModule', path: aqui(f) })), compatibilityDate: '2026-12-01',
  kvNamespaces: ['PERFILES'], bindings: key ? { HYPIXEL_KEY: key } : {},
  ratelimits: { LIMITE: { namespace_id: '1', simple: { limit: limite, period: 60 } }, LIMITE_HYPIXEL: { namespace_id: '2', simple: { limit: tope, period: 60 } } },
  outboundService: (p) => {
    assert.equal(new URL(p.url).host, 'api.hypixel.net')
    assert.equal(p.headers.get('API-Key'), 'ficticia')
    consultas++
    return new Response(JSON.stringify({ success: estado === 200, profiles: null }), { status: estado })
  },
})
const abre = (...a) => new Miniflare(convertV4MiniflareOptions(opciones(...a)))
const pide = (mf, q, origen = APP, method = 'GET') => mf.dispatchFetch('http://servidor' + q, { method, headers: origen ? { Origin: origen } : {} })
const da = async (r, status, codigo) => { assert.equal(r.status, status); assert.equal((await r.json()).error, codigo) }

const [mf, corto, sin, tope] = [abre('ficticia', 100), abre('ficticia', 2), abre('', 100), abre('ficticia', 100, 1)]
assert.equal(conexion('203.0.113.7'), '203.0.113.7')
assert.equal(conexion('2001:db8:1:2:aaaa::1'), '2001:db8:1:2')
assert.equal(conexion('2001:0DB8:1:2:3:4:5:6'), '2001:db8:1:2')
assert.equal(conexion('2001:db8::1'), '2001:db8:0:0')
try {
  const r1 = await pide(mf, '/perfil?uuid=' + A), t1 = r1.headers.get('X-Obtenido')
  assert.equal((await r1.json()).success, true)
  assert.equal(r1.headers.get('Access-Control-Allow-Origin'), APP)
  assert.ok(Math.abs(Date.now() - t1) < 10000)
  const kv = await mf.getKVNamespace('PERFILES')
  for (let i = 0; i < 40 && !(await kv.get(A)); i++) await new Promise((r) => setTimeout(r, 50))
  const r2 = await pide(mf, '/perfil?uuid=' + A.toUpperCase())
  assert.equal(r2.headers.get('X-Obtenido'), t1)
  assert.equal((await r2.json()).success, true)
  assert.equal(consultas, 1, 'la segunda consulta debe salir de lo guardado')
  const { expiration } = (await kv.list()).keys[0]
  assert.ok(Math.abs(expiration - t1 / 1000 - 4 * 3600) < 10, 'debe vencer a las 4 horas')

  await da(await pide(mf, '/perfil?uuid=nada'), 400, 'uuid')
  await da(await pide(mf, '/perfil?uuid=' + 'a'.repeat(32)), 400, 'uuid')
  await da(await pide(mf, '/otra'), 404, 'ruta')
  await da(await pide(mf, '/perfil?uuid=' + A, APP, 'POST'), 405, 'metodo')
  await da(await pide(mf, '/perfil?uuid=' + A, 'https://otra.pagina'), 403, 'origen')
  await da(await pide(mf, '/perfil?uuid=' + A, ''), 403, 'origen')
  let n = 0
  for (const [s, status, c] of [[403, 503, 'key'], [429, 429, 'limite'], [500, 502, 'red']]) {
    estado = s
    const u = id(String(++n))
    await da(await pide(mf, '/perfil?uuid=' + u), status, c)
    assert.equal(await kv.get(u), null, 'no se guardan errores')
  }
  estado = 200
  await da(await pide(sin, '/perfil?uuid=' + A), 503, 'key')
  for (let i = 0; i < 2; i++) await (await pide(corto, '/perfil?uuid=' + A)).text()
  await da(await pide(corto, '/perfil?uuid=' + A), 429, 'limite')
  await (await pide(tope, '/perfil?uuid=' + id('b'))).text()
  await da(await pide(tope, '/perfil?uuid=' + id('c')), 429, 'limite')
  console.log('Servidor: caché, límite, origen y errores correctos')
} finally {
  await Promise.all([mf, corto, sin, tope].map((m) => m.dispose()))
}
