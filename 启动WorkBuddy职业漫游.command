#!/bin/zsh
set -eu
cd "$(dirname "$0")"
exec ./启动职业漫游.command --provider workbuddy "$@"
