"""仅用合成字节测试 N1 发布检查。无真实密钥、安装文件和网络请求。"""
import io, json, zipfile
import prepare_release as release

def archive(entries):
    data=io.BytesIO()
    with zipfile.ZipFile(data,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for name,body in entries:
            z.writestr(name,body)
    return data.getvalue()

# 所有数据均为占位内容。只验证结构，不调用鸿蒙系统。
def sample(inside=(),outside=(),debug=False):
    meta={'app':{'bundleName':release.BUNDLE,'targetAPIVersion':20,'debug':debug},
          'module':{'requestPermissions':[{'name':release.PERMISSION}]}}
    hap=archive([('module.json',json.dumps(meta)),('ets/modules.abc',b'DUMMY'),*inside])
    return io.BytesIO(archive([('entry.hap',hap),('pack.info',b'{}'),*outside]))

cases=[
 ('正常模拟包',sample(),True),
 ('带普通资源的模拟包',sample(inside=[('resources/base/media/icon.png',b'test')]),True),
 ('显式调试模式',sample(debug=True),False),
 ('外层测试证书',sample(outside=[('x.CER',b'placeholder')]),False),
 ('内层测试密钥库',sample(inside=[('test.p12',b'placeholder')]),False),
 ('环境配置副本',sample(inside=[('assets/.env.local',b'placeholder')]),False),
 ('外层同名大小写冲突',sample(outside=[('PACK.INFO',b'{}')]),False),
 ('内层同名大小写冲突',sample(inside=[('MODULE.JSON',b'{}')]),False),
 ('异常目录',sample(inside=[('../notes.txt',b'placeholder')]),False),
 ('反斜线目录',sample(outside=[('data\\notes.txt',b'placeholder')]),False),
 ('内层超出解压预算',sample(inside=[('x.bin',bytes(4194305))]),False),
 ('外层超出解压预算',sample(outside=[('x.bin',bytes(524289))]),False),
 ('多余的应用模块',sample(outside=[('more.hap',b'placeholder')]),False),
 ('模块内夹带应用包',sample(inside=[('extra.app',b'placeholder')]),False),
 ('文件数量超限',sample(inside=[('r/'+str(i),b'x') for i in range(513)]),False)
]
passed=0
for title,payload,want in cases:
    try:
        release.verify(payload)
        got=True
    except (ValueError,zipfile.BadZipFile):
        got=False
    passed+=int(want==got)
    print('PASS' if got==want else 'FAIL',title)
print(str(passed)+'/'+str(len(cases)))
if passed!=len(cases):raise SystemExit(1)
