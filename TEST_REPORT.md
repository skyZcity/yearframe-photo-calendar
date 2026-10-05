# v4 H5 验证记录

日期：2026-10-05。以本包的 `index.html` 及同一份源码为对象。

## 环境与方法

Chromium **144.0.7559.96** + Playwright；Linux 容器、触屏/移动视口仿真。图像文件使用 Pillow 检查尺寸及密度，ZIP 使用标准库检验 CRC。测试素材是代码生成的几何诊断图，不是用户照片、相机实拍对比或商品样图。

浏览器页面通过 `page.set_content()` 加载构建后的完整 HTML。当前容器的浏览器管理员导航策略拒绝本地 HTTP、file URL 和拦截 HTTPS 测试地址，所以导航及 IndexedDB 刷新恢复测试记录为 **UNVERIFIED**，不是通过。HTTP 预览服务自身通过标准库本地请求单独测试。

## 已通过

| 项目 | 验证内容 |
|---|---|
| 9 组移动/平板视口 | 320×568、360×780、375×667、390×844、412×915、430×932、844×390、932×430、768×1024 |
| 45 个面板布局组合 | 每种视口分别打开月份、照片、编辑、风格、版式；无水平文档溢出，画布与面板不相互覆盖 |
| 批量导图 | 12 张不同文件名素材，按返回的 FileList 顺序分配 12 个月；没有偷偷按文件名排序 |
| 照片排序 | 前移/后移按钮、确认后整册重排；不需要鼠标拖拽 |
| 拼图 | 2–9 张 × 6 种风格，共 48 种组合绘制；替换拼图严格使用新选择的照片 |
| 触摸手势 | CDP 注入真实浏览器触摸事件；双指缩放、单指移动、撤销/重做 |
| 实时文字/遮罩 | 填写寄语；叠印滑杆 input 事件立即更新状态 |
| 纪念日 | 手机添加、编辑、再选择纪念日页面；不被移动端样式隐藏 |
| 手机单图导出 | 结果面板后手动保存，PNG 1200×1800 px，pHYs 约 300 PPI |
| 手机全册导出 | 13 张独立 JPEG，均 1200×1800 px / 300 PPI；ZIP CRC 正常 |
| 手机项目操作 | 菜单保存项目、新建、再导入；14 张素材、顺序及 13 页设置保留 |
| 项目版本 | v1/v2/v3 输入经校验器升级为 v4；不宣称旧版可打开 v4 |
| 键盘避让模拟 | 390×844 缩为 390×420 的布局视口；保持焦点和字段可见；失焦后恢复底部栏 |
| 公历日期 | 1900–2100 的 4,824 组月份/每周起始日组合 |
| 单图裁切 | 4,212 组旋转、平移及缩放情况下覆盖四角 |
| 桌面回归 | 照片导入、风格、旋转、撤销/重做、纪念日、项目保存/再导入 |
| PNG/JPEG 原图 | 竖版 PNG 1200×1800 / 300 PPI；横版 JPEG 3600×2400 / 600 PPI；无辅助线像素对比 |
| 预览服务 | `/`、`/index.html` 正常，禁止源码、项目、目录穿越路径；no-store 响应头 |
| 运行期异常 | 完整移动操作流程、桌面回归中未捕获 JavaScript 运行时错误 |

对应原始记录见 `tests/outputs/mobile-results.json`、`results.json`、`edge-results.json`、`persistence-results.json`。测试代码也在包内，产生的原图文件未全部打包，可自行运行重建。

## 未验证/不作承诺

- 未使用实体 iPhone 或实体 Android；WebKit 测试引擎未安装。**不把 Chromium 触屏仿真标成 Safari/Android 实机通过。**
- 未测试微信、QQ、支付宝等内置 WebView，以及系统相册/文件选择器真实返回顺序。
- 键盘测试是视口变化模拟，不是调用真实 iOS/Android 输入法；安全区实现已添加，硬件刘海/系统导航栏需实机确认。
- 分享功能按 `isSecureContext`/`navigator.canShare` 能力检测显示，未实际自动化系统分享面板或保存到系统相册。
- 同源 IndexedDB 自动保存、刷新恢复受本环境导航阻断，未完成端到端验证；项目 JSON 保存及再导入已通过。
- 没有实物照片打印、ICC 色彩校准、长时间低内存手机压力测试、HEIC/RAW 解码测试。
- 农历及常见节日沿用实现，不包含官方节假日调休；没有宣称完成所有年份的农历专业校历核验。

## 复现

先在开发电脑安装 Playwright、Pillow 和 Chromium。应用本身无需这些依赖。

```bash
python3 -m pip install playwright pillow
python3 -m playwright install chromium
python3 build.py
python3 tests/smoke_test.py
python3 tests/edge_test.py
python3 tests/mobile_test.py
python3 tests/keyboard_test.py
python3 tests/server_test.py
python3 tests/persistence_test.py
```

测试脚本支持 `YEARFRAME_CHROMIUM` 指定浏览器路径；未设置时优先使用系统 Chromium，否则使用 Playwright Chromium。`persistence_test.py` 在正常允许导航的环境应重新运行，不能根据本容器的阻断结论推断所有手机都不支持存储。
