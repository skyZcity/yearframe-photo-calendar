"""Server allowlist and explicit LAN opt-in. Does not publish to the Internet."""
import importlib.util
import threading,urllib.request,urllib.error
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('serve',ROOT/'serve.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
s=ThreadingHTTPServer(('127.0.0.1',0),partial(m.AppHandler,directory=str(ROOT)))
t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
base=f'http://127.0.0.1:{s.server_port}'
try:
 for path in ['/', '/index.html', '/index.html?preview=1']:
  with urllib.request.urlopen(base+path) as r:
   assert r.status==200 and r.headers['Cache-Control']=='no-store'
   assert b'Yearframe' in r.read()
 for path in ['/src/app.js','/tests/outputs/h5-project.json','/README.md','/../README.md','/%2e%2e/README.md']:
  try:urllib.request.urlopen(base+path);raise AssertionError('Unexpectedly served '+path)
  except urllib.error.HTTPError as exc:assert exc.code==404
 print('PASS: application routes; no directory/source/project serving; no-store headers')
finally:
 s.shutdown();s.server_close()
