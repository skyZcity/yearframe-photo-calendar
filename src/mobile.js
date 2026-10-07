/* H5 controller. Inserted in the app closure; no globals, libraries or network calls. */
const mobileQuery = window.matchMedia('(max-width: 1023px)');
let mobilePane = 'none', mobileExpanded = false, viewportRAF = 0;
let deliveredFile = null, deliveredUrl = null;
let baselineViewportWidth=window.innerWidth, baselineViewportHeight=window.innerHeight;
const mobileEnabled = () => mobileQuery.matches;
const mobileTitles = {pages:'月份与纪念日',library:'照片素材库',compose:'照片与拼图',tone:'色彩与风格',layout:'版式与日期'};
function setWorkBusy(value){
 document.querySelector('.workspace').inert=!!value;
 document.querySelector('.header-actions').inert=!!value;
 document.querySelector('.mobile-dock').inert=!!value;
}
function setMobilePane(pane='none'){
 if(!mobileEnabled())return;
 if(exportBusy||importing||!ready)return;
 if(!['none','pages','library','compose','tone','layout'].includes(pane))return;
 const old=document.activeElement;
 if(old&&/^(INPUT|TEXTAREA)$/.test(old.tagName))old.blur();
 mobilePane=pane;mobileExpanded=false;
 document.body.dataset.mobilePane=pane;
 document.body.classList.toggle('mobile-panel-open',pane!=='none');
 document.body.classList.remove('sheet-expanded');
 document.querySelector('.sidebar').classList.toggle('m-open',['pages','library'].includes(pane));
 document.querySelector('.inspector').classList.toggle('m-open',['compose','tone','layout'].includes(pane));
 document.querySelectorAll('[data-mobile-tab]').forEach(b=>{
  const active=b.dataset.mobileTab===pane;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
 });
 if(pane==='pages'||pane==='library'){
  tab(pane==='pages'?'pages':'photos');$('mobileSidebarTitle').textContent=mobileTitles[pane];
 }else if(pane!=='none')document.querySelector('.inspector-heading h3').textContent=mobileTitles[pane];
 document.querySelector('.inspector').scrollTop=0;
 document.querySelectorAll('[data-sheet-expand]').forEach(b=>{b.textContent='展开';b.setAttribute('aria-pressed','false');});
 refreshMobileViewport();requestPreview();scheduleThumbs();
 if(pane==='tone')renderPresetSamples();
}
function refreshMobileViewport(){
 if(viewportRAF)return;
 viewportRAF=requestAnimationFrame(()=>{
  viewportRAF=0;
  if(!mobileEnabled()){
   for(const prop of ['--app-height','--app-top'])document.documentElement.style.removeProperty(prop);
   document.body.classList.remove('keyboard-open');resizePreview();return;
  }
  const vv=window.visualViewport;
  // Do not cancel user page zoom: only track viewport size at its natural scale.
  if(vv&&Math.abs(vv.scale-1)>.04)return;
  const height=vv?vv.height:window.innerHeight;
  document.documentElement.style.setProperty('--app-height',Math.round(height)+'px');
  document.documentElement.style.setProperty('--app-top',Math.round(vv?vv.offsetTop:0)+'px');
  const active=document.activeElement;
  const editing=active&&/^(INPUT|TEXTAREA)$/.test(active.tagName)&&!['range','checkbox','file'].includes(active.type);
  if(Math.abs(baselineViewportWidth-window.innerWidth)>40){baselineViewportWidth=window.innerWidth;baselineViewportHeight=window.innerHeight;}
  if(!editing)baselineViewportHeight=Math.max(baselineViewportHeight,window.innerHeight);
  const keyboard=!!editing&&((window.innerHeight-height>130)||(baselineViewportHeight-height>150));
  document.body.classList.toggle('keyboard-open',keyboard);
  resizePreview();if(keyboard)requestAnimationFrame(keepFocusedFieldVisible);
 });
}
function keepFocusedFieldVisible(){
 const el=document.activeElement,panel=document.querySelector('.inspector.m-open');
 if(!panel||!panel.contains(el)||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return;
 const r=el.getBoundingClientRect(),pr=panel.getBoundingClientRect(),head=panel.querySelector('.inspector-heading').getBoundingClientRect();
 if(r.bottom>pr.bottom-20)panel.scrollTop+=r.bottom-pr.bottom+20;
 else if(r.top<head.bottom+12)panel.scrollTop-=head.bottom+12-r.top;
}
function syncMobileControls(){
 $('overlaySettings').classList.toggle('hidden',current().template!=='full');
 $('touchHint').textContent=current().mediaMode==='collage'?'拼图自动居中裁切 · 最多 9 张':'单指移动 · 双指缩放照片';
 if($('mobileMenuDialog').open)$('mobileSaveState').textContent=$('saveState').textContent;
}
function applyStyleFilter(category='all'){
 document.querySelectorAll('[data-style-filter]').forEach(b=>{
  const on=b.dataset.styleFilter===category;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
 });
 document.querySelectorAll('[data-preset]').forEach(b=>{
  const classic=PRESETS.some(p=>p.id===b.dataset.preset&&p.category==='classic');
  b.classList.toggle('hidden',category==='classic'?!classic:category==='creative'?(classic||b.dataset.preset==='original'):false);
 });
}
function bindMobileUI(){
 document.querySelectorAll('[data-mobile-tab]').forEach(b=>b.onclick=()=>setMobilePane(mobilePane===b.dataset.mobileTab?'none':b.dataset.mobileTab));
 document.querySelectorAll('[data-sheet-close]').forEach(b=>b.onclick=()=>{
  const pane=mobilePane;setMobilePane('none');document.querySelector(`[data-mobile-tab="${pane}"]`)?.focus({preventScroll:true});
 });
 document.querySelectorAll('[data-sheet-expand]').forEach(b=>b.onclick=()=>{
  mobileExpanded=!mobileExpanded;document.body.classList.toggle('sheet-expanded',mobileExpanded);
  document.querySelectorAll('[data-sheet-expand]').forEach(btn=>{btn.textContent=mobileExpanded?'缩小':'展开';btn.setAttribute('aria-pressed',String(mobileExpanded));});resizePreview();
 });
 $('canvasStage').addEventListener('click',e=>{
  if(!mobileEnabled()||mobilePane==='none')return;
  if(e.target.closest('.canvas-tools'))return;
  setMobilePane('none');
 });
 $('mobileMenuBtn').onclick=()=>{$('mobileSaveState').textContent=$('saveState').textContent;$('mobileMenuDialog').showModal();};
 document.querySelectorAll('[data-forward]').forEach(b=>b.onclick=()=>{
  $('mobileMenuDialog').close();$(b.dataset.forward).click();
 });
 document.querySelectorAll('[data-style-filter]').forEach(b=>b.onclick=()=>applyStyleFilter(b.dataset.styleFilter));
 const switchBreakpoint=()=>{
  document.body.classList.remove('mobile-panel-open','sheet-expanded','keyboard-open');
  document.querySelector('.sidebar').classList.remove('m-open');document.querySelector('.inspector').classList.remove('m-open');
  mobilePane='none';mobileExpanded=false;document.body.dataset.mobilePane='none';
  document.querySelectorAll('[data-mobile-tab]').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});
  document.querySelector('.inspector-heading h3').textContent='创作面板';
  refreshMobileViewport();requestPreview();renderPresetSamples();
 };
 if(mobileQuery.addEventListener)mobileQuery.addEventListener('change',switchBreakpoint);else mobileQuery.addListener(switchBreakpoint);
 window.addEventListener('resize',refreshMobileViewport);
 if(window.visualViewport){visualViewport.addEventListener('resize',refreshMobileViewport);visualViewport.addEventListener('scroll',refreshMobileViewport);}
 document.addEventListener('focusin',()=>{refreshMobileViewport();setTimeout(keepFocusedFieldVisible,180);});
 document.addEventListener('focusout',()=>setTimeout(refreshMobileViewport,120));
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&mobilePane!=='none'&&!document.querySelector('dialog[open]'))setMobilePane('none');
 });
 $('deliveryShare').onclick=async()=>{
  if(!deliveredFile||!navigator.share)return;
  try{await navigator.share({files:[deliveredFile],title:'岁映相册日历'});$('deliveryStatus').textContent='已交给系统分享。是否已保存，请以所选应用为准。';}
  catch(e){$('deliveryStatus').textContent=e.name==='AbortError'?'已取消分享。文件仍可保存。':'此环境无法分享该文件，请使用「保存文件」或「打开原图」。';}
 };
 $('deliveryDownload').addEventListener('click',()=>{$('deliveryStatus').textContent='已请求浏览器保存；请在浏览器下载记录或“文件”中查看。';});
 refreshMobileViewport();
}
function clearDelivery(){
 if(deliveredUrl){URL.revokeObjectURL(deliveredUrl);deliveredUrl=null;}
 deliveredFile=null;$('deliveryImage').removeAttribute('src');
}
function downloadBlob(blob,name){
 if(!mobileEnabled()){downloadBlobDirect(blob,name);return;}
 clearDelivery();deliveredFile=new File([blob],name,{type:blob.type||'application/octet-stream'});deliveredUrl=URL.createObjectURL(blob);
 const image=/^image\//.test(blob.type);
 $('deliveryName').textContent=name;
 $('deliveryTitle').textContent=image?'原图已生成':'文件已生成';
 $('deliveryMeta').textContent=`${(blob.size/1024/1024).toFixed(2)} MB · ${image?'保留打印尺寸及分辨率':name.endsWith('.zip')?'ZIP 相册，需要解压':'项目备份，含私人照片'}`;
 $('deliveryDownload').href=deliveredUrl;$('deliveryDownload').download=name;
 $('deliveryImage').classList.toggle('hidden',!image);$('deliveryOpen').classList.toggle('hidden',!image);
 if(image){$('deliveryImage').src=deliveredUrl;$('deliveryOpen').href=deliveredUrl;}
 let canShare=false;
 try{canShare=!!(window.isSecureContext&&navigator.share&&navigator.canShare&&navigator.canShare({files:[deliveredFile]}));}catch(_){}
 $('deliveryShare').classList.toggle('hidden',!canShare);
 $('deliveryHint').textContent=image?'点击「保存文件」，或长按上方原图使用浏览器的保存功能。系统相册入口取决于设备；不要用截图代替原图打印。':name.endsWith('.zip')?'保存 ZIP 后，在手机的文件管理器中解压。每张月历或纪念日都是独立图片。':'请保留完整 JSON 文件；在本应用「打开已有项目」中导入即可继续编辑。不要公开分享这个备份。';
 $('deliveryStatus').textContent=canShare?'可使用系统分享。':'此环境未提供文件分享，仍可保存文件。';
 if($('exportDialog').open)$('exportDialog').close();
 if(!$('deliveryDialog').open)$('deliveryDialog').showModal();
 $('deliveryDialog').scrollTop=0;
}
/* Shared pointer controller: one gesture = one undo item. A single remaining
 * finger after a pinch rebases, preventing a jump to its old drag anchor. */
