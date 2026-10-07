from pathlib import Path
import re, json, subprocess, hashlib

BASE = '9e439d463069a0bc676bfd01c48d5d8dc00666c1'
app = Path('src/app.js')
raw = app.read_bytes()
original = subprocess.check_output(['git','show',BASE+':src/app.js'])
assert raw == original, 'Source changed since audit; inspect before retrying'
offset = raw.index(b'/* Yearframe /')
prefix, core = raw[:offset], raw[offset:].decode('utf-8')

# Legacy keys are accepted only at the project/import boundary. New values are neutral.
rows = [
 ('leica-classic','rich-classic','徕卡风 · 经典','徕卡经典','经典 · 浓郁','经典浓郁'),
 ('leica-vivid','vivid-color','徕卡风 · 鲜艳','徕卡鲜艳','浓彩 · 鲜明','浓彩鲜明'),
 ('leica-agile','bright-lively','徕卡风 · 灵动','徕卡灵动','灵动 · 明亮','灵动明亮'),
 ('leica-mono','deep-mono','徕卡风 · 黑白','徕卡黑白','深调 · 黑白','深调黑白'),
 ('fuji-chrome','documentary-muted','富士风 · 纪实','富士纪实','低饱和 · 纪实','低饱和纪实'),
 ('fuji-negative','vintage-negative','富士风 · 负片','富士负片','复古 · 负片','复古负片'),
 ('fuji-soft','soft-color','富士风 · 柔彩','富士柔彩','柔和 · 彩色','柔和彩色'),
 ('hasselblad-clean','natural-clear','哈苏风 · 清透','哈苏清透','自然 · 清透','自然清透'),
 ('ins-airy','airy-clear','Ins 风 · 清透','Ins清透','明亮 · 清透','明亮清透'),
 ('morandi-soft','muted-mist','莫兰迪 · 柔雾','莫兰迪','低彩 · 柔雾','低彩柔雾'),
]

def presets(text):
    match=re.search(r'const PRESETS = (\[[\s\S]*?\n\]);',text)
    assert match, 'Preset block not found'
    return json.loads(subprocess.check_output(['node','-e','const vm=require("node:vm"),fs=require("node:fs");console.log(JSON.stringify(vm.runInNewContext(fs.readFileSync(0,"utf8"),{})));'],input=('('+match.group(1)+')').encode()))

before=presets(core)
for old,new,old_name,old_short,new_name,new_short in rows:
    for a,b in [("id:'"+old+"'","id:'"+new+"'"),("name:'"+old_name+"'","name:'"+new_name+"'"),("short:'"+old_short+"'","short:'"+new_short+"'")]:
        assert core.count(a)==1, f'Expected one preset field: {a}'
        core=core.replace(a,b)
for p in presets(core):
    category='natural' if p['id']=='original' else 'classic' if p['id'] in [r[1] for r in rows[:8]] else 'creative'
    core=core.replace("id:'"+p['id']+"',","id:'"+p['id']+"',category:'"+category+"',",1)
core=core.replace('旅行热门风','旅行清凉感')

aliases={r[0]:r[1] for r in rows}
helper='''// Compatibility identifiers only. Never use these keys as display names or new exports.
const LEGACY_PRESET_IDS = Object.freeze(%s);
const LEGACY_COLLAGE_IDS = Object.freeze({polaroid:'instant-frame'});
function normalizePresetId(id) {
 const key=typeof id==='string'&&Object.hasOwn(LEGACY_PRESET_IDS,id)?LEGACY_PRESET_IDS[id]:id;
 return PRESETS.some(p=>p.id===key)?key:'original';
}
function normalizeCollageStyleId(id) {
 const key=typeof id==='string'&&Object.hasOwn(LEGACY_COLLAGE_IDS,id)?LEGACY_COLLAGE_IDS[id]:id;
 return typeof key==='string'&&Object.hasOwn(COLLAGE_STYLES,key)?key:'clean';
}
''' % json.dumps(aliases,ensure_ascii=False,indent=1)
assert core.count('const TEXT_STYLES = {')==1
core=core.replace('const TEXT_STYLES = {',helper+'const TEXT_STYLES = {',1)
a="e.preset=PRESETS.some(p=>p.id===edit.preset)?edit.preset:'original';"
assert core.count(a)==1
core=core.replace(a,'e.preset=normalizePresetId(edit.preset);')
a="collageStyle:Object.hasOwn(COLLAGE_STYLES,p.collageStyle)?p.collageStyle:'clean'"
assert core.count(a)==1
core=core.replace(a,'collageStyle:normalizeCollageStyleId(p.collageStyle)')
core=core.replace("polaroid:{label:'拍立得'","'instant-frame':{label:'留白相框'")
core=core.replace('polaroid:true','instantFrame:true').replace('style.polaroid','style.instantFrame')
core=core.replace('preset:p.edit.preset','preset:normalizePresetId(p.edit.preset)')
core=core.replace('collageStyle:p.collageStyle','collageStyle:normalizeCollageStyleId(p.collageStyle)')
core=core.replace('风格是独立近似调色，含徕卡/富士/哈苏取向参考，非官方预设。','色彩预设独立设计，名称仅描述视觉效果，不表示任何第三方品牌的授权、合作或认证。')
assert not re.search('徕卡|富士|哈苏|拍立得|莫兰迪|Ins清透',core)
# No rendering/tone parameters may change as part of a naming migration.
after=presets(core)
assert len(before)==len(after)==21
ignore={'id','name','short','category','description'}
for a,b in zip(before,after):
    assert {k:v for k,v in a.items() if k not in ignore}=={k:v for k,v in b.items() if k not in ignore}, a['id']
