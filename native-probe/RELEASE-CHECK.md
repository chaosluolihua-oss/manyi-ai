# MY-OVERLAY-001 · N1 发布工程准备 · 2026-12-17

01 开发部增量交接。基线 test/n1-lite-ba9ababb @ 32069f04。原 build.sh 第 37、105 行保留临时包名与调试 HAP 任务。原 Index.ets 第 7 行说明只验证点击，不截屏。本次没有增加翻译或截屏，也没有更改自动构建命令。

- prepare_release.py 第 22 行起在临时副本生成工程，按开发者中心截图填写 com.manyiai.translator，检查权限、构建模式和空签名配置。默认 python3 native-probe/prepare_release.py 只检查配置。
- 第 44 行起对 APP 内的 HAP 做结构检查，不能验证签名、真实字节码有效性或商店验收。第 60 行起提供可选 --build，调用 Hvigor release assembleApp，只接受单一未签名 APP 和输出校验值。文件保存在 native-probe/n1-unsigned-output，不能直接用于邀请测试。未在云端执行。
- test_prepare_release.py 第 1 行起。运行 python3 native-probe/test_prepare_release.py，三组本地测试通过，包括生成工程、模拟结构和五种错误输入。未安装 Hvigor，实际编译、签名、ACL 审批、发布 Profile、证书配对及 Mate 80 安装均待核实。
- 新增脚本为本轮自编，复用原 N1 模板及 Python 标准库。命令依据 [华为 Hvigor 示例](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/ide-hvigor-compilation-options-customizing-sample/)。无新增第三方运行库，既有工具及模板的全套授权待核实。保留旧任务即可继续调试。不要上传私钥或密码到仓库、聊天或构建日志。
