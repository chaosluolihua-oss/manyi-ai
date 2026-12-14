#!/bin/sh
# MY-OVERLAY-001, generated offline input from manyi-ai ba9ababb7a2fa06fbc421fd141fbbe8b29afdacb.
# Run only in CodeArts HarmonyOS 6 API20. Hvigor may still download its build dependencies.
set -eu
set +x
umask 077
bundle=$(mktemp -d "$PWD/n1-source-XXXXXXXX")
trap 'rm -rf -- "$bundle"' EXIT
cd "$bundle"
cat > Index.ets <<'N1_SNAPSHOT_END_0'
import { floatingBall } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';

@Entry
@Component
struct Index {
  @State status: string = '待验证 · 仅测试点击，不截屏';
  @State count: number = 0;
  @State busy: boolean = false;
  @State running: boolean = false;
  private controller?: floatingBall.FloatingBallController;
  private leaving: boolean = false;

  aboutToAppear(): void { this.leaving = false; }
  aboutToDisappear(): void {
    this.leaving = true;
    if (!this.busy) this.stop();
  }

  private release(c: floatingBall.FloatingBallController): void {
    if (this.controller !== c) return;
    this.controller = undefined;
    this.running = false;
    try { c.off('click'); } catch {}
    try { c.off('stateChange'); } catch {}
  }

  async start(): Promise<void> {
    if (this.busy || this.controller || this.leaving) return;
    this.busy = true;
    let phase: string = '能力检查';
    try {
      if (!canIUse('SystemCapability.Window.SessionManager') || !floatingBall.isFloatingBallEnabled()) {
        this.status = '当前环境未启用闪控球';
        return;
      }
      const context = this.getUIContext().getHostContext();
      if (!context) { this.status = '缺少前台上下文'; return; }
      phase = '创建';
      const c = await floatingBall.create({ context: context });
      if (this.leaving) return;
      this.controller = c;
      phase = '监听';
      c.on('click', () => {
        if (this.controller === c) this.count++;
      });
      c.on('stateChange', (state: floatingBall.FloatingBallState) => {
        if (this.controller !== c) return;
        if (state === floatingBall.FloatingBallState.STOPPED) {
          this.release(c);
          this.status = '系统已停止闪控球';
        }
      });
      phase = '启动';
      this.count = 0;
      await c.startFloatingBall({ template: floatingBall.FloatingBallTemplate.SIMPLE, title: '漫译' });
      if (this.controller === c) {
        this.running = true;
        this.status = '启动成功，请切到其他应用点球，再返回查看次数';
      }
    } catch (error) {
      if (this.controller) this.release(this.controller);
      this.status = phase + '失败，错误码 ' + (error as BusinessError).code;
    } finally {
      this.busy = false;
      if (this.leaving && this.running) await this.stop();
    }
  }

  async stop(): Promise<void> {
    const c = this.controller;
    if (this.busy || !c) return;
    this.busy = true;
    try {
      await c.stopFloatingBall();
      this.release(c);
      this.status = '已停止';
    } catch (error) {
      if (this.controller === c) this.status = '停止失败，可重试。错误码 ' + (error as BusinessError).code;
    } finally { this.busy = false; }
  }

  build() {
    Column({ space: 20 }) {
      Text('漫译 AI · 闪控球验证').fontSize(23)
      Text(this.status).fontSize(17)
      Text('点击次数 ' + this.count).fontSize(26)
      Button('启动闪控球').enabled(!this.running && !this.busy)
        .onClick(() => { this.start(); })
      Button('停止').enabled(this.running && !this.busy)
        .onClick(() => { this.stop(); })
    }.padding(24).width('100%')
  }
}
N1_SNAPSHOT_END_0
cat > permission.fragment.json <<'N1_SNAPSHOT_END_1'
{"name":"ohos.permission.USE_FLOAT_BALL"}
N1_SNAPSHOT_END_1
cat > build.sh <<'N1_SNAPSHOT_END_2'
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
N1_SNAPSHOT_END_2
sha256sum -c - <<'N1_CHECKSUMS'
9f60d589e66c2741d3919ba8f168baeea43afcef864b8ed86e7fe4083ff98bb0  Index.ets
3a1f9fcb06012b9a3110f65ef6a8cbe2eb5ba879f6b240dc4923628d545e09ca  permission.fragment.json
e54c02cd4d8372fc8d11cbcc45e7a33721cb58e9e7591c4d667a068bf90ac35d  build.sh
N1_CHECKSUMS
echo N1_SOURCE=ba9ababb
sh build.sh
