#!/usr/bin/env python3
"""Yearframe preview server, standard library only. Serves only the application.

Default: loopback. --lan explicitly opts in to local network access.
Photos and project JSON are handled by the browser, never uploaded here.
Use a real HTTPS static server for production / Web Share support.
"""
from __future__ import annotations
import argparse
import runpy
import socket
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

class AppHandler(SimpleHTTPRequestHandler):
    def do_GET(self) -> None:
        self._serve()

    def do_HEAD(self) -> None:
        self._serve(head=True)

    def _serve(self, head: bool = False) -> None:
        path = urlsplit(self.path).path
        if path == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return
        # No directory browsing, source files, project backups, or arbitrary paths.
        if path not in ('/', '/index.html'):
            self.send_error(404, 'Only the application page is served')
            return
        self.path = '/index.html'
        if head:
            super().do_HEAD()
        else:
            super().do_GET()

    def end_headers(self) -> None:
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()

def local_ipv4() -> list[str]:
    try:
        return sorted({info[4][0] for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)
                       if not info[4][0].startswith('127.')})
    except OSError:
        return []

def main() -> None:
    parser = argparse.ArgumentParser(description='岁映 v4：电脑及手机 H5 预览')
    parser.add_argument('--port', type=int, default=8765, help='预览端口，默认 8765')
    parser.add_argument('--lan', action='store_true', help='允许同一局域网手机访问（请只在可信网络启用）')
    parser.add_argument('--no-browser', action='store_true', help='不自动打开电脑浏览器')
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error('端口必须为 1024–65535')
    root = Path(__file__).resolve().parent
    # Build from source so a stale generated page cannot hide recent fixes.
    try:
        runpy.run_path(str(root / 'build.py'), run_name='__main__')
    except Exception as exc:
        parser.exit(1, f'页面构建失败：{exc}\n')
    host = '0.0.0.0' if args.lan else '127.0.0.1'
    try:
        server = ThreadingHTTPServer((host, args.port), partial(AppHandler, directory=str(root)))
    except OSError as exc:
        parser.exit(1, f'无法监听 {host}:{args.port}：{exc}\n请换用 --port 8766\n')
    url = f'http://127.0.0.1:{args.port}/'
    print(f'\n岁映 v4 已启动\n电脑访问：{url}', flush=True)
    if args.lan:
        print('手机与电脑需连接同一 Wi-Fi；请在手机系统浏览器访问：', flush=True)
        for ip in local_ipv4():
            print(f'  http://{ip}:{args.port}/', flush=True)
        print(f'  无合适地址时，请使用 http://<电脑局域网IP>:{args.port}/\n'
              '  不要在手机中输入 127.0.0.1；它指向手机本身。\n'
              '  多网卡/VPN 时需选择同一 Wi-Fi 的 IP；防火墙需允许该端口。\n'
              '  HTTP 局域网预览没有完整的系统分享能力；正式部署请使用 HTTPS。', flush=True)
    print('服务只提供页面；不接收照片。Ctrl+C 停止服务。\n', flush=True)
    if not args.no_browser:
        timer = threading.Timer(.5, lambda: webbrowser.open(url));timer.daemon=True;timer.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n预览服务已停止。', flush=True)
    finally:
        server.server_close()

if __name__ == '__main__':
    main()
