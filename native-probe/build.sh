#!/bin/sh
# N1 isolated, unsigned compile check. Keep sdk-check.sh read-only.
set -eu
set +x
cd "$(dirname "$0")"
echo N1_BUILD=API20_R3
case "${1:-}" in
    ""|--source-only|--export-unsigned) ;;
    *) echo 'Expected no arguments, --source-only or --export-unsigned' >&2; exit 2 ;;
esac
bundle_name=com.manyi.overlayprobe
export_dir=''
if [ "${1:-}" = "--export-unsigned" ]; then
    bundle_name=${N1_BUNDLE_NAME:?Set N1_BUNDLE_NAME to the verified application bundle name}
    export_dir="$PWD/n1-output"
    if [ -e "$export_dir" ] || [ -L "$export_dir" ]; then
        echo N1_EXPORT_DIR_EXISTS >&2
        exit 1
    fi
fi
work=$(mktemp -d "$PWD/.n1-XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
python3 - "$work" "$bundle_name" <<'PY'
import json, shutil, sys, re
from xml.etree import ElementTree
from pathlib import Path
out = Path(sys.argv[1])
bundle = sys.argv[2]
if len(bundle)>128 or not re.fullmatch(r'[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z0-9_]+)+', bundle):
    sys.exit('N1_INVALID_BUNDLE_NAME')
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
put('AppScope/app.json5', dict(app=dict(bundleName=bundle, vendor='manyi',
    versionCode=1, versionName='1.0.0', icon='$media:probeicon', label='$string:probe_name')))
put('AppScope/resources/base/element/string.json', dict(string=[dict(name='probe_name',value='Manyi N1')]))
put('AppScope/resources/base/media/probeicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="64" r="56" fill="#147c88"/></svg>')
base = 'entry/src/main/'
res = base+'resources/base/'
put(res+'element/color.json', dict(color=[dict(name='start_window_background',value='#FFFFFF')]))
put(res+'media/start_icon.svg', (out/'AppScope/resources/base/media/probeicon.svg').read_text())
perm = json.loads(Path('permission.fragment.json').read_text())
if perm != {'name':'ohos.permission.USE_FLOAT_BALL'}:
    sys.exit('N1_PERMISSION_MISMATCH')
put(base+'module.json5', dict(module=dict(name='entry', type='entry', mainElement='EntryAbility',
    deviceTypes=['phone'], deliveryWithInstall=True, installationFree=False, pages='$profile:main_pages',
    requestPermissions=[perm], abilities=[dict(name='EntryAbility',srcEntry='./ets/entryability/EntryAbility.ets',
        icon='$media:probeicon', label='$string:probe_name',
        startWindowIcon='$media:start_icon', startWindowBackground='$color:start_window_background',
        exported=True, skills=[dict(entities=['entity.system.home'], actions=['ohos.want.action.home'])])])))
put(base+'resources/base/profile/main_pages.json',dict(src=['pages/Index']))
put(base+'ets/entryability/EntryAbility.ets', """import { UIAbility } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    this.loadPage(stage);
  }

  private async loadPage(stage: window.WindowStage): Promise<void> {
    try {
      await stage.loadContent('pages/Index');
    } catch (error) {
      console.error('N1_PAGE_LOAD_FAILED');
    }
  }
}
""")
page = out/base/'ets/pages/Index.ets'
page.parent.mkdir()
shutil.copyfile('Index.ets',page)

# Check the files on disk, including the resource indices consumed by Hvigor.
def read(name):
    return json.loads((out/name).read_text())
def check(ok, what):
    if not ok:
        sys.exit('N1_CONFIG_ERROR='+what)
app = read('AppScope/app.json5')['app']
mod = read(base+'module.json5')['module']
a = mod['abilities'][0]
check(a['name'] == mod['mainElement'] and (out/base/a['srcEntry']).is_file(), 'mainElement')
check(mod['requestPermissions'] == [perm], 'requestPermissions')
for key, kind in [('startWindowIcon','media'), ('startWindowBackground','color')]:
    value = a.get(key, '')
    check(re.fullmatch(r'\$'+kind+':[a-zA-Z0-9_]+', value), key)
    name = value.split(':')[1]
    if kind == 'media':
        icon = out/res/'media'/(name+'.svg')
        check(icon.is_file() and ElementTree.parse(str(icon)).getroot().tag.endswith('}svg'), key)
    else:
        colors = read(res+'element/color.json')['color']
        check(any(c['name']==name and re.fullmatch('#[0-9A-Fa-f]{6}', c['value']) for c in colors), key)
check(a['icon']==app['icon']=='$media:probeicon' and a['label']==app['label']=='$string:probe_name', 'app')
check(mod['pages']=='$profile:main_pages' and
      read(res+'profile/main_pages.json')['src']==['pages/Index'] and page.stat().st_size>0, 'pages')
print('N1_CONFIG=LAUNCH_RESOURCES_OK')
PY
if [ "${1:-}" = "--source-only" ]; then
    python3 - "$work" <<'PY'
import shutil, sys
shutil.make_archive('MY-OVERLAY-001-N1-R3', 'zip', sys.argv[1])
PY
    echo N1_SOURCE_ONLY=READY
    exit 0
fi
cd "$work"
export npm_config_strict_ssl=true
echo N1_STAGE=HVIGOR
hvigorw --mode module -p product=default -p module=entry@default -p buildMode=debug assembleHap --no-daemon
python3 - "$bundle_name" "$export_dir" <<'PY'
from pathlib import Path
import zipfile, json, sys, hashlib, shutil
files = list(Path('entry/build').rglob('*-unsigned.hap'))
outputs = [f for f in files if 'outputs' in f.parts]
files = outputs or files
if len(files) != 1:
    sys.exit('N1_NO_UNIQUE_UNSIGNED_HAP')
with zipfile.ZipFile(str(files[0])) as z:
    app = json.loads(z.read('module.json').decode())['app']
    if app.get('bundleName') != sys.argv[1]:
        sys.exit('N1_PACKAGE_MISMATCH')
    target = str(app.get('targetAPIVersion'))
    if target not in ('20', '60000020', '6.0.0.20', '6.0.0(20)'):
        sys.exit('N1_TARGET_API_MISMATCH='+target[:40])
    if z.getinfo('ets/modules.abc').file_size <= 0:
        sys.exit('N1_EMPTY_ARK_BYTECODE')
    if z.testzip() is not None:
        sys.exit('N1_INVALID_HAP_CRC')
if sys.argv[2]:
    dest = Path(sys.argv[2])
    staging = Path('n1-staging')
    staging.mkdir()
    hap = staging/'N1-api20-unsigned.hap'
    shutil.copyfile(files[0], hap)
    digest = hashlib.sha256(hap.read_bytes()).hexdigest()
    (staging/'SHA256SUMS').write_text(digest + '  ' + hap.name + '\n')
    staging.rename(dest)
    print('N1_EXPORT=native-probe/n1-output/' + hap.name + ' SHA256=' + digest)
print('N1_BUILD=UNSIGNED_HAP_OK API=20')
PY
