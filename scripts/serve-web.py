#!/usr/bin/env python3
"""Serve the local browser game on a preferred or automatically allocated port."""

import argparse
import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import signal
from urllib.parse import unquote, urlsplit


class GameHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        parts = unquote(urlsplit(self.path).path).split("/")
        if any(part.startswith(".") for part in parts if part):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--directory", type=Path, default=Path.cwd())
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("--port must be in 0..65535")
    if not (args.directory / "index.html").is_file():
        parser.error("The web directory must contain index.html")

    stopping = False

    def stop(_signal, _frame):
        nonlocal stopping
        stopping = True

    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(sig, stop)

    handler = partial(GameHandler, directory=str(args.directory))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as error:
        if error.errno != errno.EADDRINUSE or not args.port:
            raise
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)

    with server:
        server.timeout = 0.25
        print(f"http://127.0.0.1:{server.server_port}/", flush=True)
        while not stopping:
            server.handle_request()


if __name__ == "__main__":
    main()
