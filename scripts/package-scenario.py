"""Empaqueta una exportación 2D de Blender 0.3 para Importar escenario."""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("manifest", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--name")
args = parser.parse_args()
scene = json.loads(args.manifest.read_text(encoding="utf8"))
if scene["format"] not in ("babn.blender/0.3", "babn.scenario/1"):
    parser.error("Se necesita una escena de la biblioteca 0.3 o BABN v1")
scene["format"] = "babn.scenario/1"
scene["name"] = args.name or scene.get("name") or args.output.stem
# Solo los datos del escenario y sus imágenes. Nunca incluir la carpeta completa.
allowed = "format name image width height grid map_walls map_lights map_pins discoveries props assets instances lighting weather map_fog"
data = {k: scene[k] for k in allowed.split() if k in scene}
data["assets"] = {i["assetId"]: scene["assets"][i["assetId"]] for i in scene.get("instances", [])}
base = args.manifest.parent.resolve()
files = {}
for name in [scene["image"], *(a["image"] for a in data["assets"].values())]:
    if not name:
        parser.error("Falta la imagen de fondo. Exportá la escena con el plano.")
    f = (base / name).resolve()
    if not f.is_relative_to(base) or not f.is_file() or f.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
        parser.error(f"Imagen no válida: {name}")
    files[name] = f
with ZipFile(args.output, "x", compression=ZIP_DEFLATED) as archive:
    archive.writestr("escena.json", json.dumps(data, ensure_ascii=False, indent=2))
    for name, path in files.items():
        archive.write(path, name)
print(f"{args.output.name} · {len(files)-1} piezas y fondo")
