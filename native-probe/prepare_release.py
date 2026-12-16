"""Prepare unsigned N1 application in isolation. No keys, signing or uploads."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
BUNDLE = 'com.manyiai.translator'
PERMISSION = 'ohos.permission.USE_FLOAT_BALL'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def prepare(work):
    for name in ('build.sh', 'Index.ets', 'permission.fragment.json'):
        shutil.copyfile(ROOT / name, work / name)
    subprocess.run(['sh', 'build.sh', '--source-only'], cwd=work, check=True)
    project = work / 'project'
    with zipfile.ZipFile(work / 'MY-OVERLAY-001-N1-R2.zip') as z:
        z.extractall(project)
    path = project / 'AppScope/app.json5'
    data = json.loads(path.read_text())
    require(data['app']['bundleName'] == 'com.manyi.overlayprobe', 'unexpected template')
    data['app']['bundleName'] = BUNDLE
    path.write_text(json.dumps(data, indent=2))
    profile = json.loads((project / 'build-profile.json5').read_text())['app']
    require(not profile['signingConfigs'], 'unexpected signing configuration')
    require(any(m['name'] == 'release' for m in profile['buildModeSet']), 'no release mode')
    module = json.loads((project / 'entry/src/main/module.json5').read_text())['module']
    require(module['requestPermissions'] == [{'name': PERMISSION}], 'unexpected permission')
    require(json.loads(path.read_text())['app']['bundleName'] == BUNDLE, 'wrong bundle')
    print('N1_SOURCE_CHECK_OK', BUNDLE, 'UNSIGNED')
    return project


def verify(archive):
    with zipfile.ZipFile(archive) as app:
        haps = [p for p in app.namelist() if p.endswith('.hap')]
        require(len(haps) == 1 and app.testzip() is None, 'expected one intact HAP')
        with zipfile.ZipFile(io.BytesIO(app.read(haps[0]))) as hap:
            info = json.loads(hap.read('module.json'))
            require(info['app']['bundleName'] == BUNDLE, 'bundle mismatch')
            require(str(info['app']['targetAPIVersion']) in
                    ('20', '60000020', '6.0.0.20', '6.0.0(20)'), 'target API mismatch')
            require(info['app'].get('debug', False) is False, 'debug build')
            require([p['name'] for p in info['module']['requestPermissions']] ==
                    [PERMISSION], 'permission mismatch')
            require(hap.getinfo('ets/modules.abc').file_size > 0 and hap.testzip() is None,
                    'damaged or missing bytecode')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', action='store_true', help='use installed Hvigor for unsigned APP')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        project = prepare(work)
        if not args.build:
            return
        dest = ROOT / 'n1-unsigned-output'
        require(not dest.exists() and not dest.is_symlink(), 'output already exists')
        tool = shutil.which('hvigorw')
        require(tool, 'Hvigor unavailable, no APP built')
        subprocess.run([tool, '--mode', 'project', '-p', 'product=default', '-p',
                        'buildMode=release', 'assembleApp', '--no-daemon'], cwd=project, check=True)
        files = list((project / 'build/outputs').rglob('*-unsigned.app'))
        require(len(files) == 1, 'expected exactly one unsigned APP')
        verify(files[0])
        dest.mkdir()
        out = dest / 'Manyi-N1-unsigned.app'
        shutil.copyfile(files[0], out)
        digest = hashlib.sha256(out.read_bytes()).hexdigest()
        (dest / 'SHA256SUMS').write_text(digest + '  ' + out.name + '\n')
        print('UNSIGNED ONLY', out, digest)


if __name__ == '__main__':
    main()
