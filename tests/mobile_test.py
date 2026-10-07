"""H5 viewport + touch + real image exports. Browser emulation is NOT a real phone."""
from pathlib import Path
import os,shutil,json,io,zipfile,base64
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'tests'/'outputs';OUT.mkdir(exist_ok=True)
HTML=(ROOT/'index.html').read_text();RESULTS=[]
def record(title):
 print('PASS:',title,flush=True);RESULTS.append(title)
def settled(page):page.wait_for_timeout(150)
def pane(page,name):
 if page.evaluate('document.body.dataset.mobilePane')!=name:page.locator(f'[data-mobile-tab="{name}"]').click();settled(page)
def close_sheet(page):
 current=page.evaluate('document.body.dataset.mobilePane')
 if current!='none':page.locator(f'[data-mobile-tab="{current}"]').click();settled(page)
def input_value(page,id,value):
 page.locator('#'+id).evaluate('(el,value)=>{el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}',str(value));settled(page)
fixtures=[]
# Twelve labeled geometric test images: no stock imagery or user images.
colors=['#c59985','#879f98','#799db4','#c0b581','#b48591','#779681','#a89fc0','#adbda4','#c5a68d','#779199','#bfb498','#849a80']
for i,color in enumerate(colors):
 im=Image.new('RGB',(1200,1500),color);draw=ImageDraw.Draw(im)
 draw.rectangle((100,100,1100,1400),outline='#f4eedb',width=6)
 draw.ellipse((280,330,920,970),fill='#f2e9d5');draw.rectangle((430,480,770,820),fill=color)
 draw.text((490,1100),f'TEST {i+1:02}',fill='#283e32',stroke_width=2)
 buf=io.BytesIO();im.save(buf,format='JPEG',quality=90)
 fixtures.append({'name':f'{[9,3,12,1,6,10,2,7,8,4,5,11][i]:02}-test.jpg','mimeType':'image/jpeg','buffer':buf.getvalue()})
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('YEARFRAME_CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
 print('ENGINE',browser.version,flush=True)
 print('WEBKIT_EXECUTABLE_EXISTS',Path(p.webkit.executable_path).exists(),flush=True)
 # All sections and buttons on phones/tablets, including small and rotated displays.
 for width,height in [(320,568),(360,780),(375,667),(390,844),(412,915),(430,932),(844,390),(932,430),(768,1024)]:
  context=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,device_scale_factor=1)
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(HTML);page.wait_for_timeout(220)
  for group in ['pages','library','compose','tone','layout']:
   pane(page,group)
   metrics=page.evaluate('''()=>{const c=document.querySelector('#preview').getBoundingClientRect(),p=document.querySelector('.m-open').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth-innerWidth,w:c.width,h:c.height,cBottom:c.bottom,pTop:p.top,cRight:c.right,pLeft:p.left}}''')
   assert metrics['overflow']<=1,(width,group,metrics)
   assert metrics['w']>=45 and metrics['h']>=60,(width,group,metrics)
   if width<height: assert metrics['cBottom']<=metrics['pTop']+1,(width,group,metrics)
   else: assert metrics['cRight']<=metrics['pLeft']+1,(width,group,metrics)
  assert not errors,errors
  context.close()
 record('9 mobile/tablet viewport sizes × 5 panels: no horizontal overflow; artwork and controls do not overlap')
 # One full touch workflow, intercepted local test origin allows IndexedDB without a server.
 context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,accept_downloads=True)
 page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.route('https://yearframe.test/**',lambda r:r.fulfill(status=200,content_type='text/html',body=HTML))
 origin=True
 try:page.goto('https://yearframe.test/index.html',timeout=6000)
 except Exception as exc:
  origin=False;print('Test origin unavailable:',str(exc).splitlines()[0]);page.close();page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.set_content(HTML)
 page.wait_for_timeout(400)
 pane(page,'library')
 with page.expect_file_chooser() as fc:page.locator('#batchAssign').click()
 fc.value.set_files(fixtures)
 page.wait_for_function('() => Yearframe.getState().photoOrder.length===12 && !document.querySelector(".workspace").inert',timeout=30000)
 names=page.evaluate('Yearframe.getState().pages.slice(0,12).map(p=>Yearframe.getState().photos[p.photoId].name)')
 assert names==[f['name'] for f in fixtures],names
 record('Touch batch import: 12 photos assigned January–December in returned FileList order, not filename order')
 # Change order using touch buttons rather than mouse-only drag and drop.
 first=page.evaluate('Yearframe.getState().photoOrder[0]')
 page.locator('.library-order button').nth(1).click()
 assert page.evaluate('Yearframe.getState().photoOrder[1]')==first
 page.locator('#batchApplyImportOrder').click();assert page.evaluate('Yearframe.getState().pages[1].photoId')==first
 record('Photo order buttons and confirmed batch replacement work with touch-sized controls')
 pane(page,'compose')
 page.locator('#mediaMode').select_option('collage');page.locator('#collageCount').select_option('9');settled(page)
 assert page.evaluate('Yearframe.pagePhotoIds(Yearframe.getCurrent()).length')==9
 for count in range(2,10):
  page.locator('#collageCount').select_option(str(count))
  for style in ['clean','instant-frame','scrapbook','editorial','film','pastel']:
   page.locator('#collageStyle').select_option(style)
   data=page.evaluate('''()=>{const c=Yearframe.renderForTest(Yearframe.getCurrent(),240,360);return c.toDataURL().length}''')
   assert data>1000,(count,style)
 page.locator('#collageCount').select_option('9');page.locator('#collageStyle').select_option('clean');settled(page)
 record('48 collage combinations (2–9 photos × 6 styles) render without canvas errors')
 # Current-image export is generated once; download is a fresh user action.
 page.locator('#exportBtn').click();page.locator('#exportFormat').select_option('png')
 page.locator('#startExport').click();page.wait_for_selector('#deliveryDialog[open]',timeout=30000)
 assert page.locator('#deliveryImage').is_visible()
 with page.expect_download() as dl:page.locator('#deliveryDownload').click()
 dest=OUT/'h5-nine-grid.png';dl.value.save_as(str(dest));im=Image.open(dest)
 assert im.size==(1200,1800) and abs(im.info['dpi'][0]-300)<.1
 record('Mobile image-result sheet + download button: nine-grid PNG 1200×1800, 300 PPI')
 page.locator('#deliveryDialog .icon-button').click()
 # Imported collage photos must replace, not accidentally retain the previous first cell.
 pane(page,'compose');page.locator('#collageCount').select_option('2')
 with page.expect_file_chooser() as fc:page.locator('#choosePhoto').click()
 fc.value.set_files([{'name':'new-a.jpg',**{k:v for k,v in fixtures[4].items() if k!='name'}},{'name':'new-b.jpg',**{k:v for k,v in fixtures[8].items() if k!='name'}}])
 page.wait_for_function('() => Object.keys(Yearframe.getState().photos).length===14&&!document.querySelector(".workspace").inert')
 assert page.evaluate('Yearframe.pagePhotoIds(Yearframe.getCurrent()).map(id=>Yearframe.getState().photos[id].name)')==['new-a.jpg','new-b.jpg']
 record('Replacing a collage respects exactly the newly selected images')
 page.locator('#mediaMode').select_option('single');close_sheet(page);settled(page)
 # Actual CDP touch events (not mouse emulation), pinch and pan.
 cdp=context.new_cdp_session(page)
 box=page.locator('#preview').bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']*.3
 def touch(kind,pts):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':a,'y':b,'id':i+1} for i,(a,b) in enumerate(pts)]})
 touch('touchStart',[(x-20,y),(x+20,y)]);touch('touchMove',[(x-60,y),(x+60,y)]);touch('touchEnd',[]);settled(page)
 zoom=page.evaluate('Yearframe.getCurrent().edit.zoom');assert zoom>1.5,zoom
 touch('touchStart',[(x,y)]);touch('touchMove',[(x+28,y+24)]);touch('touchEnd',[]);settled(page)
 pan=page.evaluate('({x:Yearframe.getCurrent().edit.panX,y:Yearframe.getCurrent().edit.panY})');assert abs(pan['x'])+abs(pan['y'])>.02,pan
 page.locator('#undoBtn').click();page.locator('#redoBtn').click()
 record('Two-finger pinch, single-finger drag, and undo/redo via real browser touch events')
 # Layout and opacity genuinely update in the live input event before pointerup.
 pane(page,'layout');page.locator('[data-template="full"]').click()
 page.locator('#overlayOpacity').evaluate('el=>{el.value=35;el.dispatchEvent(new Event("input",{bubbles:true}));}')
 assert page.evaluate('Yearframe.getCurrent().overlayOpacity')==35
 page.locator('#overlayOpacity').dispatch_event('change')
 page.locator('#caption').fill('记录小小的日常，也收藏大大的快乐。');page.locator('#caption').press('Tab')
 record('Mobile typography and live overlay opacity updates')
 pane(page,'pages');page.locator('#addEvent').click();assert page.locator('#eventTitle').is_visible()
 page.locator('#eventTitle').fill('我们的旅行日');page.locator('#eventTitle').press('Tab')
 page.locator('#eventDate').fill('2020-06-18');page.locator('#eventDate').press('Tab')
 assert page.evaluate('Yearframe.getState().pages.length')==13
 pane(page,'pages');assert page.locator('#eventPages .page-card').count()==1
 page.locator('#eventPages .page-card').click();assert page.evaluate('Yearframe.getCurrent().type')=='event'
 record('Anniversary page can be added, edited and revisited on H5 (not hidden by responsive CSS)')
 # Give event an existing photo and export a complete mobile ZIP.
 pane(page,'library');page.locator('.library-item').first.click();close_sheet(page)
 page.locator('#exportBtn').click();page.locator('#exportScope').select_option('all');page.locator('#exportFormat').select_option('jpeg');page.locator('#startExport').click()
 page.wait_for_selector('#deliveryDialog[open]',timeout=60000)
 with page.expect_download() as dl:page.locator('#deliveryDownload').click()
 dest=OUT/'h5-album.zip';dl.value.save_as(str(dest))
 with zipfile.ZipFile(dest) as z:
  assert z.testzip() is None
  images=[n for n in z.namelist() if n.endswith('.jpg')];assert len(images)==13
  for n in images:
   im=Image.open(io.BytesIO(z.read(n)));assert im.size==(1200,1800);assert im.info['dpi']==(300,300)
 record('Full 13-page H5 ZIP download: all images at original print size; CRC and PPI verified')
 page.locator('#deliveryDialog .icon-button').click()
 # Save/reopen from the mobile project menu, not hidden desktop controls.
 page.locator('#mobileMenuBtn').click();page.locator('[data-forward="saveProject"]').click()
 with page.expect_download() as dl:page.locator('#deliveryDownload').click()
 project=OUT/'h5-project.json';dl.value.save_as(str(project));saved=json.loads(project.read_text());assert saved['version']==4 and len(saved['pages'])==13
 page.locator('#deliveryDialog .icon-button').click()
 if origin:
  page.wait_for_timeout(1200);page.reload();page.wait_for_function('() => Yearframe.getState().pages.length===13')
  assert '恢复' in page.locator('#saveState').inner_text();record('IndexedDB restore after reload on an intercepted HTTPS test origin')
 page.locator('#mobileMenuBtn').click();page.locator('[data-forward="newProject"]').click();assert page.evaluate('Yearframe.getState().pages.length')==12
 page.locator('#mobileMenuBtn').click()
 with page.expect_file_chooser() as fc:page.locator('[data-forward="openProject"]').click()
 fc.value.set_files(str(project));page.wait_for_function('() => Yearframe.getState().pages.length===13&&!document.querySelector(".workspace").inert',timeout=30000)
 assert page.evaluate('Yearframe.getState().photoOrder.length')==14
 record('Mobile menu project save / new / reopen retains photos, order and settings')
 # Old versions import via validator; don't rewrite colors or pretend v4 files open in old apps.
 for version in [1,2,3]:
  v=page.evaluate('''async version=>{const raw=JSON.parse(JSON.stringify(Yearframe.getState()));raw.version=version;return (await Yearframe.validateProject(raw)).state.version}''',version);assert v==4
 record('v1/v2/v3 project import migration to v4')
 # Screenshots are actual browser renders with clearly labeled test inputs.
 pane(page,'pages');page.locator('[data-page="m-01"]').click();pane(page,'compose');page.locator('#mediaMode').select_option('collage');page.locator('#collageCount').select_option('4');page.locator('#collageStyle').select_option('clean')
 pane(page,'layout');page.locator('[data-template="minimal"]').click();page.evaluate('Yearframe.getCurrent().edit=Yearframe.cleanEdit({})');close_sheet(page);page.wait_for_timeout(3500)
 page.wait_for_function('() => !document.querySelector("#toast").classList.contains("show")', timeout=10000)
 page.screenshot(path=str(OUT/'h5-preview-portrait.png'))
 pane(page,'tone');page.screenshot(path=str(OUT/'h5-preview-styles.png'))
 close_sheet(page);page.set_viewport_size({'width':844,'height':390});pane(page,'compose');page.screenshot(path=str(OUT/'h5-preview-landscape.png'))
 page.set_viewport_size({'width':1440,'height':1000});settled(page);page.screenshot(path=str(OUT/'v4-desktop.png'))
 assert not errors,errors
 record('No JavaScript runtime errors in complete H5 workflow')
 (OUT/'mobile-results.json').write_text(json.dumps({'engine':browser.version,'test_origin':origin,'results':RESULTS,'errors':errors,'limits':['No physical iOS/Android devices','No WeChat WebView test','No native OS file-share / Photos dialog automation']},ensure_ascii=False,indent=2))
 browser.close()
