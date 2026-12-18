# 仅供离线演练，输出占位数据，无实际编译功能。

import io, zipfile, json
from pathlib import Path
a = json.loads(Path('AppScope/app.json5').read_text())['app']
a['targetAPIVersion'] = 20
m = json.loads(Path('entry/src/main/module.json5').read_text())
m['app'] = a
b = io.BytesIO()
with zipfile.ZipFile(b,'w') as h:
    h.writestr('module.json',json.dumps(m))
    h.writestr('ets/modules.abc',b'SIMULATION ONLY')
Path('build/outputs').mkdir(parents=True)
with zipfile.ZipFile('build/outputs/mock-unsigned.app','w') as z:
    z.writestr('entry.hap',b.getvalue())
