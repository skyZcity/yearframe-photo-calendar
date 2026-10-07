# 中性预设改名检查记录

基线：`9e439d463069a0bc676bfd01c48d5d8dc00666c1`。

执行环境：GitHub Actions Ubuntu、Node.js 22、Playwright 1.56 Chromium 仿真。

`npm run check`（Workers 构建与预设命名测试）及 `npm run build` 均成功。

浏览器检查：
- Desktop starts with 21 neutral presets; language, optional API and HEIC interfaces retained
- All v1-v5 imports migrate 10 preset aliases and collage alias without losing photos or settings
- Saved project uses neutral IDs and keeps synthetic photo bytes
- Current collage exports a 1200x1800 PNG with 300 PPI density
- 13-page ZIP preserves calendar plus anniversary and neutral print notes/manifest
- Mobile neutral category counts 8/12/21; portrait and landscape screenshots refreshed

21 组调色参数迁移前后逐项一致；HEIC 供应商代码前缀未修改。SHA-256：`5045f93c4f38354ad12c8aadada5f1c1ca9830b4f04fbba0f192b42782a88869`。

截图使用应用占位示意，不含用户照片。测试未调用任何真实大模型 API。没有进行实体手机、打印机、Cloudflare 线上验收，亦非法律合规认证。
