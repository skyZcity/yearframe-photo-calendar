#!/usr/bin/env bash
# Publish this v4 H5 source tree to a private GitHub repository.
# No tokens in this file. Authenticate through GitHub CLI on your own computer.
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
OWNER="skyZcity"
REPO="${1:-yearframe-photo-calendar}"
export GH_HOST=github.com
export GH_PAGER=cat
fail() { printf '\n错误：%s\n' "$*" >&2; exit 1; }
trap 'printf "\n上传未完成（第 %s 行）。不会自动改成公开，也不会删除远程内容。\n" "$LINENO" >&2' ERR
[[ "$REPO" =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$ ]] || fail '仓库名只能包含英文字母、数字、点、下划线、短横线。'
command -v git >/dev/null 2>&1 || fail '缺少 Git；请先安装 Git 后重新运行。'
command -v gh >/dev/null 2>&1 || fail '缺少 GitHub CLI。Mac 已有 Homebrew 时运行：brew install gh；安装后重新运行本脚本。'
[[ -f "$ROOT/index.html" && -f "$ROOT/src/mobile.js" && -f "$ROOT/src/app.js" ]] || fail '请在完整源码包中运行，不能单独移动本脚本。'
printf '目标：%s/%s\n版本：岁映 v4 H5\n可见性：Private（私有）\n\n' "$OWNER" "$REPO"

if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  printf '请在 GitHub 打开的授权页面中登录 skyZcity，不需要把密码或 Token 发给任何人。\n'
  gh auth login --hostname github.com --git-protocol https --web
fi
LOGIN="$(gh api --hostname github.com user --jq '.login')"
[[ "$LOGIN" == "$OWNER" ]] || fail "当前登录为 $LOGIN，不是 $OWNER；请切换 GitHub CLI 账号后重试。"

cd "$ROOT"
if [[ ! -d .git ]]; then
  git init -q
  git symbolic-ref HEAD refs/heads/main
fi
[[ "$(git rev-parse --show-toplevel)" == "$ROOT" ]] || fail '检测到其他 Git 仓库，停止以免提交错误目录。'
[[ "$(git symbolic-ref --short HEAD)" == main ]] || fail '当前分支不是 main，请先检查已有本地仓库。'
git config user.name >/dev/null 2>&1 || git config --local user.name "$OWNER"
git config user.email >/dev/null 2>&1 || git config --local user.email '26846912+skyZcity@users.noreply.github.com'

# Explicit allowlist; no git add . and no uploads of users' photo-project backups.
SOURCES=(index.html src previews README.md MOBILE_GUIDE.md TEST_REPORT.md build.py serve.py .gitignore .gitattributes publish-private.sh GITHUB_UPLOAD.md)
for path in "${SOURCES[@]}"; do [[ ! -e "$path" ]] || git add -- "$path"; done
for path in tests/*.py *.command *.bat; do [[ ! -f "$path" ]] || git add -- "$path"; done
while IFS= read -r -d '' path; do
  case "$path" in
    .env|.env.*|*.pem|*.key|*.yearframe.json|*/.env|*/.env.*|*/photos/*|*/uploads/*|photos/*|uploads/*|private/*)
      fail "暂存区或历史包含不允许上传的文件：$path" ;;
  esac
  case "$path" in
    index.html|src/*|previews/*|README.md|MOBILE_GUIDE.md|TEST_REPORT.md|build.py|serve.py|.gitignore|.gitattributes|publish-private.sh|GITHUB_UPLOAD.md|tests/*.py|*.command|*.bat) ;;
    *) fail "存在非发布清单文件：$path；请在全新解压的源码包中运行。" ;;
  esac
done < <(git ls-files -z)
if ! git diff --cached --quiet; then
  git -c commit.gpgsign=false commit -m 'chore: import Yearframe v4 H5 photo calendar studio'
fi
git rev-parse --verify HEAD >/dev/null 2>&1 || fail '没有可上传的 Git 提交。'
FULL="$OWNER/$REPO"
REMOTE="https://github.com/$FULL.git"
EXISTING_ORIGIN="$(git remote get-url origin 2>/dev/null || true)"
[[ -z "$EXISTING_ORIGIN" || "$EXISTING_ORIGIN" == "$REMOTE" ]] || fail "origin 已指向其他地址：$EXISTING_ORIGIN"

# Make private at creation; never create public and change it later.
if ! gh repo view "$FULL" --json name --jq '.name' >/dev/null 2>&1; then
  gh repo create "$FULL" --private --description '岁映 Yearframe v4 H5 · 本地相册日历、九宫格拼图与 6 寸照片打印导出'
fi
VISIBILITY="$(gh repo view "$FULL" --json isPrivate --jq '.isPrivate')"
[[ "$VISIBILITY" == true ]] || fail '目标不是私有仓库，已拒绝上传；不会自动更改已有仓库。'

# Use the authenticated CLI only for this command; no global git config changes.
auth_git() { git -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"; }
REFS="$(auth_git ls-remote --heads --tags "$REMOTE")"
LOCAL_SHA="$(git rev-parse HEAD)"
if [[ -n "$REFS" ]]; then
  # Repeat runs are allowed only when the exact same sole main commit is already there.
  REMOTE_SHA="$(printf '%s\n' "$REFS" | awk '$2=="refs/heads/main" {print $1}')"
  REF_COUNT="$(printf '%s\n' "$REFS" | wc -l | tr -d ' ')"
  [[ "$REF_COUNT" == 1 && "$REMOTE_SHA" == "$LOCAL_SHA" ]] || fail '同名仓库已有其他内容，已停止；不会覆盖或强制推送。可为新仓库指定其他名称后重新运行。'
fi
[[ -n "$EXISTING_ORIGIN" ]] || git remote add origin "$REMOTE"
# Recheck privacy immediately before pushing any source code.
[[ "$(gh repo view "$FULL" --json isPrivate --jq '.isPrivate')" == true ]] || fail '目标隐私状态发生变化，停止上传。'
auth_git push -u origin main
CHECK_SHA="$(auth_git ls-remote --heads "$REMOTE" main | awk '{print $1}')"
[[ "$CHECK_SHA" == "$LOCAL_SHA" ]] || fail '远程提交与本地不一致，请检查网络和推送结果。'
[[ "$(gh repo view "$FULL" --json isPrivate --jq '.isPrivate')" == true ]] || fail '远程隐私状态校验失败，请立即到 GitHub 检查。'
printf '\n已完成上传并确认 Private。\n仓库：https://github.com/%s\n分支：main\n提交：%s\n' "$FULL" "$LOCAL_SHA"
printf '没有启用公开网站、GitHub Pages 或添加协作者。\n'
