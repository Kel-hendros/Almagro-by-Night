"""Levanta la app contra la instancia local de Supabase ya iniciada."""

import argparse
import json
import re
import subprocess
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]


def local_config(project):
    # La copia de prueba puede haberse iniciado desde otro directorio.
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", project):
        raise SystemExit("Identificador de proyecto inválido.")
    with tempfile.TemporaryDirectory() as directory:
        config = Path(directory) / "supabase" / "config.toml"
        config.parent.mkdir()
        config.write_text(f'project_id = "{project}"\n')
        result = subprocess.check_output(
            ["supabase", "status", "--workdir", directory, "-o", "json"]
        )
    status = json.loads(result)
    url = status["API_URL"]
    if urlsplit(url).hostname not in {"127.0.0.1", "localhost"}:
        raise SystemExit("Se esperaba una instancia local de Supabase.")
    return {"url": url, "key": status["ANON_KEY"]}


class LocalHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        if self.headers.get("Host") not in self.server.hosts:
            self.send_error(403)
            return
        path = Path(self.translate_path(self.path)).resolve()
        if path in (ROOT, ROOT / "index.html"):
            page = (ROOT / "index.html").read_text()
            page = page.replace("<head>", "<head>" + self.server.bootstrap, 1)
            page = page.replace("<title>", "<title>[Local] ", 1)
            for url, name in self.server.libraries.items():
                page = page.replace(url, "/_local/" + name)
            data = page.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            return BytesIO(data)
        if path.parent == ROOT / "_local" and path.name in self.server.libraries.values():
            path = self.server.vendor / path.name
        elif ROOT not in path.parents or path.relative_to(ROOT).parts[0] not in {
            "css", "data", "features", "fonts", "fragments", "images", "js", "map-engine"
        }:
            self.send_error(404)
            return
        if not path.is_file():
            self.send_error(404)
            return
        if path.parent == self.server.vendor:
            self.send_response(200)
            self.send_header("Content-Type", self.guess_type(str(path)))
            self.send_header("Content-Length", str(path.stat().st_size))
            self.end_headers()
            return path.open("rb")
        return super().send_head()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", default="localdb")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--vendor", type=Path, help="Directorio opcional con copias de las bibliotecas del CDN")
    args = parser.parse_args()
    cfg = local_config(args.project)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), LocalHandler)
    server.hosts = {f"{host}:{args.port}" for host in ("localhost", "127.0.0.1")}
    server.bootstrap = (
        "<script>localStorage.setItem('abnLocalSupabase', "
        + json.dumps(json.dumps(cfg)) + ");</script>"
    )
    server.vendor = args.vendor
    server.libraries = {}
    if args.vendor:
        for url in re.findall(r'(?:href|src)="(https://[^"]+)"', (ROOT / "index.html").read_text()):
            name = Path(urlsplit(url).path).name
            if (args.vendor / name).is_file():
                server.libraries[url] = name
    print(f"App http://127.0.0.1:{args.port}/   Supabase {cfg['url']}", flush=True)
    server.serve_forever()
