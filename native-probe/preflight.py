"""漫译 N1 环境检查。默认不编译。可选 --check-build 只在临时目录验证未签名样例。
不会签名、上传或保存应用。云端执行仍会消耗构建时长，须先核实用量。
"""
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

# 只处理已经核对的公开测试工程。源文件有变时停止，不碰现有的构建输出。
ROOT = Path(__file__).resolve().parent
EXPECTED = {
    'Index.ets': '2a35874982f2d890eca30cbd223d2c6cebee037d4869209b8308775ca88d288a',
    'build.sh': '362be4e72ddd7e64cd27d4d8a737de0eb23723239a9858a1f4f74fea42ae6c94',
    'prepare_release.py': 'b93de0091e0a065f5460cfb4d496037f7e0aea00ef54cff9ca550a3a3cf8417f',
    'permission.fragment.json': '3a1f9fcb06012b9a3110f65ef6a8cbe2eb5ba879f6b240dc4923628d545e09ca',
}


def copy_checked(work):
    # 先读取再核对同一份字节，避免重复打开时文件发生变化。
    for name, pin in EXPECTED.items():
        path = ROOT / name
        if path.is_symlink() or not path.is_file() or path.stat().st_size > 65536:
            raise ValueError('unexpected file')
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != pin:
            raise ValueError('changed source')
        (work / name).write_bytes(data)


def signer_present(hvigor):
    # 在工具目录只查看固定的 JAR 文件是否存在。既不运行 JAR，也不打印路径。
    roots = []
    for key in ('COMMANDLINE_TOOL_DIR', 'DEVECO_SDK_HOME', 'HOS_SDK_HOME'):
        raw = os.environ.get(key)
        if raw and Path(raw).is_absolute():
            roots.append(Path(raw))
    if hvigor:
        roots.extend(list(Path(hvigor).resolve().parents)[:4])
    for root in roots:
        for suffix in ('command-line-tools/sdk', 'sdk', '.'):
            lib = root / suffix / 'default/openharmony/toolchains/lib/hap-sign-tool.jar'
            if lib.is_file() and lib.stat().st_size:
                return True
    return False


def java_source(work):
    # 用一份无输入的短程序验证 Java 源文件执行能力。隔离额外启动选项并丢弃原始输出。
    java = shutil.which('java')
    if not java:
        return False
    src = work / 'N1Check.java'
    src.write_text('class N1Check {public static void main(String[] args){System.out.print("N1_OK");}}')
    try:
        proc = subprocess.run([java, src.name], cwd=work, timeout=30, stdout=subprocess.PIPE,
                              stderr=subprocess.DEVNULL, env={'PATH':os.environ.get('PATH','')})
        return proc.returncode == 0 and proc.stdout == b'N1_OK'
    except (OSError, subprocess.TimeoutExpired):
        return False


def inspect_package(path):
    # 原打包程序已检查包名、权限和模块。再查重名、危险路径、夹带的密钥文件及体积。
    if path.is_symlink() or not path.is_file():
        raise ValueError('no output')
    size = path.stat().st_size
    if size > 262144:
        return 'OVER_256K'
    import io
    def inspect_zip(data, limit):
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            entries = z.infolist()
            names = [item.filename.casefold() for item in entries]
            if len(names)>512 or len(set(names))!=len(names) or sum(i.file_size for i in entries)>limit:
                raise ValueError('archive limits')
            for name in names:
                if (name.startswith('/') or '\\' in name or '..' in name or
                    name.endswith(('.p12','.pfx','.pem','.key','.jks','.p7b','.cer','.csr','.env'))):
                    raise ValueError('unexpected entry')
            if z.testzip() is not None:
                raise ValueError('corrupt archive')
            modules = [i for i in entries if i.filename.endswith('.hap')]
            if limit == 524288:
                if len(modules)!=1:
                    raise ValueError('wrong module count')
                inspect_zip(z.read(modules[0]),4194304)
    inspect_zip(path.read_bytes(),524288)
    return 'WITHIN_256K'


def main():
    if sys.argv[1:] not in ([], ['--check-build']):
        return 2
    with tempfile.TemporaryDirectory() as folder:
        work = Path(folder)
        copy_checked(work)
        hvigor = shutil.which('hvigorw')
        print('SOURCE_MATCH=YES')
        print('HVIGOR=' + ('FOUND' if hvigor else 'NOT_FOUND'))
        print('SIGN_TOOL_FILE=' + ('FOUND_UNVERIFIED' if signer_present(hvigor) else 'NOT_LOCATED'))
        print('JAVA_SOURCE=' + ('OK' if java_source(work) else 'UNAVAILABLE'))
        # 默认只验源码。显式演练时拒绝复用旧包，退出后临时目录自动清理。
        build = len(sys.argv)>1
        if build and not hvigor:
            print('BUILD=BLOCKED_NO_HVIGOR')
            return 3
        cmd = [sys.executable,'-I','prepare_release.py'] + (['--build'] if build else [])
        result = subprocess.run(cmd,cwd=work,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=600)
        if result.returncode:
            print('PREPARE_OR_BUILD=FAILED')
            return 4
        if not build:
            print('PROJECT_CHECK=OK BUILD=NOT_REQUESTED')
            return 0
        state = inspect_package(work/'n1-unsigned-output'/'Manyi-N1-unsigned.app')
        print('UNSIGNED_BUILD=OK SIZE=' + state + ' EXPORT=OFF')
        return 0 if state=='WITHIN_256K' else 5


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError,ValueError,subprocess.SubprocessError,zipfile.BadZipFile,RuntimeError):
        print('N1_CHECK=STOPPED')
        sys.exit(1)
