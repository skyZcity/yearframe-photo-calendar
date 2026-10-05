# 上传到 GitHub 私有仓库

## 当前状态

本包是准备在本机执行的上传包。聊天会话没有创建远程仓库或推送代码。目标预设为 `skyZcity/yearframe-photo-calendar`，创建时即为 Private。

应用源码来自本次交付的 v4 H5 ZIP，没有改动应用逻辑。省略了 `tests/outputs` 下的生成结果与运行日志；保留源码、可运行 HTML、启动脚本、测试脚本、预览和文档。新增 Git 忽略规则、属性文件和此发布脚本。

## Mac 操作

安装 Git 和 GitHub CLI。已有 Homebrew 的 Mac 可以运行：

```bash
brew install gh
```

在本文件所在目录打开终端，然后执行：

```bash
bash publish-private.sh
```

也可以双击 `上传到GitHub私有仓库.command`。若 macOS 阻止执行，使用上面的终端命令，不需要关闭系统安全保护。

首次使用会启动 `gh auth login --web`，按提示在自己的 GitHub 页面授权，账号应为 `skyZcity`。不要把密码、Token 或授权码发送到聊天中。已有其他账号时，脚本会停止，由你先检查并切换正确账号。

GitHub CLI 通常使用系统凭据存储；如果系统凭据存储不可用，可能退回配置文件存储。可通过 `gh auth status` 检查，注意保护本机账号和配置文件。

## 脚本的安全边界

- 只创建私有仓库，并在推送前后检查 Private。
- 只提交指定项目目录和文件，不使用 `git add .`。
- 不上传私人照片目录、`.yearframe.json` 备份、`.env`、私钥或运行日志。
- 不删除远程内容、不强制推送、不把其他已有仓库改成私有。
- 同名仓库有其他内容时停止；只有空私有仓库或已包含完全相同单个 main 提交的仓库可继续。
- 不启用 GitHub Pages、不部署公网网站、不添加协作者。
- 仅本仓库缺少提交身份时，使用 `skyZcity` 和该账号 ID 对应的 GitHub noreply 邮箱；不改全局 Git 配置。

脚本第一次提交后不作为通用增量发布工具；后续开发可正常使用 Git。上传成功后会打印实际仓库地址、main 分支和提交 SHA。

同名仓库已被其他项目占用时，可以改名创建，例如：

```bash
bash publish-private.sh yearframe-photo-calendar-h5
```

## 官方命令参考

- GitHub CLI 仓库创建：https://cli.github.com/manual/gh_repo_create
- GitHub CLI 网页授权：https://cli.github.com/manual/gh_auth_login
- GitHub CLI 安装：https://github.com/cli/cli#installation

## 校验范围

发布脚本已做本地语法与模拟远程场景测试；模拟测试不等于真实 GitHub 上传。真实上传需在有 GitHub CLI、网络及本人授权的电脑上执行。
