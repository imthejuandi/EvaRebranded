"""Local-only production-export QA server, including native media byte ranges."""
import argparse
import os
import re
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--root", type=Path, required=True)
parser.add_argument("--port", type=int, default=4318)
args = parser.parse_args()
root = args.root.resolve()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        self.byte_range = None
        super().__init__(*a, directory=str(root), **kw)

    def send_head(self):
        route = urllib.parse.urlsplit(self.path)
        path = urllib.parse.unquote(route.path)
        if path != "/" and not (root / path.lstrip("/")).is_file():
            if (root / (path.lstrip("/") + ".html")).is_file():
                self.path = path + ".html" + (("?" + route.query) if route.query else "")
        local = self.translate_path(self.path)
        if not os.path.isfile(local):
            return super().send_head()
        f = open(local, "rb")
        size = os.fstat(f.fileno()).st_size
        header = self.headers.get("Range", "")
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", header)
        if header and not match:
            f.close()
            self.send_error(416)
            return None
        start, end = 0, size - 1
        if match:
            first, last = match.groups()
            if first:
                start = int(first)
                end = min(int(last), size - 1) if last else size - 1
            elif last:
                start = max(0, size - int(last))
            else:
                start = size
            if start >= size or end < start:
                f.close()
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None
            self.byte_range = (start, end)
        self.send_response(206 if match else 200)
        self.send_header("Content-Type", self.guess_type(local))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Last-Modified", self.date_time_string(os.fstat(f.fileno()).st_mtime))
        if match:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        f.seek(start)
        return f

    def copyfile(self, source, outputfile):
        if self.byte_range is None:
            return super().copyfile(source, outputfile)
        remaining = self.byte_range[1] - self.byte_range[0] + 1
        while remaining:
            data = source.read(min(1024 * 1024, remaining))
            if not data:
                break
            outputfile.write(data)
            remaining -= len(data)

    def log_message(self, *a):
        pass


print(f"QA export http://127.0.0.1:{args.port}, root={root}", flush=True)
ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()
