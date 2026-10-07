"""Browser regression for neutral preset naming. No production API calls or private photos."""
from pathlib import Path
import base64, functools, http.server, json, re, struct, subprocess, threading, zipfile
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'tests'/'outputs'; OUT.mkdir(exist_ok=True)
PREVIEW=ROOT/'previews'; PREVIEW.mkdir(exist_ok=True)
subprocess.run(['node','scripts/build-workers.mjs'],cwd=ROOT,check=True)
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(ROOT/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
ALIASES={'leica-classic':'rich-classic','leica-vivid':'vivid-color','leica-agile':'bright-lively','leica-mono':'deep-mono','fuji-chrome':'documentary-muted','fuji-negative':'vintage-negative','fuji-soft':'soft-color','hasselblad-clean':'natural-clear','ins-airy':'airy-clear','morandi-soft':'muted-mist'}
BANNED=re.compile(r'徕卡|富士|哈苏|拍立得|莫兰迪|leica|fuji|hasselblad|polaroid|Ins\s*风',re.I)
results=[]

def record(name):
    results.append(name);print('PASS:',name,flush=True)

def ready(page):
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function("window.Yearframe && !document.querySelector('.workspace').inert",timeout=30000)
    page.evaluate('document.fonts.ready')

def isolated(context):
    context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())

def check_png(path):
    data=path.read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II',data[16:24])==(1200,1800)
    pos=8;density=None
    while pos+12<=len(data):
        n=struct.unpack('>I',data[pos:pos+4])[0]
        if data[pos+4:pos+8]==b'pHYs':density=struct.unpack('>IIB',data[pos+8:pos+17])
        pos+=12+n
    assert density==(11811,11811,1),density

