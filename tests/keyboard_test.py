"""Simulated layout-viewport keyboard resize; not an iOS keyboard integration test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,shutil
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('YEARFRAME_CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);pg.set_content((ROOT/'index.html').read_text());pg.wait_for_timeout(250)
 pg.locator('[data-mobile-tab="layout"]').click();pg.locator('#caption').focus();pg.wait_for_timeout(250)
 pg.set_viewport_size({'width':390,'height':420});pg.wait_for_timeout(350)
 data=pg.evaluate('''()=>{const r=document.querySelector('#caption').getBoundingClientRect(),p=document.querySelector('.m-open').getBoundingClientRect(),h=document.querySelector('.inspector-heading').getBoundingClientRect();return {keyboard:document.body.classList.contains('keyboard-open'),input:{top:r.top,bottom:r.bottom},panel:{top:p.top,bottom:p.bottom},headerBottom:h.bottom,active:document.activeElement.id}}''')
 print(data)
 assert data['keyboard'] and data['active']=='caption'
 assert data['input']['top']>=data['headerBottom'] and data['input']['bottom']<=data['panel']['bottom']
 pg.locator('#caption').fill('键盘避让测试');pg.locator('.inspector [data-sheet-close]').click();pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(250)
 assert not pg.evaluate('document.body.classList.contains("keyboard-open")')
 assert pg.locator('.mobile-dock').is_visible()
 print('PASS: simulated keyboard viewport resize, focused field visibility, restore after blur')
 b.close()
