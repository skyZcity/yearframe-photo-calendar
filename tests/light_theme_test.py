"""Light-theme rollback regression; browser simulation, not a physical printer."""
from pathlib import Path
import base64, io, json, shutil
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tests' / 'outputs'
OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'index.html').read_text(encoding='utf-8')
assert HTML == (ROOT / 'dist' / 'index.html').read_text(encoding='utf-8')
assert '已标注' not in HTML
assert '/*__PAPER__*/' not in HTML and 'paperAging' not in HTML
checks = []

def record(name):
    checks.append(name)
    print('PASS:', name, flush=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(HTML)
    page.wait_for_function('window.Yearframe && !document.querySelector(".workspace").inert')
    assert page.evaluate('getComputedStyle(document.body).getPropertyValue("--bg").trim()') == '#f7f6f2'
    assert page.evaluate('getComputedStyle(document.body).getPropertyValue("--accent").trim()') == '#436d5c'
    page.screenshot(path=str(OUT / 'restored-light-desktop.png'))
    record('Desktop v4 light palette restored; no aged-paper UI or runtime')
    result = page.evaluate('''async () => {
      const state = Yearframe.getState();
      const image = document.createElement('canvas'); image.width=800; image.height=1000;
      image.getContext('2d').fillStyle='#6e9b8c';image.getContext('2d').fillRect(0,0,800,1000);
      const backup=JSON.parse(JSON.stringify(state));backup.version=5;backup.paperAging=95;
      backup.photos={restorePhoto:{id:'restorePhoto',name:'test.jpg',data:image.toDataURL('image/jpeg'),width:800,height:1000}};
      backup.photoOrder=['restorePhoto'];backup.pages[0].photoId='restorePhoto';
      backup.pages[0].caption='保留寄语';backup.pages[0].edit.preset='leica-vivid';
      const validated=await Yearframe.validateProject(backup);
      return {v:validated.state.version,aging:'paperAging' in validated.state,
        photo:validated.state.pages[0].photoId,caption:validated.state.pages[0].caption,
        preset:validated.state.pages[0].edit.preset,photos:validated.loaded.size};
    }''')
    assert result == {'v':4,'aging':False,'photo':'restorePhoto','caption':'保留寄语','preset':'leica-vivid','photos':1}, result
    record('v5 backup migration keeps photos, order, caption and photo filter; drops paper aging')
    values = page.evaluate('''async () => {
      const s=Yearframe.getState();s.year=2026;s.showLunar=true;s.showHolidays=true;
      const event={...JSON.parse(JSON.stringify(s.pages[0])),id:'test-event',type:'event',month:null,date:'2020-02-17',title:'生日',repeat:true,markStyle:'sketch'};
      s.pages.push(event);
      const texts=[];const original=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(text,...rest){texts.push(String(text));return original.call(this,text,...rest);};
      let canvas;try {canvas=Yearframe.renderForTest(s.pages[1],1200,1800);} finally {CanvasRenderingContext2D.prototype.fillText=original;}
      const sample=Array.from(canvas.getContext('2d').getImageData(45,45,1,1).data);
      const png=await Yearframe.imageBlob(canvas,'png',300);
      const data=await new Promise(r=>{let f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(png);});
      return {texts,sample,data};
    }''')
    assert not any('已标注' in x for x in values['texts'])
    assert '春节' in values['texts'] and any('生日' in x for x in values['texts'])
    assert values['sample'] == [251,250,245,255], values['sample']
    png = base64.b64decode(values['data'].split(',')[1])
    (OUT / 'restored-light-month.png').write_bytes(png)
    im = Image.open(io.BytesIO(png))
    assert im.size == (1200,1800) and abs(im.info['dpi'][0]-300)<0.1
    record('PNG export: 1200x1800 / 300 PPI, v4 paper color; footer removed, lunar festival and birthday kept')
    assert not errors, errors
    context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    mobile=context.new_page();mobile.on('pageerror',lambda error:errors.append(str(error)))
    mobile.set_content(HTML)
    mobile.wait_for_function('window.Yearframe && !document.querySelector(".workspace").inert')
    for panel in ['pages','library','compose','tone','layout']:
        mobile.locator(f'[data-mobile-tab="{panel}"]').click()
        mobile.wait_for_timeout(180)
        assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    mobile.screenshot(path=str(OUT / 'restored-light-mobile.png'))
    assert not errors, errors
    record('390x844 mobile: five panels reachable, no horizontal overflow or JavaScript errors')
    browser.close()

(OUT / 'light-theme-results.json').write_text(json.dumps({'checks':checks},ensure_ascii=False,indent=2))
