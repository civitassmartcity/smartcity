"""Serve the starter interface and forward API requests to Civitas."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1] / "interface"
API = "http://127.0.0.1:8000"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path.startswith("/api/") or self.path == "/health":
            request = Request(f"{API}{self.path}")
            try:
                with urlopen(request, timeout=3) as response:
                    data = response.read()
                    self.send_response(response.status)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(data)
            except Exception as error:
                self.send_error(503, str(error))
            return
        super().do_GET()


if __name__ == "__main__":
    port = int(os.environ.get("CIVITAS_PORT", "5180"))
    print(f"Civitas: http://localhost:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
