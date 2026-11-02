"""Export real page markup for each standalone HTML entry, without changing application logic.
Run from the repository root: python3 tools/export_static.py
Requires the same Playwright/Chromium installation as tests/test_browser.py.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import re
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
            for file in sorted(ROOT.glob('*.html')):
                context=browser.new_context(viewport={'width':390,'height':1050})
                page=context.new_page()
                page.goto(f'http://127.0.0.1:{server.server_port}/{file.name}?gallery=1',wait_until='networkidle')
                page.evaluate('document.fonts.ready')
                content=page.evaluate('document.querySelector("#app")?.innerHTML || document.body.innerHTML')
                source=file.read_text()
                body='<div id="app">'+content+'</div>\n<noscript>서명과 선택 기능을 사용하려면 JavaScript를 활성화해 주세요.</noscript>'
                file.write_text(re.sub(r'(<body[^>]*>).*?(</body>)',lambda m:m[1]+'\n'+body+'\n'+m[2],source,flags=re.S))
                print(file.name)
                context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
if __name__=='__main__':
    main()
