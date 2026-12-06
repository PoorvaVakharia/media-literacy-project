"""Serve a local development preview that refreshes after source files change."""
import argparse
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE_DIRS = ("css", "js", "pages")
RELOAD_SCRIPT = b"""
<script>
(async () => {
    const version = document.documentElement.dataset.previewVersion;
    async function checkVersion() {
        try {
            const response = await fetch("/__preview_version");
            if (response.ok && await response.text() !== version) location.reload();
        } catch {
            // The server may be restarting.
        } finally {
            setTimeout(checkVersion, 1500);
        }
    }
    setTimeout(checkVersion, 1500);
})();
</script>
"""


def source_version():
    paths = [ROOT / "index.html", ROOT / "preview.py"]
    for directory in SOURCE_DIRS:
        paths.extend((ROOT / directory).rglob("*"))
    digest = hashlib.sha256()
    for path in sorted(paths):
        try:
            if path.is_file():
                stat = path.stat()
                digest.update(f"{path}:{stat.st_mtime_ns}:{stat.st_size}\n".encode())
        except FileNotFoundError:
            continue
    return digest.hexdigest().encode()


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        if self.path == "/__preview_version":
            return self.send_content(source_version(), "text/plain")

        path = Path(self.translate_path(self.path))
        if path == ROOT:
            path = ROOT / "index.html"
        if path.suffix == ".html" and path.is_file():
            version = source_version()
            html = path.read_bytes().replace(
                b'<html lang="en">', b'<html lang="en" data-preview-version="' + version + b'">', 1
            )
            return self.send_content(
                html.replace(b"</body>", RELOAD_SCRIPT + b"</body>", 1), "text/html; charset=utf-8"
            )
        # Serve fresh assets even when a browser has a copy from an older server.
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        return super().send_head()

    def send_content(self, content, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        return BytesIO(content)

    def log_request(self, code="-", size="-"):
        if self.path != "/__preview_version" or code != 200:
            super().log_request(code, size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", nargs="?", type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), PreviewHandler) as server:
        print(f"KNovels preview at http://localhost:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
