# 漫译 AI · MY-OVERLAY-001 · N1 闪控球验证工程的未签名打包准备。
# 默认仅检查工程。此脚本不读取签名密码、不签名，也不上传应用。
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
# 应用包名用于识别漫译 AI。这里的权限是闪控球权限，不包含截屏授权。
BUNDLE = 'com.manyiai.translator'
PERMISSION = 'ohos.permission.USE_FLOAT_BALL'


# 统一检查条件。条件不成立时抛出带原因的异常，停止后续步骤。
def require(ok, message):
    if not ok:
        raise ValueError(message)


# 输入临时工作目录，返回检查通过的工程目录。原始调试模板保持不变。
def prepare(work):
    for name in ('build.sh', 'Index.ets', 'permission.fragment.json'):
        shutil.copyfile(ROOT / name, work / name)
    # 只让原构建脚本生成源码压缩包，此处不调用鸿蒙编译器。
    subprocess.run(['sh', 'build.sh', '--source-only'], cwd=work, check=True)
    project = work / 'project'
    with zipfile.ZipFile(work / 'MY-OVERLAY-001-N1-R2.zip') as z:
        z.extractall(project)
    path = project / 'AppScope/app.json5'
    data = json.loads(path.read_text())
    # 先确认是预期的测试模板，再替换副本的包名，避免误改别的应用。
    require(data['app']['bundleName'] == 'com.manyi.overlayprobe', 'unexpected template')
    data['app']['bundleName'] = BUNDLE
    path.write_text(json.dumps(data, indent=2))
    profile = json.loads((project / 'build-profile.json5').read_text())['app']
    # 未签名工程应当没有签名配置，避免打包时意外使用已有凭据。
    require(not profile['signingConfigs'], 'unexpected signing configuration')
    require(any(m['name'] == 'release' for m in profile['buildModeSet']), 'no release mode')
    module = json.loads((project / 'entry/src/main/module.json5').read_text())['module']
    # 只允许当前验证所需的闪控球权限。新增权限要先检查用途和授权范围。
    require(module['requestPermissions'] == [{'name': PERMISSION}], 'unexpected permission')
    require(json.loads(path.read_text())['app']['bundleName'] == BUNDLE, 'wrong bundle')
    print('N1_SOURCE_CHECK_OK', BUNDLE, 'UNSIGNED')
    return project


# 仅适用于 N1 小型验证工程。在读取内容之前先核对两层目录，限制解压资源消耗。
# 这里筛查常见签名材料和环境配置文件名，不能判断任意文件内容是否含有秘密。
def check_entries(z, limit, inner=False):
    entries = z.infolist()
    require(len(entries) <= 512, 'too many entries')
    require(sum(entry.file_size for entry in entries) <= limit, 'unpacked size exceeded')
    seen = set()
    extensions = ('.p12', '.pfx', '.pem', '.key', '.jks', '.p7b', '.cer', '.csr', '.env',
                  '.keystore', '.pkcs12', '.p8', '.der', '.app')
    for entry in entries:
        name = entry.filename.casefold()
        require(entry.orig_filename == entry.filename, 'invalid filename')
        require(name not in seen, 'ambiguous filename')
        seen.add(name)
        require(not name.startswith('/') and '\\' not in name and '..' not in name
                and ':' not in name, 'invalid path')
        require(not entry.flag_bits & 1 and entry.compress_type in
                (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED), 'unsupported zip format')
        require((entry.external_attr >> 16) & 0o170000 != 0o120000, 'unexpected link')
        leaf = name.rstrip('/').split('/')[-1]
        require(not leaf.endswith(extensions) and not leaf.startswith('.env.'), 'blocked material')
        if name.endswith('.hap'):
            require(not inner and entry.filename.endswith('.hap'), 'unexpected module')
    require(z.testzip() is None, 'damaged archive')


# 输入 APP 文件路径或可读的压缩包对象。检查失败就抛出异常，通过时无返回值。
# 这里只检查结构和部分字段，不能证明签名有效、字节码可运行或手机能安装。
def verify(archive):
    with zipfile.ZipFile(archive) as app:
        # 当前工程只有一个应用模块。先检查外层 APP，再打开里面的 HAP 模块包。
        check_entries(app, 524288)
        haps = [p for p in app.namelist() if p.endswith('.hap')]
        require(len(haps) == 1, 'expected one intact HAP')
        with zipfile.ZipFile(io.BytesIO(app.read(haps[0]))) as hap:
            check_entries(hap, 4194304, inner=True)
            require(hap.getinfo('module.json').file_size <= 65536, 'oversized descriptor')
            info = json.loads(hap.read('module.json'))
            require(info['app']['bundleName'] == BUNDLE, 'bundle mismatch')
            # 同一目标 API 版本可能有不同写法，以下只接受预期的 API 20 表示。
            require(str(info['app']['targetAPIVersion']) in
                    ('20', '60000020', '6.0.0.20', '6.0.0(20)'), 'target API mismatch')
            # 拒绝明确标为调试的包。字段缺失时按默认值处理，无法单凭这一项确认发布模式。
            require(info['app'].get('debug', False) is False, 'debug build')
            require([p['name'] for p in info['module']['requestPermissions']] ==
                    [PERMISSION], 'permission mismatch')
            require(hap.getinfo('ets/modules.abc').file_size > 0,
                    'damaged or missing bytecode')


# 命令行入口。默认检查后清理临时目录，只有加 --build 才尝试生成未签名 APP。
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', action='store_true', help='use installed Hvigor for unsigned APP')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        project = prepare(work)
        if not args.build:
            return
        # 拒绝覆盖已有目录或写入符号链接指向的位置，保护上次的构建结果。
        dest = ROOT / 'n1-unsigned-output'
        require(not dest.exists() and not dest.is_symlink(), 'output already exists')
        # 实际编译依赖已安装的 Hvigor。若在云端运行，需先确认构建额度和费用。
        tool = shutil.which('hvigorw')
        require(tool, 'Hvigor unavailable, no APP built')
        subprocess.run([tool, '--mode', 'project', '-p', 'product=default', '-p',
                        'buildMode=release', 'assembleApp', '--no-daemon'], cwd=project, check=True)
        # 只接受唯一的未签名产物，避免拿错文件。检查通过后才创建输出目录。
        files = list((project / 'build/outputs').rglob('*-unsigned.app'))
        require(len(files) == 1, 'expected exactly one unsigned APP')
        # 只读取工程输出目录内的常规文件。校验与导出共用同一份数据，避免二次读取时内容变化。
        source = files[0]
        require(source.is_file() and not source.is_symlink()
                and project.resolve() in source.resolve().parents, 'invalid output location')
        with source.open('rb') as stream:
            data = stream.read(524289)
        require(len(data) <= 524288, 'N1 archive too large')
        verify(io.BytesIO(data))
        dest.mkdir()
        out = dest / 'Manyi-N1-unsigned.app'
        with out.open('xb') as target:
            target.write(data)
        # 生成 SHA-256 校验值供复制后比对。它不能代替开发者签名。
        digest = hashlib.sha256(data).hexdigest()
        (dest / 'SHA256SUMS').write_text(digest + '  ' + out.name + '\n')
        print('UNSIGNED ONLY', out, digest)


if __name__ == '__main__':
    main()
