# Servidor de perfiles

Worker de Cloudflare que consulta los perfiles de SkyBlock con la key de Hypixel del proyecto. La app nunca recibe la key. Cada respuesta se guarda 4 horas y se comparte entre todos los usuarios, con un límite de 10 consultas por minuto por conexión y de 60 consultas a Hypixel por minuto entre todas. Cloudflare cuenta ambos límites por centro de datos, así que son aproximados.

Desde esta carpeta:

```
npm install
npm run probar      # con un Hypixel simulado, sin key ni internet
npm run entrar      # inicia sesión en Cloudflare
npm run desplegar   # publica el servidor y muestra su dirección
npm run key         # pide la key y la guarda cifrada en Cloudflare
```

La dirección que muestra `desplegar` va en `SERVIDOR`, en `pagina/plantilla.html`, y en `connect-src`, en `src-tauri/tauri.conf.json`.

Nunca pongas la key en un archivo del repositorio. Para cambiarla, repite `npm run key`.

## Cambiar a un dominio propio

1. Agrega el dominio a la misma cuenta de Cloudflare y, en `wrangler.jsonc`, `"routes": [{ "pattern": "api.tudominio.com", "custom_domain": true }]`.
2. Ejecuta `npm run desplegar`. Deja `workers_dev` en `true`: las versiones ya instaladas usan esa dirección.
3. Cambia la dirección en `SERVIDOR` y en `connect-src`, y publica una versión nueva de la app.
