#!/bin/sh
# Only inspect tool presence and SDK declarations. No downloads or signing.
set +x
root=${1:-${DEVECO_HOME:-"$PWD/command-line-tools"}}
sdk=${DEVECO_SDK_HOME:-${HOS_SDK_HOME:-"$root/sdk"}}
echo "SYSTEM=$(uname -s)-$(uname -m)"
for tool in java node ohpm hvigorw; do
  if command -v "$tool" >/dev/null 2>&1 || [ -x "$root/bin/$tool" ] || [ -x "$root/$tool/bin/$tool" ]; then
    echo "$tool=FOUND"
  else echo "$tool=NOT_DETECTED"; fi
done
if ! command -v python3 >/dev/null; then echo SDK_CHECK=NEED_PYTHON3; exit 2; fi
python3 - "$sdk" "$root" <<'PY'
import json, os, shutil, sys
from pathlib import Path

print('PROBE=N1-R2')
roots = {}
def add(path, source):
    if path.is_absolute() and path != Path('/'):
        roots.setdefault(path, source)

add(Path(sys.argv[1]).absolute(), 'configured')
add(Path(sys.argv[2]).absolute(), 'tools')
for name in ('DEVECO_SDK_HOME', 'HOS_SDK_HOME', 'HARMONYOS_SDK_HOME',
             'OHOS_SDK_HOME', 'HARMONYOS_HOME', 'DEVECO_HOME', 'OHOS_SDK_ROOT'):
    if os.environ.get(name):
        add(Path(os.environ[name]), name)

# Check both wrappers and their link targets. Never print environment values.
for name in ('hvigorw', 'ohpm', 'hdc'):
    tool = shutil.which(name)
    if tool:
        for path in (Path(tool), Path(os.path.realpath(tool))):
            for parent in list(path.parents)[:5]:
                add(parent, name)
for parent in (Path('/opt'), Path('/usr/local'), Path('/home'), Path.home()):
    add(parent, 'standard')
    for pattern in ('*armony*', '*eveco*', '*evEco*', '*command*tools*', '*ohos*', '*sdk*'):
        for path in parent.glob(pattern):
            add(path, 'standard')

def candidates():
    for root, source in roots.items():
        for sdk in (root, root/'sdk', root/'Sdk', root/'command-line-tools/sdk',
                    root/'DevEco-Studio/sdk', root/'HarmonyOS/Sdk'):
            if not sdk.is_dir():
                continue
            bases = [sdk, sdk/'default']
            for pattern in ('[0-9]*', 'HarmonyOS-*', 'openharmony/[0-9]*'):
                bases.extend(sorted(sdk.glob(pattern)))
            for base in bases:
                for ets in (base/'openharmony/ets', base/'ets'):
                    if ets.is_dir():
                        yield ets, source

seen = set()
for ets, source in candidates():
    key = os.path.realpath(str(ets))
    if key in seen:
        continue
    seen.add(key)
    level = 0
    for f in ('oh-uni-package.json', 'uni-package.json', 'sdk-pkg.json'):
        try:
            level = int(json.loads((ets/f).read_text()).get('apiVersion', 0))
            if level > 0:
                break
            level = 0
        except (OSError, ValueError, TypeError, AttributeError):
            continue
    try:
        text = (ets/'api/@ohos.window.floatingBall.d.ts').read_text()
    except (OSError, UnicodeError):
        text = ''
    ball = all(k in text for k in ('isFloatingBallEnabled', 'startFloatingBall',
                                    'stopFloatingBall', 'FloatingBallTemplate', 'SIMPLE'))
    status = ('UNKNOWN_VERSION' if not level else 'TOO_OLD' if level < 20
              else 'MISSING_BALL' if not ball else 'CANDIDATE_ONLY')
    print('SOURCE=%s API=%s BALL=%s SDK_CHECK=%s' % (source, level or '?', ball, status))
if not seen:
    print('SDK_CHECK=NOT_DETECTED')
PY
