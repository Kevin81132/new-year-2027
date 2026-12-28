"""Run from any directory with python3 run.py."""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

os.chdir(Path(__file__).resolve().parent)
optional = {f'/sounds/{name}.mp3' for name in ['boom1','boom2','boom3','boom4','crackle','whistle']}

class StaticFiles(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/favicon.ico' or (path in optional and not Path(path[1:]).is_file()):
            # The unmodified demo requests optional samples even with sound off.
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

if __name__ == '__main__':
    print("Open http://localhost:8028", flush=True)
    ThreadingHTTPServer(('127.0.0.1',8028),StaticFiles).serve_forever()
