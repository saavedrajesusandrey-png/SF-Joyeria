#!/usr/bin/env python3
"""
Generador/ editor de fotos de producto para SF Joyería con IA.

- Corre SOLO en tu máquina (script local). No expone ninguna clave ni crea
  endpoints públicos: la clave vive en una variable de entorno.
- Proveedores soportados (auto-detección por variable de entorno):
    GEMINI_API_KEY  -> Google Gemini (gemini-2.5-flash-image)
    OPENAI_API_KEY  -> OpenAI Images (gpt-image-1)
- Presets pensados para el catálogo de la joyería:
    lujo     Fondo oscuro de lujo (terciopelo burdeo/negro, luz cálida lateral,
             reflejos dorados) sin alterar la pieza.
    recorte  Recorte limpio del producto (fondo transparente cuando el proveedor
             lo permite).
    luz      Reiluminación de estudio: mejora la luz sobre la manilla sin
             cambiar diseño ni colores.
    regalo   Estilo "lista para regalar": fondo festivo suave, producto intacto.
- Fallback manual (sin IA): edita la foto como quieras y cópiala a la raíz del
  proyecto con el mismo nombre de archivo (ver tools/README.md).

Uso:
  python tools/ai_product_photo.py --preset lujo --input "manilla.jpg"
  python tools/ai_product_photo.py --preset recorte --input "cadena.jpg" --out tools/out/cadena_recorte.png
  python tools/ai_product_photo.py --prompt "Fondo de terciopelo burdeo con luz dorada"
  python tools/ai_product_photo.py --list   (muestra presets y estado de claves)
"""

import argparse
import base64
import json
import mimetypes
import os
import re
import sys
import urllib.error
import urllib.request
import uuid

# Consola en UTF-8 (Windows) para que los acentos se muestren bien.
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "tools", "out")

PRESETS = {
    "lujo": (
        "Fotografía de producto de joyería sobre un fondo oscuro de lujo: "
        "terciopelo color burdeo profundo casi negro, luz cálida lateral tipo "
        "estudio, reflejos dorados sutiles, viñeta suave. La pieza debe verse "
        "idéntica: mismo diseño, mismos colores, misma textura, sin agregar "
        "elementos ni cambiar el producto. Enfoque nítido, alta gama, elegante."
    ),
    "recorte": (
        "Recorta la pieza de joyería con precisión de pixel sobre fondo "
        "completamente transparente. No modificas el producto: mismo diseño, "
        "mismos colores, mismo brillo. Borde limpio y limpio sin sombras "
        "artificiales."
    ),
    "luz": (
        "Mejora la iluminación de esta foto de joyería como en un estudio "
        "profesional: luz suave difusa, brillos controlados en el metal, sin "
        "reflejos quemados. El producto no cambia en absoluto: mismo diseño, "
        "mismos colores, misma proporción. Corrección de color natural."
    ),
    "regalo": (
        "Fotografía de producto de joyería lista para regalar: fondo crema "
        "suave con destellos dorados discretos y cinta dorada tenue al costado, "
        "la pieza intacta al centro con luz de estudio. No cambiar el producto: "
        "mismo diseño, mismos colores. Estilo premium de catálogo navideño."
    ),
}


def load_env_file():
    """Carga .env de la raíz si existe (nunca lo sube el repo: está en .gitignore)."""
    path = os.path.join(ROOT, ".env")
    if not os.path.isfile(path):
        return
    try:
        with open(path, "r", encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                key, value = key.strip(), value.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = value
    except OSError:
        pass


def detect_provider(requested):
    load_env_file()
    if requested in ("gemini", "openai"):
        key_name = "GEMINI_API_KEY" if requested == "gemini" else "OPENAI_API_KEY"
        if not os.environ.get(key_name):
            sys.exit(f"Falta la variable de entorno {key_name}. "
                     f"Definela en tu terminal o en un archivo .env en la raiz.")
        return requested
    if os.environ.get("GEMINI_API_KEY"):
        return "gemini"
    if os.environ.get("OPENAI_API_KEY"):
        return "openai"
    sys.exit("No encontre GEMINI_API_KEY ni OPENAI_API_KEY.\n"
             "Define una de ellas, por ejemplo (PowerShell):\n"
             "  $env:GEMINI_API_KEY='tu-clave'\n"
             "o crea un archivo .env en la raiz con GEMINI_API_KEY=... (no lo subas a git).")


def http_json(url, payload, headers, timeout=180):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST",
                                 headers={"Content-Type": "application/json", **headers})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:600]
        sys.exit(f"El proveedor respondio {exc.code}:\n{detail}")
    except urllib.error.URLError as exc:
        sys.exit(f"Error de red: {exc.reason}")


def read_image(path):
    if not os.path.isfile(path):
        sys.exit(f"No existe la imagen: {path}")
    mime = mimetypes.guess_type(path)[0] or "image/jpeg"
    with open(path, "rb") as fh:
        return mime, base64.b64encode(fh.read()).decode("ascii")


