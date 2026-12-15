# MY-OVERLAY-001 · 原生闪控球单项验证 N1

2026-12-14 · 01 → 03、06，主账待同步。[主账](../PROJECT_MASTER.md) · 基线 d5d9af191e709785bee46f805c60096a8d41647a。保留原有网页功能。Mate 80 用户反馈华为浏览器安装无响应，桌面入口回到浏览器，出境易内未见安装入口。本阶段不重复网页实验。

本目录为 ArkUI 页面验证件，尚无可安装 HAP。只验证启动、点击和停止，不读屏、不联网。已有 Stage 工程时使用独立调试副本，将 Index.ets 放在 entry/src/main/ets/pages/ 并以 pages/Index 为入口。将 permission.fragment.json 的条目合并到 module.requestPermissions，勿覆盖原配置。需相应 HarmonyOS SDK、签名和受限权限调试 Profile。尚未确认云端构建环境具备这些条件。

Node 24 在本目录执行 node test.mjs，抽取页面控制逻辑、移除 UI 和类型后模拟。能力关闭、启动拒绝、重复启动、点击、手动停止、系统停止和页面退出共七项通过。不能证明 ArkTS 编译、权限或真机可用。

下一步仅做调试构建和签名条件检查。真机验收时启动后切到其他应用点一次，返回核对计数 1，停止后确认球消失。失败记录阶段与错误码，不循环申请。回退弃用验证分支即可。

