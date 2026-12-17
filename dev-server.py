#!/usr/bin/env python3
# Local preview server for the error page.
# Serves this folder and proxies /api/* to the Uptime Kuma status page,
# so the status banner works locally without CORS headers.
#
# Usage:  python3 dev-server.py
# Then open:  http://localhost:8000/?error=404

import http.server
import os
import urllib.request

PORT = 8000
STATUS_HOST = 'https://status.agoralabs.ch'
API_PREFIX = '/api/'


class DevHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith(API_PREFIX):
            self.proxy_api()
        else:
            super().do_GET()

    def proxy_api(self):
        url = STATUS_HOST + self.path
        try:
            with urllib.request.urlopen(url, timeout=10) as upstream:
                body = upstream.read()
                content_type = upstream.headers.get('Content-Type', 'application/json')
                status = upstream.status
        except Exception as exc:
            body = str(exc).encode()
            content_type = 'text/plain'
            status = 502

        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    print(f'Error page:  http://localhost:{PORT}/?error=404')
    print(f'API proxied to {STATUS_HOST}')
    http.server.HTTPServer(('127.0.0.1', PORT), DevHandler).serve_forever()