def call_gemini(api_key, prompt, input_path):
    parts = [{"text": prompt}]
    if input_path:
        mime, data = read_image(input_path)
        parts.insert(0, {"inline_data": {"mime_type": mime, "data": data}})
    url = ("https://generativelanguage.googleapis.com/v1beta/models/"
           f"gemini-2.5-flash-image:generateContent?key={api_key}")
    body = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]},
    }
    result = http_json(url, body, {})
    try:
        for part in result["candidates"][0]["content"]["parts"]:
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return inline.get("mimeType") or inline.get("mime_type") or "image/png", inline["data"]
    except (KeyError, IndexError, TypeError):
        pass
    text = ""
    try:
        text = " ".join(p.get("text", "") for p in result["candidates"][0]["content"]["parts"])
    except (KeyError, IndexError, TypeError):
        pass
    sys.exit("Gemini no devolvio imagen." + (f" Texto: {text[:400]}" if text else ""))


def multipart(fields, files):
    """Construye multipart/form-data con la stdlib (boundary aleatorio)."""
    boundary = f"----sfjoyeria{uuid.uuid4().hex}"
    chunks = []
    for name, value in fields.items():
        chunks.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n".encode())
    for name, (filename, mime, b64data) in files.items():
        chunks.append(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"; filename=\"{filename}\"\r\n"
            f"Content-Type: {mime}\r\n\r\n".encode()
        )
        chunks.append(base64.b64decode(b64data))
        chunks.append(b"\r\n")
    chunks.append(f"--{boundary}--\r\n".encode())
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def call_openai(api_key, prompt, input_path, size):
    headers = {"Authorization": f"Bearer {api_key}"}
    if input_path:
        mime, data = read_image(input_path)
        filename = os.path.basename(input_path)
        body, content_type = multipart(
            {"model": "gpt-image-1", "prompt": prompt, "size": size, "background": "opaque"},
            {"image[]": (filename, mime, data)},
        )
        url = "https://api.openai.com/v1/images/edits"
        req = urllib.request.Request(url, data=body, method="POST",
                                     headers={"Authorization": f"Bearer {api_key}",
                                              "Content-Type": content_type})
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                result = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            sys.exit(f"OpenAI respondio {exc.code}:\n{exc.read().decode('utf-8', 'replace')[:600]}")
        except urllib.error.URLError as exc:
            sys.exit(f"Error de red: {exc.reason}")
    else:
        url = "https://api.openai.com/v1/images/generations"
        result = http_json(url, {"model": "gpt-image-1", "prompt": prompt, "size": size}, headers)
    try:
        item = result["data"][0]
        if item.get("b64_json"):
            return "image/png", item["b64_json"]
        if item.get("url"):
            with urllib.request.urlopen(item["url"], timeout=180) as resp:
                return "image/png", base64.b64encode(resp.read()).decode("ascii")
    except (KeyError, IndexError, TypeError):
        pass
    sys.exit("OpenAI no devolvio imagen: " + json.dumps(result)[:400])


def save_image(b64data, out_path):
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    with open(out_path, "wb") as fh:
        fh.write(base64.b64decode(b64data))
    return out_path


def sanitize(name):
    return re.sub(r"[^a-zA-Z0-9._-]+", "_", name).strip("_") or "pieza"


def main():
    parser = argparse.ArgumentParser(description="Fotos de producto de SF Joyería con IA (uso local).")
    parser.add_argument("--preset", choices=sorted(PRESETS), help="Estilo predefinido.")
    parser.add_argument("--prompt", help="Prompt personalizado (reemplaza al preset).")
    parser.add_argument("--input", help="Foto de partida a editar (opcional).")
    parser.add_argument("--out", help="Ruta de salida (por defecto tools/out/).")
    parser.add_argument("--provider", choices=["auto", "gemini", "openai"], default="auto")
    parser.add_argument("--size", default="1024x1024", help="OpenAI: 1024x1024, 1536x1024, 1024x1536.")
    parser.add_argument("--list", action="store_true", help="Muestra presets y el estado de las claves.")
    args = parser.parse_args()

    if args.list:
        load_env_file()
        print("Presets disponibles:")
        for name, text in PRESETS.items():
            print(f"  - {name}: {text[:90]}...")
        print("\nClaves detectadas:")
        print("  GEMINI_API_KEY:", "OK" if os.environ.get("GEMINI_API_KEY") else "no definida")
        print("  OPENAI_API_KEY:", "OK" if os.environ.get("OPENAI_API_KEY") else "no definida")
        print(f"\nSalida por defecto: {OUT_DIR}")
        return

    if not args.preset and not args.prompt:
        sys.exit("Indica --preset o --prompt (o usa --list para ver las opciones).")

    prompt = args.prompt or PRESETS[args.preset]
    provider = detect_provider(args.provider)

    if args.out:
        out_path = args.out
    else:
        base = sanitize(os.path.splitext(os.path.basename(args.input))[0]) if args.input else "nueva"
        suffix = args.preset or "custom"
        out_path = os.path.join(OUT_DIR, f"{base}_{suffix}.png")

    print(f"Proveedor: {provider} | Entrada: {args.input or '(texto puro)'}")
    print("Generando (puede tardar hasta 2 minutos)...")

    if provider == "gemini":
        mime, data = call_gemini(os.environ["GEMINI_API_KEY"], prompt, args.input)
    else:
        mime, data = call_openai(os.environ["OPENAI_API_KEY"], prompt, args.input, args.size)

    saved = save_image(data, out_path)
    print(f"Listo: {saved}")
    print("Siguiente paso (fallback manual): copia el archivo a la raiz del proyecto "
          "con el nombre de la foto de catalogo que quieras reemplazar.")


if __name__ == "__main__":
    main()
