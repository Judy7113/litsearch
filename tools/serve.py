"""LitSearch AI 本機伺服器（選用）

用法（在 LitSearch_AI_v2 資料夾）：
    python tools/serve.py
然後開 http://localhost:8766

除了提供網頁，還有 /api/pdf?url=... 代為下載「免費全文 PDF」，
解決瀏覽器因跨網域限制無法直接存檔的問題。只接受回傳內容真的是 PDF 的網址，
只在本機 127.0.0.1 開放。放到 GitHub Pages 時沒有這個功能，網站會改成
「新分頁開啟 PDF → 下載後拖進來」。
"""
import http.cookiejar
import http.server
import os
import socketserver
import sys
import urllib.parse
import urllib.request

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_BYTES = 80 * 1024 * 1024
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        p = urllib.parse.urlparse(self.path)
        if p.path == "/api/ping":
            return self._send(200, b"ok", "text/plain")
        if p.path == "/api/pdf":
            return self._pdf(urllib.parse.parse_qs(p.query).get("url", [""])[0])
        return super().do_GET()

    def _send(self, code, body, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _msg(self, code, text):
        self._send(code, text.encode(), "text/plain; charset=utf-8")

    def _pdf(self, url):
        if not url.startswith(("https://", "http://")):
            return self._msg(400, "網址格式不正確")
        req = urllib.request.Request(url, headers={
            "User-Agent": UA, "Accept": "application/pdf,text/html;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"})
        opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        try:
            with opener.open(req, timeout=40) as r:
                data = r.read(MAX_BYTES + 1)
        except Exception as e:  # noqa: BLE001
            return self._msg(502, f"出版社拒絕或連線失敗：{e}")
        if len(data) > MAX_BYTES:
            return self._msg(413, "檔案太大")
        if b"%PDF" not in data[:1024]:
            return self._msg(415, "對方回傳的不是 PDF（可能需要登入或人機驗證）")
        self._send(200, data, "application/pdf")

    def log_message(self, fmt, *args):
        sys.stderr.write("[LitSearch] " + (fmt % args) + "\n")


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        print(f"LitSearch AI 已啟動：http://localhost:{PORT}  （按 Ctrl+C 結束）")
        httpd.serve_forever()
