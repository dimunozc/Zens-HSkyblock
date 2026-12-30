// Servidor de perfiles: guarda la key de Hypixel y comparte cada respuesta durante 4 horas.
// Entrega el JSON tal como llega: leerlo aquí gastaría el tiempo de CPU del plan gratuito
import { conexion } from './red.js'

const HORAS = 4
const ORIGENES = ['http://tauri.localhost', 'https://tauri.localhost', 'tauri://localhost']

export default {
  async fetch(pedido, env, ctx) {
    const url = new URL(pedido.url)
    const origen = pedido.headers.get('Origin')
    if (url.pathname !== '/perfil') return error('ruta', 404)
    if (pedido.method !== 'GET') return error('metodo', 405)
    // Solo la app. Frena el uso desde otras páginas, no a quien falsifique la cabecera: para eso está el límite
    if (!ORIGENES.includes(origen)) return error('origen', 403)

    const uuid = (url.searchParams.get('uuid') ?? '').replaceAll('-', '').toLowerCase()
    // Las cuentas de Minecraft usan UUID de versión 4: lo demás no existe y solo gastaría consultas
    if (!/^[0-9a-f]{12}4[0-9a-f]{3}[89ab][0-9a-f]{15}$/.test(uuid)) return error('uuid', 400, origen)
    const { success } = await env.LIMITE.limit({ key: conexion(pedido.headers.get('CF-Connecting-IP') ?? 'local') })
    if (!success) return error('limite', 429, origen)

    const guardado = await env.PERFILES.getWithMetadata(uuid, 'stream')
    if (guardado.value) return perfil(guardado.value, guardado.metadata.t, origen)

    if (!env.HYPIXEL_KEY) return error('key', 503, origen)
    // Tope para todos juntos: protege la key si alguien consulta desde muchas conexiones
    if (!(await env.LIMITE_HYPIXEL.limit({ key: 'hypixel' })).success) return error('limite', 429, origen)
    let r
    try {
      r = await fetch('https://api.hypixel.net/v2/skyblock/profiles?uuid=' + uuid, {
        headers: { 'API-Key': env.HYPIXEL_KEY },
        signal: AbortSignal.timeout(15000),
      })
      if (r.ok) {
        const t = Date.now()
        const datos = await r.arrayBuffer()
        ctx.waitUntil(
          env.PERFILES.put(uuid, datos, { expirationTtl: HORAS * 3600, metadata: { t } }).catch((e) =>
            console.error(JSON.stringify({ aviso: 'no se pudo guardar', error: String(e) })),
          ),
        )
        return perfil(datos, t, origen)
      }
    } catch (e) {
      console.error(JSON.stringify({ aviso: 'Hypixel no respondió', error: String(e) }))
      return error('red', 502, origen)
    }
    console.error(JSON.stringify({ aviso: 'Hypixel rechazó la consulta', estado: r.status }))
    if (r.status === 403) return error('key', 503, origen)
    if (r.status === 429) return error('limite', 429, origen)
    return error('red', 502, origen)
  },
}

const cors = (origen) => ({
  'Access-Control-Allow-Origin': origen,
  'Access-Control-Expose-Headers': 'X-Obtenido',
  Vary: 'Origin',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
})
const perfil = (datos, t, origen) =>
  new Response(datos, { headers: { ...cors(origen), 'Content-Type': 'application/json', 'X-Obtenido': String(t) } })
const error = (codigo, status, origen) => Response.json({ error: codigo }, { status, headers: origen ? cors(origen) : {} })
