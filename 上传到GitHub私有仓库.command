#!/usr/bin/env bash
cd "$(dirname "$0")" || exit 1
bash publish-private.sh
status=$?
printf '\n按回车关闭窗口。'
read -r _
exit "$status"
