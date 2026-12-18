import http.server
import socket
import socketserver
import threading

PORT = 4173


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.startswith('/node_modules/'):
            self.send_header('Cache-Control', 'public, max-age=86400')
        else:
            self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()


class ThreadingHTTPServerV4(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class ThreadingHTTPServerV6(socketserver.ThreadingMixIn, http.server.HTTPServer):
    address_family = socket.AF_INET6
    daemon_threads = True
    allow_reuse_address = True

    def server_bind(self):
        try:
            if hasattr(socket, 'IPPROTO_IPV6') and hasattr(socket, 'IPV6_V6ONLY'):
                self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 1)
        except OSError:
            pass
        super().server_bind()


if __name__ == '__main__':
    srv4 = ThreadingHTTPServerV4(('0.0.0.0', PORT), NoCacheHandler)
    t4 = threading.Thread(target=srv4.serve_forever, daemon=True)
    t4.start()

    try:
        srv6 = ThreadingHTTPServerV6(('::', PORT), NoCacheHandler)
        print(f'Serving Flyborg (IPv4 + IPv6) on http://localhost:{PORT}', flush=True)
        srv6.serve_forever()
    except OSError:
        print(f'Serving Flyborg (IPv4) on http://localhost:{PORT}', flush=True)
        t4.join()