app.write_bytes(prefix+core.encode('utf-8'))
assert app.read_bytes()[:offset]==prefix

mobile=Path('src/mobile.js')
text=mobile.read_text()
a="const camera=/^(leica|fuji|hasselblad)-/.test(b.dataset.preset);"
assert text.count(a)==1
text=text.replace(a,"const classic=PRESETS.some(p=>p.id===b.dataset.preset&&p.category==='classic');")
text=text.replace("category==='camera'?!camera:category==='creative'?(camera||b.dataset.preset==='original'):false","category==='classic'?!classic:category==='creative'?(classic||b.dataset.preset==='original'):false")
assert not re.search('leica|fuji|hasselblad|camera',text,re.I)
mobile.write_text(text)

shell=Path('src/shell.html'); text=shell.read_text()
text=text.replace('value="polaroid">拍立得','value="instant-frame">留白相框')
text=text.replace('data-style-filter="camera"','data-style-filter="classic"').replace('相机取向','经典色调')
text=text.replace('1 款原生 + 20 款调色。均为独立近似风格，非官方算法或授权 LUT。','1 款原生 + 20 款独立设计的调色预设。名称仅描述视觉效果，不表示任何第三方品牌的授权、合作或认证。')
assert not re.search('徕卡|富士|哈苏|拍立得|莫兰迪|leica|fuji|hasselblad|polaroid',text,re.I)
shell.write_text(text)

readme=Path('README.md'); text=readme.read_text()
lines=text.splitlines()
for i,line in enumerate(lines):
    if '照片风格共 **21 个入口' in line:
        lines[i]='照片风格共 **21 个入口：原生 + 20 款调色**，包括经典浓郁、浓彩鲜明、灵动明亮、深调黑白、低饱和纪实、复古负片、柔和彩色、自然清透，以及奶油、闪光、青橙、夜色、咖啡、低彩柔雾等效果。名称仅描述视觉效果，不表示任何第三方品牌的授权、合作或认证，也不代表销量或流行程度排名。拼图支持 2–9 张，提供极简拼贴、留白相框、手账纸感、杂志版式、胶片联络、奶油糖纸六种风格。'
text='\n'.join(lines)+'\n'
text+='\n## 预设命名与兼容\n\n当前预设采用中性效果名称。旧项目自动转换为新的预设 ID，调色参数与照片不变；新项目备份及导出清单使用中性 ID。详见 [预设命名说明](PRESET_NAMING.md)。第三方解码组件仍需独立审查，见 [第三方组件核查边界](THIRD_PARTY_REVIEW.md)。\n'
readme.write_text(text)
guide=Path('MOBILE_GUIDE.md'); text=guide.read_text().replace('相机取向','经典色调')
text=text.replace('网页没有自动抠图、AI 修复、品牌官方 LUT。经典色调的预设只作近似调色。','色彩预设独立设计，名称仅描述视觉效果，不代表第三方授权、合作或认证。')
# Correct an obsolete input note without changing the newly added HEIC implementation.
text=text.replace('支持 JPG/PNG/WebP。未集成 HEIC/RAW 解码；无法读取的手机照片先转换为 JPEG。','支持 JPG/PNG/WebP，并保留当前主分支的 HEIC 转换功能；无法读取的图片或 RAW 文件请先转为 JPEG。')
guide.write_text(text)
for file in Path('tests').glob('*.py'):
    text=file.read_text()
    for old,new,*_ in rows: text=text.replace(old,new)
    text=text.replace("'polaroid'","'instant-frame'").replace('"polaroid"','"instant-frame"')
    text=text.replace('data-style-filter="camera"','data-style-filter="classic"')
    file.write_text(text)