[华为闪控球接口](https://developer.huawei.com/consumer/cn/doc/harmonyos-references/js-apis-floatingball/)
## N1 补充核查 · 2026-12-14 · 01 → 06、03

复用跨区历史记录：12 月 11 日华为个人开发者认证、漫译 AI APP ID 创建成功，CodeArts 零元开通，记录为 31 天套餐。12 月 12 日最后反馈工作台暂无项目。以上未实时登录复核，不重复注册。V0.3A.1 / A.2 有历史源码生成记录，当前未定位可复用完整工程，勿据此重建。

- [标准构建](https://support.huaweicloud.com/usermanual-codeci/codeci_ug_0115.html)仅列 API 9、12，最低 8 GB 内存。无法直接编译 [API 20 闪控球](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/floatingball-guide)。N1 无需等截屏能力。未见 N1 提交对应的云端编译结果。
- [命令行工具](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/ide-command-line-building-app/)可作为 Linux 候选。先确认现有执行机能否使用官方 API 20+ SDK、Hvigor、ohpm 及配套 JDK 和 Node，核对额度与网络。现有套餐能否使用待核实。[自定义镜像](https://support.huaweicloud.com/usermanual-codeci/codeci_ug_00142.html)所述路径要求公开 SWR 镜像，未验证 SDK 再分发许可，不采用公开打包，严禁包含签名资料。
- [签名条件](https://developer.huawei.com/consumer/cn/doc/app/agc-help-cert-faq-0000002329508280/)待核实：对应包名、调试证书及配套私钥、Mate 80 设备登记、匹配的调试 Profile 与 USE_FLOAT_BALL 受限权限、无电脑安装通道。只登记有无，禁止提交凭据或设备标识。
- 当前阻塞在可用 SDK 与工程定位。下一项只核对现有执行机的工具版本及额度，不用真实密钥。未触发构建、未签名、未采购，未改主线。主账待同步。


## N1 · 免费执行机预检 · 2026-12-14

01 → 06、03，待同步。复用上轮结论，不重新创建项目。[华为官方 Linux 命令行工具](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/ide-command-line-building-app/)自带 SDK，可评估用 [Shell 步骤](https://support.huaweicloud.com/intl/zh-cn/usermanual-codeci/codeci_ug_0033.html)加载私有工作目录中的工具，不必公开镜像。[套餐规格](https://support.huaweicloud.com/price-devcloud/codearts_29_0006.html)不代表账户剩余额度。

现有沙箱仅发现 Java、Node，未检测到 SDK、ohpm、hvigorw。未连接本人 CodeArts，不能推断其执行机配置。已用模拟目录区分 API 12、API 20 缺接口和 API 21 候选，未编译 HAP。无费用。

下一步仅在已确认免费且不会超额付费的现有 Linux 构建任务中，检出本分支，在仓库根目录运行 `sh native-probe/sdk-check.sh`。可传入官方命令行工具解压目录，或指定 DEVECO_SDK_HOME。只检查已知位置，不下载、不读取凭据。NOT_DETECTED 需先核对路径。CANDIDATE_ONLY 仅表示版本与接口文本符合初筛，仍需核实官方来源与依赖后做无签名编译。未核实前不启动付费执行机。

## N1 · CodeArts 项目状态更新 · 2026-12-14

01 → 06、03，主账待同步。根据项目负责人提供的手机截图，已有漫译 AI 项目，已进入编译构建，替代此前“暂无项目”的记录。截图当时全部分组下无可见任务，未取得云端 SDK 检测日志。

下一步先复用已有任务或连接。若列表仍空，在现有项目打开新建任务，核对 GitHub 代码源与 test/overlay-native-n1 分支。确认 Linux 免费额度和超额计费条件后才执行上文预检。无需上传签名资料。未改 V0.3B.9、DeepSeek 路线或 ArkTS 验证件，未重跑测试，未触发构建。本地 AI 翻译留作独立研究。

## N1 · 2026-12-15 · 构建任务已保存

01 → 06、03，主账待同步。手机截图确认 MY-OVERLAY-001-SDK-CHECK 已保存，构建次数为 0。配置页显示通用 Git、manyi-ai、test/overlay-native-n1、Shell、x86 默认资源池 DEFAULT。沿用现有任务，无需重建或授予 GitHub 全仓库读写权限。

下一步核实套餐剩余构建时长与超额规则，确认无付费风险后执行一次。保存后的命令内容、实际拉取和 SDK 版本待日志核验。未编译或签名。

## N1 · 2026-12-15 · 云端 Shell 实测

01 → 03、06，主账待同步。构建 #20261215.2 检出 test/overlay-native-n1 的 815813ee，执行 `sh native-probe/sdk-check.sh` 成功。日志第 65–71 行显示 Linux-x86_64，java、node、ohpm、hvigorw 及 SDK_CHECK 均为 NOT_DETECTED。确认通用 Git 拉取与脚本执行可用。只覆盖当前 Shell 的已知路径，未验证 API 20+，无 HAP、签名或真机结果。实际计费待核实。

保留任务，不重复执行。下一步只查看当前区域 HarmonyOS 构建工具版本，不保存改动。若仍只有官方文档所列 API 9/12，则继续核实官方 Linux 命令行工具私有加载条件。

## N1 · 2026-12-15 · 内置 API 20 选项已确认

01 → 03、06，主账待同步。华北北京四的 HarmonyOS 构建步骤下拉列表实见 HarmonyOS-6.0.0-API20、API12、API9。截图当前选中 API12。以实际列表更新此前仅列 9/12 的文档判断，暂缓外部 SDK 加载。普通 Shell 的结果不适用于此步骤。

下一步选择 API20，先检查切换后的模板是否包含 SDK 路径设置。保留证书校验，不执行模板安装或打包。仅在鸿蒙步骤内复用 sdk-check.sh，避免再次运行普通 Shell 探测。工具版本可选，实际执行、接口声明与编译仍待验证。

## N1 · 2026-12-15 · API20 专用环境与检测脚本 R2

01 → 03、06，主账待同步。#20261215.3 在 f653a74b 执行，Linux x86_64，Java、Node、ohpm、hvigorw 均 FOUND，SDK_CHECK=NOT_DETECTED。步骤成功只说明脚本运行完毕。旧脚本只选一个 SDK 根目录，未确认云端安装位置或接口。

R2 沿用原命令，增加工具相邻目录、常用 SDK 变量、版本目录及 uni-package.json 检查。不打印路径或凭据，不下载、不签名。模拟 hvigorw 相邻目录、首选路径失效后备用变量两项通过，非真实 SDK 编译。回退可恢复 f653a74b 的脚本。

下一步在有免费额度的前提下运行一次原任务，查看 HarmonyOS 步骤中的 PROBE=N1-R2 和全部 SDK_CHECK 行。CANDIDATE_ONLY 仍需实际编译验证。若未检测到，先核对镜像提供的路径信息，不重复执行同一版。未改变正式版及 ArkTS 页面。

## N1 · 2026-12-15 · SDK 声明已定位，待无签名编译

01 → 03、06，主账待同步。手机日志显示 PROBE=N1-R2、SOURCE=hvigorw、API=20、BALL=True、SDK_CHECK=CANDIDATE_ONLY，Java、Node、ohpm、hvigorw 均 FOUND。SDK 声明初筛通过。保留 R2，不重复执行。本轮未定位到可直接使用的已有完整工程，不覆盖历史工程。

现有 CodeArts 任务保持 test/overlay-native-n1 和 HarmonyOS-6.0.0-API20。普通 Shell 仍跳过。仅把 HarmonyOS 构建命令改为 `sh native-probe/build.sh`，在免费额度内执行一次。脚本 795b5a28 在临时目录生成最小 Stage 构建配置，原样复制 Index.ets，使用已有 USE_FLOAT_BALL 权限片段。临时包名 com.manyi.overlayprobe 仅用于编译检查。Hvigor 可能拉取工具依赖，不配置签名，不读屏、不调用翻译服务。任务退出清理临时工程及产物，不分发 HAP。

本地仅模拟 Hvigor，检查临时配置、页面复用、模拟成功、错误 API 拒绝、失败退出与清理。待云端实际验证。成功应看到 N1_BUILD=UNSIGNED_HAP_OK API=20，表明找到单个未签名 HAP，包名、目标 API 和非空 Ark 字节码通过检查。失败先定位首条错误，不盲目重跑。签名、受限授权、安装及真机点击均未验证。回退只需恢复原命令 `sh native-probe/sdk-check.sh`，无需执行。

## N1 · 2026-12-15 · #20261215.5 检出失败与恢复交接

01 → 03、06，主账待同步。CodeArts 代码检出约 7 分 9 秒。深度 1，已禁用标签。首次 git fetch 出现 curl 52 空响应，后两次连接 github.com:443 超时，最终 Git 退出 128。未到 Shell 和 HarmonyOS 步骤，不能判定编译失败或通过。此前 API 20 声明初筛结论保留。无证据指向密码、分支名或手机配置错误。未确认具体网络故障点或费用。

- 固定输入来自 ba9ababb7a2fa06fbc421fd141fbbe8b29afdacb。原仓库检出专用分支 test/n1-lite-ba9ababb，版本 9fe6b255f113366ab45b763bfddc4b3806c2242c，只有 native-probe 下的 build.sh、Index.ets 和 permission.fragment.json 共 7068 字节。三项 Git blob 已逐项回读核对。仅供深度 1 检出，禁止合并回开发分支。缩减传输量无法解决连接建立超时。
- 恢复时先核对免费额度，原任务仅临时指定上述分支一次，命令仍为 `sh native-probe/build.sh`。若原网络仍不通，不反复重试。回退选 test/overlay-native-n1。
- 同一输入生成的 [单文件备份](recovery/N1-ba9ababb.sh) SHA-256 为 `39556b39adb8236fc4642b7e680c659f90d80fe4c6a63772c5da728f07257205`。仅在已有免费且获准使用的华为侧代码源可用时，将该文件放在根目录，改用对应代码源并运行 `sh N1-ba9ababb.sh`。不能把它直接放在失败的 GitHub 检出步骤之后。仅免除 GitHub 源码下载，Hvigor 依赖可能仍需联网。不改变 GitHub 正式仓库，不开通其他服务。
- 本地验证使用相同 Git 树模拟浅检出，另在空目录运行单文件，两者均将相同输入传至模拟 Hvigor 入口。损坏文件被校验拦截，临时目录清理通过。未接入用户 CodeArts 会话，未修改云端任务，未重跑云构建。待验证真实检出与无签名编译。

## N1 · 2026-12-15 · #20261215.6 启动资源修复 R2

01 → 03、06，主账待同步。精简分支 9fe6b255 已检出并进入 Hvigor，旧版在 entry/src/main/module.json5 的 abilities[0] 缺 startWindowIcon 和 startWindowBackground。此次未到 ArkTS 编译。修正此前只验证 JSON 语法、未检查启动资源引用的遗漏。

- 已在原精简分支 test/n1-lite-ba9ababb 更新为 32069f04，同时同步开发分支的 build.sh。补齐启动图和背景色、Ability 图标与标签，校验落盘资源、入口、页面和权限。优先核验 outputs 中的无签名包，兼容目标 API 20 的数字和对应版本写法。未增加权限，未改页面、签名或正式应用。旧快照留作追溯，勿合并精简分支。
- 本地从旧工程复现两个缺项，R2 工程通过引用检查。两项字段缺失与两项资源损坏均被拦截。导出源码 16 个文件和生成内容逐一相同。与 OpenHarmony 6.0 Release 声明核对闪控球方法和枚举。九项模拟包及错误退出场景通过，备用脚本校验通过。未在本地运行真实 Hvigor，不能据此认定 HAP、签名或真机通过。
- [完整 Stage 源码](recovery/MY-OVERLAY-001-N1-R2.zip) 可通过 sh native-probe/build.sh --source-only 导出，无需云构建。临时包名 com.manyi.overlayprobe。替代旧文件的 [R2 单文件备份](recovery/N1-32069f04.sh) SHA-256 为 b1a425e62d70ceaead79fb635c755cd05733090231b62443cb88f4a4e2bdc997。仅在备用源已有授权时使用。
- 待执行实际无签名构建。现有任务使用分支最新提交，不重跑旧提交，命令 sh native-probe/build.sh。日志应先见 N1_BUILD=API20_R2 与 N1_CONFIG=LAUNCH_RESOURCES_OK。只有真实 Hvigor 执行并校验产物后出现 N1_BUILD=UNSIGNED_HAP_OK API=20 才算完成。本次未触发付费或云构建。回退可恢复原 912abe65 的脚本，保留旧版故障说明。

## N1 · 2026-12-15 · #20261215.7 无签名编译通过

01 → 03、06，主账待同步。CodeArts 手机截图显示 test/n1-lite-ba9ababb @ 32069f04，启动资源检查、CompileArkTS、PackageHap、assembleHap 均成功，日志有 BUILD SUCCESSFUL 和 N1_BUILD=UNSIGNED_HAP_OK API=20。第 6 次错误关闭。精简分支保持此版本，不重复运行。R2 为临时工程（com.manyi.overlayprobe），校验后自动清理，未上传 HAP。无签名提示符合预期。不能据此判定已安装或获得闪控球权限。

- R3 仅在开发分支 test/overlay-native-n1 的 a05aa47d 修改生成脚本，处理 EntryAbility 加载时同步异常和异步拒绝。默认仍不导出。确认 AGC 包名后可设置 N1_BUNDLE_NAME，再运行 sh native-probe/build.sh --export-unsigned。仅在当前工作区 native-probe/n1-output/ 留下 N1-api20-unsigned.hap 和 SHA256SUMS，供同任务后续步骤使用，不自动归档到外部。使用干净目录，已有输出时拒绝覆盖。源码导出 --source-only 仍为临时包名。回退参考开发分支 6d2fcc27。
- 已用模拟 Hvigor 确认缺失、非法及不匹配包名被拒绝，默认清理、显式导出、校验和及防覆盖通过。R3 未真实编译。工具安装阶段 npm 报 1 high severity vulnerability，未确定具体依赖及影响，签名前核查工具链，禁止盲目强制升级或把私钥写入仓库和日志。
- 下一步只核对已有 AGC 应用包名、调试证书及 Profile 是否覆盖设备和受限权限，不记录私钥或设备标识。无电脑安装通道仍待确认。未触发新构建或费用。

## N1 · 2026-12-15 · 已核对开发者中心完整包名

01 → 03、06，待同步。负责人提供的应用基础信息确认手机 HarmonyOS 应用包名与 12 月 11 日登记建议一致，和 R2 临时包名不同。R3 后续导出用已核对的 N1_BUNDLE_NAME，不沿用临时值。未上传账号截图、APP ID 或凭据。

[华为受限权限说明](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/restricted-permissions/)将 USE_FLOAT_BALL 的本地安装使用与发布申请分开，当前配置已声明。下一项先查有效调试证书、设备与调试 Profile，不提交发布，不重复构建。手机安装路径、工具链告警及真机权限仍待核实。
