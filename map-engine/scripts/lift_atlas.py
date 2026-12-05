#!/usr/bin/env python3
"""Copia de Atlas VTT los archivos que el motor de mapa usa, sin modificarlos.

Uso:  python3 scripts/lift_atlas.py /ruta/al/checkout/de/atlas-vtt

Lee las entradas de scripts/atlas-entries.txt (rutas relativas a src/app de Atlas),
sigue sus imports relativos (también los de solo tipos) y copia el cierre completo a
src/atlas/ conservando las rutas. Volver a correrlo contra un checkout más nuevo trae
las actualizaciones de Atlas. Los archivos de src/atlas/ no se editan a mano.
"""
import filecmp
import os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.normpath(os.path.join(HERE, '..', 'src', 'atlas'))
IMPORT = re.compile(r"""(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]""")
DYNAMIC = re.compile(r"""import\(\s*['"]([^'"]+)['"]\s*\)""")


def resolve(base, spec):
    if not spec.startswith('.'):
        return None
    # Sufijos de Vite ('./worker?worker&inline'): el archivo es lo que va antes del '?'.
    spec = spec.split('?', 1)[0]
    path = os.path.normpath(os.path.join(os.path.dirname(base), spec))
    for candidate in (path, path + '.ts', path + '.tsx', os.path.join(path, 'index.ts'), os.path.join(path, 'index.tsx')):
        if os.path.isfile(candidate):
            return candidate
    raise SystemExit(f'No se resuelve {spec!r} desde {base}')


def closure(entries):
    seen, external, queue = set(), set(), list(entries)
    while queue:
        path = queue.pop()
        if path in seen:
            continue
        seen.add(path)
        if not path.endswith(('.ts', '.tsx')):
            continue
        source = open(path, encoding='utf-8').read()
        for spec in IMPORT.findall(source) + DYNAMIC.findall(source):
            target = resolve(path, spec)
            if target is None:
                external.add(spec)
            else:
                queue.append(target)
    return seen, external


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    atlas = os.path.abspath(sys.argv[1])
    app = os.path.join(atlas, 'src', 'app')
    entries = [line.strip() for line in open(os.path.join(HERE, 'atlas-entries.txt')) if line.strip() and not line.startswith('#')]
    files, external = closure([os.path.join(app, entry) for entry in entries])
    if 'obsidian' in external:
        raise SystemExit('Una de las entradas llega a importar "obsidian": no se puede levantar tal cual.')
    # La carpeta se pone al día en el lugar, sin borrarla entera: el repo vive en iCloud, y borrar y
    # volver a crear cientos de archivos iguales le hace dejar copias "nombre 2.ts" al sincronizar.
    wanted = {os.path.join(DEST, os.path.relpath(path, app)): path for path in files}
    wanted[os.path.join(DEST, 'LICENSE')] = os.path.join(atlas, 'LICENSE')
    upstream = os.path.join(DEST, 'UPSTREAM.md')
    for folder, _, names in os.walk(DEST, topdown=False):
        for name in names:
            old = os.path.join(folder, name)
            if old not in wanted and old != upstream:
                os.remove(old)
        if folder != DEST and not os.listdir(folder):
            os.rmdir(folder)
    for target, path in sorted(wanted.items()):
        os.makedirs(os.path.dirname(target), exist_ok=True)
        if not (os.path.isfile(target) and filecmp.cmp(path, target, shallow=False)):
            shutil.copyfile(path, target)
    commit = subprocess.run(['git', '-C', atlas, 'log', '-1', '--format=%H %ad', '--date=short'], capture_output=True, text=True).stdout.strip()
    version = re.search(r'"version":\s*"([^"]+)"', open(os.path.join(atlas, 'package.json')).read()).group(1)
    with open(os.path.join(DEST, 'UPSTREAM.md'), 'w', encoding='utf-8') as out:
        out.write('# Código de Atlas VTT\n\n'
                  'Todo lo que hay en esta carpeta viene de [Atlas VTT](https://github.com/atlas-vtt/atlas-vtt), '
                  'de Fabian Urbanek y sus colaboradores, bajo la licencia GNU AGPL v3.0 (ver `LICENSE`).\n\n'
                  'Los archivos están copiados sin modificar desde `src/app/` de Atlas, con las mismas rutas. '
                  'No se editan a mano: los trae `scripts/lift_atlas.py`.\n\n'
                  f'- Versión de Atlas: {version}\n- Commit: {commit}\n- Archivos: {len(files)}\n'
                  f'- Paquetes externos que usan: {", ".join(sorted(external))}\n')
    print(f'{len(files)} archivos copiados a {DEST} (Atlas {version}, {commit})')
    print('Paquetes externos:', ', '.join(sorted(external)))


if __name__ == '__main__':
    main()
