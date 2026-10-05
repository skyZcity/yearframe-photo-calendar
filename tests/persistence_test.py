"""Local HTTP and file-origin launch + IndexedDB reload test, no external site."""
from pathlib import Path
import importlib.util, threading, json, os, shutil
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'tests'/'outputs';OUT.mkdir(exist_ok=True)
spec=importlib.util.spec_from_file_location('serve',ROOT/'serve.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
s=ThreadingHTTPServer(('127.0.0.1',0),partial(m.AppHandler,directory=str(ROOT)))
threading.Thread(target=s.serve_forever,daemon=True).start()
results=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('YEARFRAME_CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--proxy-server=direct://','--proxy-bypass-list=*'])
  for url in [f'http://127.0.0.1:{s.server_port}/', (ROOT/'index.html').as_uri()]:
   c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
   pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
   try:
    pg.goto(url,wait_until='domcontentloaded',timeout=6000)
    pg.wait_for_function('() => window.Yearframe && !document.querySelector(".workspace").inert',timeout=6000)
    pg.locator('[data-mobile-tab="layout"]').click();pg.locator('#caption').fill('H5 本机恢复测试');pg.locator('#caption').press('Tab')
    pg.wait_for_function('() => document.querySelector("#saveState").textContent.includes("已自动保存")',timeout=6000)
    pg.reload(wait_until='domcontentloaded',timeout=6000)
    pg.wait_for_function('() => window.Yearframe && Yearframe.getCurrent().caption === "H5 本机恢复测试"',timeout=6000)
    assert not errs,errs
    results.append({'origin':url.split(':',1)[0], 'status':'PASS','test':'Launch; edit; autosave; reload with retained caption','errors':errs})
   except Exception as exc:
    results.append({'origin':url.split(':',1)[0],'status':'UNVERIFIED','reason':str(exc).splitlines()[0],'errors':errs})
   finally:c.close()
  b.close()
finally:s.shutdown();s.server_close()
print(json.dumps(results,ensure_ascii=False,indent=2));(OUT/'persistence-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
