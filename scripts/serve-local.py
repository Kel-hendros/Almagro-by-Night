"""Levanta la app contra la instancia local de Supabase ya iniciada."""

import argparse
import ipaddress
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

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        if self.headers.get("Host") not in self.server.hosts:
            self.send_error(403)
            return
        path = Path(self.translate_path(self.path)).resolve()
        if path == ROOT / "js/supabase.js":
            # No servir los valores de producción, incluso si el navegador bloquea localStorage.
            source = path.read_text()
            before, marker, after = source.partition("window.ABN_SUPABASE_URL = SUPABASE_URL;")
            if not marker:
                self.send_error(500)
                return
            data = (self.server.config + marker + after).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return BytesIO(data)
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
            self.end_headers()
            return BytesIO(data)
        if path.parent == ROOT / "_local" and path.name in self.server.libraries.values():
            path = self.server.vendor / path.name
        elif ROOT not in path.parents or path.relative_to(ROOT).parts[0] not in {
            "css", "data", "features", "fonts", "fragments", "images", "js", "map-engine"
        }:
            self.send_error(404)
            return
        if ROOT / "map-engine" in path.parents and path.name not in {
            "abn-map-engine.js", "abn-map-engine.css", "abn-decor.js", "abn-volume.js"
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
    parser.add_argument("--bind", type=ipaddress.IPv4Address, default="127.0.0.1")
    parser.add_argument("--project", default="localdb")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--vendor", type=Path, help="Directorio opcional con copias de las bibliotecas del CDN")
    args = parser.parse_args()
    cfg = local_config(args.project)
    if not args.bind.is_private or args.bind.is_unspecified:
        parser.error("Usá una IP de tu red privada.")
    host = str(args.bind)
    server = ThreadingHTTPServer((host, args.port), LocalHandler)
    hosts = (host, "localhost") if args.bind.is_loopback else (host,)
    server.hosts = {f"{h}:{args.port}" for h in hosts}
    original = cfg["url"]
    cfg["url"] = f"http://{host}:{urlsplit(original).port}"
    server.config = (
        "const ABN_LOCAL_SUPABASE = " + json.dumps(cfg) + ";\n"
        "const {url: SUPABASE_URL, key: SUPABASE_KEY} = ABN_LOCAL_SUPABASE;\n"
    )
    server.bootstrap = ""
    if not args.bind.is_loopback:
        # En HTTP de red local el navegador sólo ofrece getRandomValues.
        # Las URL antiguas de Storage se adaptan al leer, sin reescribir las escenas.
        server.bootstrap = """<script>
        (() => {
          if (!crypto.randomUUID) crypto.randomUUID = () => {
            const bytes = crypto.getRandomValues(new Uint8Array(16));
            bytes[6] = (bytes[6] & 15) | 64;
            bytes[8] = (bytes[8] & 63) | 128;
            return Array.from(bytes, (n,i) =>
              ([4,6,8,10].includes(i) ? '-' : '') + n.toString(16).padStart(2,'0')).join('');
          };
          const api = """ + json.dumps(cfg["url"]) + """;
          const origin = """ + json.dumps(original) + """;
          const request = window.fetch.bind(window);
          window.fetch = async (url, options) => {
            if (!String(url).startsWith(api + '/rest/v1/')) return request(url, options);
            if (typeof options?.body === 'string') {
              options = {...options, body: options.body.replaceAll(api+'/storage/', origin+'/storage/')};
            }
            const response = await request(url, options);
            if (!response.body || !response.headers.get('content-type')?.includes('json')) return response;
            const text = (await response.text()).replaceAll(origin+'/storage/', api+'/storage/');
            return new Response(text, {status:response.status, statusText:response.statusText, headers:response.headers});
          };
        })();
        </script>"""
    server.vendor = args.vendor
    server.libraries = {}
    if args.vendor:
        for url in re.findall(r'(?:href|src)="(https://[^"]+)"', (ROOT / "index.html").read_text()):
            name = Path(urlsplit(url).path).name
            if (args.vendor / name).is_file():
                server.libraries[url] = name
    print(f"App http://{host}:{args.port}/   Supabase {cfg['url']}", flush=True)
    server.serve_forever()
