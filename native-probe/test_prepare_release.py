# 漫译 AI · MY-OVERLAY-001 · N1 未签名打包检查的本地测试。
# 使用虚构数据和临时目录，不需要真实证书、密码、手机或付费接口。
"""Synthetic archives only. Does not compile or sign a HarmonyOS application."""
import io
import json
from pathlib import Path
import tempfile
import unittest
import zipfile
from prepare_release import BUNDLE, PERMISSION, prepare, verify


# 按传入的包名、调试标记、权限、API 版本和模拟字节生成内存中的 APP 样本。
# 返回值仅供结构检查，不能作为安装包使用。
def fixture(bundle=BUNDLE, debug=False, permission=PERMISSION, api=20, code=b'mock'):
    module = dict(app=dict(bundleName=bundle, targetAPIVersion=api, debug=debug),
                  module=dict(requestPermissions=[dict(name=permission)]))
    hap, app = io.BytesIO(), io.BytesIO()
    # 先构造 HAP 模块，再把它放进 APP，模拟检查脚本读取文件的顺序。
    with zipfile.ZipFile(hap, 'w') as z:
        z.writestr('module.json', json.dumps(module))
        z.writestr('ets/modules.abc', code)
    with zipfile.ZipFile(app, 'w') as z:
        z.writestr('entry.hap', hap.getvalue())
    return app


# 分别验证工程生成、正常样本和应被拒绝的错误样本。
class CheckRelease(unittest.TestCase):
    # 在临时目录生成源码，核对写入磁盘的包名，防止误用旧测试包名。
    def test_sources(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = prepare(Path(tmp))
            data = json.loads((project / 'AppScope/app.json5').read_text())
            self.assertEqual(data['app']['bundleName'], 'com.manyiai.translator')

    # 符合预期的模拟包应通过检查。这里没有运行鸿蒙应用。
    def test_shape(self):
        verify(fixture())

    # 每次只改一个条件，分别检查包名错误、调试模式、权限不符、API 不符和空字节码。
    def test_rejections(self):
        for case in [dict(bundle='com.manyi.overlayprobe'), dict(debug=True),
                     dict(permission='other'), dict(api=19), dict(code=b'')]:
            # 错误样本必须触发异常。如果检查器放行，测试就会失败并标出对应参数。
            with self.subTest(case=case), self.assertRaises(ValueError):
                verify(fixture(**case))


if __name__ == '__main__':
    unittest.main()
