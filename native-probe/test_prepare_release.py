"""Synthetic archives only. Does not compile or sign a HarmonyOS application."""
import io
import json
from pathlib import Path
import tempfile
import unittest
import zipfile
from prepare_release import BUNDLE, PERMISSION, prepare, verify


def fixture(bundle=BUNDLE, debug=False, permission=PERMISSION, api=20, code=b'mock'):
    module = dict(app=dict(bundleName=bundle, targetAPIVersion=api, debug=debug),
                  module=dict(requestPermissions=[dict(name=permission)]))
    hap, app = io.BytesIO(), io.BytesIO()
    with zipfile.ZipFile(hap, 'w') as z:
        z.writestr('module.json', json.dumps(module))
        z.writestr('ets/modules.abc', code)
    with zipfile.ZipFile(app, 'w') as z:
        z.writestr('entry.hap', hap.getvalue())
    return app


class CheckRelease(unittest.TestCase):
    def test_sources(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = prepare(Path(tmp))
            data = json.loads((project / 'AppScope/app.json5').read_text())
            self.assertEqual(data['app']['bundleName'], 'com.manyiai.translator')

    def test_shape(self):
        verify(fixture())

    def test_rejections(self):
        for case in [dict(bundle='com.manyi.overlayprobe'), dict(debug=True),
                     dict(permission='other'), dict(api=19), dict(code=b'')]:
            with self.subTest(case=case), self.assertRaises(ValueError):
                verify(fixture(**case))


if __name__ == '__main__':
    unittest.main()
