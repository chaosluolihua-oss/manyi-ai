"""漫译 N1 专用的隔离构建入口。不带参数仅检查，禁止上传签名材料。"""
import base64, hashlib, os, shutil, subprocess, sys, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
# 锁定审查过的公开样例副本，避免误用其他版本或任意文件。
PINS={
    'Index.ets': '2a35874982f2d890eca30cbd223d2c6cebee037d4869209b8308775ca88d288a',
    'build.sh': '362be4e72ddd7e64cd27d4d8a737de0eb23723239a9858a1f4f74fea42ae6c94',
    'prepare_release.py': '59bdb7f51a0590c84db64c17cdfc8679e811418422e8bee3fa2b13833a12c2cf',
    'permission.fragment.json': '3a1f9fcb06012b9a3110f65ef6a8cbe2eb5ba879f6b240dc4923628d545e09ca',
    'SealN1.java': '686a9a008b5546fc9cb1ac9c24bb93898b7aef829f4d575a848b9eb5c32659e6',
}

# 工具的输出留在临时目录。只向云日志写固定状态、校验值和加密数据。
def step(command, work, label):
    with tempfile.TemporaryFile() as trace:
        result = subprocess.run(command, cwd=work, stdout=trace, stderr=subprocess.STDOUT)
        if result.returncode:
            raise SystemExit('N1_STOP=' + label)


def build(public=None):
    with tempfile.TemporaryDirectory() as folder:
        work = Path(folder)
        for name, expected in PINS.items():
            file = ROOT / name
            if file.is_symlink() or not file.is_file():
                raise SystemExit('N1_STOP=SOURCE')
            data = file.read_bytes()
            if hashlib.sha256(data).hexdigest() != expected:
                raise SystemExit('N1_STOP=SOURCE')
            (work/name).write_bytes(data)
        command = [sys.executable, '-I', 'prepare_release.py']
        if public is None:
            step(command, work, 'PROJECT')
            print('N1_PROJECT_OK BUILD=OFF')
            return
        # 先确认工具和收件公钥，再启动耗时的构建。拒绝空值和错误格式。
        if len(public) != 564 or len(base64.b64decode(public, validate=True)) != 422:
            raise SystemExit('N1_STOP=PUBLIC')
        for tool in ('java', 'hvigorw'):
            if not shutil.which(tool):
                raise SystemExit('N1_STOP=MISSING_' + tool)
        seal = ['java', 'SealN1.java', public]
        step(seal+['--check'], work, 'JAVA_OR_PUBLIC')
        print('N1_R37=BUILDING', flush=True)
        step(command+['--build'], work, 'BUILD_OR_PACKAGE')
        dest = work/'n1-unsigned-output'
        app = dest/'Manyi-N1-unsigned.app'
        if app.stat().st_size > 262144:
            raise SystemExit('N1_STOP=OVER_256K')
        digest = hashlib.sha256(app.read_bytes()).hexdigest()
        if (dest/'SHA256SUMS').read_text() != digest + '  ' + app.name + '\n':
            raise SystemExit('N1_STOP=DIGEST')
        # 整段加密成功后再输出，绝不在失败时退回明文。
        result = subprocess.run(seal, cwd=work, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        if result.returncode or not result.stdout.startswith(b'MYN3:BEGIN\n') or not result.stdout.endswith(b'MYN3:END\n'):
            raise SystemExit('N1_STOP=SEAL')
        print('N1_SHA256=' + digest, flush=True)
        sys.stdout.buffer.write(result.stdout)
        sys.stdout.buffer.flush()
    print('N1_R37=COMPLETE')


if __name__ == '__main__':
    try:
        if len(sys.argv) == 1:
            build()
        elif sys.argv[1:] == ['--encrypted-build']:
            build(os.environ.pop('N1_PUBLIC', ''))
        else:
            raise SystemExit('N1_STOP=ARGS')
    except (OSError, ValueError, subprocess.SubprocessError):
        raise SystemExit('N1_STOP=INPUT_OR_RUNTIME')
