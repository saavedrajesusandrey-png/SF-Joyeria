#!/usr/bin/env python3
"""
Recorta el producto de su fondo (terciopelo negro / caja) y guarda una imagen
con fondo transparente (PNG o WebP con alfa) lista para el hero de SF Joyería.

Uso:
  python tools/make_cutout.py --input "foto.jpg" --output "assets/cutouts/mi-pieza.webp"
  python tools/make_cutout.py --input "foto.jpg"   (salida por defecto + vista previa)

Cómo funciona:
  1. Detecta el rectángulo del terciopelo oscuro por densidad de píxeles oscuros.
  2. Recorta con un margen de 14px (para no cortar las puntas de la pieza).
  3. Máscara por filas: en cada fila conserva solo el tramo que contiene
     "contenido" (píxeles oscuros = terciopelo, o píxeles saturados = pieza
     roja/dorada). Los bordes claros de la caja (pared blanca) quedan fuera
     aunque la caja esté inclinada.
  4. Clave de luminancia: lo oscuro (terciopelo) queda transparente; la pieza
     (rojo, dorado, cristales) queda opaca.
  5. Limpia motas sueltas (apertura morfológica) y suaviza el borde (feather).

   6. Banda de contenido: descarta las filas fuera de la pieza (bordes de
      caja, líneas de la pared) para que el recorte quede totalmente limpio.

La vista previa se guarda en tools/out/ (carpeta ignorada por git).
No requiere red ni claves: solo Python + Pillow.
"""

import argparse
import os
import sys

from PIL import Image, ImageChops, ImageFilter

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
PREVIEW_DIR = os.path.join(TOOLS_DIR, "out")


def velvet_rect(im, dark=78, ratio=0.5):
    """Bounding box de la zona de terciopelo oscuro (densidad por columna/fila)."""
    w, h = im.size
    g = im.convert("L")
    px = g.load()
    cols = [sum(1 for y in range(0, h, 2) if px[x, y] < dark) for x in range(w)]
    rows = [sum(1 for x in range(0, w, 2) if px[x, y] < dark) for y in range(h)]
    cthr = max(cols) * ratio
    rthr = max(rows) * ratio
    xs = [x for x, c in enumerate(cols) if c >= cthr]
    ys = [y for y, c in enumerate(rows) if c >= rthr]
    if not xs or not ys:
        return None
    return (min(xs), min(ys), max(xs), max(ys))


def content_mask(crop, dark=78, chroma_min=60, v_min=50):
    """255 donde hay contenido: oscuro (terciopelo) o saturado (la pieza)."""
    r, g, b = crop.split()
    lum = crop.convert("L")
    darkm = lum.point(lambda v: 255 if v < dark else 0)
    v = ImageChops.lighter(ImageChops.lighter(r, g), b)
    mn = ImageChops.darker(ImageChops.darker(r, g), b)
    chroma = ImageChops.subtract(v, mn)
    colorm = ImageChops.multiply(
        v.point(lambda val: 255 if val > v_min else 0),
        chroma.point(lambda val: 255 if val > chroma_min else 0),
    )
    return ImageChops.lighter(darkm, colorm)


def row_span_mask(crop, min_span=0.5, min_density=0.30, blur=2.0):
    """
    Máscara por filas: conserva el tramo [primero, ultimo] de píxeles con
    contenido de cada fila, solo si la fila tiene suficiente densidad de
    contenido. Así se elimina la pared/Reborde de la caja (clara y sin
    contenido) aunque la foto esté inclinada, sin tocar la pieza.
    """
    w, h = crop.size
    cm = content_mask(crop)
    data = cm.tobytes()
    mask = Image.new("L", (w, h), 0)
    mdata = bytearray(w * h)
    thr_span = min_span * w
    thr_den = min_density * w
    for y in range(h):
        row = data[y * w:(y + 1) * w]
        first = row.find(b"\xff")
        if first < 0:
            continue
        last = row.rfind(b"\xff")
        if (last - first) < thr_span:
            continue
        if row.count(b"\xff") < thr_den:
            continue
        base = y * w
        for x in range(first, last + 1):
            mdata[base + x] = 255
    mask.frombytes(bytes(mdata))
    if blur > 0:
        mask = mask.filter(ImageFilter.GaussianBlur(blur))
        mask = mask.point(lambda v: 0 if v < 120 else (255 if v > 190 else v))
    return mask


def build_alpha(im, t0, t1, open_size, feather):
    r, g, b = im.split()
    vmax = ImageChops.lighter(ImageChops.lighter(r, g), b)
    alpha = vmax.point(
        lambda v: 0 if v < t0 else (255 if v > t1 else int((v - t0) * 255 / (t1 - t0)))
    )
    if open_size >= 3:
        alpha = alpha.filter(ImageFilter.MinFilter(open_size))
        alpha = alpha.filter(ImageFilter.MaxFilter(open_size))
    alpha = alpha.point(lambda v: 0 if v < 70 else v)
    if feather > 0:
        alpha = alpha.filter(ImageFilter.GaussianBlur(feather))
    return alpha


