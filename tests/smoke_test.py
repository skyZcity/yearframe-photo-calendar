from pathlib import Path
import json, io, zipfile, os, shutil
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'tests'/'outputs'; OUT.mkdir(exist_ok=True)
# Deterministic diagnostic image. This is not a supplied user photo.
im=Image.new('RGB',(2400,1800),'#d7dfd0'); d=ImageDraw.Draw(im)
d.rectangle((0,0,1199,899),fill='#b86f5b');d.rectangle((1200,0,2399,899),fill='#aabd91');d.rectangle((0,900,1199,1799),fill='#55766f');d.rectangle((1200,900,2399,1799),fill='#ebce8f')
for x in range(0,2400,150):d.line((x,0,x,1800),fill='#f8f6df',width=3)
for y in range(0,1800,150):d.line((0,y,2400,y),fill='#f8f6df',width=3)
d.ellipse((820,520,1580,1280),fill='#f3ead6',outline='#344839',width=30)
d.text((1030,880),'YEARFRAME / TEST',fill='#344839',stroke_width=2)
PHOTO=OUT/'diagnostic.jpg'; im.save(PHOTO,quality=95)
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('YEARFRAME_CHROMIUM') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':1512,'height':982},accept_downloads=True,device_scale_factor=1)
 page=context.new_page();page.set_default_timeout(8000);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((ROOT/"index.html").read_text());page.wait_for_timeout(1200)
 page.screenshot(path=str(OUT/'initial.png'),full_page=True)
 print('Initial title:',page.title())
 print('Canvas:',page.locator('#preview').bounding_box())
 assert page.locator('#monthPages .page-card').count()==12
 assert page.locator('#exportBtn').is_visible()
 cal=page.evaluate('''() => ({leap:Yearframe.getDays(2024,2),normal:Yearframe.getDays(2025,2),jan2026:Yearframe.monthGrid(2026,1,1),feb2100:Yearframe.getDays(2100,2)})''')
 assert cal['leap']==29 and cal['normal']==28 and cal['feb2100']==28
 assert cal['jan2026'][3]==1 and len([x for x in cal['jan2026'] if x])==31
 results.append('Calendar dates, 2024 leap year, 2100 non-leap year, 42-cell grid: PASS')
 page.locator('#photoInput').set_input_files(str(PHOTO));page.wait_for_timeout(900)
 assert page.evaluate('Yearframe.getCurrent().photoId !== null')
 results.append('Local JPEG import: PASS')
 page.locator('[data-preset="documentary-muted"]').click();page.wait_for_timeout(100)
 assert page.evaluate('Yearframe.getCurrent().edit.preset')=='documentary-muted'
 page.locator('#rotateRight').click();assert page.evaluate('Yearframe.getCurrent().edit.rotation')==90
 page.locator('#undoBtn').click();assert page.evaluate('Yearframe.getCurrent().edit.rotation')==0
 page.locator('#redoBtn').click();assert page.evaluate('Yearframe.getCurrent().edit.rotation')==90
 page.locator('#resetCrop').click()
 results.append('Preset, rotation, undo/redo and crop reset: PASS')
 # Add and set an event, then give it an independent image.
 page.locator('#addEvent').click();page.locator('#eventTitle').fill('我们相遇的纪念日');page.locator('#eventTitle').press('Tab')
 page.locator('#eventDate').fill('2020-02-29');page.locator('#eventDate').press('Tab')
 page.locator('#caption').fill('把那些美好的瞬间，留给未来慢慢回看。');page.locator('#caption').press('Tab')
 page.locator('#photoInput').set_input_files([]);page.locator('#photoInput').set_input_files(str(PHOTO));page.wait_for_timeout(700)
 assert page.evaluate('Yearframe.getCurrent().photoId !== null')
 assert page.evaluate('Yearframe.getState().pages.length')==13
 assert '2 月 29 日' in page.locator('#eventDateNote').inner_text()
 page.screenshot(path=str(OUT/'event.png'),full_page=True)
 results.append('Separate anniversary page and explicit Feb 29 handling: PASS')
 # Export a single PNG, verify metadata and pixels.
 page.locator('#exportBtn').click();page.locator('#exportScope').select_option('current');page.locator('#exportFormat').select_option('png')
 with page.expect_download(timeout=30000) as dl:
  page.locator('#startExport').click()
 download=dl.value;png=OUT/'export-event.png';download.save_as(str(png))
 image=Image.open(png)
 assert image.size==(1200,1800),image.size
 assert abs(image.info['dpi'][0]-300)<.1,image.info
 assert image.info.get('srgb')==0,image.info
 results.append('PNG portrait 1200×1800, 300 PPI pHYs and sRGB: PASS')
 # Compare export with guide-free reference from the same renderer.
 import base64
 ref=page.evaluate('''() => Yearframe.renderForTest(Yearframe.getCurrent(),1200,1800).toDataURL('image/png').split(',')[1]''')
 reference=Image.open(io.BytesIO(base64.b64decode(ref))).convert('RGB')
 assert reference.tobytes()==image.convert('RGB').tobytes()
 results.append('Export contains no preview guides (pixel comparison): PASS')
 page.locator('#cancelExport').click()
 page.locator('[data-orientation="landscape"]').click();page.wait_for_timeout(300)
 page.locator('[data-template="full"]').click()
 page.locator('#exportBtn').click();page.locator('#exportFormat').select_option('jpeg');page.locator('#exportPpi').select_option('600')
 with page.expect_download(timeout=40000) as dl:
  page.locator('#startExport').click()
 jpg=OUT/'export-landscape.jpg';dl.value.save_as(str(jpg));image=Image.open(jpg)
 assert image.size==(3600,2400),image.size
 assert image.info['dpi']==(600,600),image.info
 results.append('JPEG landscape 3600×2400, 600 PPI JFIF: PASS')
 page.locator('#exportPpi').select_option('300');page.locator('#exportScope').select_option('all')
 assert page.locator('#startExport').is_disabled()
 page.locator('#allowEmpty').check()
 with page.expect_download(timeout=80000) as dl:
  page.locator('#startExport').click()
 z=OUT/'full.zip';dl.value.save_as(str(z))
 with zipfile.ZipFile(z) as zz:
  assert len([x for x in zz.namelist() if x.endswith('.jpg')])==13
  assert zz.testzip() is None
  manifest=json.loads(zz.read('导出清单.json'));assert len(manifest['pages'])==13
  for name in zz.namelist():
   if name.endswith('.jpg'):
    img=Image.open(io.BytesIO(zz.read(name)));assert img.size==(1800,1200);assert img.info['dpi']==(300,300)
 results.append('13-page ZIP, valid CRC, UTF-8 names, manifest, every image 1800×1200 / 300 PPI: PASS')
 page.locator('#cancelExport').click()
 # Export portable project and restore it in a separate clean context.
 with page.expect_download() as dl:page.locator('#saveProject').click()
 project=OUT/'project.json';dl.value.save_as(str(project))
 assert json.loads(project.read_text())['pages'][12]['title']=='我们相遇的纪念日'
 context2=browser.new_context(viewport={'width':1440,'height':960})
 page2=context2.new_page();page2.on('pageerror',lambda e:errors.append(str(e)));page2.set_content((ROOT/"index.html").read_text());page2.wait_for_timeout(700)
 page2.locator('#projectInput').set_input_files(str(project));page2.wait_for_timeout(1100)
 assert page2.evaluate('Yearframe.getState().pages.length')==13
 assert page2.evaluate('Yearframe.getState().orientation')=='landscape'
 assert page2.evaluate('Object.keys(Yearframe.getState().photos).length')==2
 results.append('Portable project save/reopen with photos and settings: PASS')
 # Autosave and restore.
 results.append('IndexedDB persistence: NOT TESTED (opaque-origin browser test); portable project tested instead')
 # Mobile layout and screenshot; validate no page-wide overflow.
 page2.set_viewport_size({'width':390,'height':844});page2.wait_for_timeout(500);page2.screenshot(path=str(OUT/'mobile.png'),full_page=True)
 sizes=page2.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})')
 print('Mobile sizes',sizes)
 assert sizes['scroll']<=sizes['width']+1,sizes
 results.append('390px responsive layout without horizontal document overflow: PASS')
 assert not errors,errors
 results.append('Browser JavaScript runtime errors: NONE')
 print('\n'.join(results))
 (OUT/'results.json').write_text(json.dumps({'results':results,'errors':errors},ensure_ascii=False,indent=2))
 browser.close()