try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
    isolated(ctx);page=ctx.new_page();errors=[];page.on('pageerror',lambda error: errors.append(str(error)))
    ready(page)
    assert page.locator('[data-preset]').count()==21
    assert not BANNED.search(page.locator('body').inner_text())
    assert page.locator('#calLang').count()==1
    assert page.locator('#openaiDialog').count()==1
    assert page.evaluate("typeof Yearframe.isHeicFile==='function' && typeof Yearframe.convertHeicToJpegDataUrl==='function'")
    record('Desktop starts with 21 neutral presets; language, optional API and HEIC interfaces retained')
    raw=page.evaluate("""()=>{const s=JSON.parse(JSON.stringify(Yearframe.getState()));const c=document.createElement('canvas');c.width=240;c.height=160;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,240,160);g.addColorStop(0,'#8ca9a0');g.addColorStop(1,'#edd2ab');x.fillStyle=g;x.fillRect(0,0,240,160);const data=c.toDataURL('image/png');s.year=2026;s.calLang='ja';s.showLangSwitch=true;s.bilingualMonthStyle='sub';s.photoOrder=['fixtureA','fixtureB'];s.photos={fixtureA:{id:'fixtureA',name:'测试素材一.png',width:240,height:160,data},fixtureB:{id:'fixtureB',name:'测试素材二.png',width:240,height:160,data}};s.pages.forEach(p=>{p.photoId='fixtureA';p.photoIds=[];p.mediaMode='single';p.caption='保留我的寄语';p.textStyle='wabi';p.edit.zoom=1.5;p.edit.exposure=.25;});s.pages[0].mediaMode='collage';s.pages[0].photoIds=['fixtureA','fixtureB'];s.pages[0].collageCount=2;s.pages[0].collageStyle='polaroid';s.pages.push({...JSON.parse(JSON.stringify(s.pages[1])),id:'memoryTest',type:'event',month:null,title:'周年测试',date:'2020-02-17',repeat:true,markStyle:'sketch'});return s;}""")
    for p,old in zip(raw['pages'],ALIASES):p['edit']['preset']=old
    for version in [1,2,3,4,5]:
        raw['version']=version
        migrated=page.evaluate('async raw=>(await Yearframe.validateProject(raw)).state',raw)
        assert len(migrated['pages'])==13
        assert [p['edit']['preset'] for p in migrated['pages'][:10]]==list(ALIASES.values())
        assert migrated['pages'][0]['collageStyle']=='instant-frame'
        assert migrated['calLang']=='ja' and migrated['showLangSwitch'] is True
        assert migrated['photoOrder']==['fixtureA','fixtureB']
        assert migrated['photos']['fixtureA']['data']==raw['photos']['fixtureA']['data']
        assert all(p['caption']=='保留我的寄语' and p['textStyle']=='wabi' and p['edit']['zoom']==1.5 and p['edit']['exposure']==.25 for p in migrated['pages'])
    record('All v1-v5 imports migrate 10 preset aliases and collage alias without losing photos or settings')
    page.locator('#projectInput').set_input_files({'name':'compatibility.yearframe.json','mimeType':'application/json','buffer':json.dumps(raw,ensure_ascii=False).encode()})
    page.wait_for_function("!!Yearframe.getState().photos.fixtureA && !document.querySelector('.workspace').inert",timeout=30000)
    with page.expect_download() as event:page.locator('#saveProject').click()
    backup=OUT/'neutral-project.json';event.value.save_as(backup)
    saved=json.loads(backup.read_text());assert saved['pages'][0]['edit']['preset']=='rich-classic'
    assert saved['pages'][0]['collageStyle']=='instant-frame'
    assert not any(p['edit']['preset'] in ALIASES for p in saved['pages']), [p['edit']['preset'] for p in saved['pages']]
    record('Saved project uses neutral IDs and keeps synthetic photo bytes')
    page.locator('#exportBtn').click();page.locator('#exportScope').select_option('current');page.locator('#exportFormat').select_option('png');page.locator('#exportPpi').select_option('300')
    with page.expect_download(timeout=90000) as event:page.locator('#startExport').click()
    png=OUT/'neutral-300ppi.png';event.value.save_as(png);check_png(png)
    record('Current collage exports a 1200x1800 PNG with 300 PPI density')
    page.locator('#exportScope').select_option('all');page.locator('#exportFormat').select_option('jpeg')
    with page.expect_download(timeout=150000) as event:page.locator('#startExport').click()
    output=OUT/'neutral-album.zip';event.value.save_as(output)
    with zipfile.ZipFile(output) as z:
        assert len([n for n in z.namelist() if n.endswith('.jpg')])==13
        manifest=json.loads(z.read('导出清单.json'))
        assert manifest['pages'][0]['preset']=='rich-classic'
        assert manifest['pages'][0]['collageStyle']=='instant-frame'
        assert not BANNED.search(z.read('打印说明.txt').decode())
        assert not any(p['preset'] in ALIASES for p in manifest['pages'])
    record('13-page ZIP preserves calendar plus anniversary and neutral print notes/manifest')
    assert not errors,errors
    ctx.close()

    # Fresh contexts use only the application's placeholder, not any user photos.
    desk=browser.new_context(viewport={'width':1440,'height':1000});isolated(desk);dp=desk.new_page();ready(dp)
    dp.evaluate("document.querySelector('.inspector').scrollTop=document.querySelector('#stylePanel').offsetTop-90")
    dp.screenshot(path=str(PREVIEW/'desktop.png'))
    dp.screenshot(path=str(PREVIEW/'comparison.png'))
    mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
    isolated(mobile);mp=mobile.new_page();ready(mp)
    mp.screenshot(path=str(PREVIEW/'mobile-portrait.png'))
    mp.locator('[data-mobile-tab="tone"]').click()
    mp.locator('[data-style-filter="classic"]').click();assert mp.locator('.preset:not(.hidden)').count()==8
    mp.locator('[data-style-filter="creative"]').click();assert mp.locator('.preset:not(.hidden)').count()==12
    mp.locator('[data-style-filter="all"]').click();assert mp.locator('.preset:not(.hidden)').count()==21
    assert not BANNED.search(mp.locator('body').inner_text())
    assert mp.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    mp.screenshot(path=str(PREVIEW/'mobile-styles.png'))
    mp.set_viewport_size({'width':844,'height':390});mp.wait_for_timeout(250)
    mp.screenshot(path=str(PREVIEW/'mobile-landscape.png'))
    record('Mobile neutral category counts 8/12/21; portrait and landscape screenshots refreshed')
    images=['data:image/png;base64,'+base64.b64encode((PREVIEW/name).read_bytes()).decode() for name in ['desktop.png','mobile-styles.png']]
    composite=dp.evaluate('''async sources=>{const images=await Promise.all(sources.map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;})));const c=document.createElement('canvas');c.width=images[0].width+images[1].width;c.height=Math.max(...images.map(i=>i.height));const x=c.getContext('2d');x.fillStyle='#FAF7F2';x.fillRect(0,0,c.width,c.height);x.drawImage(images[0],0,0);x.drawImage(images[1],images[0].width,0);return c.toDataURL('image/png').split(',')[1];}''',images)
    (PREVIEW/'comparison.png').write_bytes(base64.b64decode(composite))
    mobile.close();desk.close();browser.close()
finally:
    server.shutdown()
Path(OUT/'preset-naming-results.json').write_text(json.dumps({'passed':results,'total':len(results)},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'passed':len(results)},ensure_ascii=False))
