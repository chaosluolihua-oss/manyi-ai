#!/bin/sh
# N1 isolated, unsigned compile check. Keep sdk-check.sh read-only.
set -eu
set +x
cd "$(dirname "$0")"
echo N1_BUILD=API20_R1
work=$(mktemp -d "$PWD/.n1-XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
python3 - "$work" <<'PY'
import json, shutil, sys
from pathlib import Path
out = Path(sys.argv[1])
def put(name, data):
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(data if isinstance(data, str) else json.dumps(data, indent=2))

model = '6.0.0'
sdk = '6.0.0(20)'
put('hvigor/hvigor-config.json5', dict(modelVersion=model, dependencies={}))
put('oh-package.json5', dict(modelVersion=model, name='manyiprobe', version='1.0.0', dependencies={}))
put('entry/oh-package.json5', dict(name='entry', version='1.0.0', dependencies={}))
for prefix, tasks in [('', 'appTasks'), ('entry/', 'hapTasks')]:
    put(prefix+'hvigorfile.ts', "import { "+tasks+" } from '@ohos/hvigor-ohos-plugin';\n"
        "export default { system: "+tasks+", plugins: [] };\n")
put('build-profile.json5', dict(
    app=dict(signingConfigs=[], products=[dict(name='default', runtimeOS='HarmonyOS',
        targetSdkVersion=sdk, compatibleSdkVersion=sdk, compileSdkVersion=sdk)],
        buildModeSet=[dict(name='debug'),dict(name='release')]),
    modules=[dict(name='entry', srcPath='./entry', targets=[dict(name='default', applyToProducts=['default'])])]))
put('entry/build-profile.json5', dict(apiType='stageMode', targets=[dict(name='default')]))
put('AppScope/app.json5', dict(app=dict(bundleName='com.manyi.overlayprobe', vendor='manyi',
    versionCode=1, versionName='1.0.0', icon='$media:probeicon', label='$string:probe_name')))
put('AppScope/resources/base/element/string.json', dict(string=[dict(name='probe_name',value='Manyi N1')]))
put('AppScope/resources/base/media/probeicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="64" r="56" fill="#147c88"/></svg>')
base = 'entry/src/main/'
perm = json.loads(Path('permission.fragment.json').read_text())
if perm != {'name':'ohos.permission.USE_FLOAT_BALL'}:
    sys.exit('N1_PERMISSION_MISMATCH')
put(base+'module.json5', dict(module=dict(name='entry', type='entry', mainElement='EntryAbility',
    deviceTypes=['phone'], deliveryWithInstall=True, installationFree=False, pages='$profile:main_pages',
    requestPermissions=[perm], abilities=[dict(name='EntryAbility',srcEntry='./ets/entryability/EntryAbility.ets',
        exported=True, skills=[dict(entities=['entity.system.home'], actions=['ohos.want.action.home'])])])))
put(base+'resources/base/profile/main_pages.json',dict(src=['pages/Index']))
put(base+'ets/entryability/EntryAbility.ets', """import { UIAbility } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    stage.loadContent('pages/Index');
  }
}
""")
page = out/base/'ets/pages/Index.ets'
page.parent.mkdir()
shutil.copyfile('Index.ets',page)
PY
cd "$work"
export npm_config_strict_ssl=true
echo N1_STAGE=HVIGOR
hvigorw --mode module -p product=default -p module=entry@default -p buildMode=debug assembleHap --no-daemon
python3 - <<'PY'
from pathlib import Path
import zipfile, json, sys
files = list(Path('entry/build').rglob('*-unsigned.hap'))
if len(files) != 1:
    sys.exit('N1_NO_UNIQUE_UNSIGNED_HAP')
with zipfile.ZipFile(str(files[0])) as z:
    app = json.loads(z.read('module.json').decode())['app']
    if app.get('bundleName') != 'com.manyi.overlayprobe' or str(app.get('targetAPIVersion')) != '20':
        sys.exit('N1_PACKAGE_OR_API_MISMATCH')
    if z.getinfo('ets/modules.abc').file_size <= 0:
        sys.exit('N1_EMPTY_ARK_BYTECODE')
print('N1_BUILD=UNSIGNED_HAP_OK API=20')
PY
