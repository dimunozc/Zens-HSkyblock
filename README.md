# Zen's HSkyblock Guide

<img src="src-tauri/icons/128x128@2x.png" alt="Icono de la aplicación" width="96">

**Zen's Guía HSkyblock** es una aplicación de escritorio gratuita para jugadores de Hypixel SkyBlock. Reúne en una sola ventana los ítems del juego, equipo recomendado para cada actividad, los precios del Bazaar y los perfiles de jugadores. Está en español y en inglés, para Windows y Linux.

*A free desktop companion for Hypixel SkyBlock: item search, recommended loadouts, Bazaar prices and player profiles. Available in English and Spanish.*

**[Descargar la última versión](https://github.com/dimunozc/Zens-HSkyblock/releases/latest)**

## Qué puedes hacer

- **Buscar ítems.** Más de 9.000 ítems, por nombre, ID o descripción, con filtros de rareza y categoría. Cada ficha muestra cómo se consigue: crafteo, forja, tiendas, intercambios, mejoras con Kat o botín. También indica en qué se usa y cuánto cuesta fabricarlo.
- **Elegir equipo.** Loadouts para cultivo, minería, foraging, pesca, Kuudra, eventos mitológicos, Slayers y Catacombs, ordenados según tu avance y con enlaces a las guías consultadas.
- **Revisar el Bazaar.** Precios de compra y venta, la diferencia entre ambos y el movimiento de los últimos 7 días.
- **Ver perfiles.** Equipo, habilidades, accesorios, inventario y mascotas de un jugador a partir de su nickname.
- **Cambiar los iconos.** Entre ellos, los de FurfSky, Hypixel Plus y SkyBlock Legacy.

La búsqueda de ítems usa datos incluidos en la app. Los precios, los perfiles y los iconos necesitan conexión a internet.

## Instalar

Descarga el archivo para tu sistema desde [Releases](https://github.com/dimunozc/Zens-HSkyblock/releases/latest):

- **Windows:** el que termina en `-setup.exe`
- **Linux:** `.AppImage` o `.deb`

Windows puede mostrar el aviso "Windows protegió su PC", porque el instalador no tiene un certificado de firma de código. Para continuar, elige **Más información** y luego **Ejecutar de todas formas**.

La app avisa cuando hay una versión nueva y puede instalarla por ti.

### API key para los perfiles

Para buscar perfiles necesitas una API key de Hypixel, que se crea gratis en [developer.hypixel.net](https://developer.hypixel.net). Se guarda solo en tu equipo y se envía únicamente a `api.hypixel.net`. El resto de la app funciona sin ella.

---

# Desarrollo

Hecha en Rust con [Tauri 2](https://v2.tauri.app/). Se actualiza desde los releases de este repositorio.

## Configurar el proyecto (una sola vez)

Necesitas [Git](https://git-scm.com/) y [Node.js](https://nodejs.org/) 20 o superior. El repositorio de GitHub debe ser **público**: la app descarga las actualizaciones sin iniciar sesión.

1. Crea en GitHub un repositorio vacío llamado `Zens-HSkyblock`.
2. En esta carpeta:

   ```
   git init -b main
   git add .
   git commit -m "Primera versión"
   git remote add origin https://github.com/TU_USUARIO/Zens-HSkyblock.git
   npm install
   npm run preparar
   git commit -am "Configura las actualizaciones"
   npm run publicar -- 1.0.0
   ```

`npm run preparar` crea la clave que firma las actualizaciones. Si tienes la herramienta `gh` con sesión iniciada, guarda la clave privada en los secretos del repositorio; si no, te dice cómo hacerlo a mano. **Respalda esa clave y no la compartas:** sin ella no puedes actualizar a quienes ya instalaron la app.

## Publicar una versión nueva

1. Haz tus cambios y anótalos en `CHANGELOG.md`, bajo "Sin publicar".
2. Guárdalos con `git commit`.
3. Publica:

   ```
   npm run publicar -- parche   # correcciones: 1.0.0 a 1.0.1
   npm run publicar -- menor    # algo nuevo:   1.0.0 a 1.1.0
   npm run publicar -- mayor    # cambio grande: 1.0.0 a 2.0.0
   ```

GitHub compila los instaladores y publica el release. La app busca versiones al abrirse y cada 6 horas. Un `git push` normal guarda el código, pero no le llega a nadie hasta que publicas una versión.

## Dónde está cada cosa

| Ruta | Qué es |
| --- | --- |
| `pagina/plantilla.html` | La página: diseño y funciones |
| `pagina/textos-en.txt` | Textos en inglés, uno por línea: `español\|inglés` |
| `pagina/datos.json` | Ítems y recetas |
| `src-tauri/src/` | El código en Rust |
| `src-tauri/icons/` | El icono en pixel art, dibujado aparte para cada tamaño |
| `src-tauri/tauri.conf.json` | Ventana, instalador y actualizaciones |
| `.github/workflows/publicar.yml` | Compilación y publicación en GitHub |

`ui/index.html` se genera solo; no lo edites.

Para traer ítems nuevos del juego:

```
git clone --depth 1 https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO ../neu
python pagina/actualizar-datos.py ../neu
```

## Probar en tu equipo

Requiere [Rust](https://rustup.rs/) y las [dependencias de Tauri](https://v2.tauri.app/start/prerequisites/).

```
npm run dev          # abre la app
npm run instalador   # crea el instalador (después de "preparar", pide la clave en TAURI_SIGNING_PRIVATE_KEY)
```

## Créditos

Datos de ítems de [NotEnoughUpdates-REPO](https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO), licencia MIT (`pagina/LICENCIA-NEU.txt`). Iconos servidos por [SkyCrypt](https://sky.shiiyu.moe) y SkyCofl. No afiliado a Hypixel, SkyCrypt, Mojang ni Microsoft.