fixture={p['id']:{k:v for k,v in p.items() if k not in ignore} for p in after}
Path('tests/fixtures').mkdir(exist_ok=True)
Path('tests/fixtures/preset-tone-baseline.json').write_text(json.dumps(fixture,indent=2)+'\n')
package=Path('package.json'); cfg=json.loads(package.read_text())
cfg['scripts']['check']='node --test tests/workers-build.test.mjs tests/preset-naming.test.mjs'
cfg['scripts']['check:naming']='node --test tests/preset-naming.test.mjs'
package.write_text(json.dumps(cfg,ensure_ascii=False,indent=2)+'\n')
Path('PRESET_NAMING.md').write_text('''# 中性预设命名与旧项目兼容

本次变更以主分支 9e439d463069a0bc676bfd01c48d5d8dc00666c1 为基线，只调整预设命名、分组及相关说明，不更改照片调色参数。

经典色调：经典浓郁、浓彩鲜明、灵动明亮、深调黑白、低饱和纪实、复古负片、柔和彩色、自然清透。
创意色彩保留既有参数，其中明亮清透、低彩柔雾改为效果名称。拼图的留白相框也使用中性名称。

## 兼容规则

- `normalizePresetId`、`normalizeCollageStyleId` 仅在加载时识别旧 ID。
- v1–v5 备份、浏览器保存项目经校验后转换为新 ID；照片、排序、拼图、日期、寄语、语言、字体和手动调色继续保留。
- 新备份与导出清单使用新 ID。旧程序未必识别新备份，请保留升级前原件。
- 旧 ID 只用于源码中的兼容映射和回归测试，不作为界面、提示、宣传或新导出名称。
- 用户自行输入的寄语、文件名和照片内容不会被自动改写；使用者需要核查自有素材的权利。

## 发布范围

页面标签、提示、分类、拼图名称、打印说明、README 和手机指南同步调整；`previews/` 的演示截图重新生成，不沿用旧标签。
不重写既有 Git 历史，不修改 Worker 名称、域名、访问控制或仓库可见性。部署后以实际新构建为准，外部平台上曾经发布的旧截图和文案需要另行替换。

## 检查

`npm run check` 包含构建和命名回归。`python3 tests/preset-naming-browser.py` 检查手机与桌面、旧项目映射、图片和清单输出。它需要 Playwright 与 Chromium。

这项修改减少产品中的第三方品牌关联，不构成商标检索、软件许可审计或零侵权保证。
''')
Path('THIRD_PARTY_REVIEW.md').write_text('''# 第三方组件核查边界

当前主分支 `src/app.js` 开头包含标注为 `heic2any v0.0.4` 的浏览器解码代码，捆绑代码还能看到 gifshot、libheif、libde265 的组件标识。本次未更换该代码，也没有改写其现存注释和标识。

独立设计的是本应用的色彩预设，不应据此宣称整个应用没有第三方组件。商业发布前仍应核实所使用的确切版本、来源、完整许可证及通知文件，以及适用的分发、源码提供等条件；还应独立核查 HEIC/HEVC 等编解码的相关权利问题。

本次未完成该依赖链的许可与专利审查，不能把改名当成已通过全部商业合规。不要删除已有依赖版权声明，也不要以本说明替代上游所要求的许可文件。

当前主分支的可选大模型 API 配置、HEIC 转换、农历数据、语言和字体功能保持原样。兼容性说明中对真实 API 服务商的必要识别没有按滤镜营销名称一概删除；这不代表与服务商存在合作关系。
''')
Path('.maintenance/migration-evidence.json').write_text(json.dumps({'base':BASE,'vendorPrefixBytes':offset,'vendorPrefixSHA256':hashlib.sha256(prefix).hexdigest(),'tonePresetsUnchanged':21,'canonicalPresetAliases':len(rows),'collageAliases':1},indent=2)+'\n')
print('Neutral names migrated; vendor prefix and all 21 tone parameter sets preserved.')
