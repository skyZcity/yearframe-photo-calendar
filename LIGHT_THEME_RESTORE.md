# 浅色恢复说明

恢复 v4 原有的浅色界面、浅色底纸和满版叠印行为，不加载 v5 的泛黄纸张材质，也不改变照片本身选择的调色预设。

“农历／节假日已标注”不再绘制进预览或导出的相片。日期格内的农历及节日名称、纪念日红圈和自定义寄语继续保留。

## 已制作的项目

接受 v1–v5 的 `.yearframe.json` 备份。导入 v5 时保留照片、顺序、拼图、构图、调色、日期和寄语，仅丢弃纸张做旧参数。保留原备份，导入后另存一份即可。

## 构建和使用

源码中的 `src/styles.css`、`src/mobile.css`、`src/mobile.js`、`src/shell.html` 与原仓库 v4 一致。应用源码仅删除提示行并增加 v5 项目兼容。

生成的根目录 `index.html` 不再提交到 Git，避免生成文件与源码不同步。

- `python3 serve.py`：自动构建后启动电脑预览。
- `python3 serve.py --lan`：自动构建后启动可信局域网手机预览。
- `python3 build.py`：只生成可独立打开的 `index.html`。
- `npm run build`：生成 `index.html` 以及仅含网页和响应头的 `dist/`。
- `npm run check`：执行 Workers 构建检查，无需启动云端服务。

Cloudflare Git 构建使用 `npm run build`，部署使用 `npx wrangler deploy`。现有域名和 Access 访问控制没有在本次修改中操作。仓库私有不自动限制网站访问。

## 本次检查

已在本地完成 Workers 六项构建测试和 `tests/light_theme_test.py` 四项浏览器回归：浅色变量、v5 导入、无状态说明的 300 PPI PNG 导出、390×844 手机五个面板布局。导出的 PNG 为 1200×1800 像素，日期格内节日和生日摘要仍在。

这些是浏览器模拟检查，不是真实手机、打印机或 Cloudflare 线上验收。
