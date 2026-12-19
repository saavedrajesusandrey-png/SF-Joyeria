# Recortes del hero (`assets/cutouts/`)

El hero de la página muestra la manilla protagonista **con fondo transparente**
cuando el `slug` del producto está en la lista `CUTOUT_SLUGS` de `script.js`
(bloque `initHeroHook`). Si el slug no está en la lista, se usa automáticamente
la foto del catálogo (en forma de círculo), así que **no es obligatorio tener
recortes**.

- El nombre del archivo debe ser exactamente el `data-slug` del producto en
  `index.html` (por ejemplo: `pulsera-roja-con-balines-y-medalla-de-angel-22.webp`).
- Formato: **WebP con alfa** (o PNG). Se recomienda un ancho de ~1100 px.
- Para activar un recorte: guárdalo aquí **y** agrega su slug a
  `CUTOUT_SLUGS` en `script.js` (una línea). Así no hay peticiones de sondeo
  ni errores en la consola.

## Cómo generar un recorte con la utilidad incluida

```powershell
python tools/make_cutout.py --input "foto.jpg" --output "assets/cutouts/mi-pieza.webp"
```

La utilidad detecta el fondo oscuro (terciopelo), lo elimina y guarda la pieza
con transparencia. La vista previa queda en `tools/out/` (carpeta ignorada por
git). Requiere solo Python + Pillow (sin red ni claves).

## Cómo reemplazarlo por una foto profesional (recomendado)

1. Saca o recorta la pieza con fondo transparente (Photoshop/Canva/remove.bg),
   idealmente sobre fondo uniforme y con la pieza completa.
2. Guárdala como `<slug>.webp` con alfa, ~1100 px de ancho.
3. Reemplaza el archivo de esta carpeta y listo: el hero la usa sola.

> La pieza actual fue generada automáticamente con `tools/make_cutout.py`
> a partir de la foto del catálogo. Si prefieres un borde más fino, sustitúyela
> por un recorte hecho a mano siguiendo los pasos anteriores.
