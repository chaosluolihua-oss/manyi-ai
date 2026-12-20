#!/bin/sh
# 漫译 AI · N1 手动测试入口。仅使用公开取包码，不接受签名文件和恢复码。
set +x
set -eu
umask 077
cd "$(dirname "$0")"
stop() {
    printf 'N1_STOP=%s\n' "$1" >&2
    exit 1
}
# 兼容构建平台显式传参和导出环境变量两种方式。拒绝冲突，不执行参数中的文本。
[ "$#" -le 1 ] || stop ARGS
if [ "$#" -eq 1 ]; then
    [ -z "${N1_PUBLIC:-}" ] || [ "$N1_PUBLIC" = "$1" ] || stop CONFLICT
    N1_PUBLIC=$1
fi
case "${N1_PUBLIC:-}" in
    ''|*[!A-Za-z0-9+/=]*) stop PUBLIC ;;
esac
[ "${#N1_PUBLIC}" -eq 564 ] || stop PUBLIC
export N1_PUBLIC
# 在任何编译前校验原 R3.7 脚本，后续由该脚本核对全部工程输入。
command -v python3 >/dev/null || stop MISSING_python3
python3 -I - <<'PY' || stop SCRIPT
import hashlib, pathlib, sys
p = pathlib.Path('secure_build.py')
expected = '911c73875c4dee3db9963b414f68c2c76480d38dc283e4fcfc018e1b742bb242'
sys.exit(p.is_symlink() or not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest() != expected)
PY
# 优先使用镜像自带的 Java。保持 HTTPS 证书检查，禁止额外安装或上传步骤。
if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/java" ]; then
    export PATH="$JAVA_HOME/bin:$PATH"
fi
export npm_config_strict_ssl=true
echo 'N1_SHORT=READY'
exec python3 -I secure_build.py --encrypted-build
