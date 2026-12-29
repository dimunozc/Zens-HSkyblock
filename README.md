# Zen's HSkyblock Guide

En español, **Zen's Guía HSkyblock**. Aplicación de escritorio para consultar ítems, loadouts, Bazaar y perfiles de Hypixel SkyBlock. Está hecha en Rust con [Tauri 2](https://v2.tauri.app/) y se actualiza sola desde los releases de este repositorio.

## Instalar

Descarga el instalador desde la sección **Releases**:

- **Windows:** el archivo que termina en `-setup.exe`
- **Linux:** `.AppImage` o `.deb`

## Configurar el proyecto (una sola vez)

Necesitas [Git](https://git-scm.com/) y [Node.js](https://nodejs.org/) 20 o superior. El repositorio de GitHub debe ser **público**: la app descarga las actualizaciones sin iniciar sesión.

1. Crea en GitHub un repositorio vacío llamado `buscador-skyblock`.
2. En esta carpeta:

   ```
   git init -b main
   git add .
   git commit -m "Primera versión"
   git remote add origin https://github.com/TU_USUARIO/buscador-skyblock.git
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
