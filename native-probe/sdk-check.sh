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
python3 - "$sdk" <<'PY'
import sys,json
from pathlib import Path
root=Path(sys.argv[1])
found=False
for base in [root,root/'default',*root.glob('[0-9]*')]:
 for ets in [base/'openharmony/ets',base/'ets']:
  if not ets.is_dir():continue
  found=True
  level=0
  for f in ['oh-uni-package.json','sdk-pkg.json']:
   try:
    level=int(json.loads((ets/f).read_text()).get('apiVersion',0))
    if level:break
   except (OSError,ValueError,TypeError,AttributeError):pass
  try: text=(ets/'api/@ohos.window.floatingBall.d.ts').read_text()
  except OSError: text=''
  ball=all(k in text for k in ['isFloatingBallEnabled','startFloatingBall','stopFloatingBall','FloatingBallTemplate','SIMPLE'])
  status='UNKNOWN_VERSION' if not level else 'TOO_OLD' if level<20 else 'MISSING_BALL' if not ball else 'CANDIDATE_ONLY'
  print('API=%s BALL=%s SDK_CHECK=%s'%(level or '?',ball,status))
if not found:print('SDK_CHECK=NOT_DETECTED')
PY
