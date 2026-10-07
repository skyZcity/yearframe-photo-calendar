import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(path.join(root,p),'utf8');
const full=read('src/app.js');
const source=full.slice(full.indexOf('/* Yearframe /'));
function declaration(name){
 const match=source.match(new RegExp('const '+name+'\\s*=([\\s\\S]*?);\\n'));
 assert.ok(match,`Missing declaration ${name}`);return 'const '+name+' ='+match[1]+';';
}
function fn(name){
 const match=source.match(new RegExp('function '+name+'\\([^]*?\\n}'));
 assert.ok(match,`Missing function ${name}`);return match[0];
}
const clean=source.match(/^function cleanEdit\([^\n]+/m)?.[0];
assert.ok(clean,'cleanEdit must be present');
const context=vm.createContext({});
vm.runInContext([
 'const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));',
 ...['PRESETS','COLLAGE_STYLES','EDIT_DEFAULT','LEGACY_PRESET_IDS','LEGACY_COLLAGE_IDS'].map(declaration),
 fn('normalizePresetId'),fn('normalizeCollageStyleId'),clean,
 'globalThis.api={PRESETS,COLLAGE_STYLES,LEGACY_PRESET_IDS,normalizePresetId,normalizeCollageStyleId,cleanEdit};'
].join('\n'),context);
const api=context.api;
const plain=value=>JSON.parse(JSON.stringify(value));
const restricted=/leica|fuji(?:film)?|hasselblad|polaroid|ins-airy|morandi|徕卡|富士|哈苏|拍立得|莫兰迪|Ins\s*风/i;

test('21 unique neutral preset identifiers and display names',()=>{
 assert.equal(api.PRESETS.length,21);
 assert.equal(new Set(api.PRESETS.map(p=>p.id)).size,21);
 for(const p of api.PRESETS)assert.equal(restricted.test(JSON.stringify(p)),false,p.id);
});
test('all legacy identifiers migrate and remain idempotent',()=>{
 assert.equal(Object.keys(api.LEGACY_PRESET_IDS).length,10);
 for(const [old,id] of Object.entries(api.LEGACY_PRESET_IDS)){
  assert.equal(api.normalizePresetId(old),id);
  assert.equal(api.normalizePresetId(id),id);
  assert.equal(api.cleanEdit({preset:old}).preset,id);
 }
});
test('unknown identifiers and prototype properties fail safely',()=>{
 for(const id of [undefined,null,{},[],7,'unknown','__proto__','constructor','toString']){
  assert.equal(api.normalizePresetId(id),'original');
  assert.equal(api.normalizeCollageStyleId(id),'clean');
 }
 assert.equal(api.cleanEdit(null).preset,'original');
});
test('tone parameters exactly match the pre-migration baseline',()=>{
 const fixture=JSON.parse(read('tests/fixtures/preset-tone-baseline.json'));
 for(const preset of api.PRESETS){
  const tone=Object.fromEntries(Object.entries(preset).filter(([k])=>!['id','name','short','category','description'].includes(k)));
  assert.deepEqual(plain(tone),fixture[preset.id],preset.id);
 }
});
test('import keeps crop, rotation and manual tone adjustments',()=>{
 const input={preset:'leica-vivid',zoom:1.8,panX:.3,panY:-.4,rotation:90,straighten:2.5,flipX:-1,strength:67,exposure:.4,contrast:12,saturation:-9,temp:4,tint:3,highlights:-8,shadows:7,grain:2,vignette:4};
 assert.deepEqual(plain(api.cleanEdit(input)),{...input,preset:'vivid-color'});
});
test('classic grouping no longer depends on brand prefixes',()=>{
 assert.equal(api.PRESETS.filter(p=>p.category==='classic').length,8);
 assert.equal(api.PRESETS.filter(p=>p.category==='creative').length,12);
 assert.equal(api.PRESETS.filter(p=>p.category==='natural').length,1);
 const mobile=read('src/mobile.js');
 assert.ok(mobile.includes("p.category==='classic'"));
 assert.equal(/leica|fuji|hasselblad|category==='camera'/i.test(mobile),false);
});
test('neutral collage layout accepts its old serialized key',()=>{
 assert.equal(api.normalizeCollageStyleId('polaroid'),'instant-frame');
 assert.equal(api.normalizeCollageStyleId('instant-frame'),'instant-frame');
 assert.equal(Object.keys(api.COLLAGE_STYLES).length,6);
 assert.equal(api.COLLAGE_STYLES['instant-frame'].label,'留白相框');
 assert.equal(api.COLLAGE_STYLES['instant-frame'].instantFrame,true);
});
test('product UI, docs and runtime contain no old branding outside import aliases',()=>{
 const withoutAliases=source
  .replace(/const LEGACY_PRESET_IDS = Object\.freeze\([\s\S]*?\);/,'')
  .replace(/const LEGACY_COLLAGE_IDS = Object\.freeze\([\s\S]*?\);/,'');
 for(const [name,text] of [['app runtime',withoutAliases],...['src/shell.html','src/mobile.js','README.md','MOBILE_GUIDE.md','PRESET_NAMING.md'].map(f=>[f,read(f)])]){
  assert.equal(restricted.test(text),false,name);
 }
 assert.ok(read('src/shell.html').includes('不表示任何第三方品牌的授权、合作或认证'));
});
test('project validation and export metadata use neutral identifiers',()=>{
 assert.ok(source.includes('e.preset=normalizePresetId(edit.preset);'));
 assert.ok(source.includes('collageStyle:normalizeCollageStyleId(p.collageStyle)'));
 assert.ok(source.includes('preset:normalizePresetId(p.edit.preset)'));
 assert.equal(source.includes('农历/节假日已标注'),false);
});