def content_band_mask(alpha, core_thr=0.05, top_pad=30, bottom_pad=90):
    """
    Máscara de banda: conserva solo las filas que contienen la pieza
    (filas con >= core_thr de píxeles opacos) más un margen. Elimina
    franjas residuales fuera de la pieza: bordes de caja, líneas de la
    pared o motas que la máscara por filas pudo dejar pasar.
    Devuelve None si no se detecta ninguna fila con contenido denso
    (se conserva todo, para no romper fotos distintas).
    """
    w, h = alpha.size
    data = alpha.tobytes()
    thr = core_thr * w
    best = (0, 0)          # (inicio, fin) de la racha más larga
    run_start = None
    for y in range(h + 1):
        dense = False
        if y < h:
            row = data[y * w:(y + 1) * w]
            cnt = 0
            for b in row:
                if b > 128:
                    cnt += 1
                    if cnt >= thr:
                        dense = True
                        break
        if dense:
            if run_start is None:
                run_start = y
        else:
            if run_start is not None:
                if y - run_start > best[1] - best[0]:
                    best = (run_start, y)
                run_start = None
    # Se exige una racha continua: una línea fina (borde de caja) no cuenta
    if best[1] - best[0] < 30:
        return None
    y0 = max(0, best[0] - top_pad)
    y1 = min(h, best[1] + bottom_pad)
    mask = Image.new("L", (w, h), 0)
    mask.paste(255, (0, y0, w, y1))
    return mask


def main():
    ap = argparse.ArgumentParser(description="Recorta el producto dejando fondo transparente.")
    ap.add_argument("--input", required=True, help="Foto original (jpg/png/webp).")
    ap.add_argument("--output", help="Archivo de salida (.png o .webp con alfa).")
    ap.add_argument("--t0", type=int, default=72, help="Umbral inferior (debajo = transparente).")
    ap.add_argument("--t1", type=int, default=112, help="Umbral superior (encima = opaco).")
    ap.add_argument("--open", type=int, default=7, dest="open_size",
                    help="Tamaño de limpieza de motas (3-11, impar).")
    ap.add_argument("--feather", type=float, default=1.1, help="Suavizado del borde en px.")
    ap.add_argument("--width", type=int, default=1100, help="Ancho final de la imagen.")
    ap.add_argument("--pad", type=int, default=14, help="Margen extra alrededor del terciopelo (px).")
    args = ap.parse_args()

    if not os.path.isfile(args.input):
        sys.exit(f"No existe la imagen: {args.input}")

    im = Image.open(args.input).convert("RGB")
    rect = velvet_rect(im)
    if not rect:
        sys.exit("No se detectó zona de terciopelo oscuro. Usa otra foto o ajusta umbrales.")
    x0, y0, x1, y1 = rect
    x0 = max(0, x0 - args.pad)
    y0 = max(0, y0 - args.pad)
    x1 = min(im.width, x1 + args.pad)
    y1 = min(im.height, y1 + args.pad)
    print(f"Imagen: {im.width}x{im.height} | terciopelo: {rect} -> recorte ({x0},{y0})-({x1},{y1})")

    crop = im.crop((x0, y0, x1, y1))
    alpha = build_alpha(crop, args.t0, args.t1, args.open_size, args.feather)
    rows = row_span_mask(crop)
    alpha = ImageChops.multiply(alpha, rows)
    band = content_band_mask(alpha)
    if band is not None:
        alpha = ImageChops.multiply(alpha, band)
        print("Banda de contenido: se descartaron filas fuera de la pieza.")

    out = crop.convert("RGBA")
    out.putalpha(alpha)

    if out.width != args.width:
        nh = max(1, round(out.height * args.width / out.width))
        out = out.resize((args.width, nh), Image.LANCZOS)

    if args.output:
        out_path = args.output
    else:
        base = os.path.splitext(os.path.basename(args.input))[0]
        out_path = os.path.join(os.path.dirname(os.path.abspath(args.input)),
                                f"{base}_cutout.png")
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)

    if out_path.lower().endswith((".webp", ".jpg", ".jpeg")):
        out.save(out_path, "WEBP", quality=90, method=6)
    else:
        out.save(out_path, "PNG", optimize=True)
    print(f"Listo: {out_path} ({out.width}x{out.height})")

    # Vista previa sobre fondo burdeos (en tools/out, ignorada por git)
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    prev = Image.new("RGB", out.size, (21, 8, 16))
    prev.paste(out, (0, 0), out)
    prev_path = os.path.join(PREVIEW_DIR, os.path.splitext(os.path.basename(out_path))[0] + "_preview.jpg")
    prev.save(prev_path, quality=90)
    print(f"Vista previa: {prev_path}")


if __name__ == "__main__":
    main()
