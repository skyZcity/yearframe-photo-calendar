from pathlib import Path
p=Path('.maintenance/neutralize.py'); t=p.read_text()
a="for file in Path('tests').glob('*.py'):\n    text=file.read_text()"
b="for file in Path('tests').glob('*.py'):\n    if file.name == 'preset-naming-browser.py': continue\n    text=file.read_text()"
assert a in t
t=t.replace(a,b);p.write_text(t)
p=Path('tests/preset-naming-browser.py');t=p.read_text()
t=t.replace('\n finally:\n    pass\nexcept BaseException:\n    raise\n','\n')
t=t.replace("assert not any(p['edit']['preset'] in ALIASES for p in saved['pages'])", "assert not any(p['edit']['preset'] in ALIASES for p in saved['pages']), [p['edit']['preset'] for p in saved['pages']]")
t=t.replace("    mobile.close();desk.close();browser.close()", """    images=['data:image/png;base64,'+base64.b64encode((PREVIEW/name).read_bytes()).decode() for name in ['desktop.png','mobile-styles.png']]
    composite=dp.evaluate('''async sources=>{const images=await Promise.all(sources.map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;})));const c=document.createElement('canvas');c.width=images[0].width+images[1].width;c.height=Math.max(...images.map(i=>i.height));const x=c.getContext('2d');x.fillStyle='#FAF7F2';x.fillRect(0,0,c.width,c.height);x.drawImage(images[0],0,0);x.drawImage(images[1],images[0].width,0);return c.toDataURL('image/png').split(',')[1];}''',images)
    (PREVIEW/'comparison.png').write_bytes(base64.b64decode(composite))
    mobile.close();desk.close();browser.close()""")
p.write_text(t)
