"""Calendar, crop coverage, batch assignment and new-project regression tests."""
from pathlib import Path
import json, os, shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tests' / 'outputs'
PHOTO = OUT / 'diagnostic.jpg'
if not PHOTO.exists():
    raise SystemExit('Run tests/smoke_test.py first to create the diagnostic fixture.')
results = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('YEARFRAME_CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    page.set_default_timeout(6000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda req: requests.append(req.url))
    page.on('dialog', lambda dialog: dialog.accept())
    page.set_content((ROOT / 'index.html').read_text())
    page.wait_for_timeout(600)
    data = page.evaluate('''() => {
      let tested=0;
      for(let y=1900;y<=2100;y++)for(let m=1;m<=12;m++)for(let ws=0;ws<=1;ws++){
        const g=Yearframe.monthGrid(y,m,ws),n=Yearframe.getDays(y,m),days=g.filter(Boolean);
        if(g.length!==42||days.length!==n||days.some((d,i)=>d!==i+1))throw Error('Invalid month '+y+'-'+m);
        for(let i=0;i<42;i++)if(g[i]!==null&&new Date(Date.UTC(y,m-1,g[i])).getUTCDay()!==(i+ws)%7)throw Error('Invalid weekday');
        tested++;
      }
      let cases=0;
      const angles=[0,0.1,15,30,60,89.9,90,120,180,210,270,300,359.9];
      for(const [iw,ih] of [[200,400],[400,200],[200,200],[4000,800]])for(const [w,h]of [[1200,1800],[1800,1200],[1056,936]])for(const a of angles)for(const zoom of [1,1.5,4])for(const px of [-1,0,1])for(const py of [-1,0,1]){
        const g=Yearframe.cropGeometry(iw,ih,w,h,{rotation:a,straighten:0,zoom,panX:px,panY:py});
        for(const x of [-w/2,w/2])for(const y of [-h/2,h/2]){
          const X=x-g.dx,Y=y-g.dy,u=(g.c*X+g.sn*Y)/g.scale,v=(-g.sn*X+g.c*Y)/g.scale;
          if(Math.abs(u)>iw/2+1e-7||Math.abs(v)>ih/2+1e-7)throw Error('Uncovered frame corner');
        }cases++;
      }
      return {months:tested,crops:cases};
    }''')
    results.append(f"PASS: all {data['months']} month/week-start combinations, years 1900–2100")
    results.append(f"PASS: all four corners covered in {data['crops']} rotated, zoomed and panned crop cases")
    edit = page.evaluate("Yearframe.cleanEdit({zoom:99,panX:-99,rotation:45,preset:'unknown',contrast:999})")
    assert edit['zoom'] == 4 and edit['panX'] == -1 and edit['rotation'] == 0 and edit['preset'] == 'original' and edit['contrast'] == 50
    results.append('PASS: imported editor values are clamped and unsupported presets rejected')
    page.locator('#photosTab').click()
    with page.expect_file_chooser() as fc:
        page.locator('#importPhotos').click()
    fc.value.set_files([{'name': name, 'mimeType': 'image/jpeg', 'buffer': PHOTO.read_bytes()} for name in ['12.jpg', '2.jpg', '1.jpg']])
    page.wait_for_timeout(1000)
    assert page.evaluate('Yearframe.getState().pages.every(p=>!p.photoId)')
    page.locator('#autoAssign').click()
    names = page.evaluate('Yearframe.getState().pages.slice(0,3).map(p=>Yearframe.getState().photos[p.photoId].name)')
    assert names == ['1.jpg', '2.jpg', '12.jpg'], names
    page.locator('#autoAssign').click()
    assert page.evaluate('Yearframe.getState().pages.filter(p=>p.photoId).length') == 3
    results.append('PASS: natural filename batch assignment, no overwrite or repeated reuse')
    page.locator('#zoom').evaluate("el=>{el.value=2;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}")
    page.wait_for_timeout(200)
    r=page.locator('#preview').bounding_box()
    x,y=r['x']+r['width']*.5,r['y']+r['height']*.25
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+80,y+55,steps=8);page.mouse.up()
    pan=page.evaluate('({x:Yearframe.getCurrent().edit.panX,y:Yearframe.getCurrent().edit.panY})')
    assert abs(pan['x'])>0.01 and abs(pan['y'])>0.01 and max(abs(pan['x']),abs(pan['y']))<=1
    results.append('PASS: pointer drag adjusts crop and clamps pan')
    page.locator('#newProject').click()
    assert page.evaluate('Yearframe.getState().pages.length') == 12
    assert page.evaluate('Object.keys(Yearframe.getState().photos).length') == 0
    results.append('PASS: explicit new-project confirmation resets the local workspace')
    assert not errors, errors
    assert not requests, requests
    results.append('PASS: no JavaScript runtime errors and no network requests in mounted-HTML tests')
    print('\n'.join(results))
    (OUT/'edge-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
    browser.close()
