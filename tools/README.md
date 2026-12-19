# 📸 Herramientas de imágenes (uso local)

Utilidades para crear o editar fotos de producto de SF Joyería con IA.
**Todo corre en tu máquina**: no hay endpoints públicos ni claves en el repositorio.

## Requisitos

- Python 3.8+ (sin librerías externas: solo la biblioteca estándar).
- Una clave de API en una **variable de entorno** (nunca la escribas en el código):

```powershell
# Opción A: Google Gemini (recomendada)
$env:GEMINI_API_KEY = "tu-clave-de-gemini"

# Opción B: OpenAI
$env:OPENAI_API_KEY = "tu-clave-de-openai"
```

Opcional: crea un archivo `.env` en la raíz del proyecto con `GEMINI_API_KEY=...`
(Este archivo está en `.gitignore` y **no** se sube a GitHub.)

## Uso

```powershell
# Ver presets y confirmar que la clave está detectada
python tools/ai_product_photo.py --list

# Foto de partida con fondo oscuro de lujo
python tools/ai_product_photo.py --preset lujo --input "manilla.jpg"

# Recortar la pieza (fondo transparente)
python tools/ai_product_photo.py --preset recorte --input "cadena.jpg"

# Mejorar la iluminación sin tocar el diseño
python tools/ai_product_photo.py --preset luz --input "WhatsApp Image ... .jpeg"

# Estilo "lista para regalar"
python tools/ai_product_photo.py --preset regalo --input "arete.jpg"

# Prompt personalizado
python tools/ai_product_photo.py --prompt "Fondo de terciopelo burdeo con luz dorada lateral"
```

Los resultados quedan en `tools/out/` (carpeta ignorada por git).

## Presets

| Preset   | Qué hace                                                     |
|----------|--------------------------------------------------------------|
| `lujo`   | Fondo oscuro de lujo: terciopelo burdeo, luz cálida, reflejos dorados |
| `recorte`| Recorta la pieza con fondo transparente                       |
| `luz`    | Reiluminación de estudio sin cambiar la pieza                 |
| `regalo` | Fondo crema premium "lista para regalar"                      |

En todos los presets el producto se pide **idéntico**: mismo diseño, mismos
colores, sin agregar elementos.

## Fallback manual (sin IA)

1. Edita la foto en la app que prefieras (Lightroom, Canva, GIMP, Photoshop).
2. Cópiala a la **raíz del proyecto** (junto a las demás fotos del catálogo).
3. Si reemplaza una foto existente, conserva el **mismo nombre de archivo** para
   no tocar el HTML.
4. Si es una pieza nueva, agrega su tarjeta en `index.html` como las demás
   (`data-slug`, `data-price`, `data-category`) y vuelve a subir.

## Seguridad

- Las claves **jamás** se escriben en el código ni en git (solo variable de
  entorno o `.env` ignorado).
- No hay ruta `/api` relacionada con IA: nada de esto queda expuesto en
  sfjoyeria.com.
- Borrar `tools/out/` en cualquier momento es seguro (son solo resultados).