function bindH5Crop(){
 const canvas=$('preview'),points=new Map();let gesture=null,pendingTap=null;
 const getPhoto=()=>state.photos[current().photoId];
 const rebase=()=>{
  if(!points.size||!getPhoto())return;
  const p=current(),r=layout(p,canvas.width,canvas.height).photo,ph=getPhoto(),items=[...points.values()];
  const mid=items.length>1?{x:(items[0].x+items[1].x)/2,y:(items[0].y+items[1].y)/2}:items[0];
  gesture={page:p.id,edit:{...p.edit},rect:r,start:mid,distance:items.length>1?Math.hypot(items[0].x-items[1].x,items[0].y-items[1].y):0,g:cropGeometry(ph.width,ph.height,r.w,r.h,p.edit)};
 };
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||exportBusy||importing||!ready)return;
  const pt=pointOnCanvas(e);if(!points.size&&!hitPhoto(pt))return;
  if(current().mediaMode==='collage'){if(!pageHasPhoto(current()))pendingTap={id:e.pointerId,pt};return;}
  if(!getPhoto()){pendingTap={id:e.pointerId,pt};return;}
  e.preventDefault();if(points.size>=2)return;
  if(!points.size)checkpoint();points.set(e.pointerId,pt);canvas.setPointerCapture(e.pointerId);rebase();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId)||!gesture||current().id!==gesture.page)return;
  points.set(e.pointerId,pointOnCanvas(e));const p=current(),items=[...points.values()],a=gesture,r=a.rect;
  if(items.length===1){const dx=items[0].x-a.start.x,dy=items[0].y-a.start.y,g=a.g;p.edit.panX=g.availableU?clamp(a.edit.panX+(g.c*dx+g.sn*dy)/g.availableU,-1,1):0;p.edit.panY=g.availableV?clamp(a.edit.panY+(-g.sn*dx+g.c*dy)/g.availableV,-1,1):0;}
  else{
   const middle={x:(items[0].x+items[1].x)/2,y:(items[0].y+items[1].y)/2};
   const distance=Math.hypot(items[0].x-items[1].x,items[0].y-items[1].y);
   p.edit.zoom=clamp(a.edit.zoom*distance/Math.max(1,a.distance),1,4);
   const ph=getPhoto(),g=cropGeometry(ph.width,ph.height,r.w,r.h,p.edit),k=p.edit.zoom/a.edit.zoom;
   const dx=middle.x-r.x-r.w/2-k*(a.start.x-r.x-r.w/2-a.g.dx),dy=middle.y-r.y-r.h/2-k*(a.start.y-r.y-r.h/2-a.g.dy);
   p.edit.panX=g.availableU?clamp((g.c*dx+g.sn*dy)/g.availableU,-1,1):0;p.edit.panY=g.availableV?clamp((-g.sn*dx+g.c*dy)/g.availableV,-1,1):0;
  }
  $('zoom').value=p.edit.zoom;$('zoomValue').textContent=formatEdit('zoom',p.edit.zoom);invalidate();requestPreview();
 });
 const finish=e=>{
  if(pendingTap&&e.pointerId===pendingTap.id){const pt=pointOnCanvas(e);if(e.type==='pointerup'&&Math.hypot(pt.x-pendingTap.pt.x,pt.y-pendingTap.pt.y)<9)choosePhotos();pendingTap=null;}
  if(!points.has(e.pointerId))return;
  points.delete(e.pointerId);try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch(_){}
  if(points.size)rebase();else{gesture=null;scheduleSave();scheduleThumbs();renderPresetSamples();}
 };
 ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,finish));
 window.addEventListener('blur',()=>{if(points.size){points.clear();gesture=null;scheduleSave();}pendingTap=null;});
 canvas.addEventListener('dblclick',e=>{if(!mobileEnabled()&&hitPhoto(pointOnCanvas(e)))choosePhotos();});
 canvas.addEventListener('wheel',e=>{
  if(!hitPhoto(pointOnCanvas(e))||current().mediaMode==='collage'||!getPhoto()||exportBusy||importing)return;
  e.preventDefault();if(!wheelTimer)checkpoint();current().edit.zoom=clamp(current().edit.zoom*Math.exp(-e.deltaY*.0015),1,4);
  invalidate();syncControls();requestPreview();clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{wheelTimer=null;scheduleSave();},300);
 },{passive:false});
 for(const node of [$('canvasStage'),$('choosePhoto')]){
  node.addEventListener('dragover',e=>{e.preventDefault();node.classList.add('drag-highlight');});
  node.addEventListener('dragleave',()=>node.classList.remove('drag-highlight'));
  node.addEventListener('drop',e=>{e.preventDefault();node.classList.remove('drag-highlight');importPhotos(e.dataTransfer.files,'current');});
 }
}
